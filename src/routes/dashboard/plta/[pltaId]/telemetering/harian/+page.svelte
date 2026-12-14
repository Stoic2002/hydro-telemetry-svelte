<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import IconRefresh from '~icons/ph/arrow-clockwise';
	import IconCaretDown from '~icons/ph/caret-down';
	import IconClock from '~icons/ph/clock';
	import IconSliders from '~icons/ph/sliders-horizontal';
	import IconWarning from '~icons/ph/warning';

	import SourceMarker, {
		DAILY_SOURCE_TYPES,
		SOURCE_MARKER_LABEL
	} from '$components/controls/SourceMarker.svelte';
	import Banner from '$components/ui/Banner.svelte';
	import PageHeader from '$components/ui/PageHeader.svelte';
	import { authStore, canConfigureDisplay, canEditHydrologyData } from '$features/auth';
	import {
		createDailyHydrologyQuery,
		getHydrologyErrorMessage,
		type DailyReportPanel
	} from '$features/hydrology';
	import DailyVisibilitySheet from '$features/hydrology/components/DailyVisibilitySheet.svelte';
	import {
		createMonitoringStream,
		createPLTALatestQuery,
		createPLTASensorHealthQuery
	} from '$features/monitoring';
	import {
		HYDROLOGY_ZONE_PRESENTATION,
		createParameterCatalogQuery,
		getActivePLTA,
		type HydrologyZone
	} from '$features/plta';
	import PlantSwitcher from '$features/plta/components/PlantSwitcher.svelte';
	import type { DailyTelemetryUploadTarget } from '$features/telemetry-upload';
	import TelemetryUploadSheet from '$features/telemetry-upload/components/TelemetryUploadSheet.svelte';
	import DailyViewModeMenu from './DailyViewModeMenu.svelte';
	import DmnUnitPicker from './DmnUnitPicker.svelte';
	import HydrologySpatialLayout from '../HydrologySpatialLayout.svelte';
	import {
		DAILY_ROW_FILTERS,
		DAILY_ROW_FILTER_EMPTY_MESSAGE,
		currentWibDate,
		dashboardMetricRows,
		describeSensorProblem,
		summarizeSensorProblems,
		filterMetricRows,
		parseDailyRowFilter,
		parseDailyZoneFilter,
		type DailyRowFilter,
		type DailyZoneFilter,
		formatHydrologyDate,
		latestMonitoringParameter,
		markRecalculating,
		monitoringSource,
		resolveMetricUploadTargets,
		staleMetricRows,
		type MetricSection
	} from '../presentation';

	// Context menyimpan accessor, jadi pembacaannya harus lewat `$derived`.
	// Berpindah PLTA hanya mengubah param `[pltaId]` — route id-nya tetap sama,
	// jadi SvelteKit tidak me-remount halaman ini dan blok <script> tidak
	// dijalankan ulang. Destructure sekali di sini akan membekukan nilainya pada
	// PLTA yang pertama kali dibuka.
	const activePLTA = $derived(getActivePLTA());

	// Viewer hanya membaca; tombol "Input data" dan form isiannya tidak dirender.
	const canEditData = $derived(canEditHydrologyData(authStore.user));
	const plant = $derived(activePLTA.plant);
	const displayName = $derived(activePLTA.displayName);
	const pltaId = $derived(activePLTA.pltaId);

	let dailyUploadTarget = $state<DailyTelemetryUploadTarget | null>(null);
	/** Panel yang tata letaknya sedang diatur; `null` = sheet tertutup. */
	let layoutPanel = $state<DailyReportPanel | null>(null);
	/**
	 * Bagian **Mode isian** di sheet panel disembunyikan dulu (permintaan tim
	 * 14 Des 2026, ada kesalahpahaman soal fiturnya). Kodenya tetap; ubah ke
	 * `true` untuk menampilkannya lagi. Metrik yang sudah `manual` di server
	 * tetap manual — menyembunyikan sakelarnya tidak mengembalikannya.
	 */
	const ENTRY_MODE_ENABLED = false;

	// Satu sheet per panel, dibuka dari ikon di sebelah judul kartunya: operator
	// mengatur panel yang sedang dilihatnya, bukan mencari di daftar 69 metrik.
	const ZONE_PANEL: Record<HydrologyZone, DailyReportPanel> = {
		upstream: 'hulu',
		dam: 'dam',
		downstream: 'hilir'
	};

	/**
	 * Penyebut DMN disimpan di query string, bukan state komponen: operator
	 * sering membagikan tautan ke kondisi tertentu, dan tombol Kembali harus
	 * mengembalikan pilihan sebelumnya — sama seperti filter di Tren & Grafik.
	 */
	const selectedUnits = $derived.by(() => {
		const raw = page.url.searchParams.get('units');
		if (!raw) return [];

		return raw
			.split(',')
			.map((value: string) => Number(value.trim()))
			.filter((value: number) => Number.isInteger(value) && value > 0);
	});

	const manualDmn = $derived.by(() => {
		const raw = Number(page.url.searchParams.get('dmn'));
		return Number.isFinite(raw) && raw > 0 ? raw : undefined;
	});

	const dailyQuery = createDailyHydrologyQuery(
		() => pltaId,
		() => ({ units: selectedUnits, dmnMw: manualDmn })
	);

	// Bootstrap dimatikan di kedua tempat: snapshot awal tidak diperlukan karena
	// nilai dasarnya sudah datang dari endpoint hidrologi harian, dan realtime
	// hanya menimpa parameter yang benar-benar dikirim.
	const monitoringQuery = createPLTALatestQuery(
		() => pltaId,
		() => false
	);
	const monitoringStream = createMonitoringStream(() => ({
		scope: 'plta',
		id: pltaId,
		bootstrapLatest: false
	}));

	const daily = $derived(dailyQuery.data?.daily ?? null);
	const dmnUnits = $derived(dailyQuery.data?.dmnUnits ?? []);

	/**
	 * Semua perubahan query string halaman ini lewat satu `goto`: dua `goto`
	 * berturut-turut sama-sama membaca URL lama dan yang kedua membatalkan yang
	 * pertama. Nilai kosong menghapus parameternya.
	 */
	async function setSearchParams(changes: Record<string, string | undefined>) {
		// Salinan sekali pakai untuk menyusun URL berikutnya; dibuang setelah
		// `goto`, jadi tidak perlu `SvelteURLSearchParams`.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity
		const params = new URLSearchParams(page.url.searchParams);
		for (const [key, value] of Object.entries(changes)) {
			if (value) params.set(key, value);
			else params.delete(key);
		}

		const query = params.toString();
		await goto(query ? `?${query}` : '?', {
			replaceState: true,
			keepFocus: true,
			noScroll: true
		});
	}

	function applyDmnFilter(units: number[], dmnMw: number | undefined) {
		return setSearchParams({
			units: units.length > 0 ? units.join(',') : undefined,
			dmn: dmnMw === undefined ? undefined : String(dmnMw)
		});
	}

	/**
	 * Mode tampilan: zona mana yang tampil (`?zona=`) dan baris mana di dalamnya
	 * (`?baris=`). Nilai bawaan tidak ditulis ke URL. Viewer tidak mengisi data,
	 * jadi mode Isian manual tidak ditawarkan kepadanya.
	 */
	const zoneFilter = $derived(parseDailyZoneFilter(page.url.searchParams.get('zona')));
	const rowFilterOptions = $derived(
		canEditData
			? DAILY_ROW_FILTERS
			: DAILY_ROW_FILTERS.filter((option) => option.value !== 'manual')
	);
	const rowFilter = $derived.by(() => {
		const parsed = parseDailyRowFilter(page.url.searchParams.get('baris'));
		return rowFilterOptions.some((option) => option.value === parsed) ? parsed : 'semua';
	});

	const ZONE_FILTER_ZONES: Record<DailyZoneFilter, readonly HydrologyZone[]> = {
		semua: ['upstream', 'dam', 'downstream'],
		hulu: ['upstream'],
		bendungan: ['dam'],
		hilir: ['downstream']
	};

	/** Zona dan baris diubah dalam satu `goto`; dua `goto` beruntun saling membatalkan. */
	function setViewMode(changes: { zone?: DailyZoneFilter; row?: DailyRowFilter }) {
		const params: Record<string, string | undefined> = {};
		if (changes.zone) params.zona = changes.zone === 'semua' ? undefined : changes.zone;
		if (changes.row) params.baris = changes.row === 'semua' ? undefined : changes.row;
		void setSearchParams(params);
	}

	const pendingFormulaKeys = $derived(new Set(daily?.pendingFormulas ?? []));

	function applyRowFilter(sections: MetricSection[]): MetricSection[] {
		return sections.map((section) => ({
			...section,
			rows: filterMetricRows(section.rows, rowFilter, pendingFormulaKeys)
		}));
	}
	const isDailyLoading = $derived(dailyQuery.isLoading);
	/**
	 * Penyebut DMN baru sedang diminta; panel lama dipertahankan sebagai
	 * placeholder, dan hanya nilai yang bergantung pada DMN yang di-shimmer.
	 */
	const isDmnRecalculating = $derived(dailyQuery.isPlaceholderData && dailyQuery.isFetching);
	// Tombol "Input data" mengikuti field `input` yang dikirim server per metrik
	// (dan per stasiun) — bukan daftar tag maupun `source`. Lihat
	// `resolveMetricUploadTargets`.
	const metricUploadTargets = $derived(
		resolveMetricUploadTargets([daily?.upstream, daily?.dam, daily?.downstream])
	);

	const monitoringParameters = $derived(monitoringQuery.data?.parameters ?? []);

	/**
	 * Jam untuk umur pembacaan sensor. Berdetak per menit supaya badge "32 mnt
	 * lalu" ikut bertambah tanpa menunggu data baru — justru saat sensor diam,
	 * tidak ada data baru yang memicu render ulang.
	 */
	let now = $state(Date.now());
	$effect(() => {
		const timer = setInterval(() => (now = Date.now()), 60_000);
		return () => clearInterval(timer);
	});

	function toOverride(reading: ReturnType<typeof latestMonitoringParameter>) {
		if (reading?.value === undefined) return undefined;
		return { value: reading.value, source: monitoringSource(reading), time: reading.time };
	}

	const reservoirOverride = $derived(
		toOverride(latestMonitoringParameter(monitoringParameters, 'reservoir', [], true))
	);
	const tailraceOverride = $derived(
		toOverride(
			latestMonitoringParameter(monitoringParameters, 'water_level', [
				'tailrace',
				'trailrace',
				'hilir',
				'downstream'
			])
		)
	);
	const turbineDischargeOverride = $derived(
		toOverride(
			latestMonitoringParameter(
				monitoringParameters,
				'total_outflow',
				['turbin', 'turbine', 'powerhouse', 'unit'],
				true
			)
		)
	);

	const upstreamSections = $derived<MetricSection[]>([
		{
			title: 'Parameter hulu',
			rows: markRecalculating(
				dashboardMetricRows(
					daily?.upstream,
					isDailyLoading,
					metricUploadTargets,
					{ tma_waduk: reservoirOverride },
					['target_tma', 'tma_waduk', 'inflow', 'curah_hujan', 'volume_waduk'],
					now
				),
				isDmnRecalculating
			)
		}
	]);

	const damSections = $derived<MetricSection[]>([
		{
			title: 'Parameter bendungan dan pelepasan',
			rows: dashboardMetricRows(
				daily?.dam,
				isDailyLoading,
				metricUploadTargets,
				{ debit_turbin_total: turbineDischargeOverride },
				['debit_turbin_total', 'debit_spillway', 'debit_irigasi', 'debit_ddc', 'delta_head'],
				now
			)
		}
	]);

	const downstreamSections = $derived<MetricSection[]>([
		{
			title: 'Parameter hilir',
			rows: dashboardMetricRows(
				daily?.downstream,
				isDailyLoading,
				metricUploadTargets,
				{ tma_tailrace: tailraceOverride },
				['tma_tailrace', 'head', 'swc_unit_1', 'turbidity_hilir', 'ph_hilir'],
				now
			)
		}
	]);

	const staleRows = $derived(
		staleMetricRows([...upstreamSections, ...damSections, ...downstreamSections])
	);

	/**
	 * Banner sensor basi bisa ditutup — operator sudah tahu, dan badge merah di
	 * tiap baris tetap tampil. Yang diingat adalah DAFTAR sensornya, per PLTA:
	 * begitu ada sensor lain yang ikut berhenti (atau yang lama pulih), banner
	 * muncul lagi. Disimpan di sessionStorage, jadi tab baru menampilkannya
	 * kembali.
	 */
	const STALE_DISMISS_KEY = 'hidrologi-harian:sensor-basi-ditutup';
	const staleSignature = $derived(
		staleRows
			.map((row) => row.key)
			.sort()
			.join(',')
	);
	let dismissedStale = $state<Record<string, string>>(readDismissed(STALE_DISMISS_KEY));
	const isStaleBannerVisible = $derived(
		staleRows.length > 0 && dismissedStale[pltaId] !== staleSignature
	);

	function readDismissed(storageKey: string): Record<string, string> {
		try {
			const raw = sessionStorage.getItem(storageKey);
			const parsed: unknown = raw ? JSON.parse(raw) : {};
			return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
		} catch {
			return {};
		}
	}

	function saveDismissed(storageKey: string, value: Record<string, string>) {
		try {
			sessionStorage.setItem(storageKey, JSON.stringify(value));
		} catch {
			// Penyimpanan diblokir: banner tetap tertutup sampai halaman dimuat ulang.
		}
	}

	function dismissStaleBanner() {
		dismissedStale = { ...dismissedStale, [pltaId]: staleSignature };
		saveDismissed(STALE_DISMISS_KEY, dismissedStale);
	}

	/**
	 * Sensor yang dinyatakan tidak sehat oleh server OPC atau bernilai mustahil
	 * (Swagger 6 Nov 2026). Panel harian hanya menerima `value: null` untuk
	 * keduanya, jadi tanpa banner ini barisnya tampil "N/A" tanpa penjelasan.
	 * Respons harian tidak menyebut sensor di balik tiap metrik, karena itu
	 * peringatannya per sensor, bukan per baris panel.
	 */
	const sensorHealthQuery = createPLTASensorHealthQuery(() => pltaId);
	const parameterCatalogQuery = createParameterCatalogQuery();
	const parameterLabels = $derived<Record<string, string>>(
		Object.fromEntries((parameterCatalogQuery.data ?? []).map((info) => [info.key, info.label]))
	);
	const sensorProblemViews = $derived(
		(sensorHealthQuery.data ?? []).map((problem) =>
			describeSensorProblem(problem, (key) => parameterLabels[key])
		)
	);
	const hasCommunicationProblem = $derived(
		(sensorHealthQuery.data ?? []).some((problem) => problem.kind === 'communication')
	);
	const sensorProblemSummary = $derived(
		summarizeSensorProblems(sensorHealthQuery.data ?? [], (key) => parameterLabels[key])
	);
	/** Rincian per sensor terlipat: daftarnya mendorong panel ke bawah lipatan layar. */
	let isSensorProblemListOpen = $state(false);

	const SENSOR_PROBLEM_DISMISS_KEY = 'hidrologi-harian:sensor-bermasalah-ditutup';
	const sensorProblemSignature = $derived(
		sensorProblemViews
			.map((view) => view.key)
			.sort()
			.join(',')
	);
	let dismissedSensorProblems = $state<Record<string, string>>(
		readDismissed(SENSOR_PROBLEM_DISMISS_KEY)
	);
	const isSensorProblemBannerVisible = $derived(
		sensorProblemViews.length > 0 && dismissedSensorProblems[pltaId] !== sensorProblemSignature
	);

	function dismissSensorProblemBanner() {
		dismissedSensorProblems = { ...dismissedSensorProblems, [pltaId]: sensorProblemSignature };
		saveDismissed(SENSOR_PROBLEM_DISMISS_KEY, dismissedSensorProblems);
	}

	function scrollToMetric(key: string | undefined) {
		if (!key) return;
		document
			.getElementById(`metric-${key}`)
			?.scrollIntoView({ behavior: 'smooth', block: 'center' });
	}
</script>

<div class="flex flex-1 flex-col gap-6">
	<PageHeader
		eyebrow="Telemetering · Hidrologi Harian"
		title={displayName}
		description="Kondisi hulu, bendungan, dan hilir hari ini"
	>
		{#snippet actions()}
			<!--
				Kontrol dan penanda sumber dalam SATU kolom yang rata kanan di layar
				lebar. Baris penanda lebih lebar daripada kontrol; tanpa kolom ini
				pemilih PLTA ikut rata kiri di blok yang melebar dan tampak di
				tengah kepala halaman.
			-->
			<div class="flex w-full flex-col gap-2 xl:items-end">
				<div class="flex flex-wrap items-center gap-2 xl:justify-end">
					{#if daily}
						<span class="text-xs text-text-muted">{formatHydrologyDate(daily.date)}</span>
					{/if}
					<PlantSwitcher page="telemetering/harian" />
					<!-- Di kepala halaman seperti filter halaman lain; dulu di ujung baris penanda. -->
					<DailyViewModeMenu
						zone={zoneFilter}
						row={rowFilter}
						rowOptions={rowFilterOptions}
						onChange={setViewMode}
					/>
				</div>
				<!--
					Penanda sumber di bawah pemilih PLTA (23 Okt 2026); dulu satu baris
					sendiri di bawah kepala halaman. "Realtime aktif" dan penanda
					Realtime digabung: dulu dua tanda terpisah yang terbaca sama.
				-->
				<div
					class="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium tracking-wide text-text-muted uppercase xl:justify-end"
				>
					{#each DAILY_SOURCE_TYPES as type (type)}
						{#if type === 'api'}
							<span
								class={`flex items-center gap-1.5 ${
									monitoringStream.status === 'open' ? '' : 'text-status-warning-strong'
								}`}
							>
								<SourceMarker {type} />
								{monitoringStream.status === 'open' ? 'Realtime aktif' : 'Realtime belum aktif'}
							</span>
						{:else}
							<span class="flex items-center gap-1.5"
								><SourceMarker {type} />{SOURCE_MARKER_LABEL[type]}</span
							>
						{/if}
					{/each}

					{#if monitoringStream.status === 'error' || monitoringStream.status === 'closed'}
						<button
							type="button"
							onclick={monitoringStream.reconnect}
							class="inline-flex cursor-pointer items-center gap-1 text-status-danger-strong"
						>
							<IconRefresh class="size-3" />
							Hubungkan ulang
						</button>
					{/if}
				</div>
			</div>
		{/snippet}
	</PageHeader>

	{#if dailyQuery.isError}
		<Banner tone="warning" title="Sebagian data harian belum lengkap">
			<span class="flex flex-wrap items-center gap-x-2 gap-y-1">
				{getHydrologyErrorMessage(dailyQuery.error)}
				<button
					type="button"
					onclick={() => void dailyQuery.refetch()}
					class="inline-flex cursor-pointer items-center gap-1 font-medium underline underline-offset-2"
				>
					<IconRefresh class="size-3" />
					Coba lagi
				</button>
			</span>
		</Banner>
	{/if}

	{#if isSensorProblemBannerVisible}
		<Banner
			tone={hasCommunicationProblem ? 'danger' : 'warning'}
			title={`${sensorProblemViews.length} sensor bermasalah`}
			onDismiss={dismissSensorProblemBanner}
			dismissLabel="Tutup peringatan sensor bermasalah"
		>
			<span class="flex flex-col gap-1">
				<span>
					<span class="font-medium">{sensorProblemSummary}.</span>
					Angkanya tidak dipakai di panel; baris yang bergantung padanya tampil N/A.
					<button
						type="button"
						aria-expanded={isSensorProblemListOpen}
						aria-controls="sensor-problem-list"
						onclick={() => (isSensorProblemListOpen = !isSensorProblemListOpen)}
						class="ml-1 inline-flex cursor-pointer items-center gap-0.5 font-medium underline underline-offset-2"
					>
						{isSensorProblemListOpen ? 'Sembunyikan rincian' : 'Lihat rincian'}
						<IconCaretDown
							class={`size-3 transition-transform ${isSensorProblemListOpen ? 'rotate-180' : ''}`}
							aria-hidden="true"
						/>
					</button>
				</span>
				{#if isSensorProblemListOpen}
					<ul id="sensor-problem-list" class="flex flex-col gap-0.5">
						{#each sensorProblemViews as view (view.key)}
							<li><span class="font-medium">{view.name}</span> — {view.detail}</li>
						{/each}
					</ul>
				{/if}
			</span>
			{#snippet icon()}<IconWarning class="size-3" />{/snippet}
		</Banner>
	{/if}

	{#if isStaleBannerVisible}
		<Banner
			tone="danger"
			title={`${staleRows.length} sensor tidak diperbarui`}
			onDismiss={dismissStaleBanner}
			dismissLabel="Tutup peringatan sensor"
		>
			<span class="flex flex-wrap items-center gap-x-3 gap-y-1">
				Angka di baris ini adalah pembacaan terakhir, bukan kondisi saat ini:
				{#each staleRows as row (row.key)}
					<button
						type="button"
						onclick={() => scrollToMetric(row.key)}
						class="inline-flex cursor-pointer items-center gap-1 font-medium underline underline-offset-2"
					>
						{row.label} · {row.freshness?.ageLabel}
					</button>
				{/each}
			</span>
			{#snippet icon()}<IconClock class="size-3" />{/snippet}
		</Banner>
	{/if}

	{#if daily && daily.pendingFormulas.length > 0}
		<Banner tone="warning">
			{daily.pendingFormulas.length} formula masih menunggu data: {daily.pendingFormulas.join(', ')}
			{#snippet icon()}<IconWarning class="size-3" />{/snippet}
		</Banner>
	{/if}

	<!--
		Pemilih penyebut DMN menempel pada zona Hulu, bukan di kartu tersendiri di
		atas: seluruh metrik yang dipengaruhinya — DMN Beban Penuh, Service Hour
		Full Load, dan keluarga "thd target" — ada di zona itu. Letaknya tepat di
		atas baris Service Hour Full Load (review klien 13 Nov 2026; 7 Okt–2 Des
		2026 di bawahnya) dan ikut berpindah bila baris itu diurutkan ulang, atau
		di bawah judul Hulu bila baris itu sedang tidak tampil.
	-->
	{#snippet layoutAction(zone: HydrologyZone)}
		{@const title = HYDROLOGY_ZONE_PRESENTATION[zone].title}
		<button
			type="button"
			onclick={() => (layoutPanel = ZONE_PANEL[zone])}
			aria-label={`Atur tampilan ${title}`}
			title={`Atur tampilan ${title}`}
			class="flex size-7 cursor-pointer items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-overlay hover:text-brand-primary-strong"
		>
			<IconSliders class="size-4" aria-hidden="true" />
		</button>
	{/snippet}

	{#snippet dmnPicker()}
		<DmnUnitPicker
			units={dmnUnits}
			{selectedUnits}
			{manualDmn}
			isBusy={dailyQuery.isFetching}
			onChange={(units, dmn) => void applyDmnFilter(units, dmn)}
		/>
	{/snippet}

	<HydrologySpatialLayout
		{plant}
		plantName={displayName}
		upstreamSections={applyRowFilter(upstreamSections)}
		damSections={applyRowFilter(damSections)}
		downstreamSections={applyRowFilter(downstreamSections)}
		zones={ZONE_FILTER_ZONES[zoneFilter]}
		isFiltered={rowFilter !== 'semua'}
		emptyMessage={rowFilter === 'semua' ? undefined : DAILY_ROW_FILTER_EMPTY_MESSAGE[rowFilter]}
		zoneControls={{ upstream: dmnPicker }}
		zoneControlBeforeKeys={{ upstream: 'service_hour_full_load' }}
		zoneAction={canEditData ? layoutAction : undefined}
		onUpload={canEditData ? (target) => (dailyUploadTarget = target) : undefined}
	/>
</div>

{#if canEditData && layoutPanel}
	<DailyVisibilitySheet
		isOpen
		{pltaId}
		panel={layoutPanel}
		plantName={displayName}
		canRename={canConfigureDisplay(authStore.user)}
		canSetEntryMode={ENTRY_MODE_ENABLED && canConfigureDisplay(authStore.user)}
		onClose={() => (layoutPanel = null)}
	/>
{/if}

{#if canEditData && dailyUploadTarget}
	<TelemetryUploadSheet
		isOpen
		{pltaId}
		plantName={displayName}
		defaultDate={daily?.date ?? currentWibDate()}
		target={dailyUploadTarget}
		onClose={() => (dailyUploadTarget = null)}
	/>
{/if}
