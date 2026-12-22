<script lang="ts">
	import { goto } from '$app/navigation';
	// `page` sudah dipakai untuk nomor halaman tabel.
	import { page as appPage } from '$app/state';
	import IconDownload from '~icons/ph/download-simple';
	import IconPlus from '~icons/ph/plus';

	import Badge, { type BadgeTone } from '$components/controls/Badge.svelte';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import ResourceTableSkeleton from '$components/skeletons/ResourceTableSkeleton.svelte';
	import EmptyState from '$components/ui/EmptyState.svelte';
	import ErrorState from '$components/ui/ErrorState.svelte';
	import InfoTip from '$components/ui/InfoTip.svelte';
	import PageHeader from '$components/ui/PageHeader.svelte';
	import SearchForm from '$components/controls/SearchForm.svelte';
	import RefetchBar from '$components/ui/RefetchBar.svelte';
	import Sheet from '$components/ui/Sheet.svelte';
	import TablePagination from '$components/ui/TablePagination.svelte';
	import Tabs from '$components/ui/Tabs.svelte';
	import { authStore, canCreateReports } from '$features/auth';
	import { createPLTATagsQuery, createParameterCatalogQuery, getActivePLTA } from '$features/plta';
	import PlantSwitcher from '$features/plta/components/PlantSwitcher.svelte';
	import {
		createCreateReportMutation,
		createDownloadReportMutation,
		createReportsQuery,
		MAX_PARAMETER_REPORT_DAYS,
		monthDateRange,
		parameterReportPeriod,
		parameterReportType,
		timeseriesRangeError,
		type Report,
		type ReportStatus,
		type ReportType
	} from '$features/reports';
	import { downloadBlob } from '$shared/lib/download';
	import {
		formatDayMonthYearTimeWIB,
		formatDayMonthYearWIB,
		getWIBDateParts,
		toISODateWIB
	} from '$shared/lib/date';
	import { notificationStore } from '$shared/lib/notification.svelte';
	import { displayUnit } from '$shared/utils/unit';
	import HydrologyReportDownloads from './HydrologyReportDownloads.svelte';
	import TimeseriesQuickDownload from './TimeseriesQuickDownload.svelte';

	const PAGE_LIMIT = 10;

	/**
	 * Dua jenis laporan dengan cakupan berbeda: time series milik satu PLTA
	 * (dibuat lewat antrean, dipilih lewat PlantSwitcher), dan laporan hidrologi
	 * Excel untuk SELURUH PLTA yang langsung diunduh — dulu Telemetering › Rekap
	 * Hidrologi. Tab disimpan di `?tab=` supaya tautan lama Rekap bisa dialihkan
	 * langsung ke tab yang benar.
	 */
	const LAPORAN_TABS = [
		{ value: 'timeseries', label: 'Laporan Parameter' },
		{ value: 'hidrologi', label: 'Laporan Hidrologi' }
	] as const;
	type LaporanTab = (typeof LAPORAN_TABS)[number]['value'];

	const activeTab = $derived<LaporanTab>(
		appPage.url.searchParams.get('tab') === 'hidrologi' ? 'hidrologi' : 'timeseries'
	);

	function selectTab(tab: LaporanTab) {
		// Salinan sekali pakai untuk menyusun URL berikutnya; dibuang setelah
		// `goto`, jadi tidak perlu `SvelteURLSearchParams`.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity
		const params = new URLSearchParams(appPage.url.searchParams);
		if (tab === 'timeseries') params.delete('tab');
		else params.set('tab', tab);
		const query = params.toString();
		void goto(query ? `?${query}` : '?', { replaceState: true, keepFocus: true, noScroll: true });
	}

	const REPORT_TYPES: Record<ReportType, string> = {
		daily: 'Harian',
		monthly: 'Bulanan',
		yearly: 'Tahunan'
	};

	const STATUS_META: Record<ReportStatus, { label: string; tone: BadgeTone }> = {
		pending: { label: 'Menunggu', tone: 'amber' },
		processing: { label: 'Diproses', tone: 'cyan' },
		completed: { label: 'Selesai', tone: 'green' },
		failed: { label: 'Gagal', tone: 'red' }
	};

	function getCurrentPeriod(): { month: number; year: number } {
		const parts = getWIBDateParts(new Date());
		if (!parts) return { month: 1, year: new Date().getFullYear() };
		return { month: parts.month, year: parts.year };
	}

	/**
	 * Nama resmi parameter dari `GET /parameter` (Swagger: "jangan merumuskan
	 * nama dari kuncinya"). Merangkai dari kunci — `Plan Outflow Ddc Hours` —
	 * hanya cadangan selama katalog belum termuat atau kuncinya belum dikenal.
	 */
	const parameterCatalogQuery = createParameterCatalogQuery();
	const parameterNames = $derived<Record<string, string>>(
		Object.fromEntries((parameterCatalogQuery.data ?? []).map((info) => [info.key, info.label]))
	);

	function formatParameterLabel(parameter: string): string {
		return (
			parameterNames[parameter] ??
			parameter
				.replaceAll('_', ' ')
				.replace(/\b\w/g, (character) => character.toLocaleUpperCase('id-ID'))
		);
	}

	function errorMessage(error: unknown): string {
		if (error instanceof Error && error.message.trim()) return error.message;
		return 'Permintaan laporan gagal diproses.';
	}

	// Context menyimpan accessor, jadi pembacaannya harus lewat `$derived`.
	// Berpindah PLTA hanya mengubah param `[pltaId]` — route id-nya tetap sama,
	// jadi SvelteKit tidak me-remount halaman ini dan blok <script> tidak
	// dijalankan ulang. Destructure sekali di sini akan membekukan nilainya pada
	// PLTA yang pertama kali dibuka.
	const activePLTA = $derived(getActivePLTA());
	const displayName = $derived(activePLTA.displayName);
	const pltaId = $derived(activePLTA.pltaId);
	const currentPeriod = getCurrentPeriod();

	/**
	 * Rentang tanggal bebas sejak Swagger 15 Des 2026 (dulu satu bulan
	 * penuh). Bawaannya awal bulan berjalan s.d. hari ini, WIB.
	 */
	const today = toISODateWIB();
	let startDate = $state(monthDateRange(currentPeriod.year, currentPeriod.month).start);
	let endDate = $state(today);
	const rangeError = $derived(timeseriesRangeError(startDate, endDate, MAX_PARAMETER_REPORT_DAYS));

	const QUICK_RANGES = [
		{
			label: 'Bulan ini',
			range: () => ({
				start: monthDateRange(currentPeriod.year, currentPeriod.month).start,
				end: today
			})
		},
		{
			label: 'Bulan lalu',
			range: () =>
				currentPeriod.month === 1
					? monthDateRange(currentPeriod.year - 1, 12)
					: monthDateRange(currentPeriod.year, currentPeriod.month - 1)
		}
	];

	function applyQuickRange(range: { start: string; end: string }) {
		startDate = range.start;
		endDate = range.end;
	}
	let selectedParameters = $state<string[]>([]);
	// Pilihan parameter milik satu PLTA. Halaman ini tidak dipasang ulang saat PLTA
	// berganti, dan parameter yang tidak ada di PLTA baru ikut terkirim tanpa
	// terlihat di daftarnya.
	$effect(() => {
		void pltaId;
		selectedParameters = [];
	});
	let page = $state(1);
	let searchInput = $state('');
	let search = $state('');
	let isQuerySheetOpen = $state(false);
	/** `POST /reports` menolak Viewer; Viewer tetap melihat dan mengunduh daftar. */
	const canCreate = $derived(canCreateReports(authStore.user));

	const reportsQuery = createReportsQuery(() => ({
		page,
		limit: PAGE_LIMIT,
		search: search || undefined
	}));

	const tagsQuery = createPLTATagsQuery(
		() => pltaId,
		() => ({ page: 1, limit: 200, enabled: true })
	);

	const createMutation = createCreateReportMutation();
	const downloadMutation = createDownloadReportMutation();

	/**
	 * Konstanta PLTA (`const_*`, kelompok `konstanta` di `GET /parameter`) tidak
	 * berdimensi waktu, jadi di laporan time series kolomnya kosong atau datar
	 * (temuan QA T15, disetujui 12 Nov 2026). Tidak ditawarkan.
	 */
	function isConstantParameter(parameter: string): boolean {
		if (parameter.startsWith('const_')) return true;
		return (
			parameterCatalogQuery.data?.find((item) => item.key === parameter)?.group === 'konstanta'
		);
	}

	/**
	 * Satu parameter bisa muncul di banyak tag (beberapa stasiun, satuan berbeda),
	 * jadi daftarnya diringkas per nama parameter — bukan per tag.
	 */
	const parameterOptions = $derived.by(() => {
		if (tagsQuery.isPlaceholderData) return [];

		// Objek biasa, bukan Map: dibangun ulang tiap kali daftar tag berubah dan
		// tidak pernah dimutasi setelah itu, jadi tidak perlu struktur reaktif.
		const grouped: Record<
			string,
			{ value: string; label: string; units: string[]; stations: string[] }
		> = {};

		for (const tag of tagsQuery.data?.items ?? []) {
			const value = tag.parameter.trim();
			if (!value || isConstantParameter(value)) continue;

			const existing = (grouped[value] ??= {
				value,
				label: formatParameterLabel(value),
				units: [],
				stations: []
			});
			const unit = tag.unit.trim();
			const station = tag.station.trim();
			if (unit && !existing.units.includes(unit)) existing.units.push(unit);
			if (station && !existing.stations.includes(station)) existing.stations.push(station);
		}

		return Object.values(grouped).sort((left, right) =>
			left.label.localeCompare(right.label, 'id-ID')
		);
	});

	const reports = $derived(reportsQuery.data?.items ?? []);
	const total = $derived(reportsQuery.data?.total ?? 0);
	const totalPages = $derived(Math.max(reportsQuery.data?.pages ?? 1, 1));

	function applySearch(event: SubmitEvent) {
		event.preventDefault();
		search = searchInput.trim();
		page = 1;
	}

	function clearSearch() {
		searchInput = '';
		search = '';
		page = 1;
	}

	function toggleParameter(parameter: string) {
		selectedParameters = selectedParameters.includes(parameter)
			? selectedParameters.filter((item) => item !== parameter)
			: [...selectedParameters, parameter];
	}

	async function createReport(event: SubmitEvent) {
		event.preventDefault();
		if (rangeError) return;

		try {
			await createMutation.mutateAsync({
				type: parameterReportType(startDate, endDate),
				template: 'timeseries',
				pltaId,
				...parameterReportPeriod(startDate, endDate),
				parameters: selectedParameters.length > 0 ? selectedParameters : undefined
			});
			page = 1;
			isQuerySheetOpen = false;
			notificationStore.addToast({
				type: 'success',
				message: 'Laporan parameter sedang dibuat.'
			});
		} catch (error) {
			notificationStore.addToast({ type: 'error', message: errorMessage(error) });
		}
	}

	async function downloadReport(report: Report) {
		try {
			const blob = await downloadMutation.mutateAsync(report.id);
			const start = toISODateWIB(report.periodStart);
			const end = toISODateWIB(report.periodEnd);
			downloadBlob(blob, `laporan-parameter-${start === end ? start : `${start}_${end}`}.xlsx`);
			notificationStore.addToast({
				type: 'success',
				message: 'File laporan Excel berhasil diunduh.'
			});
		} catch (error) {
			notificationStore.addToast({ type: 'error', message: errorMessage(error) });
		}
	}
</script>

{#snippet tableHead()}
	<thead>
		<tr class="h-9 border-b border-border-subtle bg-surface-overlay">
			<th class="table-head-cell px-4 text-left">Laporan</th>
			<th class="table-head-cell px-4 text-left">Periode</th>
			<th class="table-head-cell px-4 text-left">Dibuat</th>
			<th class="table-head-cell px-4 text-left">Status</th>
			<th class="table-head-cell px-4 text-right">Aksi</th>
		</tr>
	</thead>
{/snippet}

<div class="flex flex-1 flex-col gap-6">
	<PageHeader
		title="Laporan"
		description={activeTab === 'hidrologi'
			? 'Laporan Excel hidrologi seluruh PLTA dalam satu periode'
			: `Laporan parameter ${displayName}`}
	>
		{#snippet actions()}
			{#if activeTab === 'hidrologi'}
				<Badge tone="slate">Berlaku untuk semua PLTA</Badge>
			{:else}
				<PlantSwitcher page="laporan" />
				{#if canCreate}
					<Button
						type="button"
						size="lg"
						onclick={() => (isQuerySheetOpen = true)}
						class="whitespace-nowrap"
					>
						{#snippet leftIcon()}<IconPlus class="size-4" />{/snippet}
						Buat Laporan
					</Button>
				{/if}
			{/if}
		{/snippet}
	</PageHeader>

	<Tabs
		idPrefix="laporan"
		ariaLabel="Jenis laporan"
		items={[...LAPORAN_TABS]}
		activeValue={activeTab}
		onChange={selectTab}
	/>

	<div
		id={`laporan-panel-${activeTab}`}
		role="tabpanel"
		aria-labelledby={`laporan-tab-${activeTab}`}
		tabindex="0"
		class="flex flex-col gap-6 rounded-lg"
	>
		{#if activeTab === 'hidrologi'}
			<HydrologyReportDownloads />
		{:else}
			<div
				class="flex flex-col gap-2.5 border-b border-border-subtle pb-4 sm:flex-row sm:items-center"
			>
				<SearchForm
					bind:value={searchInput}
					placeholder="Cari nama laporan…"
					ariaLabel="Cari laporan"
					onSubmit={applySearch}
					onClear={clearSearch}
					class="sm:w-72"
				/>
				<div class="flex items-center justify-between gap-3 sm:ml-auto">
					{#if !reportsQuery.isError}
						<span class="shrink-0 text-xs text-text-muted">{total} laporan</span>
					{/if}
					<!-- Unduhan langsung tanpa antrean; dulu kartu permanen di atas daftar. -->
					{#key pltaId}
						<TimeseriesQuickDownload
							{pltaId}
							plantCode={activePLTA.plant?.code ?? pltaId}
							plantName={displayName}
						/>
					{/key}
				</div>
			</div>

			<section
				class="flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface-raised"
			>
				<RefetchBar isRefetching={reportsQuery.isFetching && !reportsQuery.isLoading} />

				{#if reportsQuery.isError}
					<ErrorState
						title="Daftar laporan belum bisa dimuat"
						description={errorMessage(reportsQuery.error)}
						isRetrying={reportsQuery.isFetching}
						onRetry={() => void reportsQuery.refetch()}
					/>
				{:else if reportsQuery.isLoading}
					<div class="overflow-x-auto" role="status" aria-label="Memuat daftar laporan">
						<table class="w-full min-w-[900px] border-collapse text-left">
							{@render tableHead()}
							<tbody><ResourceTableSkeleton columns={5} rows={PAGE_LIMIT} /></tbody>
						</table>
						<span class="sr-only">Memuat daftar laporan...</span>
					</div>
				{:else if reports.length === 0}
					<div class="p-5">
						<EmptyState
							title={search ? 'Laporan tidak ditemukan' : 'Belum ada laporan'}
							description={search
								? 'Coba kata kunci lain atau kosongkan pencarian.'
								: canCreate
									? 'Laporan yang Anda buat akan muncul di daftar ini.'
									: 'Laporan yang dibuat operator akan muncul di daftar ini.'}
						/>
					</div>
				{:else}
					<div class="overflow-x-auto">
						<table class="w-full min-w-[900px] border-collapse text-left">
							{@render tableHead()}
							<tbody class="divide-y divide-surface-overlay">
								{#each reports as report (report.id)}
									{@const statusMeta = STATUS_META[report.status]}
									<tr class="hover:bg-surface-base/70">
										<td class="px-4 py-2.5">
											<p class="text-sm font-medium text-text-primary">
												{report.template === 'timeseries'
													? 'Laporan Parameter'
													: 'Laporan Historis'}
											</p>
											<p class="mt-0.5 max-w-md truncate text-xs text-text-muted">
												{REPORT_TYPES[report.type]} · {report.parameters
													?.map(formatParameterLabel)
													.join(', ') || 'semua parameter'}
											</p>
										</td>
										<td class="px-4 py-2.5 font-mono text-xs text-text-secondary tabular-nums">
											{formatDayMonthYearWIB(report.periodStart)} – {formatDayMonthYearWIB(
												report.periodEnd
											)}
										</td>
										<td class="px-4 py-2.5 font-mono text-xs text-text-secondary tabular-nums">
											{formatDayMonthYearTimeWIB(report.createdAt)}
											<span class="mt-0.5 block font-sans text-xs text-text-muted">
												{report.requestedBy
													? `oleh ${report.requestedBy}`
													: 'pembuat tidak diketahui'}
											</span>
										</td>
										<td class="px-4 py-2.5">
											<Badge tone={statusMeta.tone} spinning={report.status === 'processing'}>
												{statusMeta.label}
											</Badge>
										</td>
										<td class="px-4 py-2.5 text-right">
											<button
												type="button"
												disabled={report.status !== 'completed' || downloadMutation.isPending}
												onclick={() => void downloadReport(report)}
												class="btn btn-ghost btn-sm text-brand-primary-strong"
											>
												<IconDownload class="size-3.5" />
												Unduh Excel
											</button>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/if}

				{#if !reportsQuery.isLoading && !reportsQuery.isError}
					<TablePagination
						{page}
						{totalPages}
						{total}
						pageSize={PAGE_LIMIT}
						itemLabel="laporan"
						isBusy={reportsQuery.isFetching}
						onPrevious={() => (page = Math.max(page - 1, 1))}
						onNext={() => (page = Math.min(page + 1, totalPages))}
					/>
				{/if}
			</section>
		{/if}
	</div>
</div>

{#if canCreate}
	<Sheet isOpen={isQuerySheetOpen} title="Buat Laporan" onClose={() => (isQuerySheetOpen = false)}>
		{#snippet description()}
			Laporan parameter · {displayName}
		{/snippet}

		<form
			id="report-query-form"
			onsubmit={(event) => void createReport(event)}
			class="flex flex-col gap-5"
		>
			<fieldset class="flex flex-col gap-2.5">
				<legend class="field-label mb-1 flex items-center gap-1.5">
					<span>Periode</span>
					<InfoTip
						label="Keterangan periode"
						text="Tanggal awal dan akhir ikut dihitung sehari penuh (WIB). Tiap bulan menjadi satu sheet per parameter; bulan yang hanya tersentuh sebagian memuat tanggal di dalam rentang saja."
					/>
				</legend>
				<div class="flex flex-wrap gap-2">
					{#each QUICK_RANGES as quick (quick.label)}
						<button
							type="button"
							class="btn btn-ghost btn-sm"
							onclick={() => applyQuickRange(quick.range())}>{quick.label}</button
						>
					{/each}
				</div>
				<div class="grid gap-2.5 sm:grid-cols-2">
					<Input label="Dari tanggal" type="date" bind:value={startDate} max={endDate} />
					<Input label="Sampai tanggal" type="date" bind:value={endDate} min={startDate} />
				</div>
				{#if rangeError}
					<p role="alert" class="text-xs text-status-warning-strong">{rangeError}</p>
				{/if}
			</fieldset>

			<fieldset class="flex flex-col gap-2">
				<legend class="field-label mb-1 flex items-center gap-1.5">
					<span>
						Parameter <span class="font-normal text-text-muted">· kosongkan berarti semua</span>
					</span>
					<InfoTip label="Keterangan parameter" text="Pilihan berasal dari tag aktif PLTA." />
				</legend>

				{#if tagsQuery.isLoading || tagsQuery.isPlaceholderData}
					<p class="loading-text" role="status">Memuat parameter…</p>
				{:else if tagsQuery.isError}
					<p
						class="rounded-lg bg-status-danger-soft px-3 py-2 text-sm text-status-danger-strong"
						role="alert"
					>
						Parameter tag belum dapat dimuat.
					</p>
				{:else if parameterOptions.length === 0}
					<p class="rounded-lg bg-surface-overlay px-3 py-2 text-sm text-text-muted">
						Belum ada tag aktif pada PLTA ini.
					</p>
				{:else}
					<div class="max-h-72 overflow-y-auto border-t border-border-subtle pr-1">
						{#each parameterOptions as option (option.value)}
							<label
								class="flex cursor-pointer items-center gap-2.5 border-b border-surface-overlay py-2 last:border-b-0"
							>
								<input
									type="checkbox"
									checked={selectedParameters.includes(option.value)}
									onchange={() => toggleParameter(option.value)}
									class="size-4 shrink-0 accent-brand-primary-strong"
								/>
								<span class="min-w-0 flex-1">
									<span class="block text-sm text-text-secondary">{option.label}</span>
									<span class="mt-0.5 block truncate text-xs text-text-muted">
										{option.stations.length > 0 ? `${option.stations.length} stasiun` : 'Tag aktif'}
										{option.units.length > 0
											? ` · ${option.units.map((unit) => displayUnit(unit)).join(', ')}`
											: ''}
									</span>
								</span>
							</label>
						{/each}
					</div>
				{/if}
			</fieldset>
		</form>

		{#snippet footer()}
			<div class="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
				<Button
					type="button"
					variant="ghost"
					onclick={() => (isQuerySheetOpen = false)}
					class="w-full sm:w-auto"
				>
					Batal
				</Button>
				<Button
					type="submit"
					form="report-query-form"
					disabled={createMutation.isPending || rangeError !== null}
					class="w-full sm:w-auto"
				>
					{#snippet leftIcon()}<IconPlus class="size-4" />{/snippet}
					{createMutation.isPending ? 'Membuat…' : 'Buat Laporan'}
				</Button>
			</div>
		{/snippet}
	</Sheet>
{/if}
