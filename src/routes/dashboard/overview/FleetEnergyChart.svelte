<script lang="ts">
	import ErrorState from '$components/ui/ErrorState.svelte';
	import { createMonthlyHydrologyTotalQuery, getHydrologyErrorMessage } from '$features/hydrology';
	import MonthlyEnergyChart from '../MonthlyEnergyChart.svelte';
	import { buildEnergyMonths, latestReportedTotalRow } from '../energy-chart';
	import { createFleetSummary } from './fleet-summary.svelte';

	interface Props {
		registeredPlantCount: number | null;
	}

	/**
	 * Grafik energi seluruh PLTA untuk tahun yang dipilih di kepala halaman —
	 * bentuknya sama dengan grafik Hidrologi Bulanan (review klien 13 Nov 2026).
	 *
	 * Sejak Swagger 8 Des 2026 datanya satu permintaan
	 * `GET /hydrology/monthly/total` yang sudah dijumlah server. Dulu
	 * dijumlahkan di browser dari `GET /hydrology/monthly` tiap PLTA (±18
	 * permintaan), dan PLTA yang gagal dimuat hanya bisa dilewati.
	 *
	 * Jumlah dari sebagian PLTA terbaca lebih kecil dari kenyataan, jadi
	 * cakupannya selalu ditulis: berapa PLTA yang mengisi target, prediksi, dan
	 * realisasi pada bulan terakhir yang berdata (`n_plta`). Bulan yang barisnya
	 * ada tetapi kosong semua dilewati (`latestReportedTotalRow`).
	 */
	let { registeredPlantCount }: Props = $props();

	const summary = createFleetSummary(() => registeredPlantCount);
	const totalQuery = createMonthlyHydrologyTotalQuery(() => summary.year);

	const rows = $derived(totalQuery.data?.rows ?? []);
	const months = $derived(buildEnergyMonths(rows, summary.year));
	const registered = $derived(totalQuery.data?.registeredPlantCount ?? registeredPlantCount);
	const latest = $derived(latestReportedTotalRow(rows, summary.year));
	const coverage = $derived(
		latest
			? [
					{ label: 'target', count: latest.plantCounts.targetProductionMwh ?? 0 },
					{ label: 'prediksi', count: latest.plantCounts.predictedProductionMwh ?? 0 },
					{ label: 'realisasi', count: latest.plantCounts.actualProductionMwh ?? 0 }
				]
			: []
	);
	const isPartial = $derived(
		registered !== null && coverage.some((item) => item.count < registered)
	);
</script>

<section
	aria-label={`Energi seluruh PLTA ${summary.year}`}
	class="rounded-xl border border-border-subtle bg-surface-raised p-4 sm:p-6"
>
	<h2 class="card-title">Energi seluruh PLTA {summary.year}</h2>
	{#if totalQuery.isSuccess}
		<p class="mt-0.5 text-xs text-text-muted">
			{#if latest}
				Jumlah seluruh PLTA. Pada {months[latest.month - 1]?.label}:
				<span class={isPartial ? 'text-status-warning-strong' : ''}>
					{coverage
						.map((item) => `${item.label} dari ${item.count} PLTA`)
						.join(', ')}{registered !== null ? ` (dari ${registered} PLTA terdaftar)` : ''}.
				</span>
			{:else}
				Belum ada PLTA yang mengisi data {summary.year}.
			{/if}
		</p>
	{/if}

	<div class="mt-3">
		{#if totalQuery.isLoading}
			<div role="status" aria-label="Memuat grafik energi seluruh PLTA">
				<div class="skeleton-shimmer h-[300px] rounded-xl"></div>
				<span class="sr-only">Memuat grafik energi seluruh PLTA...</span>
			</div>
		{:else if totalQuery.isError}
			<ErrorState
				title="Grafik energi belum bisa dimuat"
				description={getHydrologyErrorMessage(totalQuery.error)}
				onRetry={() => void totalQuery.refetch()}
			/>
		{:else}
			<MonthlyEnergyChart {months} />
		{/if}
	</div>
</section>
