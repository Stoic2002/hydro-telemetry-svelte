<script lang="ts">
	import { scaleTime } from 'd3-scale';
	import {
		Area,
		Axis,
		Bars,
		Chart,
		Highlight,
		LinearGradient,
		Rule,
		Svg,
		Tooltip
	} from 'layerchart';
	import IconArrowDown from '~icons/ph/arrow-down-right-light';
	import IconArrowUp from '~icons/ph/arrow-up-right-light';
	import IconMinus from '~icons/ph/minus-light';

	import EmptyState from '$components/ui/EmptyState.svelte';
	import Banner from '$components/ui/Banner.svelte';
	import ErrorState from '$components/ui/ErrorState.svelte';
	import { describeResolution, describeSeriesSource, type TrendSeries } from '$features/trends';
	import { formatDayMonthTimeWIB } from '$shared/lib/date';
	import {
		barTimeDomain,
		barTimeInterval,
		chartValueDomain,
		minimumAxisSpan,
		timeAxisFormatter,
		valueAxisTicks
	} from '$shared/utils/chart';
	import { formatNumber } from '$shared/utils/number';
	import { toChartData, type TrendChartDatum } from './trend-data';

	interface Props {
		title: string;
		subtitle: string;
		unit: string;
		color: string;
		chartType?: 'line' | 'bar';
		series?: TrendSeries;
		isLoading: boolean;
		isError: boolean;
		onRetry: () => void;
	}

	let {
		title,
		subtitle,
		unit,
		color,
		chartType = 'line',
		series,
		isLoading,
		isError,
		onRetry
	}: Props = $props();

	const points = $derived(series?.points ?? []);
	const chartData = $derived(toChartData(points));
	const barInterval = $derived(
		chartType === 'bar' ? barTimeInterval(chartData.map((datum) => datum.time)) : null
	);
	const barDomain = $derived(
		barInterval
			? barTimeDomain(
					chartData.map((datum) => datum.time),
					barInterval
				)
			: null
	);

	const values = $derived(points.map((point) => point.value));
	const latest = $derived(points.at(-1));
	const first = $derived(points.at(0));

	const averageValue = $derived(
		values.length > 0 ? values.reduce((total, value) => total + value, 0) / values.length : 0
	);
	const minimumValue = $derived(values.length > 0 ? Math.min(...values) : 0);
	const maximumValue = $derived(values.length > 0 ? Math.max(...values) : 0);
	const changeValue = $derived(latest && first ? latest.value - first.value : 0);
	const yDomain = $derived(chartValueDomain(values, minimumAxisSpan(unit)));

	const yAxis = $derived(valueAxisTicks(yDomain));
	const formatTimeTick = $derived(
		timeAxisFormatter(
			chartData.length > 1
				? chartData[chartData.length - 1].time.getTime() - chartData[0].time.getTime()
				: 0
		)
	);

	// Netral, bukan hijau/oranye: naik atau turun tidak dengan sendirinya baik
	// atau buruk — TMA yang naik mendekati batas limpas justru perlu perhatian.
	const changeClass = $derived(changeValue === 0 ? 'text-text-muted' : 'text-text-strong');
</script>

<section aria-label={title}>
	<div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
		<h2 class="section-title">
			{title}
			<span class="font-normal text-text-muted">{subtitle}</span>
		</h2>

		<div class="text-left sm:text-right">
			<p class="stat-label">Nilai terkini</p>
			<p class="metric-value mt-0.5 text-2xl font-semibold tracking-tight">
				{latest ? formatNumber(latest.value, 2) : 'N/A'}<span class="metric-unit ml-1.5 text-xs"
					>{unit}</span
				>
			</p>
			<p class="mt-0.5 text-xs text-text-muted">
				{latest ? formatDayMonthTimeWIB(latest.time) : 'Belum ada data'}
			</p>
		</div>
	</div>

	{#if (series?.discardedPoints ?? 0) > 0}
		<Banner tone="warning" title="Sebagian pembacaan tidak wajar" class="mt-4">
			{series?.discardedPoints} pembacaan bernilai jauh di luar batas wajar dan tidak ikut digambar. Statistik
			di bawah dihitung tanpa pembacaan tersebut.
		</Banner>
	{/if}

	{#if isLoading}
		<!-- Grafik termasuk konten berat, jadi tetap memakai skeleton. -->
		<div role="status" aria-label="Memuat grafik tren" class="mt-4 flex flex-col gap-4">
			<div class="skeleton-shimmer h-[372px] rounded-lg"></div>
			<div class="skeleton-shimmer h-[76px] rounded-xl"></div>
			<span class="sr-only">Memuat grafik tren...</span>
		</div>
	{:else if isError}
		<ErrorState
			title="Data tren belum bisa dimuat"
			description="Sambungan ke server terputus sebentar."
			{onRetry}
			class="mt-4"
		/>
	{:else if points.length === 0}
		<EmptyState
			class="mt-4 min-h-[220px]"
			title="Belum ada titik data pada periode ini"
			description="Coba periode yang lebih panjang atau parameter lain."
		/>
	{:else}
		<div
			class="frame mt-4 p-5"
			role="img"
			aria-label={`Grafik ${title} dengan tooltip nilai per waktu`}
		>
			<div class="h-[330px] w-full">
				<Chart
					data={chartData}
					x="time"
					y="value"
					xScale={scaleTime()}
					xInterval={barInterval}
					xDomain={barDomain ?? undefined}
					{yDomain}
					padding={{ top: 18, right: 18, bottom: 30, left: 54 }}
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
							format={formatTimeTick}
							ticks={6}
							classes={{ tickLabel: 'fill-chart-axis text-2xs' }}
						/>

						{#if chartType === 'bar'}
							<Bars data={chartData} fill={color} fillOpacity={0.82} radius={4} />
						{:else}
							<!--
									Gradien isian dibuat lewat `LinearGradient`, bukan `<defs>` manual
									dengan id yang harus unik per kartu seperti di versi React.
								-->
							<LinearGradient
								stops={[
									[0, `${color}`],
									[1, 'transparent']
								]}
								vertical
							>
								{#snippet children({ gradient })}
									<Area
										fill={gradient}
										fillOpacity={0.3}
										line={{ class: 'stroke-[3]', stroke: color }}
									/>
								{/snippet}
							</LinearGradient>
						{/if}

						<!-- Garis rata-rata periode, sebagai acuan baca cepat. -->
						<Rule y={averageValue} class="stroke-chart-reference [stroke-dasharray:5_5]" />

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
							{@const datum = data as TrendChartDatum}
							<div class="min-w-44">
								<div class="flex items-center gap-2 text-xs font-medium text-text-on-inverse">
									<span class="size-2 rounded-full" style={`background-color: ${color}`}></span>
									{formatDayMonthTimeWIB(datum.iso)}
								</div>
								<p class="mt-2 font-mono text-lg font-semibold text-text-on-inverse tabular-nums">
									{formatNumber(datum.value, 2)}
									<span class="ml-1.5 text-xs font-medium text-text-on-inverse-muted">
										{unit}
									</span>
								</p>
							</div>
						{/snippet}
					</Tooltip.Root>
				</Chart>
			</div>
		</div>

		<dl class="panel mt-4 grid grid-cols-2 gap-4 px-6 py-4 lg:grid-cols-4">
			{#each [{ label: 'Rata-rata', value: averageValue }, { label: 'Minimum', value: minimumValue }, { label: 'Maksimum', value: maximumValue }] as statistic (statistic.label)}
				<div>
					<dt class="stat-label">{statistic.label}</dt>
					<dd class="metric-value mt-1 text-base">
						{formatNumber(statistic.value, 2)}<span class="metric-unit ml-1">{unit}</span>
					</dd>
				</div>
			{/each}

			<div>
				<dt class="stat-label">Perubahan periode</dt>
				<dd class={`mt-1 flex items-center gap-1 font-mono text-base font-medium ${changeClass}`}>
					{#if changeValue > 0}
						<IconArrowUp class="size-4.5" aria-hidden="true" />
					{:else if changeValue < 0}
						<IconArrowDown class="size-4.5" aria-hidden="true" />
					{:else}
						<IconMinus class="size-4.5" aria-hidden="true" />
					{/if}
					{changeValue > 0 ? '+' : ''}{formatNumber(changeValue, 2)}
					<span class="metric-unit">{unit}</span>
				</dd>
			</div>
		</dl>

		<div
			class="mt-3 flex flex-col justify-between gap-1 text-xs text-text-muted sm:flex-row sm:items-center"
		>
			<span>Arahkan kursor ke grafik untuk melihat detail nilai.</span>
			<span>
				<!-- Spasi di dalam ekspresi: Svelte membuang spasi di awal blok `{#if}`. -->
				{chartData.length.toLocaleString('id-ID')} titik · {describeResolution(
					series?.resolution
				)}{series ? ` · ${describeSeriesSource(series)}` : ''}
			</span>
		</div>
	{/if}
</section>
