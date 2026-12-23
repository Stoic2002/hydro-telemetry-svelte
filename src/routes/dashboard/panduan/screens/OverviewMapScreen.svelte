<script lang="ts">
	import IconCloudRain from '~icons/ph/cloud-rain-light';
	import CentralJavaMap from './CentralJavaMap.svelte';
	import ComparisonRow from './ComparisonRow.svelte';
	import GuideTable from './GuideTable.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';
	import { MAP_PLANTS } from './central-java-map';
	import { useGuideStep } from './guide-step';

	/** `open`: dari titik PLTA ke datanya. `clouds`: lapisan awan hujan. */
	let { task }: { task: 'open' | 'clouds' } = $props();

	const step = useGuideStep();
	const plant = MAP_PLANTS.find((item) => item.name === 'Garung') ?? MAP_PLANTS[0];
</script>

{#if task === 'open' && step() === 2}
	<GuideWindow title="Garung" hasPlantSwitcher>
		<GuideTarget step={2} class="mt-2">
			<p class="section-title mb-3">Ringkasan Desember 2026</p>
			<GuideTable
				grid="1.5fr 1fr 1fr 1fr"
				columns={['Parameter', 'Target', 'Prediksi', 'Realisasi']}
			>
				<ComparisonRow
					label="Kondisi hidrologi"
					values={['Normal', 'Normal', 'Normal']}
					kind="condition"
				/>
				<ComparisonRow label="Inflow" unit="m³/s" values={['5,10', '5,25', '4,85']} />
				<ComparisonRow label="Energi" unit="GWh" values={['6,20', '6,40', '6,35']} />
			</GuideTable>
		</GuideTarget>
	</GuideWindow>
{:else}
	<GuideWindow title="Overview">
		<div class="flex items-start gap-5">
			<div class="relative min-w-0 flex-1">
				<CentralJavaMap hasClouds={task === 'clouds'} />
				{#if task === 'open'}
					<div
						class="absolute -translate-x-1/2 -translate-y-1/2"
						style:left={`${(plant.x / 600) * 100}%`}
						style:top={`${(plant.y / 330) * 100}%`}
					>
						<GuideTarget step={1}><span class="block size-4"></span></GuideTarget>
					</div>
				{/if}
			</div>
			{#if task === 'clouds'}
				<div class="panel w-[232px] shrink-0 p-4">
					<div class="flex items-center justify-between">
						<span class="flex items-center gap-1.5 text-sm font-semibold text-text-primary">
							<IconCloudRain class="size-4 text-text-muted" />
							Awan Hujan
						</span>
						<GuideTarget step={1}>
							<span class="relative block h-[18px] w-8 rounded-full bg-brand-primary-strong">
								<span
									class="absolute top-0.5 left-0.5 size-3.5 translate-x-[14px] rounded-full bg-surface-raised"
								></span>
							</span>
						</GuideTarget>
					</div>
					<div class="mt-5 border-t border-border-subtle pt-5">
						<GuideTarget step={2}>
							<p class="flex justify-between text-xs font-medium text-text-secondary">
								Citra terakhir
								<span class="font-mono text-text-primary">13:20 WIB</span>
							</p>
							<div class="mt-2 flex h-1.5 overflow-hidden rounded-full opacity-70">
								<span class="flex-1 bg-[#38bdf8]"></span>
								<span class="flex-1 bg-[#f59e0b]"></span>
								<span class="flex-1 bg-[#d946ef]"></span>
							</div>
							<p class="mt-1 flex justify-between text-xs text-text-muted">
								<span>Ringan–sedang</span><span>Sangat lebat</span>
							</p>
						</GuideTarget>
					</div>
				</div>
			{/if}
		</div>
	</GuideWindow>
{/if}
