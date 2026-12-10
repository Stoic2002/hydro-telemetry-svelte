<script lang="ts">
	import ErrorState from '$components/ui/ErrorState.svelte';
	import InfoTip from '$components/ui/InfoTip.svelte';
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
					{ label: 'Target', count: latest.plantCounts.targetProductionMwh ?? 0 },
					{ label: 'Prediksi', count: latest.plantCounts.predictedProductionMwh ?? 0 },
					{ label: 'Realisasi', count: latest.plantCounts.actualProductionMwh ?? 0 }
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
	<!--
		Cakupan di kanan judul, sama dengan kartu Ringkasan (10 Des 2026). Dulu
		satu kalimat jingga panjang di bawah judul ("Jumlah seluruh PLTA. Pada
		September 2026: target dari 12 PLTA, prediksi dari 12 PLTA, …"); kini
		hanya hitungan yang belum lengkap yang berwarna.
	-->
	<div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
		<div>
			<h2 class="card-title">Energi seluruh PLTA {summary.year}</h2>
			<p class="mt-0.5 text-xs text-text-muted">Jumlah seluruh PLTA per bulan</p>
		</div>
		{#if totalQuery.isSuccess}
			<p class="flex flex-wrap items-center gap-x-1.5 text-xs text-text-muted">
				{#if latest}
					<span>Terisi {months[latest.month - 1]?.label}:</span>
					{#each coverage as item, index (item.label)}
						<span>
							{item.label}
							<span
								class={`font-mono tabular-nums ${registered !== null && item.count < registered ? 'font-medium text-status-warning-strong' : 'text-text-primary'}`}
							>
								{item.count}</span
							>{index < coverage.length - 1 ? ' ·' : ''}
						</span>
					{/each}
					{#if registered !== null}
						<span>dari {registered} PLTA</span>
					{/if}
					{#if isPartial}
						<InfoTip
							label="Keterangan cakupan grafik energi"
							text="Grafik menjumlahkan PLTA yang sudah mengisi data. Bila belum semua PLTA mengisi, angkanya lebih kecil dari kenyataan."
						/>
					{/if}
				{:else}
					Belum ada PLTA yang mengisi data {summary.year}.
				{/if}
			</p>
		{/if}
	</div>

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
			<MonthlyEnergyChart {months} unit={rows[0]?.energyUnit} />
		{/if}
	</div>
</section>
