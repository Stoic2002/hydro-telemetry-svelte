<script lang="ts">
	import type { GuideScreenId } from './guide';
	import DailyInputScreen from './screens/DailyInputScreen.svelte';
	import ExcelUploadScreen from './screens/ExcelUploadScreen.svelte';
	import HourlyExcelScreen from './screens/HourlyExcelScreen.svelte';
	import HydrologyReportScreen from './screens/HydrologyReportScreen.svelte';
	import MonthlyInputScreen from './screens/MonthlyInputScreen.svelte';
	import RainImageScreen from './screens/RainImageScreen.svelte';
	import ReportScreen from './screens/ReportScreen.svelte';
	import TrendScreen from './screens/TrendScreen.svelte';
	import { provideGuideStep } from './screens/guide-step';

	interface Props {
		id: GuideScreenId;
		/** Langkah yang disorot, mulai dari 1. */
		step: number;
	}

	/**
	 * Gambar layar bernomor untuk satu tugas (konsep pilihan user, 23 Des 2026).
	 *
	 * Bukan screenshot: tombol, isian, tab, dan badge-nya komponen asli dengan
	 * data contoh, jadi rupanya ikut berubah. Yang ditulis ulang hanya
	 * susunannya — bila sebuah tombol pindah tempat di halaman asli, gambarnya
	 * di `screens/` ikut dipindah.
	 *
	 * `inert` karena langkahnya sudah tertulis di samping gambar; tombol yang bisa
	 * ditekan tetapi tidak melakukan apa-apa hanya membingungkan.
	 */
	let { id, step }: Props = $props();

	provideGuideStep(() => step);
</script>

<div class="overflow-x-auto rounded-xl border border-border-subtle">
	<div inert class="select-none">
		{#if id === 'trend-chart'}
			<TrendScreen />
		{:else if id === 'report-create'}
			<ReportScreen task="create" />
		{:else if id === 'report-download'}
			<ReportScreen task="download" />
		{:else if id === 'daily-input'}
			<DailyInputScreen />
		{:else if id === 'monthly-input'}
			<MonthlyInputScreen />
		{:else if id === 'monthly-excel'}
			<ExcelUploadScreen kind="monthly" />
		{:else if id === 'daily-excel'}
			<ExcelUploadScreen kind="daily" />
		{:else if id === 'elevation-curve'}
			<ExcelUploadScreen kind="elevation" />
		{:else if id === 'rain-image'}
			<RainImageScreen />
		{:else if id === 'hourly-excel'}
			<HourlyExcelScreen />
		{:else if id === 'hydrology-report'}
			<HydrologyReportScreen />
		{/if}
	</div>
</div>
