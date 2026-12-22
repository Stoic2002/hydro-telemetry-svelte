<script lang="ts">
	import { goto } from '$app/navigation';
	import JavaMap from '$components/map/JavaMap.svelte';
	import PageHeader from '$components/ui/PageHeader.svelte';
	import { createPlantCatalogQuery, getPLTADashboardPath } from '$features/plta';
	import FleetEnergyChart from './FleetEnergyChart.svelte';
	import FleetSummary from './FleetSummary.svelte';

	/**
	 * Bujur pusat di tengah antara Ketenger dan Wonogiri. Di 110,0 Wonogiri
	 * terpotong tepi kanan peta pada laptop 1280 px.
	 */
	const OVERVIEW_MAP_PROJECTION = {
		center: [110.07, -7.35] as [number, number],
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
	<div class="flex w-full min-w-0 flex-col gap-10">
		<div class="min-w-0">
			<JavaMap
				onPLTAClick={(pltaId) => void goto(getPLTADashboardPath(pltaId, 'telemetering'))}
				projectionConfig={OVERVIEW_MAP_PROJECTION}
				showPrecipitation
			/>
		</div>
		<FleetSummary {registeredPlantCount} />
		<FleetEnergyChart {registeredPlantCount} />
	</div>
</div>
