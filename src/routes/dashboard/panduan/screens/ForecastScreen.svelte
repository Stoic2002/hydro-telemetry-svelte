<script lang="ts">
	import SegmentedControl from '$components/controls/SegmentedControl.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';

	const noop = () => {};
	const ACTUAL = 'M0 96 C40 90 70 70 110 74 S190 104 240 92 S280 70 300 66';
	const FORECAST = 'M300 66 C330 56 360 44 400 50 S480 84 520 76 S580 52 600 56';
	const BAND =
		'M300 66 C330 48 360 28 400 32 S480 58 520 48 S580 22 600 24 L600 92 C580 88 560 102 520 106 S430 74 400 70 S330 66 300 66Z';
</script>

<GuideWindow title="Forecasting">
	<div class="mt-3 flex items-center gap-9">
		<GuideTarget step={1} class="flex items-center gap-2.5">
			<span class="field-label">Parameter</span>
			<SegmentedControl
				ariaLabel="Parameter forecasting"
				value="inflow"
				onChange={noop}
				options={[
					{ value: 'inflow', label: 'Inflow' },
					{ value: 'water_level', label: 'TMA Waduk' }
				]}
			/>
		</GuideTarget>
		<GuideTarget step={2} class="flex items-center gap-2.5">
			<span class="field-label">Horizon</span>
			<SegmentedControl
				ariaLabel="Horizon forecasting"
				value="24"
				onChange={noop}
				options={[
					{ value: '24', label: '24 Jam' },
					{ value: '168', label: '7 Hari' }
				]}
			/>
		</GuideTarget>
	</div>

	<GuideTarget step={3} class="mt-9">
		<div class="rounded-xl border border-border-subtle bg-surface-raised px-5 py-4">
			<div class="flex items-center gap-5 text-compact text-text-secondary">
				<span class="flex items-center gap-1.5">
					<span class="h-0.5 w-4 rounded-full bg-chart-axis"></span>Aktual
				</span>
				<span class="flex items-center gap-1.5">
					<span class="h-0.5 w-4 rounded-full bg-chart-series-1"></span>Prediksi P50
				</span>
				<span class="flex items-center gap-1.5">
					<span class="size-3 rounded-sm bg-brand-primary/25"></span>Rentang P10–P90
				</span>
				<span class="ml-auto text-text-muted">Satuan m³/s</span>
			</div>
			<svg viewBox="0 0 600 150" class="mt-3 block w-full" fill="none" aria-hidden="true">
				{#each [20, 60, 100, 140] as y (y)}
					<path d={`M0 ${y}H600`} class="stroke-border-subtle" />
				{/each}
				<path d={BAND} class="fill-brand-primary/25" />
				<path d={ACTUAL} class="stroke-chart-axis" stroke-width="2.5" />
				<path d={FORECAST} class="stroke-chart-series-1" stroke-width="2.5" />
			</svg>
		</div>
	</GuideTarget>
</GuideWindow>
