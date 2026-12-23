<script lang="ts">
	import EmptyState from '$components/ui/EmptyState.svelte';
	import { scaleTime } from 'd3-scale';
	import IconArrowDown from '~icons/ph/arrow-down-right';
	import IconArrowUp from '~icons/ph/arrow-up-right';
	import IconMinus from '~icons/ph/minus';
	import { Axis, Bars, Chart, Highlight, Rule, Spline, Svg, Tooltip } from 'layerchart';

	import { formatDayMonthTimeWIB } from '$shared/lib/date';
	import {
		barTimeDomain,
		barTimeInterval,
		timeAxisFormatter,
		valueAxisTicks
	} from '$shared/utils/chart';
	import { formatNumber } from '$shared/utils/number';
	import { displayUnit } from '$shared/utils/unit';
	import {
		axisMapping,
		tooltipSeriesName,
		valueAt,
		type TrendChartDatum,
		type TrendChartView,
		type TrendReference,
		type TrendSeriesView
	} from './plant-trend';

	interface Props {
		chart: TrendChartView;
		/** Batas TMA dari panel harian; yang dekat digambar, semuanya tertulis di keterangan. */
		references?: TrendReference[];
	}

	/**
	 * Satu grafik dari daftar tren PLTA: item segrup dalam satu sumbu waktu.
	 * Legenda di bawahnya sekaligus tabel statistik per deret — dengan beberapa
	 * garis, kartu statistik tunggal seperti di grafik satu parameter tidak lagi
	 * berarti.
	 */
	let { chart, references = [] }: Props = $props();

	const barInterval = $derived(
		chart.isBarChart ? barTimeInterval(chart.data.map((datum) => datum.time)) : null
	);
	const barDomain = $derived(
		barInterval
			? barTimeDomain(
					chart.data.map((datum) => datum.time),
					barInterval
				)
			: null
	);

	const chartReferences = $derived(references.filter((reference) => reference.isOnChart));

	/**
	 * Deret yang angkanya ditonjolkan di kepala kartu: yang terukur lebih dulu,
	 * karena garis rencana (bertangga) tidak punya "nilai terkini" yang berarti.
	 * Dulu nilai terkini hanya ada di baris kecil tabel di bawah grafik.
	 */
	const headline = $derived(
		chart.series.find((view) => view.stats && !view.isStep) ??
			chart.series.find((view) => view.stats)
	);
	const headlineChange = $derived(
		headline?.stats && headline.points.length > 0
			? headline.stats.latest.value - headline.points[0].value
			: null
	);
	/** Satu deret: statistik jadi strip ringkas; tabel deret hanya untuk beberapa garis. */
	const isSingleSeries = $derived(chart.series.length === 1);

	function describeDistance(reference: TrendReference): string {
		const distance = reference.distanceFromLatest;
		if (distance === null) return '';
		if (Math.abs(distance) < 0.005) return 'setara nilai terkini';
		const amount = `${formatNumber(Math.abs(distance), 2)}${unitLabel(reference.unit)}`;
		return `${amount} ${distance > 0 ? 'di atas' : 'di bawah'} nilai terkini`;
	}

	const mapping = $derived(
		chart.rightDomain ? axisMapping(chart.leftDomain, chart.rightDomain) : null
	);
	const leftAxis = $derived(valueAxisTicks(chart.leftDomain));
	const rightAxis = $derived(chart.rightDomain ? valueAxisTicks(chart.rightDomain) : null);
	const rightTicksInLeftSpace = $derived(
		rightAxis && mapping ? rightAxis.ticks.map((tick) => mapping.toLeft(tick)) : []
	);
	const formatTimeTick = $derived(
		timeAxisFormatter(
			chart.data.length > 1
				? chart.data[chart.data.length - 1].time.getTime() - chart.data[0].time.getTime()
				: 0
		)
	);

	function plotted(view: TrendSeriesView, value: number | undefined): number | undefined {
		if (value === undefined) return undefined;
		return view.axis === 'right' && mapping ? mapping.toLeft(value) : value;
	}

	function unitLabel(unit: string | null): string {
		return unit ? ` ${displayUnit(unit)}` : '';
	}
</script>

<section aria-label={chart.title}>
	<div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
		<h2 class="section-title">
			{chart.title}
			{#if chart.rightUnit}
				<span class="font-normal text-text-muted"
					>kiri {displayUnit(chart.leftUnit) ?? '—'}, kanan {displayUnit(chart.rightUnit)}</span
				>
			{:else if chart.leftUnit}
				<span class="font-normal text-text-muted">{displayUnit(chart.leftUnit)}</span>
			{/if}
		</h2>

		{#if headline?.stats}
			<div class="text-left sm:text-right">
				<p class="stat-label">
					Nilai terkini{#if !isSingleSeries}&nbsp;· {headline.name}{/if}
				</p>
				<p class="metric-value mt-0.5 text-2xl font-semibold tracking-tight">
					{formatNumber(headline.stats.latest.value, 2)}<span class="metric-unit ml-1.5 text-xs"
						>{displayUnit(headline.unit) ?? ''}</span
					>
				</p>
				<p
					class="mt-0.5 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-xs text-text-muted sm:justify-end"
				>
					{#if headlineChange !== null}
						<span class="inline-flex items-center gap-0.5 font-medium text-text-secondary">
							{#if headlineChange > 0}
								<IconArrowUp class="size-3.5" aria-hidden="true" />
							{:else if headlineChange < 0}
								<IconArrowDown class="size-3.5" aria-hidden="true" />
							{:else}
								<IconMinus class="size-3.5" aria-hidden="true" />
							{/if}
							{headlineChange > 0 ? '+' : ''}{formatNumber(headlineChange, 2)}
						</span>
						<span class="whitespace-nowrap"
							>sejak {formatDayMonthTimeWIB(headline.points[0].time)} ·</span
						>
					{/if}
					<span class="whitespace-nowrap"
						>pembacaan {formatDayMonthTimeWIB(headline.stats.latest.time)} WIB</span
					>
				</p>
			</div>
		{/if}
	</div>

	{#if !chart.hasData}
		<EmptyState
			class="mt-4 min-h-[220px]"
			title="Belum ada data pada periode ini"
			description="Coba periode yang lebih panjang atau grafik lain."
		/>
	{:else}
		<div class="frame mt-4 p-5">
			{#if !isSingleSeries}
				<!-- Keterangan di atas grafik: dibaca sebelum garisnya; angkanya di tabel bawah. -->
				<ul class="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-compact text-text-secondary">
					{#each chart.series as view (view.id)}
						<li class="flex items-center gap-1.5">
							<span
								class={`h-0.5 w-4 shrink-0 rounded-full ${view.isStep ? 'opacity-70' : ''}`}
								style:background-color={view.color}
							></span>
							{view.name}
							{#if view.axis === 'right'}<span class="text-text-muted">(kanan)</span>{/if}
						</li>
					{/each}
				</ul>
			{/if}
			<div role="img" aria-label={`Grafik ${chart.title} dengan tooltip nilai per waktu`}>
				<div class="h-[280px] w-full">
					<Chart
						data={chart.data}
						x="time"
						xScale={scaleTime()}
						xInterval={barInterval}
						xDomain={barDomain ?? undefined}
						yDomain={chart.leftDomain}
						padding={{ top: 14, right: chart.rightDomain ? 58 : 18, bottom: 28, left: 58 }}
						tooltipContext={{ mode: 'bisect-x' }}
					>
						<Svg>
							<Axis
								placement="left"
								rule={false}
								tickMarks={false}
								grid={{ class: 'stroke-chart-grid' }}
								ticks={leftAxis.ticks}
								format={(value: number) => formatNumber(value, leftAxis.fractionDigits)}
								classes={{ tickLabel: 'fill-chart-axis text-2xs' }}
							/>
							{#if rightAxis && mapping}
								<Axis
									placement="right"
									rule={false}
									tickMarks={false}
									ticks={rightTicksInLeftSpace}
									format={(value: number) =>
										formatNumber(mapping.toRight(value), rightAxis.fractionDigits)}
									classes={{ tickLabel: 'fill-chart-axis text-2xs' }}
								/>
							{/if}
							<Axis
								placement="bottom"
								rule={false}
								tickMarks={false}
								format={formatTimeTick}
								ticks={6}
								classes={{ tickLabel: 'fill-chart-axis text-2xs' }}
							/>

							{#each chart.series as view (view.id)}
								{#if chart.isBarChart}
									<Bars
										data={chart.data.filter((datum) => datum.values[view.id] !== undefined)}
										y={(datum: TrendChartDatum) => datum.values[view.id]}
										fill={view.color}
										fillOpacity={0.82}
										radius={3}
									/>
								{:else}
									<Spline
										y={(datum: TrendChartDatum) => plotted(view, datum.values[view.id])}
										defined={(datum: TrendChartDatum) => datum.values[view.id] !== undefined}
										stroke={view.color}
										class="stroke-[2.5]"
									/>
								{/if}
							{/each}

							<!-- Namanya di keterangan bawah grafik; atas = Limpas, bawah = MOL. -->
							{#each chartReferences as reference (reference.key)}
								<Rule
									y={reference.value}
									class="stroke-status-warning-strong stroke-[1.25] [stroke-dasharray:6_4]"
								/>
							{/each}

							<Highlight lines points />
						</Svg>

						<Tooltip.Root variant="none" classes={{ container: 'chart-tooltip' }}>
							{#snippet children({ data })}
								{@const datum = data as TrendChartDatum}
								<div class="min-w-48">
									<p class="text-xs font-medium text-text-on-inverse">
										{formatDayMonthTimeWIB(datum.iso)}
									</p>
									<dl class="mt-2 flex flex-col gap-1">
										{#each chart.series as view (view.id)}
											{@const value = valueAt(view, datum.time.getTime())}
											<div class="flex items-baseline justify-between gap-4 text-xs">
												<dt class="flex items-center gap-1.5 text-text-on-inverse-muted">
													<span
														class="size-2 shrink-0 rounded-full"
														style:background-color={view.color}
													></span>
													{tooltipSeriesName(view, datum.time.getTime())}
												</dt>
												<dd class="font-mono text-sm text-text-on-inverse tabular-nums">
													{value === undefined ? '–' : formatNumber(value, 2)}<span
														class="text-xs text-text-on-inverse-muted">{unitLabel(view.unit)}</span
													>
												</dd>
											</div>
										{/each}
									</dl>
								</div>
							{/snippet}
						</Tooltip.Root>
					</Chart>
				</div>
			</div>
		</div>
	{/if}

	{#if isSingleSeries && headline?.stats}
		{@const stats = headline.stats}
		<dl class="panel mt-4 grid grid-cols-3 gap-4 px-6 py-4">
			{#each [{ label: 'Rata-rata', value: stats.average }, { label: 'Minimum', value: stats.minimum }, { label: 'Maksimum', value: stats.maximum }] as statistic (statistic.label)}
				<div>
					<dt class="stat-label">{statistic.label}</dt>
					<dd class="metric-value mt-1 text-base">
						{formatNumber(statistic.value, 2)}<span class="metric-unit ml-1"
							>{displayUnit(headline.unit) ?? ''}</span
						>
					</dd>
				</div>
			{/each}
		</dl>
	{:else if chart.series.length > 0}
		<div class="frame mt-4">
			<div class="overflow-x-auto">
				<table class="list-table min-w-[520px]">
					<thead>
						<tr>
							<th>Deret</th>
							<th class="text-right">Terkini</th>
							<th class="text-right">Rata-rata</th>
							<th class="text-right">Min</th>
							<th class="text-right">Maks</th>
						</tr>
					</thead>
					<tbody>
						{#each chart.series as view (view.id)}
							<tr>
								<th scope="row">
									<span class="flex items-center gap-2 text-text-primary">
										<span
											class={`h-0.5 w-4 shrink-0 rounded-full ${view.isStep ? 'opacity-70' : ''}`}
											style:background-color={view.color}
										></span>
										{view.name}
										{#if view.axis === 'right'}<span class="text-text-muted">(kanan)</span>{/if}
										{#if view.isStep}<span class="text-text-muted">· rencana harian</span>{/if}
									</span>
								</th>
								{#if view.stats}
									<td
										class="metric-value text-right"
										title={formatDayMonthTimeWIB(view.stats.latest.time)}
									>
										{formatNumber(view.stats.latest.value, 2)}{unitLabel(view.unit)}
									</td>
									<td class="text-right font-mono tabular-nums">
										{formatNumber(view.stats.average, 2)}
									</td>
									<td class="text-right font-mono tabular-nums">
										{formatNumber(view.stats.minimum, 2)}
									</td>
									<td class="text-right font-mono tabular-nums">
										{formatNumber(view.stats.maximum, 2)}
									</td>
								{:else}
									<td colspan="4" class="text-right text-text-muted">Belum ada data</td>
								{/if}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{/if}

	{#if references.length > 0}
		<!--
			Batas tertulis dengan jaraknya ke nilai terkini, termasuk yang terlalu
			jauh untuk digambar tanpa meratakan garis datanya.
		-->
		<ul class="mt-4 flex flex-col gap-1.5">
			{#each references as reference (reference.key)}
				<li class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-compact">
					<span
						aria-hidden="true"
						class="w-4 shrink-0 border-t-[1.5px] border-dashed border-status-warning-strong"
					></span>
					<span class="text-text-secondary">{reference.label}</span>
					<span class="metric-value text-text-primary">
						{formatNumber(reference.value, 2)}{unitLabel(reference.unit)}
					</span>
					{#if reference.distanceFromLatest !== null}
						<span class="text-text-muted">· {describeDistance(reference)}</span>
					{/if}
					{#if !reference.isOnChart}
						<span class="text-text-muted">· di luar rentang grafik</span>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}

	{#if chart.series.some((view) => view.isTruncated)}
		<p class="mt-3 text-xs text-status-warning-strong">
			Sebagian deret dipotong pada batas 5.000 titik — perkecil rentang untuk melihat semuanya.
		</p>
	{/if}
</section>
