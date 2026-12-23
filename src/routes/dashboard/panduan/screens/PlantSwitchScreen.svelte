<script lang="ts">
	import IconPlant from '~icons/tele/plant';
	import Select from '$components/controls/Select.svelte';
	import GuideSidebar from './GuideSidebar.svelte';
	import GuideTable from './GuideTable.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';
	import { useGuideStep } from './guide-step';

	const step = useGuideStep();
	const PLANTS = ['PB Soedirman · SDR', 'Garung · GRG', 'Ketenger · KTG', 'Jelok · JLK'];
	const ROWS = ['Kondisi hidrologi', 'Inflow', 'Energi', 'Energi akumulasi'];
</script>

<GuideWindow title="Garung">
	{#snippet sidebar()}<GuideSidebar active="Telemetering" activeStep={1} />{/snippet}
	{#snippet actions()}
		<div class="relative w-48">
			<GuideTarget step={2}>
				<Select
					ariaLabel="Pilih PLTA"
					value="grg"
					options={[{ value: 'grg', label: 'Garung · GRG' }]}
				>
					{#snippet leadingIcon()}<IconPlant />{/snippet}
				</Select>
			</GuideTarget>
			{#if step() === 2}
				<div data-guide-layer class="menu absolute top-12 right-0 z-20 w-full">
					{#each PLANTS as plant (plant)}
						<div
							class={`menu-item ${plant.startsWith('Garung') ? 'bg-surface-overlay text-text-primary' : ''}`}
						>
							{plant}
						</div>
					{/each}
				</div>
			{/if}
		</div>
	{/snippet}

	<p class="section-title mb-3">Ringkasan Desember 2026</p>
	<GuideTable grid="1.6fr 1fr 1fr" columns={['Parameter', 'Target', 'Realisasi']}>
		{#each ROWS as row, index (row)}
			<div class="grid grid-cols-(--guide-cols) gap-x-3 px-4 py-2.5">
				<span class="font-semibold text-text-primary">{row}</span>
				<span>{['Normal', '5,10', '6,20', '71,40'][index]}</span>
				<span>{['Normal', '4,85', '6,35', '72,10'][index]}</span>
			</div>
		{/each}
	</GuideTable>
</GuideWindow>
