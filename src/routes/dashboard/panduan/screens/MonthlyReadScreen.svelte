<script lang="ts">
	import IconCloudRain from '~icons/ph/cloud-rain-light';
	import Select from '$components/controls/Select.svelte';
	import ComparisonRow from './ComparisonRow.svelte';
	import GuideTable from './GuideTable.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';

	const IMAGES = ['Curah Hujan', 'Sifat Hujan'];
</script>

<GuideWindow title="Garung" hasPlantSwitcher>
	{#snippet actions()}
		<GuideTarget step={1} class="mr-2 flex gap-2">
			<div class="w-32">
				<Select ariaLabel="Bulan" value="12" options={[{ value: '12', label: 'Desember' }]} />
			</div>
			<div class="w-24">
				<Select ariaLabel="Tahun" value="2026" options={[{ value: '2026', label: '2026' }]} />
			</div>
		</GuideTarget>
	{/snippet}

	<p class="section-title mb-3">Ringkasan Desember 2026</p>
	<GuideTable
		grid="minmax(0,1.1fr) minmax(0,0.7fr) minmax(0,1.4fr) minmax(0,1.4fr)"
		columns={['Parameter', 'Target', 'Prediksi', 'Realisasi']}
	>
		<GuideTarget step={2} badge="side">
			<ComparisonRow
				label="Kondisi hidrologi"
				values={['Normal', 'Basah', 'Normal']}
				kind="condition"
			/>
		</GuideTarget>
		<GuideTarget step={3} badge="side">
			<ComparisonRow label="Inflow Desember" unit="m³/s" values={['5,10', '5,25', '4,85']} />
		</GuideTarget>
		<GuideTarget step={4} badge="side">
			<ComparisonRow label="Energi Desember" unit="GWh" values={['6,20', '6,40', '5,95']} />
		</GuideTarget>
		<GuideTarget step={5} badge="side">
			<ComparisonRow
				label="Prosentase pencapaian terhadap target"
				values={[null, '103,23', '95,97']}
				kind="achievement"
			/>
		</GuideTarget>
	</GuideTable>

	<GuideTarget step={6} class="mt-7">
		<p class="section-title">Gambar Hujan</p>
		<div class="mt-2 grid grid-cols-2 gap-3">
			{#each IMAGES as title (title)}
				<div class="panel flex h-20 items-center justify-center gap-2 text-sm text-text-secondary">
					<IconCloudRain class="size-5 text-text-muted" />
					{title}
				</div>
			{/each}
		</div>
	</GuideTarget>
</GuideWindow>
