<script lang="ts">
	import IconRefresh from '~icons/ph/arrow-clockwise';
	import IconReset from '~icons/ph/arrow-counter-clockwise';
	import IconSave from '~icons/ph/floppy-disk';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import StatusToggle from '$components/controls/StatusToggle.svelte';
	import InfoTip from '$components/ui/InfoTip.svelte';
	import Banner from '$components/ui/Banner.svelte';
	import Sheet from '$components/ui/Sheet.svelte';
	import SortableList from '$components/ui/SortableList.svelte';
	import { notificationStore } from '$shared/lib/notification.svelte';
	import {
		createDailyVisibilityQuery,
		createSetDailyEntryModesMutation,
		createSetDailyLabelsMutation,
		createSetDailyVisibilityMutation
	} from '../api/queries';
	import { LABEL_MAX_LENGTH, isCustomLabelValue, labelChanges } from '../labels';
	import {
		DAILY_PANEL_LABEL,
		entryModeChanges,
		panelOrderChanges,
		resolvePanelOrder,
		visibilityChanges,
		type PanelOrderDraft
	} from '../daily-visibility';
	import type { DailyEntryMode, DailyReportPanel } from '../model';
	import { getEntryModeErrorDetail, getHydrologyErrorMessage, getLabelErrorDetail } from '../error';

	interface Props {
		isOpen: boolean;
		pltaId: string;
		plantName: string;
		/** Panel yang diatur; sheet dibuka dari ikon di sebelah judul kartunya. */
		panel: DailyReportPanel;
		/**
		 * Admin juga bisa mengganti nama metrik (`PUT …/daily/labels`). Tata
		 * letak terbuka untuk operator, ganti nama khusus admin — jadi isiannya
		 * hanya dirender untuk admin.
		 */
		canRename?: boolean;
		/**
		 * Admin juga bisa mengalihkan baris hitungan/konstanta menjadi diisi
		 * operator (`PUT …/daily/mode-isian`, 12 Des 2026).
		 */
		canSetEntryMode?: boolean;
		onClose: () => void;
	}

	let {
		isOpen,
		pltaId,
		plantName,
		panel,
		canRename = false,
		canSetEntryMode = false,
		onClose
	}: Props = $props();

	/**
	 * Tata letak SATU panel harian untuk satu PLTA: metrik mana yang ditampilkan
	 * — mis. pH hulu di PLTA yang tidak punya sensornya — dan urutannya.
	 * Metrik tersembunyi tetap dikirim server; halaman harian yang tidak
	 * menampilkannya. Berlaku untuk semua pengguna PLTA ini.
	 *
	 * Daftarnya diambil utuh (endpoint-nya per PLTA), lalu disaring ke panel
	 * ini; perubahan yang dikirim pun hanya milik panel ini.
	 */
	const visibilityQuery = createDailyVisibilityQuery(
		() => pltaId,
		() => isOpen
	);
	const saveMutation = createSetDailyVisibilityMutation();
	const labelsMutation = createSetDailyLabelsMutation();
	const entryModesMutation = createSetDailyEntryModesMutation();

	const metrics = $derived(
		(visibilityQuery.data?.metrics ?? []).filter((metric) => metric.panel === panel)
	);
	const panelLabel = $derived(DAILY_PANEL_LABEL[panel]);

	// Draf hanya memuat sakelar yang DISENTUH operator; selebihnya dibaca dari
	// data server. Menyalin seluruh status ke draf akan membekukannya: query
	// ini di bawah `dashboardRoot`, dan bila data yang datang kemudian membawa
	// perubahan operator lain, simpan berikutnya diam-diam membatalkannya.
	let draft = $state<Record<string, boolean>>({});
	// Sama untuk urutan: hanya panel yang diseret (atau diminta kembali ke
	// bawaan) yang punya entri.
	let orderDraft = $state<PanelOrderDraft>({});

	// Membuka sheet untuk PLTA atau panel lain tidak membawa pilihan yang belum
	// disimpan.
	$effect(() => {
		void pltaId;
		void panel;
		draft = {};
		orderDraft = {};
		labelDraft = {};
		labelProblems = null;
		modeDraft = {};
		modeProblems = null;
	});

	function isHiddenInDraft(key: string, saved: boolean): boolean {
		return draft[key] ?? saved;
	}

	/** Hanya isian nama yang disentuh admin (lihat `labelChanges`). */
	let labelDraft = $state<Record<string, string>>({});
	let labelProblems = $state<{ message: string; problems: string[] } | null>(null);

	/** Hanya sakelar mode yang disentuh admin. */
	let modeDraft = $state<Record<string, DailyEntryMode>>({});
	let modeProblems = $state<{ message: string; problems: string[] } | null>(null);
	/** Baris yang dapat dialihkan; `null` = diukur sensor atau di luar fitur ini. */
	const switchableMetrics = $derived(
		canSetEntryMode ? metrics.filter((metric) => metric.entryMode !== null) : []
	);
	const modeChanges = $derived(entryModeChanges(switchableMetrics, modeDraft));

	function entryModeInDraft(key: string, saved: DailyEntryMode | null): DailyEntryMode | null {
		return modeDraft[key] ?? saved;
	}

	const hiddenChanges = $derived(visibilityChanges(metrics, draft));
	const orderChanges = $derived(panelOrderChanges(metrics, orderDraft));
	const nameChanges = $derived(
		canRename
			? labelChanges(
					metrics.map((metric) => ({
						key: metric.key,
						label: metric.label,
						defaultLabel: metric.defaultLabel,
						isCustom: metric.isLabelCustom
					})),
					labelDraft
				)
			: {}
	);
	const layoutChangeCount = $derived(
		Object.keys(hiddenChanges).length + Object.keys(orderChanges).length
	);
	const changeCount = $derived(
		layoutChangeCount + Object.keys(nameChanges).length + Object.keys(modeChanges).length
	);

	/** Kotak nama selalu berisi nama yang berlaku, bawaan pun. */
	function labelInputValue(key: string, label: string, defaultLabel: string, isCustom: boolean) {
		return labelDraft[key] ?? (isCustom ? label : defaultLabel);
	}
	const hiddenInDraft = $derived(
		metrics.filter((metric) => isHiddenInDraft(metric.key, metric.hidden)).length
	);
	const isPending = $derived(
		saveMutation.isPending || labelsMutation.isPending || entryModesMutation.isPending
	);

	function setHidden(key: string, hidden: boolean) {
		draft = { ...draft, [key]: hidden };
	}

	const orderedMetrics = $derived.by(() => {
		const byKey = new Map(metrics.map((metric) => [metric.key, metric]));
		return resolvePanelOrder(
			metrics.map((metric) => metric.key),
			orderDraft[panel]
		).flatMap((key) => byKey.get(key) ?? []);
	});
	const isResetPending = $derived(orderDraft[panel] === null);
	const canReset = $derived(
		!isResetPending &&
			(Array.isArray(orderDraft[panel]) || metrics.some((metric) => metric.isCustomOrder))
	);

	function setPanelOrder(keys: string[]) {
		orderDraft = { [panel]: keys };
	}

	function discardPanelOrder() {
		orderDraft = {};
	}

	/**
	 * Urutan yang pernah diatur di server dikembalikan lewat permintaan simpan
	 * (`[]`); urutan yang baru diseret dan belum disimpan cukup dibuang.
	 */
	function resetPanelOrder() {
		if (metrics.some((metric) => metric.isCustomOrder)) {
			orderDraft = { [panel]: null };
		} else {
			discardPanelOrder();
		}
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (changeCount === 0) return;
		labelProblems = null;
		modeProblems = null;

		// Dua permintaan terpisah (tata letak dan nama punya endpoint dan hak
		// akses sendiri). Tata letak lebih dulu; bila nama ditolak, tata letak
		// yang sudah tersimpan tetap berlaku dan sheet tetap terbuka.
		try {
			if (layoutChangeCount > 0) {
				await saveMutation.mutateAsync({
					pltaId,
					changes: { hidden: hiddenChanges, order: orderChanges }
				});
				draft = {};
				orderDraft = {};
			}
		} catch (error) {
			notificationStore.addToast({ type: 'error', message: getHydrologyErrorMessage(error) });
			return;
		}

		try {
			if (Object.keys(nameChanges).length > 0) {
				await labelsMutation.mutateAsync({ pltaId, labels: nameChanges });
				labelDraft = {};
			}
		} catch (error) {
			labelProblems = getLabelErrorDetail(error);
			return;
		}

		// Mode isian terakhir: dampaknya paling besar (server berhenti/kembali
		// menghitung), dan satu kunci ditolak = tidak ada mode yang berubah.
		try {
			if (Object.keys(modeChanges).length > 0) {
				await entryModesMutation.mutateAsync({ pltaId, modes: modeChanges });
				modeDraft = {};
			}
		} catch (error) {
			const labels = new Map(metrics.map((metric) => [metric.key, metric.label]));
			modeProblems = getEntryModeErrorDetail(error, (key) => labels.get(key) ?? key);
			return;
		}

		notificationStore.addToast({
			type: 'success',
			message: `Tampilan ${panelLabel} ${plantName} diperbarui`
		});
		onClose();
	}
</script>

<Sheet
	{isOpen}
	title={`Atur tampilan ${panelLabel}`}
	isDismissible={!isPending}
	isDirty={changeCount > 0}
	{onClose}
>
	{#snippet description()}
		Pilih metrik panel {panelLabel}
		{plantName} yang ditampilkan, dan seret barisnya untuk mengubah urutan. Berlaku untuk semua pengguna
		PLTA ini.
	{/snippet}

	{#if visibilityQuery.isPending}
		<p class="loading-text py-4" role="status">Memuat daftar metrik…</p>
	{:else if visibilityQuery.isError}
		<Banner tone="warning" title="Daftar metrik belum dapat dimuat">
			<span class="flex flex-wrap items-center gap-x-2 gap-y-1">
				{getHydrologyErrorMessage(visibilityQuery.error)}
				<button
					type="button"
					onclick={() => void visibilityQuery.refetch()}
					class="inline-flex cursor-pointer items-center gap-1 font-medium underline underline-offset-2"
				>
					<IconRefresh class="size-3" />
					Coba lagi
				</button>
			</span>
		</Banner>
	{:else}
		<form id="daily-visibility-form" onsubmit={save} class="flex flex-col gap-6">
			{#if labelProblems}
				<Banner tone="danger" title={labelProblems.message}>
					{#if labelProblems.problems.length > 0}
						<ul class="list-disc pl-4">
							{#each labelProblems.problems as problem (problem)}<li>{problem}</li>{/each}
						</ul>
					{/if}
					Nama belum tersimpan; perubahan tampil/urutan sudah tersimpan.
				</Banner>
			{/if}
			{#if modeProblems}
				<Banner tone="danger" title={modeProblems.message}>
					{#if modeProblems.problems.length > 0}
						<ul class="list-disc pl-4">
							{#each modeProblems.problems as problem (problem)}<li>{problem}</li>{/each}
						</ul>
					{/if}
					Mode isian belum berubah; perubahan lain sudah tersimpan.
				</Banner>
			{/if}
			<div class="flex flex-col gap-2">
				<div class="flex items-baseline justify-between gap-3">
					<div class="flex items-center gap-1.5">
						<p class="text-xs text-text-muted" role="status">
							{hiddenInDraft} dari {metrics.length} metrik disembunyikan
						</p>
						{#if canRename}
							<InfoTip
								label="Cara mengubah nama metrik"
								text="Ubah nama metrik langsung di kotaknya; ikon putar balik mengembalikan nama bawaan."
							/>
						{/if}
					</div>
					{#if canReset}
						<button
							type="button"
							disabled={isPending}
							onclick={resetPanelOrder}
							class="cursor-pointer text-xs font-medium text-brand-primary-strong hover:text-brand-primary-pressed disabled:cursor-not-allowed disabled:opacity-50"
						>
							Urutan bawaan
						</button>
					{/if}
				</div>
				{#if isResetPending}
					<p class="flex flex-wrap items-baseline gap-x-2 text-xs text-text-muted">
						Urutan bawaan dipakai lagi setelah disimpan.
						<button
							type="button"
							disabled={isPending}
							onclick={discardPanelOrder}
							class="cursor-pointer font-medium text-brand-primary-strong hover:text-brand-primary-pressed"
						>
							Batalkan
						</button>
					</p>
				{/if}
				<SortableList
					ariaLabel={`Urutan metrik ${panelLabel}`}
					items={orderedMetrics}
					getKey={(metric) => metric.key}
					getLabel={(metric) => metric.label}
					disabled={isPending || isResetPending}
					onReorder={setPanelOrder}
				>
					{#snippet row(metric)}
						{@const isVisible = !isHiddenInDraft(metric.key, metric.hidden)}
						{#if canRename}
							<!--
								Nama dan sakelar satu baris (23 Okt 2026): dulu nama tampil di
								sakelar dan kotak ganti nama di bawahnya, sehingga setiap metrik
								memakan dua baris.
							-->
							{@const value = labelInputValue(
								metric.key,
								metric.label,
								metric.defaultLabel,
								metric.isLabelCustom
							)}
							{#snippet resetName()}
								<button
									type="button"
									disabled={isPending}
									onclick={() =>
										(labelDraft = { ...labelDraft, [metric.key]: metric.defaultLabel })}
									aria-label={`Kembalikan nama bawaan: ${metric.defaultLabel}`}
									title={`Nama bawaan: ${metric.defaultLabel}`}
									class="flex size-6 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-surface-overlay hover:text-text-primary disabled:cursor-not-allowed"
								>
									<IconReset class="size-3.5" aria-hidden="true" />
								</button>
							{/snippet}
							<div class="flex min-w-0 flex-1 items-center gap-2">
								<Input
									size="sm"
									class={isVisible ? '' : 'opacity-60'}
									aria-label={`Nama ${metric.defaultLabel}`}
									placeholder={metric.defaultLabel}
									maxlength={LABEL_MAX_LENGTH}
									{value}
									disabled={isPending}
									oninput={(event) =>
										(labelDraft = { ...labelDraft, [metric.key]: event.currentTarget.value })}
									rightIcon={isCustomLabelValue(value, metric.defaultLabel) ? resetName : undefined}
								/>
								<StatusToggle
									variant="inline"
									label={metric.label}
									activeLabel="Tampil"
									inactiveLabel="Sembunyi"
									isActive={isVisible}
									disabled={isPending}
									onChange={(visible) => setHidden(metric.key, !visible)}
								/>
							</div>
						{:else}
							<StatusToggle
								label={metric.label}
								activeLabel="Tampil"
								align="stretch"
								inactiveLabel="Sembunyi"
								isActive={isVisible}
								disabled={isPending}
								onChange={(visible) => setHidden(metric.key, !visible)}
							/>
						{/if}
					{/snippet}
				</SortableList>
			</div>

			{#if switchableMetrics.length > 0}
				<section class="flex flex-col gap-2" aria-labelledby="daily-entry-mode-title">
					<div class="flex items-center gap-1.5">
						<h3 id="daily-entry-mode-title" class="text-xs font-semibold text-text-strong">
							Mode isian
						</h3>
						<InfoTip
							label="Keterangan mode isian"
							text="Diisi operator: server berhenti menghitung baris ini mulai siklus jam berikutnya, dan operator mengisinya lewat Input data. Isian realisasi (inflow, debit, head) berlaku 3 jam; konstanta dan SWC berlaku sampai diubah. Otomatis: kembali dihitung server atau memakai nilai dasar."
						/>
					</div>
					<ul class="flex flex-col divide-y divide-border-subtle">
						{#each switchableMetrics as metric (metric.key)}
							{@const mode = entryModeInDraft(metric.key, metric.entryMode)}
							<li class="flex flex-col gap-1 py-2">
								<StatusToggle
									label={metric.label}
									activeLabel="Diisi operator"
									inactiveLabel="Otomatis"
									align="stretch"
									isActive={mode === 'manual'}
									disabled={isPending}
									onChange={(manual) =>
										(modeDraft = { ...modeDraft, [metric.key]: manual ? 'manual' : 'otomatis' })}
								/>
								<!-- `mode_isian_keterangan` server sengaja tidak dirender: isinya catatan
								     teknis ("… (POST /telemetry/upload); berlaku sampai diubah"), bukan untuk
								     operator (permintaan tim 13 Des 2026). -->
								{#if mode !== metric.entryMode}
									<p class="text-xs text-text-muted">
										{mode === 'manual'
											? 'Setelah disimpan, baris ini mendapat tombol Input data; server berhenti menghitungnya mulai siklus jam berikutnya.'
											: 'Setelah disimpan, server kembali menghitung baris ini mulai siklus jam berikutnya.'}
									</p>
								{/if}
							</li>
						{/each}
					</ul>
				</section>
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
				Batal
			</Button>
			<Button
				type="submit"
				form="daily-visibility-form"
				isLoading={isPending}
				disabled={changeCount === 0 || !visibilityQuery.isSuccess}
				class="w-full sm:w-auto"
			>
				{#snippet leftIcon()}<IconSave class="size-4" />{/snippet}
				{isPending ? 'Menyimpan…' : changeCount > 0 ? `Simpan (${changeCount})` : 'Simpan'}
			</Button>
		</div>
	{/snippet}
</Sheet>
