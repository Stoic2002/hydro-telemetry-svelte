<script lang="ts">
	import IconArrowRight from '~icons/ph/arrow-right';

	import InfoTip from '$components/ui/InfoTip.svelte';
	import type { MonthlyHydrologyOverview } from '$features/hydrology';
	import AchievementBadge from '$features/hydrology/components/AchievementBadge.svelte';
	import { formatNumber } from '$shared/utils/number';
	import { hasReportRange, reportPeriodLabel } from '../hydrology-report';
	import { createFleetSummary } from './fleet-summary.svelte';

	interface Props {
		/** Jumlah PLTA terdaftar, untuk menunjukkan cakupan ringkasan. `null` bila belum dimuat. */
		registeredPlantCount: number | null;
	}

	/**
	 * Kartu ringkasan seluruh PLTA dari `GET /hydrology/monthly/overview`,
	 * menempel di dasar peta Overview seperti kartu Awan Hujan dan Legenda —
	 * dulu bagian atas Telemetering › Rekap Hidrologi.
	 *
	 * Riwayat penempatan: kolom 300px di samping peta (mengecilkan peta 15–20%),
	 * lalu strip di kanan judul (dinilai kurang terlihat, 7 Okt 2026). Bagian
	 * bawah peta adalah laut di selatan Jawa, jadi kartu di sana tidak menutupi
	 * satu PLTA pun. Pemilih periodenya tetap di kepala halaman
	 * (`FleetSummaryControls`).
	 *
	 * Sejak 13 Okt 2026 kartu ini juga memuat isi "Detail ringkasan" yang dulu
	 * terlipat di kolom kanan peta — rata-rata per PLTA — di kakinya supaya
	 * selalu terlihat tanpa menutupi pantai selatan. Catatan cakupan cukup dari
	 * angka Cakupan dan "belum dinilai" di baris atas. Rentang ("Sampai") dan
	 * tautan laporan Excel pindah ke kepala halaman sejak 23 Okt 2026, bersama
	 * pemilih bulan dan tahun (`FleetSummaryControls`).
	 *
	 * Sejak 13 Nov 2026 (review klien) kartu ini tidak lagi menempel di atas
	 * peta: peta berdiri sendiri di atas, lalu kartu ini dan grafik energi
	 * seluruh PLTA di bawahnya, supaya peta dan angka tidak saling berebut.
	 *
	 * Angka utamanya **pencapaian agregat** (total prediksi ÷ total target) —
	 * menurut backend itulah angka gabungan sesungguhnya. Rata-rata antar-PLTA
	 * tetap ditampilkan, tapi sebagai pembanding: ia memberi bobot sama pada PLTA
	 * 1 MW dan 179 MW. Setiap rata-rata membawa jumlah data yang ikut dihitung,
	 * karena rata-rata atas 2 dari 13 PLTA tidak boleh terbaca sebagai angka
	 * gabungan.
	 *
	 * Review klien 13 Nov 2026: **Realisasi seluruh PLTA** (total realisasi ÷
	 * target PLTA yang realisasinya terisi) tampil di sebelahnya. Sejak Swagger
	 * 8 Des 2026 server juga menilai realisasi per PLTA, jadi kolom Status per
	 * PLTA memuat dua baris: Prognosa dan Realisasi.
	 */
	let { registeredPlantCount }: Props = $props();

	const summary = createFleetSummary(() => registeredPlantCount);
	const overview = $derived(summary.overview);
	/** Keterangan akumulasi hanya berarti untuk rentang atau sepanjang tahun. */
	const showsAccumulationNote = $derived(
		hasReportRange(summary.period) || summary.month === undefined
	);
	const previousMonth = $derived(summary.previousMonth);

	function formatPercent(value: number | null): string {
		return value === null ? '—' : `${formatNumber(value, 2)}%`;
	}

	type AverageKey = keyof MonthlyHydrologyOverview['averages'];

	/**
	 * Rata-rata energi per PLTA: Prognosa, Target, Realisasi — untuk bulan dan
	 * akumulasinya. `label` hanya kunci; nama yang tampil diambil dari periode
	 * yang dikirim server (`monthlyAverageLabel`, `accumulatedThrough`).
	 */
	const AVERAGE_COLUMNS = ['Prognosa', 'Target', 'Realisasi'] as const;
	const AVERAGE_GROUPS: { label: string; keys: AverageKey[] }[] = [
		{
			label: 'Bulanan',
			keys: ['predictedProductionMwh', 'targetProductionMwh', 'actualProductionMwh']
		},
		{
			label: 'Akumulasi',
			keys: ['predictedAccumulatedMwh', 'targetAccumulatedMwh', 'actualAccumulatedMwh']
		}
	];
</script>

<section
	aria-label={`Ringkasan seluruh PLTA ${summary.periodLabel}`}
	class="rounded-xl border border-border-subtle bg-surface-raised p-4 sm:p-6"
>
	<div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
		<div>
			<h2 class="card-title">Ringkasan hidrologi seluruh PLTA</h2>
			<p class="mt-0.5 text-xs text-text-muted">
				{overview && overview.rowCount > 0
					? `Akumulasi s.d. ${summary.accumulatedThrough}`
					: summary.periodLabel}
			</p>
		</div>
		{#if overview && overview.rowCount > 0}
			<!-- Cakupan = data, bukan metrik: cukup satu baris di kanan judul. -->
			<p class="text-xs text-text-muted">
				Cakupan
				<span class="metric-value font-medium text-text-primary">
					{overview.plantCount}{#if registeredPlantCount !== null}/{registeredPlantCount}{/if}
				</span>
				PLTA
				{#if summary.plantsWithoutData > 0}
					·
					<span class="text-status-warning-strong">
						{summary.plantsWithoutData} belum punya data
					</span>
				{/if}
			</p>
		{/if}
	</div>

	{#if summary.query.isLoading}
		<div role="status" class="mt-2 grid grid-cols-2 gap-x-5 gap-y-3 md:grid-cols-4">
			{#each Array.from({ length: 4 }, (_, index) => index) as index (index)}
				<div>
					<div class="skeleton-shimmer h-2.5 w-20 rounded"></div>
					<div class="skeleton-shimmer mt-1.5 h-6 w-24 rounded"></div>
				</div>
			{/each}
			<span class="sr-only">Memuat ringkasan seluruh PLTA...</span>
		</div>
	{:else if summary.rangeError}
		<p role="alert" class="mt-1.5 text-sm text-status-warning-strong">
			Rentang periode tidak valid — {summary.rangeError}
		</p>
	{:else if summary.query.isError}
		<p
			role="alert"
			class="mt-1.5 flex flex-wrap items-center gap-x-2 text-sm text-status-danger-strong"
		>
			Ringkasan belum bisa dimuat.
			<button
				type="button"
				onclick={() => void summary.query.refetch()}
				disabled={summary.query.isFetching}
				class="cursor-pointer font-medium underline underline-offset-2"
			>
				{summary.query.isFetching ? 'Mencoba lagi…' : 'Coba lagi'}
			</button>
		</p>
	{:else if overview && overview.rowCount === 0}
		<p class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-text-secondary">
			Belum ada data hidrologi bulanan {summary.periodLabel}.
			{#if previousMonth}
				<button
					type="button"
					onclick={() =>
						summary.setPeriods({
							tahun: String(previousMonth.year),
							bulan: String(previousMonth.month)
						})}
					class="inline-flex cursor-pointer items-center gap-1 font-medium text-brand-primary-strong hover:text-brand-primary-pressed"
				>
					Lihat {reportPeriodLabel(previousMonth.year, previousMonth.month)}
					<IconArrowRight class="size-3.5" aria-hidden="true" />
				</button>
			{/if}
		</p>
	{:else if overview}
		{@const rows = [
			{
				label: 'Prognosa',
				aggregatePercent: overview.accumulated.aggregatePercent,
				achieved: summary.fleetAchieved,
				numerator: overview.accumulated.totalPredictedMwh,
				denominator: overview.accumulated.totalTargetMwh,
				average: overview.accumulated.averagePercent,
				counts: overview.accumulated
			},
			{
				label: 'Realisasi',
				aggregatePercent: overview.accumulated.actual.aggregatePercent,
				achieved: summary.fleetActualAchieved,
				numerator: overview.accumulated.actual.totalActualMwh,
				denominator: overview.accumulated.actual.totalTargetMwh,
				average: overview.accumulated.actual.averagePercent,
				counts: overview.accumulated.actual
			}
		]}
		<!--
			Tabel 2 baris (rombak 10 Des 2026): baris = Prognosa/Realisasi, kolom =
			metrik. Dulu lima kolom yang masing-masing menyajikan pasangan itu
			dengan cara berbeda — dua kolom terpisah, baris kecil di bawah angka,
			dua baris pil hijau/merah — ditambah dua-tiga baris teks 11 px per kolom
			dan penjelas di atribut `title` yang tidak terlihat.
		-->
		<div class="mt-3 overflow-x-auto">
			<table class="w-full min-w-[640px] border-collapse text-left">
				<thead>
					<tr class="border-b border-border-subtle">
						<th scope="col" class="w-28 py-2 pr-4"><span class="sr-only">Pembanding</span></th>
						<th scope="col" class="table-head-cell py-2 pr-4">
							<span class="inline-flex items-center gap-1">
								Seluruh PLTA
								<InfoTip
									label="Keterangan pencapaian seluruh PLTA"
									text="Total prognosa (atau realisasi) dibagi total target. Untuk realisasi, penyebutnya hanya target PLTA yang realisasinya sudah diisi. Angka inilah yang dipakai untuk melaporkan kinerja gabungan."
								/>
							</span>
						</th>
						<th scope="col" class="table-head-cell py-2 pr-4">
							<span class="inline-flex items-center gap-1">
								Rata-rata antar-PLTA
								<InfoTip
									label="Keterangan rata-rata antar-PLTA"
									text="Rata-rata persentase tiap PLTA dengan bobot sama — PLTA 1 MW dihitung sama dengan PLTA 179 MW. Angka dalam kurung = jumlah data yang ikut dihitung."
								/>
							</span>
						</th>
						<th scope="col" class="table-head-cell py-2">Status per PLTA</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-surface-overlay">
					{#each rows as row (row.label)}
						<tr>
							<th
								scope="row"
								class="py-3 pr-4 align-top text-sm leading-7 font-medium text-text-secondary"
							>
								{row.label}
							</th>
							<td class="py-3 pr-4 align-top">
								<span class="flex flex-wrap items-center gap-x-2 gap-y-1">
									<span class="metric-value text-lg font-semibold text-text-strong">
										{formatPercent(row.aggregatePercent)}
									</span>
									{#if row.achieved !== null}
										<AchievementBadge achieved={row.achieved} labels={overview.statusLabels} />
									{/if}
								</span>
								<span class="mt-0.5 block text-xs text-text-muted">
									<span class="font-mono tabular-nums">{formatNumber(row.numerator, 0)}</span> dari
									<span class="font-mono tabular-nums">{formatNumber(row.denominator, 0)}</span>
									{overview.energyUnit} target
								</span>
							</td>
							<td class="py-3 pr-4 align-top leading-7">
								<span class="metric-value text-sm text-text-primary">
									{formatPercent(row.average.value)}
								</span>
								<span class="text-xs text-text-muted">({row.average.count})</span>
							</td>
							<td class="py-3 align-top text-sm leading-7 text-text-secondary">
								<span class="font-mono tabular-nums">{row.counts.achievedCount}</span> tercapai ·
								<span
									class={row.counts.notAchievedCount > 0
										? 'font-medium text-status-danger-strong'
										: ''}
								>
									<span class="font-mono tabular-nums">{row.counts.notAchievedCount}</span> tidak tercapai
								</span>
								{#if row.counts.unassessedCount > 0}
									<span class="text-text-muted">
										· <span class="font-mono tabular-nums">{row.counts.unassessedCount}</span> belum dinilai
									</span>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<!--
			Rata-rata per PLTA sebagai tabel mini, bukan deretan label-angka yang
			menyambung satu baris (dulu terbaca seperti kalimat).
		-->
		<div class="mt-4 overflow-x-auto border-t border-border-subtle pt-3">
			<table class="w-full min-w-[480px] border-collapse text-left text-xs">
				<thead>
					<tr>
						<th scope="col" class="pr-4 pb-1.5 font-medium text-text-muted">
							Rata-rata per PLTA ({overview.energyUnit})
						</th>
						{#each AVERAGE_COLUMNS as column (column)}
							<th scope="col" class="pr-4 pb-1.5 text-right font-medium text-text-muted">
								{column}
							</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each AVERAGE_GROUPS as group (group.label)}
						<tr>
							<th scope="row" class="py-1 pr-4 font-normal text-text-secondary">
								<span class="inline-flex items-center gap-1">
									{group.label === 'Akumulasi'
										? `Akumulasi s.d. ${summary.accumulatedThrough}`
										: summary.monthlyAverageLabel}
									{#if group.label === 'Akumulasi' && showsAccumulationNote}
										<!--
											Server merangkum blok akumulasi dari SATU bulan: yang terakhir
											berdata. Menjumlahkan akumulasi lintas bulan menghitung bulan yang
											sama berkali-kali.
										-->
										<InfoTip
											label="Keterangan akumulasi"
											text={`Akumulasi = posisi ${summary.accumulatedThrough}, bukan jumlah seluruh bulan dalam rentang.`}
										/>
									{/if}
								</span>
							</th>
							{#each group.keys as key (key)}
								{@const average = overview.averages[key]}
								<td
									class="metric-value py-1 pr-4 text-right text-text-primary"
									title={`${average.count} data`}
								>
									{formatNumber(average.value, 0)}
								</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</section>
