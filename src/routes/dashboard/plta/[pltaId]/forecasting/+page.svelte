<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { scaleTime } from 'd3-scale';
	import { Area, Axis, Chart, Highlight, Spline, Svg, Tooltip } from 'layerchart';
	import IconBuilding from '~icons/ph/buildings';
	import IconCaretDown from '~icons/ph/caret-down';
	import IconCaretUp from '~icons/ph/caret-up';

	import Badge from '$components/controls/Badge.svelte';
	import Skeleton from '$components/controls/Skeleton.svelte';
	import SegmentedControl from '$components/controls/SegmentedControl.svelte';
	import Banner from '$components/ui/Banner.svelte';
	import InfoTip from '$components/ui/InfoTip.svelte';
	import EmptyState from '$components/ui/EmptyState.svelte';
	import ErrorState from '$components/ui/ErrorState.svelte';
	import PageHeader from '$components/ui/PageHeader.svelte';
	import ForecastAccuracyPanel from './ForecastAccuracyPanel.svelte';
	import {
		createForecastQuery,
		findForecastingPlant,
		type ForecastHorizon,
		type ForecastParameter,
		type ForecastPoint,
		forecastFeasibility,
		formatForecastModelName,
		isBaselineForecastModel,
		isForecastStale
	} from '$features/forecasting';
	import {
		createPlantCatalogQuery,
		getPLTAErrorMessage,
		getPlantDisplayName
	} from '$features/plta';
	import { createTrendQuery } from '$features/trends';
	import { formatDayMonthWIB, formatDayMonthYearTimeWIB, formatTimeWIB } from '$shared/lib/date';
	import { chartValueDomain, minimumAxisSpan, valueAxisTicks } from '$shared/utils/chart';
	import { formatNumber } from '$shared/utils/number';
	import { displayUnit } from '$shared/utils/unit';

	interface ForecastChartDatum {
		time: Date;
		iso: string;
		actual?: number;
		forecast?: number;
		p10?: number;
		p90?: number;
	}

	const PARAMETER_OPTIONS: { value: ForecastParameter; label: string }[] = [
		{ value: 'inflow', label: 'Inflow' },
		{ value: 'water_level', label: 'TMA Waduk' }
	];

	const HORIZON_OPTIONS: { value: ForecastHorizon; label: string }[] = [
		{ value: 24, label: '24 Jam' },
		{ value: 168, label: '7 Hari' }
	];

	/**
	 * PLTA-nya selalu Soedirman, dicari dari katalog lewat nama — id-nya berbeda
	 * per environment. `pltaId` di alamat sengaja tidak dipakai: menu dan
	 * `/dashboard/forecasting` sudah mengarah ke Soedirman.
	 */
	const plantsQuery = createPlantCatalogQuery();
	const forecastingPlant = $derived(findForecastingPlant(plantsQuery.data ?? []));
	const pltaId = $derived(forecastingPlant?.id ?? '');
	const plantName = $derived(
		forecastingPlant ? getPlantDisplayName(forecastingPlant) : 'PB Soedirman (Mrica)'
	);

	/**
	 * Pilihan di URL (`?parameter=water_level&horizon=168`), bukan state
	 * komponen, supaya tautan ke prediksi tertentu bisa dibagikan dan tombol
	 * Kembali mengembalikannya (temuan QA T16). Nilai tak dikenal = bawaan.
	 */
	const parameter = $derived<ForecastParameter>(
		page.url.searchParams.get('parameter') === 'water_level' ? 'water_level' : 'inflow'
	);
	const horizon = $derived<ForecastHorizon>(
		page.url.searchParams.get('horizon') === '168' ? 168 : 24
	);

	async function setChoice(key: 'parameter' | 'horizon', value: string) {
		// Salinan sekali pakai untuk menyusun URL berikutnya; dibuang setelah
		// `goto`, jadi tidak perlu `SvelteURLSearchParams`.
		// eslint-disable-next-line svelte/prefer-svelte-reactivity
		const params = new URLSearchParams(page.url.searchParams);
		params.set(key, value);
		await goto(`?${params.toString()}`, { replaceState: true, keepFocus: true, noScroll: true });
	}

	const forecastQuery = createForecastQuery(() => ({ pltaId, parameter, horizon }));

	// Rentang aktual dihitung mundur dari sekarang sepanjang horizon prediksi,
	// sehingga garis aktual dan garis prediksi bertemu di titik "sekarang".
	const actualRange = $derived.by(() => {
		const to = new Date();
		const from = new Date(to.getTime() - horizon * 60 * 60 * 1_000);
		return { from: from.toISOString(), to: to.toISOString() };
	});

	/**
	 * TMA Waduk diambil dari station waduk saja, bukan agregat seluruh station.
	 *
	 * Tanpa `station`, `/trends` merata-ratakan seluruh station parameter itu —
	 * untuk `water_level` berarti TMA waduk ikut dirata-rata dengan tailrace dan
	 * gateshaft, dan garis aktualnya jadi tidak sebanding dengan prediksi yang
	 * memang tentang waduk. Station waduk tidak bernama, jadi filternya string
	 * kosong; `undefined` akan menghilangkan parameternya dari URL dan kembali
	 * berarti "agregat".
	 */
	const actualStation = $derived(parameter === 'water_level' ? '' : undefined);

	const actualQuery = createTrendQuery(() => ({
		pltaId,
		parameter,
		...actualRange,
		resolution: '1h',
		aggregation: 'avg',
		station: actualStation
	}));

	const series = $derived(forecastQuery.data);
	const feasibility = $derived(forecastFeasibility(series?.accuracy));
	/**
	 * Status kelayakan dinilai server dari jendela pendek (`jendela_hari`, ±3
	 * hari), sedangkan panel akurasi di dasar halaman merangkum 30 hari. Tanpa
	 * menyebut jendelanya, "Layak" bersanding dengan "Akurasi 29%" terbaca saling
	 * bertentangan — apalagi saat yang tersaji prediksi tanpa model.
	 */
	const isBaselineSeries = $derived(isBaselineForecastModel(series?.modelName));
	const points = $derived(series?.points ?? []);

	/**
	 * Tabel titik prediksi: enam baris pertama, sisanya lewat "Lihat semua".
	 * Dulu tabelnya bergulir sendiri (tinggi 222 px) sehingga roda mouse
	 * tersangkut di dalamnya, dan kolom P10/P90 tampil walau server tidak
	 * pernah mengisinya.
	 */
	const POINT_PREVIEW_COUNT = 6;
	let isPointTableExpanded = $state(false);
	const visiblePoints = $derived(
		isPointTableExpanded ? points : points.slice(0, POINT_PREVIEW_COUNT)
	);
	const hasQuantiles = $derived(
		points.some((point) => point.valueP10 !== null || point.valueP90 !== null)
	);
	/**
	 * Titik yang benar-benar berisi prediksi. Statistik dan garis P50 dihitung
	 * dari sini saja; titik `null` tetap tampil di tabel sebagai "—" supaya
	 * operator melihat jam mana yang kosong.
	 */
	const valuedPoints = $derived(
		points.filter((point): point is ForecastPoint & { value: number } => point.value !== null)
	);
	/** Run ada tetapi tidak berisi satu pun nilai — bukan galat jaringan. */
	const isEmptyRun = $derived(points.length > 0 && valuedPoints.length === 0);

	function formatDateTime(value: string | null | undefined): string {
		if (!value) return '—';
		return formatDayMonthYearTimeWIB(value);
	}

	/**
	 * Catatan mutu data di atas grafik, digabung dalam SATU banner. Dulu tiap
	 * catatan banner sendiri, dan pada hari yang buruk empat banner kuning
	 * bertumpuk sebelum grafiknya (23 Okt 2026).
	 */
	// Halaman bisa dibiarkan terbuka semalaman: prediksi yang tadinya segar
	// menjadi usang tanpa data baru yang memicu render.
	let now = $state(Date.now());
	$effect(() => {
		const timer = setInterval(() => (now = Date.now()), 10 * 60_000);
		return () => clearInterval(timer);
	});
	const isStale = $derived(isForecastStale(series?.generatedAt, now));

	const dataNotes = $derived.by(() => {
		const notes: { title: string; detail: string }[] = [];
		if (isStale) {
			notes.push({
				title: 'Prediksi usang',
				detail: `Prediksi terbaru dibuat ${formatDateTime(series?.generatedAt)}; run harian sesudahnya belum berhasil, mis. karena data masukan TMA terputus.`
			});
		}
		const discarded = actualQuery.data?.discardedPoints ?? 0;
		if (discarded > 0) {
			notes.push({
				title: 'Sebagian pembacaan aktual tidak wajar',
				detail: `${discarded} pembacaan jauh di luar batas wajar tidak ikut digambar.`
			});
		}
		if (isEmptyRun) {
			notes.push({
				title: 'Prediksi terbaru belum berisi nilai',
				detail: `Model berjalan ${formatDateTime(series?.generatedAt)} tanpa menghasilkan angka; prediksi berikutnya pukul 00.30 WIB.`
			});
		} else if (valuedPoints.length < points.length) {
			notes.push({
				title: 'Sebagian jam belum berisi prediksi',
				detail: `${points.length - valuedPoints.length} dari ${points.length} jam tampil "—" di tabel.`
			});
		}
		if (series?.accuracy && !series.accuracy.isPresentable) {
			notes.push({
				title: 'Akurasi model belum layak jadi acuan tunggal',
				detail: 'Gunakan bersama data aktual dan pertimbangan operator.'
			});
		}
		return notes;
	});

	function errorMessage(error: unknown): string {
		if (error instanceof Error && error.message.trim()) return error.message;
		return 'Data Forecasting belum dapat dimuat.';
	}

	const unit = $derived(displayUnit(series?.unit) ?? '');

	const firstPoint = $derived(valuedPoints[0]);
	const peakPoint = $derived(
		valuedPoints.reduce<(typeof valuedPoints)[number] | undefined>(
			(peak, point) => (!peak || point.value > peak.value ? point : peak),
			undefined
		)
	);
	const minimumPoint = $derived(
		valuedPoints.reduce<(typeof valuedPoints)[number] | undefined>(
			(minimum, point) => (!minimum || point.value < minimum.value ? point : minimum),
			undefined
		)
	);
	const average = $derived(
		valuedPoints.length > 0
			? valuedPoints.reduce((total, point) => total + point.value, 0) / valuedPoints.length
			: null
	);

	const chartData = $derived.by(() => {
		const merged: Record<string, ForecastChartDatum> = {};

		for (const point of actualQuery.data?.points ?? []) {
			merged[point.time] = { time: new Date(point.time), iso: point.time, actual: point.value };
		}

		for (const point of series?.points ?? []) {
			const current = (merged[point.time] ??= {
				time: new Date(point.time),
				iso: point.time
			});
			if (point.value !== null) current.forecast = point.value;
			if (point.valueP10 !== null && point.valueP90 !== null) {
				current.p10 = point.valueP10;
				current.p90 = point.valueP90;
			}
		}

		return Object.values(merged).sort((left, right) => left.time.getTime() - right.time.getTime());
	});

	/**
	 * Pita keyakinan P10–P90 digambar satu `Area` dengan `y0`/`y1`. Versi Recharts
	 * harus menumpuk dua area (`bandBase` transparan + `bandRange`) karena tidak
	 * mengenal area dengan dasar bergerak; di sini triknya tidak diperlukan.
	 */
	const bandData = $derived(
		chartData.filter(
			(datum): datum is ForecastChartDatum & { p10: number; p90: number } =>
				datum.p10 !== undefined && datum.p90 !== undefined
		)
	);

	const yDomain = $derived(
		chartValueDomain(
			chartData.flatMap((datum) =>
				[datum.actual, datum.forecast, datum.p10, datum.p90].filter(
					(value): value is number => typeof value === 'number'
				)
			),
			minimumAxisSpan(series?.unit)
		)
	);
	// Desimal label mengikuti jarak antar-tick: TMA 230,0–231,0 dulu berlabel
	// "230, 230, 230, 230, 231" karena nilai ≥ 100 selalu dibulatkan.
	const yAxis = $derived(valueAxisTicks(yDomain));

	const hasBand = $derived(bandData.length > 0);
	const parameterLabel = $derived(
		PARAMETER_OPTIONS.find((item) => item.value === parameter)?.label ?? ''
	);
</script>

<div class="flex flex-1 flex-col gap-6">
	<PageHeader title="Forecasting" description={`Prediksi otomatis terbaru untuk ${plantName}`}>
		{#snippet actions()}
			<!--
				Label polos, bukan kotak berbingkai: Forecasting tidak punya pemilih
				PLTA, dan kotak setinggi tombol (dulu dengan ikon kalender) terbaca
				bisa diklik.
			-->
			<span class="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-text-secondary">
				<IconBuilding class="size-4 shrink-0 text-text-muted" aria-hidden="true" />
				{plantName}
			</span>
		{/snippet}
	</PageHeader>

	<section
		class="flex flex-col gap-3 border-b border-border-subtle pb-4 sm:flex-row sm:items-center sm:gap-6"
	>
		<div class="flex items-center gap-2.5">
			<span class="field-label">Parameter</span>
			<SegmentedControl
				ariaLabel="Parameter forecasting"
				value={parameter}
				onChange={(next) => void setChoice('parameter', next)}
				options={PARAMETER_OPTIONS}
			/>
		</div>
		<span class="hidden h-5 w-px bg-border-subtle sm:block"></span>
		<div class="flex items-center gap-2.5">
			<span class="field-label">Horizon</span>
			<SegmentedControl
				ariaLabel="Horizon forecasting"
				value={horizon}
				onChange={(next) => void setChoice('horizon', String(next))}
				options={HORIZON_OPTIONS}
			/>
		</div>
	</section>

	{#if plantsQuery.isError}
		<section class="rounded-xl border border-border-subtle bg-surface-raised">
			<ErrorState
				title="Daftar PLTA belum bisa dimuat"
				description={getPLTAErrorMessage(plantsQuery.error)}
				isRetrying={plantsQuery.isFetching}
				onRetry={() => void plantsQuery.refetch()}
			/>
		</section>
	{:else if plantsQuery.isSuccess && !forecastingPlant}
		<EmptyState
			title="PLTA Soedirman tidak ditemukan"
			description="Forecasting hanya tersedia untuk PLTA PB Soedirman (Mrica), tetapi PLTA itu tidak ada di daftar PLTA server ini."
		/>
	{:else if plantsQuery.isPending || forecastQuery.isLoading}
		<!--
			Halaman ini berisi grafik dan tabel, jadi memakai skeleton seperti
			halaman sejenis — bukan teks "Memuat…". Bentuknya mengikuti isi aslinya
			supaya tata letak tidak melompat saat data tiba.
		-->
		<div role="status" aria-label="Memuat prediksi" class="flex flex-col gap-6">
			<div
				class="grid grid-cols-1 divide-y divide-border-subtle overflow-hidden rounded-xl border border-border-subtle bg-surface-raised sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4"
			>
				{#each [0, 1, 2, 3] as index (index)}
					<div class="p-4">
						<Skeleton class="h-2.5 w-24 rounded" />
						<Skeleton class="mt-2.5 h-6 w-28 rounded" />
						<Skeleton class="mt-2 h-2.5 w-32 rounded" />
					</div>
				{/each}
			</div>

			<section class="overflow-hidden rounded-xl border border-border-subtle bg-surface-raised">
				<div class="border-b border-surface-overlay px-5 py-4">
					<Skeleton class="h-4 w-32 rounded" />
					<Skeleton class="mt-2 h-2.5 w-64 max-w-full rounded" />
				</div>
				<div class="px-2 pt-5 pb-3 sm:px-5">
					<Skeleton class="h-[360px] w-full rounded-lg" />
				</div>
			</section>

			<div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
				<div class="flex flex-col gap-3">
					<Skeleton class="h-4 w-36 rounded" />
					{#each [0, 1, 2, 3] as index (index)}
						<Skeleton class="h-5 w-full rounded" />
					{/each}
				</div>
				<Skeleton class="h-[222px] rounded-xl" />
			</div>

			<span class="sr-only">Memuat prediksi...</span>
		</div>
	{:else if forecastQuery.isError}
		<section class="rounded-xl border border-border-subtle bg-surface-raised">
			<ErrorState
				title="Prediksi belum bisa dimuat"
				description={errorMessage(forecastQuery.error)}
				isRetrying={forecastQuery.isFetching}
				onRetry={() => void forecastQuery.refetch()}
			/>
		</section>
	{:else}
		{#if dataNotes.length === 1}
			<Banner tone="warning" title={dataNotes[0].title}>{dataNotes[0].detail}</Banner>
		{:else if dataNotes.length > 1}
			<Banner tone="warning" title={`${dataNotes.length} hal perlu diperhatikan`}>
				<ul class="flex list-disc flex-col gap-0.5 pl-4">
					{#each dataNotes as note (note.title)}
						<li><span class="font-medium">{note.title}.</span> {note.detail}</li>
					{/each}
				</ul>
			</Banner>
		{/if}

		<div
			class="grid grid-cols-1 divide-y divide-border-subtle overflow-hidden rounded-xl border border-border-subtle bg-surface-raised sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4"
		>
			{#each [{ label: 'Prediksi awal', value: firstPoint ? formatNumber(firstPoint.value, 2) : 'N/A', detail: firstPoint ? formatDateTime(firstPoint.time) : 'Belum ada data' }, { label: 'Prediksi maksimum', value: peakPoint ? formatNumber(peakPoint.value, 2) : 'N/A', detail: peakPoint ? formatDateTime(peakPoint.time) : 'Belum ada data' }, { label: 'Prediksi minimum', value: minimumPoint ? formatNumber(minimumPoint.value, 2) : 'N/A', detail: minimumPoint ? formatDateTime(minimumPoint.time) : 'Belum ada data' }, { label: 'Rata-rata', value: average === null ? 'N/A' : formatNumber(average, 2), detail: `${valuedPoints.length} titik · horizon ${horizon} jam` }] as item (item.label)}
				<div class="p-4">
					<p class="stat-label">{item.label}</p>
					<p class="metric-value mt-1.5 text-xl font-semibold">
						{item.value}{#if item.value !== 'N/A'}<span class="metric-unit ml-1">{unit}</span>{/if}
					</p>
					<p class="mt-1 text-xs text-text-muted">{item.detail}</p>
				</div>
			{/each}
		</div>

		<section class="overflow-hidden rounded-xl border border-border-subtle bg-surface-raised">
			<div
				class="flex flex-col justify-between gap-3 border-b border-surface-overlay px-5 py-4 sm:flex-row sm:items-start"
			>
				<div>
					<h2 class="section-title flex items-center gap-1.5">
						{series?.label ?? parameterLabel}
						<InfoTip
							label="Keterangan grafik prediksi"
							text="Aktual historis dan prediksi P50 dari model terbaru."
						/>
					</h2>
				</div>
				<div class="text-left text-xs text-text-muted sm:text-right">
					<p class="flex items-center gap-1.5 font-medium sm:justify-end">
						{formatForecastModelName(series?.modelName)}
						{#if series?.modelName && formatForecastModelName(series.modelName) !== series.modelName}
							<InfoTip label="Nama teknis model" text={series.modelName} />
						{/if}
					</p>
					<p class="mt-1 flex items-center gap-1.5 sm:justify-end">
						Dibuat {formatDateTime(series?.generatedAt)}
						{#if isStale}<Badge tone="amber">Usang</Badge>{/if}
					</p>
				</div>
			</div>

			<div class="px-2 pt-5 pb-3 sm:px-5">
				<div class="h-[360px] w-full">
					<Chart
						data={chartData}
						x="time"
						y="forecast"
						xScale={scaleTime()}
						{yDomain}
						padding={{ top: 12, right: 18, bottom: 28, left: 58 }}
						tooltipContext={{ mode: 'bisect-x' }}
					>
						<Svg>
							<Axis
								placement="left"
								rule={false}
								tickMarks={false}
								grid={{ class: 'stroke-chart-grid' }}
								ticks={yAxis.ticks}
								format={(value: number) => formatNumber(value, yAxis.fractionDigits)}
								classes={{ tickLabel: 'fill-chart-axis text-2xs' }}
							/>
							<Axis
								placement="bottom"
								rule={false}
								tickMarks={false}
								format={(value: Date) =>
									horizon === 24
										? formatTimeWIB(value.toISOString())
										: formatDayMonthWIB(value.toISOString())}
								classes={{ tickLabel: 'fill-chart-axis text-2xs' }}
							/>

							{#if hasBand}
								<Area
									data={bandData}
									y0={(datum: ForecastChartDatum) => datum.p10}
									y1={(datum: ForecastChartDatum) => datum.p90}
									fill="var(--color-brand-primary)"
									fillOpacity={0.22}
								/>
							{/if}

							<Spline
								y={(datum: ForecastChartDatum) => datum.actual}
								defined={(datum: ForecastChartDatum) => datum.actual !== undefined}
								class="stroke-chart-axis stroke-[2.25]"
							/>
							<Spline
								y={(datum: ForecastChartDatum) => datum.forecast}
								defined={(datum: ForecastChartDatum) => datum.forecast !== undefined}
								class="stroke-chart-series-1 stroke-[2.75]"
							/>

							<Highlight points lines />
						</Svg>

						<!--
							Varian bawaan layerchart berlatar putih 90% + blur dan mengandalkan token
							`--color-surface-*` miliknya sendiri yang tidak ada di project ini, jadi
							tooltip tampak tembus pandang dan teks terangnya tidak terbaca. Latar
							disetel sendiri dengan token permukaan gelap yang tidak tembus.
						-->
						<Tooltip.Root variant="none" classes={{ container: 'chart-tooltip' }}>
							{#snippet children({ data })}
								{@const datum = data as ForecastChartDatum}
								<div class="min-w-48">
									<p class="text-xs font-medium text-text-on-inverse">
										{formatDateTime(datum.iso)}
									</p>
									<div class="mt-2 space-y-1.5">
										{#each [{ label: 'Aktual', value: datum.actual }, { label: 'Prediksi P50', value: datum.forecast }, { label: 'P10', value: datum.p10 }, { label: 'P90', value: datum.p90 }].filter((item) => item.value !== undefined) as item (item.label)}
											<div class="flex items-center justify-between gap-5 text-xs">
												<span class="text-text-on-inverse-muted">{item.label}</span>
												<span class="font-mono font-medium text-text-on-inverse tabular-nums">
													{formatNumber(item.value ?? 0, 2)}
													{unit}
												</span>
											</div>
										{/each}
									</div>
								</div>
							{/snippet}
						</Tooltip.Root>
					</Chart>
				</div>

				<div
					class="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-surface-overlay px-2 pt-3 text-xs text-text-muted"
				>
					<span class="inline-flex items-center gap-1.5">
						<span class="h-0.5 w-4 bg-chart-axis"></span>Aktual
					</span>
					<span class="inline-flex items-center gap-1.5">
						<span class="h-0.5 w-4 bg-chart-series-1"></span>Prediksi P50
					</span>
					{#if hasBand}
						<span class="inline-flex items-center gap-1.5">
							<span class="size-3 bg-brand-primary/25"></span>Rentang P10–P90
						</span>
					{/if}
				</div>
			</div>
		</section>

		<div class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
			<section>
				<h2 class="card-title">Kelayakan Prediksi</h2>
				<div class="mt-2.5 divide-y divide-surface-overlay border-t border-border-subtle text-sm">
					<div class="flex items-center justify-between gap-4 py-2.5">
						<span class="text-sm text-text-secondary">Status</span>
						<span class="flex items-center gap-2">
							{#if series?.accuracy}
								<span class="text-xs text-text-muted">
									{series.accuracy.windowDays} hari terakhir
								</span>
							{/if}
							<Badge tone={feasibility.tone}>{feasibility.label}</Badge>
						</span>
					</div>
					{#if isBaselineSeries}
						<p class="py-2.5 text-xs text-status-warning-strong">
							Prediksi yang tampil memakai cadangan tanpa model (pola musiman), bukan model
							terlatih.
						</p>
					{/if}
					<div class="flex items-center justify-between gap-4 py-2.5">
						<span class="flex items-center gap-1.5 text-sm text-text-secondary">
							Skill score
							<InfoTip
								label="Keterangan skill score"
								text="Seberapa jauh model lebih baik dari tebakan “sama dengan kemarin”. Positif = lebih baik, 0 = sama saja, negatif = lebih buruk. Status Layak/Belum layak dinilai server."
							/>
						</span>
						<span class="metric-value text-sm">
							{series?.accuracy?.skill === null || series?.accuracy?.skill === undefined
								? 'N/A'
								: formatNumber(series.accuracy.skill, 2)}
						</span>
					</div>
					<div class="flex items-center justify-between gap-4 py-2.5">
						<span class="text-sm text-text-secondary">Sampel</span>
						<span class="metric-value text-sm">{series?.accuracy?.sampleCount ?? 0} titik</span>
					</div>
					<div class="flex items-center justify-between gap-4 py-2.5">
						<span class="text-sm text-text-secondary">Jendela data</span>
						<span class="metric-value text-sm">{series?.accuracy?.windowDays ?? 0} hari</span>
					</div>
				</div>
			</section>

			<section class="overflow-hidden rounded-xl border border-border-subtle bg-surface-raised">
				<div class="overflow-x-auto">
					<table class="w-full min-w-[360px] border-collapse text-left">
						<thead class="bg-surface-overlay">
							<tr>
								<th class="table-head-cell px-3.5 py-2">Waktu</th>
								<th class="table-head-cell px-3.5 py-2">P50</th>
								{#if hasQuantiles}
									<th class="table-head-cell px-3.5 py-2">P10</th>
									<th class="table-head-cell px-3.5 py-2">P90</th>
								{/if}
							</tr>
						</thead>
						<tbody class="divide-y divide-surface-overlay">
							{#each visiblePoints as point (point.time)}
								<tr class="font-mono text-xs text-text-secondary hover:bg-surface-base/70">
									<td class="px-3.5 py-2">{formatDateTime(point.time)}</td>
									<td class="px-3.5 py-2 font-medium text-text-primary">
										{point.value === null ? '—' : formatNumber(point.value, 2)}
									</td>
									{#if hasQuantiles}
										<td class="px-3.5 py-2 text-text-muted">
											{point.valueP10 === null ? '—' : formatNumber(point.valueP10, 2)}
										</td>
										<td class="px-3.5 py-2 text-text-muted">
											{point.valueP90 === null ? '—' : formatNumber(point.valueP90, 2)}
										</td>
									{/if}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				{#if points.length > POINT_PREVIEW_COUNT}
					<button
						type="button"
						onclick={() => (isPointTableExpanded = !isPointTableExpanded)}
						aria-expanded={isPointTableExpanded}
						class="flex w-full cursor-pointer items-center gap-1 border-t border-surface-overlay px-3.5 py-2.5 text-left text-xs font-medium text-brand-primary-strong transition-colors hover:text-brand-primary-pressed"
					>
						{#if isPointTableExpanded}
							<IconCaretUp class="size-3.5" aria-hidden="true" />
							Ringkas
						{:else}
							<IconCaretDown class="size-3.5" aria-hidden="true" />
							Lihat semua ({points.length})
						{/if}
					</button>
				{/if}
			</section>
		</div>

		<ForecastAccuracyPanel {pltaId} {parameter} {horizon} {unit} />
	{/if}
</div>
