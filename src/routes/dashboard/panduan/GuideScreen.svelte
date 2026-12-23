<script lang="ts">
	import type { GuideScreenId } from './guide';
	import AccountScreen from './screens/AccountScreen.svelte';
	import CatalogPlantsScreen from './screens/CatalogPlantsScreen.svelte';
	import CatalogTagsScreen from './screens/CatalogTagsScreen.svelte';
	import CurvePublishScreen from './screens/CurvePublishScreen.svelte';
	import DailyInputScreen from './screens/DailyInputScreen.svelte';
	import DmnUnitsScreen from './screens/DmnUnitsScreen.svelte';
	import ExcelUploadScreen from './screens/ExcelUploadScreen.svelte';
	import FleetSummaryScreen from './screens/FleetSummaryScreen.svelte';
	import ForecastScreen from './screens/ForecastScreen.svelte';
	import HourlyExcelScreen from './screens/HourlyExcelScreen.svelte';
	import HydrologyReportScreen from './screens/HydrologyReportScreen.svelte';
	import MonthlyInputScreen from './screens/MonthlyInputScreen.svelte';
	import MonthlyReadScreen from './screens/MonthlyReadScreen.svelte';
	import OverviewMapScreen from './screens/OverviewMapScreen.svelte';
	import PanelLayoutScreen from './screens/PanelLayoutScreen.svelte';
	import PlantSwitchScreen from './screens/PlantSwitchScreen.svelte';
	import RainImageScreen from './screens/RainImageScreen.svelte';
	import ReportScreen from './screens/ReportScreen.svelte';
	import TrendListScreen from './screens/TrendListScreen.svelte';
	import TrendScreen from './screens/TrendScreen.svelte';
	import UserCreateScreen from './screens/UserCreateScreen.svelte';
	import { guideStepAt, provideGuideStep } from './screens/guide-step';

	interface Props {
		id: GuideScreenId;
		/** Langkah yang disorot, mulai dari 1. */
		step: number;
		/** Nomor (atau elemen bernomor) di gambar diklik. */
		onStepSelect?: (step: number) => void;
	}

	/**
	 * Gambar layar bernomor untuk satu tugas (konsep pilihan user, 23 Des 2026).
	 *
	 * Bukan screenshot: tombol, isian, tab, dan badge-nya komponen asli dengan
	 * data contoh, jadi rupanya ikut berubah. Yang ditulis ulang hanya
	 * susunannya — bila sebuah tombol pindah tempat di halaman asli, gambarnya
	 * di `screens/` ikut dipindah.
	 *
	 * Isinya `inert`: tombol yang bisa ditekan tetapi tidak melakukan apa-apa
	 * hanya membingungkan. Klik di gambar jatuh ke pembungkusnya, yang mencari
	 * nomor di titik itu dan pindah ke langkahnya.
	 */
	let { id, step, onStepSelect }: Props = $props();

	let picture: HTMLElement;
	let hovered = $state<number | null>(null);

	provideGuideStep({ current: () => step, hovered: () => hovered });

	const stepUnder = (event: MouseEvent) => guideStepAt(picture, event.clientX, event.clientY);

	function selectStep(event: MouseEvent) {
		const target = stepUnder(event);
		if (target !== null) onStepSelect?.(target);
	}
</script>

<div class="overflow-x-auto rounded-xl border border-border-subtle">
	<!--
		Tanpa peran dan tanpa penanganan keyboard: daftar langkah di sampingnya sudah
		berisi tombol yang sama, jadi klik di gambar hanya jalan pintas untuk mouse.
	-->
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div
		bind:this={picture}
		onclick={selectStep}
		onpointermove={(event) => (hovered = stepUnder(event))}
		onpointerleave={() => (hovered = null)}
		class={hovered === null ? '' : 'cursor-pointer'}
	>
		<div inert class="select-none">
			{#if id === 'plant-switch'}
				<PlantSwitchScreen />
			{:else if id === 'sign-out'}
				<AccountScreen task="sign-out" />
			{:else if id === 'profile-edit'}
				<AccountScreen task="profile" />
			{:else if id === 'profile-password'}
				<AccountScreen task="password" />
			{:else if id === 'profile-sessions'}
				<AccountScreen task="sessions" />
			{:else if id === 'map-open'}
				<OverviewMapScreen task="open" />
			{:else if id === 'map-clouds'}
				<OverviewMapScreen task="clouds" />
			{:else if id === 'fleet-summary'}
				<FleetSummaryScreen />
			{:else if id === 'monthly-read'}
				<MonthlyReadScreen />
			{:else if id === 'monthly-input'}
				<MonthlyInputScreen />
			{:else if id === 'panel-arrange'}
				<PanelLayoutScreen task="arrange" />
			{:else if id === 'panel-rename'}
				<PanelLayoutScreen task="rename" />
			{:else if id === 'dmn-units'}
				<DmnUnitsScreen />
			{:else if id === 'daily-input'}
				<DailyInputScreen />
			{:else if id === 'daily-delete'}
				<DailyInputScreen task="delete" />
			{:else if id === 'forecast'}
				<ForecastScreen />
			{:else if id === 'trend-chart'}
				<TrendScreen />
			{:else if id === 'trend-list'}
				<TrendListScreen />
			{:else if id === 'report-create'}
				<ReportScreen task="create" />
			{:else if id === 'report-download'}
				<ReportScreen task="download" />
			{:else if id === 'hourly-excel'}
				<HourlyExcelScreen />
			{:else if id === 'hydrology-report'}
				<HydrologyReportScreen />
			{:else if id === 'monthly-excel'}
				<ExcelUploadScreen kind="monthly" />
			{:else if id === 'daily-excel'}
				<ExcelUploadScreen kind="daily" />
			{:else if id === 'elevation-curve'}
				<ExcelUploadScreen kind="elevation" />
			{:else if id === 'rain-image'}
				<RainImageScreen />
			{:else if id === 'curve-publish'}
				<CurvePublishScreen />
			{:else if id === 'catalog-browse'}
				<CatalogTagsScreen task="browse" />
			{:else if id === 'tag-bounds'}
				<CatalogTagsScreen task="bounds" />
			{:else if id === 'tag-add'}
				<CatalogTagsScreen task="add" />
			{:else if id === 'tag-edit'}
				<CatalogTagsScreen task="edit" />
			{:else if id === 'plant-add'}
				<CatalogPlantsScreen task="add" />
			{:else if id === 'plant-constants'}
				<CatalogPlantsScreen task="constants" />
			{:else if id === 'flow-scheme'}
				<CatalogPlantsScreen task="flow" />
			{:else if id === 'user-create'}
				<UserCreateScreen />
			{/if}
		</div>
	</div>
</div>
