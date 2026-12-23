<script lang="ts">
	import IconPlant from '~icons/tele/plant';
	import SegmentedControl from '$components/controls/SegmentedControl.svelte';
	import Select from '$components/controls/Select.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';
	import { useGuideStep } from './guide-step';

	const step = useGuideStep();
	const noop = () => {};

	const LINE =
		'M0 92 C40 84 62 60 104 64 S176 104 220 96 S300 40 350 46 S430 78 470 70 S560 28 600 34';
</script>

<GuideWindow title="Tren & Grafik">
	{#snippet actions()}
		<GuideTarget step={1} class="w-44">
			<Select
				ariaLabel="Pilih PLTA"
				value="grg"
				options={[{ value: 'grg', label: 'Garung · GRG' }]}
			>
				{#snippet leadingIcon()}<IconPlant />{/snippet}
			</Select>
		</GuideTarget>
	{/snippet}

	<div class="mt-3 flex items-center gap-9">
		<GuideTarget step={2} class="w-56">
			<Select
				ariaLabel="Grafik tren"
				controlSize="sm"
				value="tma"
				options={[{ value: 'tma', label: 'TMA Waduk' }]}
			/>
		</GuideTarget>
		<GuideTarget step={3}>
			<SegmentedControl
				ariaLabel="Periode tren"
				value="24-jam"
				onChange={noop}
				options={[
					{ value: '24-jam', label: '24 jam' },
					{ value: '7-hari', label: '7 hari' },
					{ value: '30-hari', label: '30 hari' }
				]}
			/>
		</GuideTarget>
	</div>

	<GuideTarget step={4} class="mt-9">
		<div class="relative rounded-xl border border-border-subtle bg-surface-raised px-5 py-4">
			<p class="card-title">TMA Waduk <span class="metric-unit">mdpl</span></p>
			<svg viewBox="0 0 600 150" class="mt-3 block w-full" fill="none" aria-hidden="true">
				{#each [20, 60, 100, 140] as y (y)}
					<path d={`M0 ${y}H600`} class="stroke-border-subtle" />
				{/each}
				<path d={LINE} class="stroke-brand-primary-strong" stroke-width="2.5" />
				{#if step() === 4}
					<path d="M350 10V140" class="stroke-border-strong" stroke-dasharray="4 4" />
					<circle
						cx="350"
						cy="46"
						r="5"
						class="fill-brand-primary-strong stroke-surface-raised"
						stroke-width="2"
					/>
				{/if}
			</svg>
			{#if step() === 4}
				<div
					class="absolute top-[88px] left-[61%] rounded-lg bg-surface-inverse px-3 py-2 text-xs text-surface-raised"
				>
					<p>23 Des, 14.00 WIB</p>
					<p class="mt-0.5 font-mono font-medium">1.312,40 mdpl</p>
				</div>
			{/if}
		</div>
	</GuideTarget>
</GuideWindow>
