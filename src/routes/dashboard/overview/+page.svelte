<script lang="ts">
	import { goto } from '$app/navigation';
	import JavaMap from '$components/map/JavaMap.svelte';
	import PageHeader from '$components/ui/PageHeader.svelte';
	import { createPlantCatalogQuery, getPLTADashboardPath } from '$features/plta';
	import FleetEnergyChart from './FleetEnergyChart.svelte';
	import FleetSummary from './FleetSummary.svelte';
	import FleetSummaryControls from './FleetSummaryControls.svelte';

	const OVERVIEW_MAP_PROJECTION = {
		center: [110.0, -7.35] as [number, number],
		scale: 24_000
	};

	const plantsQuery = createPlantCatalogQuery();
	const registeredPlantCount = $derived(
		plantsQuery.isSuccess ? (plantsQuery.data?.length ?? 0) : null
	);
</script>

<div class="flex flex-1 flex-col gap-6">
	<PageHeader title="Overview" description="Peta sebaran PLTA di Jawa Tengah" />

	<!--
		Peta berdiri sendiri di atas; ringkasan dan grafik energi seluruh PLTA di
		bawahnya (review klien 13 Nov 2026). Dulu kartu ringkasan menempel di
		dasar peta dan keduanya terbaca sebagai satu tampilan.
	-->
	<div class="mx-auto flex w-full max-w-[1480px] min-w-0 flex-col gap-6">
		<div class="flex min-w-0 items-center justify-center overflow-hidden">
			<JavaMap
				onPLTAClick={(pltaId) => void goto(getPLTADashboardPath(pltaId, 'telemetering'))}
				projectionConfig={OVERVIEW_MAP_PROJECTION}
				showPrecipitation
			/>
		</div>
		<!--
			Pemilih periode tepat di atas kartu ringkasan yang diaturnya (14 Des
			2026); dulu di kepala halaman, jauh di atas peta.
		-->
		<div class="flex flex-col gap-3">
			<FleetSummaryControls {registeredPlantCount} />
			<FleetSummary {registeredPlantCount} />
		</div>
		<FleetEnergyChart {registeredPlantCount} />
	</div>
</div>
