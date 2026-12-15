<script lang="ts">
	import IconSave from '~icons/ph/floppy-disk';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import SegmentedControl from '$components/controls/SegmentedControl.svelte';
	import Select from '$components/controls/Select.svelte';
	import Skeleton from '$components/controls/Skeleton.svelte';
	import Banner from '$components/ui/Banner.svelte';
	import Sheet from '$components/ui/Sheet.svelte';
	import {
		FLOW_METER_PROTOCOLS,
		FLOW_SCHEME_HINT,
		FLOW_SCHEME_LABEL,
		TAG_PROTOCOL_OPTIONS,
		createFlowSchemesQuery,
		createUpdateFlowSchemesMutation,
		flowSchemeDraftsFrom,
		getFlowSchemeSaveErrorDetail,
		getPLTAErrorMessage,
		getPlantDisplayName,
		hasFlowSchemeChanges,
		needsMeterSource,
		parseFlowSchemeDrafts,
		type FlowScheme,
		type FlowSchemeDrafts,
		type FlowSchemeUnit,
		type Plant
	} from '$features/plta';
	import { formatDayMonthTimeWIB } from '$shared/lib/date';
	import { notificationStore } from '$shared/lib/notification.svelte';
	import { formatNumber } from '$shared/utils/number';

	interface Props {
		isOpen: boolean;
		plant: Plant | null;
		onClose: () => void;
	}

	let { isOpen, plant, onClose }: Props = $props();

	/**
	 * Skema debit per unit turbin (khusus admin, `PUT /plta/{id}/skema-debit`,
	 * Swagger 15 Des 2026) — pengganti Mode isian. Debit unit dibaca dari meter
	 * (`debit_terukur`) atau dihitung dari beban × SWC acuan (`swc_konstan`).
	 * Server mengubah semua unit yang dikirim atau tidak sama sekali.
	 */
	const schemesQuery = createFlowSchemesQuery(() => (isOpen && plant ? plant.id : ''));
	const mutation = createUpdateFlowSchemesMutation();

	const SCHEME_OPTIONS = (['debit_terukur', 'swc_konstan'] as const).map((value) => ({
		value,
		label: FLOW_SCHEME_LABEL[value]
	}));
	const PROTOCOL_OPTIONS = FLOW_METER_PROTOCOLS.map((value) => ({
		value,
		label: TAG_PROTOCOL_OPTIONS.find((option) => option.value === value)?.label ?? value
	}));

	let drafts = $state<FlowSchemeDrafts>({});
	let showErrors = $state(false);
	let serverProblems = $state<{ message: string; problems: string[] } | null>(null);
	let warnings = $state<string[]>([]);
	/** Draf diisi sekali per pembukaan; data yang disegarkan tidak menimpa pilihan admin. */
	let draftsFor = $state<string | null>(null);

	// Membuka sheet untuk PLTA lain tidak boleh membawa pilihan lama.
	$effect(() => {
		if (!isOpen) {
			draftsFor = null;
			return;
		}
		const units = schemesQuery.data?.units;
		if (!plant || !units || draftsFor === plant.id) return;
		drafts = flowSchemeDraftsFrom(units);
		draftsFor = plant.id;
		showErrors = false;
		serverProblems = null;
		warnings = [];
	});

	const units = $derived(schemesQuery.data?.units ?? []);
	const parsed = $derived(parseFlowSchemeDrafts(units, drafts));
	const rowErrors = $derived(showErrors && !parsed.ok ? parsed.errors : {});
	const isDirty = $derived(hasFlowSchemeChanges(units, drafts));
	const isPending = $derived(mutation.isPending);
	const plantName = $derived(plant ? getPlantDisplayName(plant) : '');

	function addressOption(protocol: string) {
		return TAG_PROTOCOL_OPTIONS.find((option) => option.value === protocol);
	}

	function protocolLabel(protocol: string): string {
		return addressOption(protocol)?.label ?? protocol;
	}

	function chooseScheme(unit: FlowSchemeUnit, scheme: FlowScheme) {
		drafts[unit.unit].scheme = scheme;
		serverProblems = null;
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		showErrors = true;
		if (!plant || !parsed.ok || Object.keys(parsed.changes).length === 0) return;

		serverProblems = null;
		try {
			const result = await mutation.mutateAsync({ pltaId: plant.id, changes: parsed.changes });
			notificationStore.addToast({
				type: 'success',
				message: `Skema debit ${plantName} diperbarui`
			});
			// Peringatan server (mis. tag beban unit nonaktif) perlu dibaca: sheet
			// tetap terbuka dengan draf baru dari hasil simpan.
			if (result.warnings.length > 0) {
				warnings = result.warnings;
				drafts = flowSchemeDraftsFrom(result.units);
				showErrors = false;
				return;
			}
			onClose();
		} catch (error) {
			serverProblems = getFlowSchemeSaveErrorDetail(error);
		}
	}
</script>

<Sheet {isOpen} title="Skema debit unit" isDismissible={!isPending} {isDirty} {onClose}>
	{#snippet description()}
		{plantName} · {plant?.code}. Pilih sumber debit tiap unit turbin; hanya unit yang diubah yang
		disimpan.
	{/snippet}

	{#if plant}
		<form id="flow-scheme-form" onsubmit={save} class="flex flex-col gap-4" novalidate>
			<p class="rounded-lg bg-surface-overlay px-3 py-2.5 text-xs leading-relaxed text-text-muted">
				Perubahan berlaku mulai <strong>jam berikutnya</strong> — simpan paling lambat 5 menit sebelum
				pergantian jam. Riwayat yang sudah tercatat tidak dihitung ulang. Total debit turbin dan inflow
				selalu menjumlahkan debit semua unit, apa pun skemanya.
			</p>

			{#if warnings.length > 0}
				<Banner tone="warning" title="Tersimpan, dengan catatan">
					<ul class="list-disc pl-4">
						{#each warnings as warning (warning)}<li>{warning}</li>{/each}
					</ul>
				</Banner>
			{/if}

			{#if serverProblems}
				<Banner tone="danger" title={serverProblems.message}>
					{#if serverProblems.problems.length > 0}
						<ul class="list-disc pl-4">
							{#each serverProblems.problems as problem (problem)}<li>{problem}</li>{/each}
						</ul>
					{:else}
						Periksa kembali pilihannya.
					{/if}
				</Banner>
			{/if}

			{#if schemesQuery.isPending}
				{#each [1, 2, 3] as row (row)}
					<Skeleton class="h-28 w-full rounded-lg" />
				{/each}
			{:else if schemesQuery.isError}
				<Banner tone="danger" title="Skema debit belum termuat">
					{getPLTAErrorMessage(schemesQuery.error)}
				</Banner>
			{:else if units.length === 0}
				<p class="text-sm text-text-muted">PLTA ini belum punya unit turbin yang dikenal.</p>
			{:else}
				{#each units as unit (unit.unit)}
					{@const draft = drafts[unit.unit]}
					{@const errors = rowErrors[unit.unit] ?? {}}
					{@const isChanged = draft && draft.scheme !== null && draft.scheme !== unit.scheme}
					<section
						class={`flex flex-col gap-3 rounded-lg border p-3.5 ${isChanged ? 'border-brand-primary-strong' : 'border-border-subtle'}`}
						aria-label={`Unit ${unit.unit}`}
					>
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div class="flex items-baseline gap-2">
								<h3 class="text-sm font-semibold text-text-primary">Unit {unit.unit}</h3>
								<span class="font-mono text-xs text-text-muted">{unit.station}</span>
								{#if unit.scheme === null}
									<span class="text-xs text-status-warning-strong">Belum ada sumber debit</span>
								{/if}
							</div>
							{#if draft}
								<SegmentedControl
									ariaLabel={`Skema debit unit ${unit.unit}`}
									value={draft.scheme ?? ''}
									options={SCHEME_OPTIONS}
									onChange={(value) => chooseScheme(unit, value as FlowScheme)}
								/>
							{/if}
						</div>

						<dl class="grid gap-2 text-xs sm:grid-cols-3">
							<div>
								<dt class="text-text-muted">Beban unit</dt>
								<dd class="mt-0.5 text-text-secondary">
									{#if unit.load}
										<span class="font-mono">{unit.load.station}</span>
										{#if unit.load.active}
											· aktif
										{:else}
											· <span class="text-status-danger-strong">nonaktif</span>
										{/if}
									{:else}
										<span class="text-status-warning-strong">Tidak ada tag beban</span>
									{/if}
								</dd>
							</div>
							<div>
								<dt class="text-text-muted">Debit terakhir</dt>
								<dd class="mt-0.5 text-text-secondary">
									{#if unit.lastFlow}
										<span class="font-mono tabular-nums"
											>{formatNumber(unit.lastFlow.value, 2)}</span
										>
										m³/s · {formatDayMonthTimeWIB(unit.lastFlow.time)}
									{:else}
										<span class="text-status-warning-strong">Tidak ada bacaan 7 hari</span>
									{/if}
								</dd>
							</div>
							<div>
								<dt class="text-text-muted">SWC acuan</dt>
								<dd class="mt-0.5 text-text-secondary">
									{#if unit.referenceSwc !== null}
										<span class="font-mono tabular-nums">{formatNumber(unit.referenceSwc, 3)}</span>
										m³/kWh · {unit.referenceSwcOrigin === 'swc_units' ? 'SWC unit' : 'SWC PLTA'}
									{:else}
										<span class="text-status-warning-strong">Belum ada</span>
									{/if}
								</dd>
							</div>
						</dl>

						{#if unit.scheme === 'debit_terukur' && unit.source}
							<p class="text-xs text-text-muted">
								Meter: {protocolLabel(unit.source.protocol)}
								<span class="font-mono break-all text-text-secondary">{unit.source.address}</span>
							</p>
						{:else if unit.scheme === null && unit.note}
							<p class="text-xs text-text-muted">{unit.note}</p>
						{/if}

						{#if errors.scheme}
							<p class="text-xs text-status-danger-strong">{errors.scheme}</p>
						{/if}

						{#if isChanged && draft.scheme}
							<p class="text-xs text-text-secondary">
								<strong>{FLOW_SCHEME_LABEL[draft.scheme]}:</strong>
								{FLOW_SCHEME_HINT[draft.scheme]}
							</p>
						{/if}

						{#if isChanged && draft.scheme === 'debit_terukur'}
							{@const address = addressOption(draft.meter.protocol)}
							<div class="flex flex-col gap-3 border-t border-surface-overlay pt-3">
								<p class="text-xs text-text-muted">
									{#if needsMeterSource(unit, 'debit_terukur')}
										Isi alamat meter debit unit ini{unit.meterBackup
											? ' — alamat yang tersimpan belum pernah aktif, ganti dengan alamat nyata'
											: ''}.
									{:else}
										Alamat meter yang dulu aktif sudah terisi; ubah hanya bila meternya berganti.
									{/if}
								</p>
								<div class="grid gap-3 sm:grid-cols-[160px_1fr]">
									<Select
										label="Protokol"
										bind:value={draft.meter.protocol}
										options={PROTOCOL_OPTIONS}
										disabled={isPending}
									/>
									<Input
										label={address?.addressLabel ?? 'Alamat'}
										placeholder={address?.addressPlaceholder}
										bind:value={draft.meter.address}
										disabled={isPending}
										error={errors.address}
										class="font-mono"
									/>
								</div>
								<div class="grid gap-3 sm:grid-cols-2">
									<Input
										label="Skala"
										type="number"
										step="any"
										bind:value={draft.meter.scale}
										disabled={isPending}
										error={errors.scale}
										hint="Nilai tersimpan = mentah × skala + offset."
									/>
									<Input
										label="Offset"
										type="number"
										step="any"
										bind:value={draft.meter.offset}
										disabled={isPending}
									/>
								</div>
								{#if draft.meter.protocol === 'rest'}
									<div class="grid gap-3 sm:grid-cols-2">
										<Input
											label="Value path (opsional)"
											bind:value={draft.meter.valuePath}
											disabled={isPending}
											error={errors.valuePath}
											class="font-mono"
										/>
										<Input
											label="Timestamp path (opsional)"
											bind:value={draft.meter.timestampPath}
											disabled={isPending}
											error={errors.timestampPath}
											class="font-mono"
										/>
									</div>
								{/if}
							</div>
						{/if}
					</section>
				{/each}
			{/if}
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
				{warnings.length > 0 ? 'Tutup' : 'Batal'}
			</Button>
			<Button
				type="submit"
				form="flow-scheme-form"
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
