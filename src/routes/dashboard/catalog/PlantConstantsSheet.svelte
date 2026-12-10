<script lang="ts">
	import IconPlus from '~icons/ph/plus';
	import IconSave from '~icons/ph/floppy-disk';
	import IconTrash from '~icons/ph/trash';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import Select from '$components/controls/Select.svelte';
	import Sheet from '$components/ui/Sheet.svelte';
	import {
		CONSTANT_GROUPS,
		CONSTANT_NUMBER_FIELDS,
		INFLOW_FORMULA_OPTIONS,
		INFLOW_PROJECTION_OPTIONS,
		UNIT_LIST_FIELDS,
		constantLabel,
		constantsFormFromPlant,
		createUpdatePlantConstantsMutation,
		getConstantsSaveErrorMessage,
		getPlantDisplayName,
		formatConstantValue,
		hasConstantChanges,
		newUnitRow,
		overriddenConstants,
		parsePlantConstantsForm,
		type Plant,
		type PlantConstantsFormValues
	} from '$features/plta';
	import { createDailyHydrologyQuery } from '$features/hydrology';
	import { notificationStore } from '$shared/lib/notification.svelte';
	import ConstantHistory from './ConstantHistory.svelte';

	interface Props {
		isOpen: boolean;
		plant: Plant | null;
		onClose: () => void;
	}

	let { isOpen, plant, onClose }: Props = $props();

	/**
	 * Konstanta PLTA (khusus admin, `PATCH /plta/{id}/constants`, Swagger 10 Des
	 * 2026). Dulu tidak ada layarnya: `PATCH /plta` menimpa `constants` utuh,
	 * jadi form PLTA sengaja tidak pernah mengirimnya. Endpoint ini mengubah per
	 * kunci, sehingga sheet hanya mengirim yang diubah.
	 *
	 * Yang tampil adalah nilai DASAR (`GET /plta`). Konstanta yang diisi lewat
	 * Hidrologi Harian (`const_*`) menimpanya di panel; menyimpan kunci seperti
	 * itu di sini dicatat server sebagai isian terbaru, jadi langsung berlaku
	 * juga — kedua jalan berakhir di nilai yang sama.
	 *
	 * Nilai yang BERLAKU dibaca dari panel harian (`plta.constants`) dan
	 * ditulis di bawah bidang yang nilainya berbeda dari nilai dasar.
	 */
	const mutation = createUpdatePlantConstantsMutation();
	const dailyQuery = createDailyHydrologyQuery(() => (isOpen && plant ? plant.id : ''));
	const overridden = $derived(
		overriddenConstants(plant?.constants, dailyQuery.data?.effectiveConstants)
	);

	let values = $state<PlantConstantsFormValues>(constantsFormFromPlant({}));
	let initial = $state<PlantConstantsFormValues>(constantsFormFromPlant({}));
	let showErrors = $state(false);

	// Membuka sheet untuk PLTA lain tidak boleh membawa isian lama.
	$effect(() => {
		if (!isOpen || !plant) return;
		const next = constantsFormFromPlant(plant.constants);
		initial = next;
		values = structuredClone($state.snapshot(next));
		showErrors = false;
	});

	const parsed = $derived(parsePlantConstantsForm(values, initial));
	const errors = $derived(showErrors && !parsed.ok ? parsed.errors : {});
	const isDirty = $derived(!parsed.ok || hasConstantChanges(parsed.input));
	const isPending = $derived(mutation.isPending);
	const plantName = $derived(plant ? getPlantDisplayName(plant) : '');

	function addRow(key: 'swc_units' | 'dmn_units') {
		const used = values[key].map((row) => row.unit ?? 0);
		const next = Math.max(0, ...used) + 1;
		values[key] = [...values[key], newUnitRow(next <= 99 ? next : null)];
	}

	function removeRow(key: 'swc_units' | 'dmn_units', rowKey: number) {
		values[key] = values[key].filter((row) => row.key !== rowKey);
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		showErrors = true;
		if (!plant || !parsed.ok || !hasConstantChanges(parsed.input)) return;

		try {
			await mutation.mutateAsync({ pltaId: plant.id, changes: parsed.input });
			notificationStore.addToast({
				type: 'success',
				message: `Konstanta ${plantName} diperbarui`
			});
			onClose();
		} catch (error) {
			notificationStore.addToast({
				type: 'error',
				message: getConstantsSaveErrorMessage(error, constantLabel)
			});
		}
	}
</script>

<Sheet {isOpen} title="Konstanta PLTA" isDismissible={!isPending} {isDirty} {onClose}>
	{#snippet description()}
		{plantName} · {plant?.code}. Hanya yang diubah yang disimpan; mengosongkan bidang menghapus
		konstantanya.
	{/snippet}

	{#if plant}
		<form id="plant-constants-form" onsubmit={save} class="flex flex-col gap-6" novalidate>
			<p class="rounded-lg bg-surface-overlay px-3 py-2.5 text-xs leading-relaxed text-text-muted">
				Ini nilai dasar. Konstanta yang diisi lewat <strong>Input data</strong> di Hidrologi Harian
				menimpanya di panel — bidang seperti itu diberi keterangan <strong>Berlaku</strong>.
				Menyimpan di sini juga langsung menjadi nilai yang berlaku.
			</p>

			{#each CONSTANT_GROUPS as group (group.title)}
				<section class="flex flex-col gap-3">
					<h3 class="field-label">{group.title}</h3>
					<div class="grid gap-4 sm:grid-cols-2">
						{#each group.keys as key (key)}
							{@const field = CONSTANT_NUMBER_FIELDS[key]}
							{@const effective = overridden[key]}
							<div class="flex flex-col gap-1">
								<Input
									label={field.unit ? `${field.label} (${field.unit})` : field.label}
									type="number"
									step={field.integer ? '1' : 'any'}
									placeholder="Kosong"
									hint={field.hint}
									bind:value={values[key]}
									disabled={isPending}
									error={errors[key]}
								/>
								{#if effective !== undefined}
									<p class="text-xs text-status-warning-strong">
										Berlaku: <span class="font-mono tabular-nums"
											>{formatConstantValue(key, effective)}</span
										>
										(dari Input data)
									</p>
								{/if}
							</div>
						{/each}
					</div>
				</section>
			{/each}

			{#each Object.values(UNIT_LIST_FIELDS) as list (list.key)}
				<section class="flex flex-col gap-2.5 border-t border-surface-overlay pt-5">
					<div>
						<h3 class="field-label">{list.label}</h3>
						<p class="mt-0.5 text-xs text-text-muted">{list.hint}</p>
					</div>

					{#if values[list.key].length > 0}
						<div class="flex flex-col gap-2">
							{#each values[list.key] as row, index (row.key)}
								<div class="grid grid-cols-[88px_1fr_auto] items-start gap-2">
									<Input
										type="number"
										step="1"
										min="1"
										max="99"
										placeholder="Unit"
										aria-label={`Nomor unit baris ${index + 1}`}
										bind:value={row.unit}
										disabled={isPending}
									/>
									<Input
										type="number"
										step="any"
										placeholder={`${list.valueLabel} (${list.unit})`}
										aria-label={`${list.valueLabel} baris ${index + 1}`}
										bind:value={row.value}
										disabled={isPending}
									/>
									<button
										type="button"
										onclick={() => removeRow(list.key, row.key)}
										disabled={isPending}
										aria-label={`Hapus baris ${index + 1} ${list.label}`}
										class="btn btn-ghost btn-sm h-10"
									>
										<IconTrash class="size-4" aria-hidden="true" />
									</button>
								</div>
							{/each}
						</div>
					{/if}

					{#if errors[list.key]}
						<p class="text-xs text-status-danger-strong">{errors[list.key]}</p>
					{/if}

					<button
						type="button"
						onclick={() => addRow(list.key)}
						disabled={isPending}
						class="btn btn-ghost btn-sm self-start"
					>
						<IconPlus class="size-3.5" aria-hidden="true" />
						Tambah unit
					</button>
				</section>
			{/each}

			<section class="flex flex-col gap-4 border-t border-surface-overlay pt-5">
				<h3 class="field-label">Inflow</h3>
				<Select
					label="Cara hitung inflow"
					bind:value={values.inflow_formula}
					options={INFLOW_FORMULA_OPTIONS}
					disabled={isPending}
					hint="Tidak berpengaruh selama PLTA punya sensor inflow aktif."
				/>
				<Select
					label="Inflow untuk estimasi waktu limpas"
					bind:value={values.inflow_projection_source}
					options={INFLOW_PROJECTION_OPTIONS}
					disabled={isPending}
				/>
			</section>

			<ConstantHistory pltaId={plant.id} />
		</form>
	{/if}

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
				form="plant-constants-form"
				isLoading={isPending}
				disabled={!isDirty}
				class="w-full sm:w-auto"
			>
				{#snippet leftIcon()}<IconSave class="size-4" />{/snippet}
				{isPending ? 'Menyimpan…' : 'Simpan'}
			</Button>
		</div>
	{/snippet}
</Sheet>
