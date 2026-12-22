<script lang="ts">
	import { untrack } from 'svelte';
	import IconSave from '~icons/ph/floppy-disk';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import Select, { type SelectOption } from '$components/controls/Select.svelte';
	import InfoTip from '$components/ui/InfoTip.svelte';
	import Sheet from '$components/ui/Sheet.svelte';
	import { notificationStore } from '$shared/lib/notification.svelte';
	import {
		createMonthlyConditionsQuery,
		createUpsertMonthlyHydrologyMutation
	} from '../api/queries';
	import { ENERGY_UNIT, INFLOW_UNIT } from '../energy-unit';
	import { getHydrologyErrorMessage } from '../error';
	import type { MonthlyHydrology } from '../model';
	import {
		MONTHLY_HYDROLOGY_CONDITIONS,
		buildMonthlyHydrologyPayload,
		clearedMonthlyNumbers,
		createEmptyMonthlyForm,
		isEmptyMonthlyHydrologyPayload,
		isLegacyHydrologyCondition,
		matchHydrologyCondition,
		type MonthlyHydrologyFormValues,
		type MonthlyNumberKey
	} from '../monthly-form';

	interface Props {
		isOpen: boolean;
		pltaId: string;
		plantName: string;
		year: number;
		month: number;
		monthLabel: string;
		record?: MonthlyHydrology;
		onClose: () => void;
	}

	let { isOpen, pltaId, plantName, year, month, monthLabel, record, onClose }: Props = $props();

	type ConditionKey = 'hydrologyTarget' | 'hydrologyPrediction' | 'hydrologyActual';

	const CONDITION_FIELDS: { key: ConditionKey; label: string }[] = [
		{ key: 'hydrologyTarget', label: 'Target Hidrologi' },
		{ key: 'hydrologyPrediction', label: 'Prediksi Hidrologi' },
		{ key: 'hydrologyActual', label: 'Realisasi Hidrologi' }
	];

	/**
	 * Urutan dan istilahnya sama dengan tabel di halaman: Target, Prediksi,
	 * Realisasi — operator mengisi persis seperti membacanya.
	 */
	const NUMBER_GROUPS = $derived<
		{
			title: string;
			unit: string;
			description: string;
			fields: { key: MonthlyNumberKey; label: string }[];
		}[]
	>([
		{
			title: 'Inflow bulan ini',
			unit: record?.inflowUnit ?? INFLOW_UNIT,
			description:
				'Rata-rata debit masuk waduk bulan ini. Tanpa akumulasi. Prosentase terhadap target dan kesimpulannya dihitung otomatis oleh server.',
			fields: [
				{ key: 'targetInflow', label: 'Target Inflow' },
				{ key: 'predictedInflow', label: 'Prediksi Inflow' },
				{ key: 'actualInflow', label: 'Realisasi Inflow' }
			]
		},
		{
			unit: ENERGY_UNIT,
			title: 'Energi bulan ini',
			description:
				'Prognosa adalah ketersediaan energi primer; target dan realisasi adalah produksi energi listrik. Prosentase pencapaian terhadap target dan kesimpulannya (Tercapai / Tidak tercapai) dihitung otomatis oleh server.',
			fields: [
				{ key: 'targetProductionMwh', label: 'Target Produksi Energi Listrik' },
				{ key: 'predictedProductionMwh', label: 'Prognosa Ketersediaan Energi Primer' },
				{ key: 'actualProductionMwh', label: 'Realisasi Produksi Energi Listrik' }
			]
		},
		{
			unit: ENERGY_UNIT,
			title: 'Energi akumulasi s.d. bulan ini',
			description: 'Akumulasi Januari sampai bulan ini, termasuk bulan ini.',
			fields: [
				{ key: 'targetAccumulatedMwh', label: 'Target Akumulasi Produksi Energi Listrik' },
				{ key: 'predictedAccumulatedMwh', label: 'Prognosa Akumulasi Ketersediaan Energi Primer' },
				{ key: 'actualAccumulatedMwh', label: 'Realisasi Akumulasi Produksi Energi Listrik' }
			]
		}
	]);

	const upsertMutation = createUpsertMonthlyHydrologyMutation();
	const conditionsQuery = createMonthlyConditionsQuery();

	/** Dari server bila sudah termuat; cadangan statis bila belum atau gagal. */
	const conditions = $derived(conditionsQuery.data ?? MONTHLY_HYDROLOGY_CONDITIONS);

	/**
	 * "Belum diisi" bernilai `''`: untuk data yang sudah punya kondisi, memilihnya
	 * mengosongkan kondisi itu. Nilai lama di luar kelas (isian bebas sebelum
	 * 6 Nov 2026) tetap tampil sebagai opsi nonaktif supaya operator tahu apa
	 * yang tersimpan, tetapi tidak bisa dipilih ulang.
	 */
	function conditionOptions(current: string): SelectOption[] {
		const options: SelectOption[] = [
			{ value: '', label: 'Belum diisi' },
			...conditions.map((condition) => ({ value: condition, label: condition }))
		];
		if (isLegacyHydrologyCondition(current, conditions)) {
			options.push({ value: current, label: `${current} (bukan kelas baku)`, disabled: true });
		}
		return options;
	}

	function legacyHint(saved: string | null | undefined, current: string): string | undefined {
		if (!isLegacyHydrologyCondition(saved, conditions) || current !== saved?.trim()) {
			return undefined;
		}
		return `Tersimpan "${saved}", bukan salah satu kelas. Pilih kelas yang sesuai; bila dibiarkan, nilai ini tidak diubah.`;
	}

	let values = $state<MonthlyHydrologyFormValues>(createEmptyMonthlyForm());
	/** Isian saat panel dibuka, untuk mengenali perubahan yang belum disimpan. */
	let valuesBaseline = $state('');

	// Panel dibuka ulang untuk periode berbeda; isian mengikuti data periode itu.
	// Baseline diambil dari objek biasa `next`, bukan dari `values`: membaca
	// `values` sesudah menulisnya menjadikannya dependensi efek ini sendiri, dan
	// efek berputar tanpa henti (`effect_update_depth_exceeded`) — tombol
	// "Edit data" dulu membuat seluruh halaman gagal ditampilkan.
	//
	// Daftar kelas dibaca lewat `untrack`: kalau ia ikut jadi dependensi, daftar
	// dari server yang tiba sesudah panel terbuka akan menyetel ulang isian yang
	// sedang diketik operator.
	$effect(() => {
		if (!isOpen) return;

		const known = untrack(() => conditions);
		const toFormCondition = (saved: string | null | undefined) =>
			matchHydrologyCondition(saved, known) ?? saved?.trim() ?? '';
		const next: MonthlyHydrologyFormValues = {
			hydrologyPrediction: toFormCondition(record?.hydrologyPrediction),
			hydrologyTarget: toFormCondition(record?.hydrologyTarget),
			hydrologyActual: toFormCondition(record?.hydrologyActual),
			predictedInflow: record?.predictedInflow ?? null,
			targetInflow: record?.targetInflow ?? null,
			actualInflow: record?.actualInflow ?? null,
			predictedProductionMwh: record?.predictedProductionMwh ?? null,
			targetProductionMwh: record?.targetProductionMwh ?? null,
			actualProductionMwh: record?.actualProductionMwh ?? null,
			predictedAccumulatedMwh: record?.predictedAccumulatedMwh ?? null,
			targetAccumulatedMwh: record?.targetAccumulatedMwh ?? null,
			actualAccumulatedMwh: record?.actualAccumulatedMwh ?? null
		};
		values = next;
		valuesBaseline = JSON.stringify(next);
	});

	/** Angka tersimpan yang dikosongkan; server tetap memakai nilai lamanya. */
	const clearedNumbers = $derived(clearedMonthlyNumbers(values, record));

	function clearedHint(key: MonthlyNumberKey): string | undefined {
		if (!clearedNumbers.includes(key)) return undefined;
		const saved = (record?.[key] ?? 0).toLocaleString('id-ID');
		return `Tidak bisa dikosongkan: nilai tersimpan ${saved} tetap berlaku. Ganti dengan angka yang benar.`;
	}

	const isPending = $derived(upsertMutation.isPending);
	const isDirty = $derived(JSON.stringify(values) !== valuesBaseline);

	async function submitHydrology(event: SubmitEvent) {
		event.preventDefault();

		const payload = buildMonthlyHydrologyPayload(values, {
			conditions,
			saved: {
				hydrologyPrediction: record?.hydrologyPrediction ?? null,
				hydrologyTarget: record?.hydrologyTarget ?? null,
				hydrologyActual: record?.hydrologyActual ?? null
			}
		});

		if (isEmptyMonthlyHydrologyPayload(payload)) {
			notificationStore.addToast({
				type: 'error',
				message: 'Isi minimal satu data hidrologi sebelum menyimpan'
			});
			return;
		}

		// Dihitung sebelum menyimpan: sesudahnya data dimuat ulang dan form terisi
		// kembali dengan nilai lama, sehingga tidak ada lagi yang tampak kosong.
		const clearedCount = clearedNumbers.length;

		try {
			await upsertMutation.mutateAsync({ pltaId, year, month, ...payload });
			notificationStore.addToast(
				clearedCount > 0
					? {
							type: 'warning',
							message: `Data hidrologi ${monthLabel} ${year} disimpan, kecuali ${clearedCount} angka yang dikosongkan: nilai lamanya tetap berlaku`
						}
					: {
							type: 'success',
							message: `Data hidrologi ${monthLabel} ${year} berhasil disimpan`
						}
			);
			onClose();
		} catch (error) {
			notificationStore.addToast({ type: 'error', message: getHydrologyErrorMessage(error) });
		}
	}
</script>

<Sheet {isOpen} title="Input Hidrologi Bulanan" isDismissible={!isPending} {isDirty} {onClose}>
	{#snippet description()}
		Isi atau ubah data {monthLabel}
		{year} untuk {plantName}.
	{/snippet}

	<form id="monthly-hydrology-form" onsubmit={submitHydrology} class="flex flex-col gap-6">
		<div class="border-b border-surface-overlay pb-5">
			<p class="text-xs font-medium text-brand-primary-pressed">Periode dan PLTA</p>
			<p class="mt-1 text-sm font-semibold text-text-strong">
				{monthLabel}
				{year} · {plantName}
			</p>
		</div>

		<section class="flex flex-col gap-4">
			<div class="flex items-center gap-1.5">
				<h3 class="text-sm font-semibold text-text-strong">Kondisi hidrologi</h3>
				<InfoTip
					label="Keterangan kondisi hidrologi"
					text="Pilih salah satu kelas. “Belum diisi” mengosongkan kondisi yang tersimpan; angka inflow dan energi yang dikosongkan tidak menimpa data tersimpan."
				/>
			</div>

			<div class="grid gap-4 sm:grid-cols-3">
				{#each CONDITION_FIELDS as field (field.key)}
					<Select
						label={field.label}
						bind:value={values[field.key]}
						options={conditionOptions(values[field.key])}
						disabled={isPending}
						helperText={legacyHint(record?.[field.key], values[field.key])}
					/>
				{/each}
			</div>
		</section>

		{#each NUMBER_GROUPS as group (group.title)}
			<section class="flex flex-col gap-4 border-t border-surface-overlay pt-5">
				<div class="flex items-center gap-1.5">
					<h3 class="text-sm font-semibold text-text-strong">
						{group.title} <span class="metric-unit ml-0.5">{group.unit}</span>
					</h3>
					<InfoTip label={`Keterangan ${group.title}`} text={group.description} />
				</div>

				{#each group.fields as field (field.key)}
					<Input
						label={field.label}
						type="number"
						min="0"
						step="any"
						placeholder="0"
						disabled={isPending}
						helperText={clearedHint(field.key)}
						bind:value={values[field.key]}
					/>
				{/each}
			</section>
		{/each}
	</form>

	{#snippet footer()}
		<div class="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
			<Button
				type="button"
				variant="ghost"
				disabled={isPending}
				onclick={onClose}
				class="w-full sm:w-auto"
			>
				Batal
			</Button>
			<Button
				type="submit"
				form="monthly-hydrology-form"
				isLoading={isPending}
				class="w-full sm:w-auto"
			>
				{#snippet leftIcon()}<IconSave class="size-4" />{/snippet}
				{isPending ? 'Menyimpan…' : 'Simpan Data'}
			</Button>
		</div>
	{/snippet}
</Sheet>
