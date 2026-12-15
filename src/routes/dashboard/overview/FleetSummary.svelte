<script lang="ts">
	import IconArrowRight from '~icons/ph/arrow-right';

	import InfoTip from '$components/ui/InfoTip.svelte';
	import type { OverviewAchievement } from '$features/hydrology';
	import AchievementBadge from '$features/hydrology/components/AchievementBadge.svelte';
	import { formatNumber } from '$shared/utils/number';
	import { hasReportRange, reportPeriodLabel } from '../hydrology-report';
	import FleetPlantStatus from './FleetPlantStatus.svelte';
	import { createFleetSummary } from './fleet-summary.svelte';

	interface Props {
		/** Jumlah PLTA terdaftar, untuk menunjukkan cakupan ringkasan. `null` bila belum dimuat. */
		registeredPlantCount: number | null;
	}

	/**
	 * Kartu ringkasan seluruh PLTA dari `GET /hydrology/monthly/overview`, di
	 * bawah peta Overview (review klien 13 Nov 2026; dulu menempel di dasar peta,
	 * sebelumnya kolom di samping peta dan strip di kanan judul). Pemilih
	 * periodenya (`FleetSummaryControls`) tepat di atas kartu ini sejak 14 Des
	 * 2026 — dulu di kepala halaman.
	 *
	 * **Sejak 14 Des 2026 (permintaan tim) ringkasannya satu tabel seperti
	 * Hidrologi Bulanan**: kolom Target / Prediksi / Realisasi, kelompok
	 * **bulanan** (total seluruh bulan dalam rentang) lalu **akumulasi** (posisi
	 * bulan terakhir berdata). Persentasenya rata-rata antar-PLTA
	 * (`prosentase_rata2`, tanpa `_n`); jumlah tercapai/tidak tercapai hanya
	 * dari blok akumulasi; `rerata` tidak lagi dipakai. Dulu tabel dua baris
	 * Prognosa/Realisasi dengan persentase agregat + tabel mini rata-rata per
	 * PLTA.
	 */
	let { registeredPlantCount }: Props = $props();

	const summary = createFleetSummary(() => registeredPlantCount);
	const overview = $derived(summary.overview);
	/** Keterangan akumulasi hanya berarti untuk rentang atau sepanjang tahun. */
	const showsAccumulationNote = $derived(
		hasReportRange(summary.period) || summary.month === undefined
	);
	const previousMonth = $derived(summary.previousMonth);

	const CELL = 'border border-border-subtle';
	const COLUMNS = [
		{ key: 'target', label: 'Target' },
		{ key: 'prediction', label: 'Prediksi' },
		{ key: 'actual', label: 'Realisasi' }
	] as const;
	type Column = (typeof COLUMNS)[number]['key'];

	/** Total 0 tanpa satu data pun = belum terisi, bukan nol. */
	function energyValue(total: number, count: number): string | null {
		return total === 0 && count === 0 ? null : formatNumber(total, 2);
	}

	interface Percent {
		value: number | null;
		achieved: boolean | null;
	}

	interface Counts {
		achievedCount: number;
		notAchievedCount: number;
		unassessedCount: number;
	}

	interface Group {
		label: string;
		note?: string;
		energy: Record<Column, string | null>;
		percent: Record<'prediction' | 'actual', Percent>;
		/** Hanya blok akumulasi (permintaan tim 14 Des 2026). */
		counts?: Record<'prediction' | 'actual', Counts>;
	}

	function group(
		block: OverviewAchievement,
		achieved: { prediction: boolean | null; actual: boolean | null },
		label: string
	): Omit<Group, 'counts' | 'note'> {
		const predictionCount = block.averagePercent.count;
		const actualCount = block.actual.averagePercent.count;
		return {
			label,
			energy: {
				target: energyValue(block.totalTargetMwh, predictionCount + actualCount),
				prediction: energyValue(block.totalPredictedMwh, predictionCount),
				actual: energyValue(block.actual.totalActualMwh, actualCount)
			},
			percent: {
				prediction: { value: block.averagePercent.value, achieved: achieved.prediction },
				actual: { value: block.actual.averagePercent.value, achieved: achieved.actual }
			}
		};
	}

	const groups = $derived<Group[]>(
		overview
			? [
					group(overview.monthly, summary.monthlyAchieved, `Energi ${summary.monthlyPeriod}`),
					{
						...group(
							overview.accumulated,
							summary.accumulatedAchieved,
							`Energi akumulasi s.d. ${summary.accumulatedThrough}`
						),
						note: showsAccumulationNote
							? `Akumulasi = posisi ${summary.accumulatedThrough} (Januari s.d. bulan itu), bukan jumlah seluruh bulan dalam rentang.`
							: undefined,
						counts: {
							prediction: overview.accumulated,
							actual: overview.accumulated.actual
						}
					}
				]
			: []
	);
</script>

<section
	aria-label={`Ringkasan seluruh PLTA ${summary.periodLabel}`}
	class="rounded-xl border border-border-subtle bg-surface-raised p-4 sm:p-6"
>
	<div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
		<div>
			<h2 class="card-title">Ringkasan hidrologi seluruh PLTA</h2>
			<p class="mt-0.5 text-xs text-text-muted">
				{summary.periodLabel}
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
		<div role="status" class="mt-3 flex flex-col gap-2">
			{#each Array.from({ length: 6 }, (_, index) => index) as index (index)}
				<div class="skeleton-shimmer h-8 w-full rounded"></div>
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
		<div class="mt-3 overflow-x-auto">
			<table class="w-full min-w-[640px] border-collapse text-left">
				<thead>
					<tr class="bg-surface-base">
						<th scope="col" class={`${CELL} table-head-cell px-3 py-2 font-medium`}>Parameter</th>
						{#each COLUMNS as column (column.key)}
							<th scope="col" class={`${CELL} table-head-cell px-3 py-2 text-right font-medium`}>
								{column.label}
							</th>
						{/each}
					</tr>
				</thead>
				{#each groups as item, index (item.label)}
					<tbody class={index > 0 ? 'border-t-2 border-border-strong' : ''}>
						<tr class="align-top">
							<th scope="row" class={`${CELL} px-3 py-[9px] text-left font-normal`}>
								<span class="inline-flex items-center gap-1 text-sm text-text-secondary">
									<span>
										{item.label}<span class="metric-unit ml-1">{overview.energyUnit}</span>
									</span>
									{#if item.note}
										<InfoTip label="Keterangan akumulasi" text={item.note} />
									{/if}
								</span>
							</th>
							{#each COLUMNS as column (column.key)}
								{@const energy = item.energy[column.key]}
								<td class={`${CELL} px-3 py-[9px] text-right`}>
									<span
										class={`metric-value text-sm ${energy === null ? 'text-text-muted' : 'text-text-primary'}`}
									>
										{energy ?? 'N/A'}
									</span>
								</td>
							{/each}
						</tr>
						<tr>
							<!-- Target tidak berlaku: sel namanya digabung ke kolom itu (14 Des 2026). -->
							<th
								scope="row"
								colspan="2"
								class={`${CELL} px-3 py-[9px] text-left text-xs font-normal text-text-muted`}
							>
								<span class="ml-1 flex items-center gap-1 border-l-2 border-border-strong pl-2">
									Prosentase rata-rata PLTA terhadap target
									<InfoTip
										label="Keterangan prosentase rata-rata PLTA"
										text="Rata-rata persentase tiap PLTA dengan bobot sama — PLTA 1 MW dihitung sama dengan PLTA 179 MW."
									/>
								</span>
							</th>
							{#each ['prediction', 'actual'] as const as key (key)}
								{@const percent = item.percent[key]}
								<td class={`${CELL} px-3 py-[9px] text-right`}>
									<span class="inline-flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
										<span
											class={`metric-value text-sm ${percent.value === null ? 'text-text-muted' : 'text-text-primary'}`}
										>
											{percent.value === null
												? 'N/A'
												: formatNumber(percent.value, 2)}{#if percent.value !== null}<span
													class="metric-unit ml-1">%</span
												>{/if}
										</span>
										{#if percent.achieved !== null}
											<AchievementBadge
												achieved={percent.achieved}
												labels={overview.statusLabels}
											/>
										{/if}
									</span>
								</td>
							{/each}
						</tr>
						{#if item.counts}
							<tr>
								<th
									scope="row"
									colspan="2"
									class={`${CELL} px-3 py-[9px] text-left text-xs font-normal text-text-muted`}
								>
									<span class="ml-1 block border-l-2 border-border-strong pl-2"
										>Status per PLTA</span
									>
								</th>
								{#each ['prediction', 'actual'] as const as key (key)}
									{@const counts = item.counts[key]}
									<td class={`${CELL} px-3 py-[9px] text-right text-xs text-text-secondary`}>
										<span class="block">
											<span class="font-mono tabular-nums">{counts.achievedCount}</span> tercapai
										</span>
										<span
											class={`block ${counts.notAchievedCount > 0 ? 'font-medium text-status-danger-strong' : ''}`}
										>
											<span class="font-mono tabular-nums">{counts.notAchievedCount}</span> tidak tercapai
										</span>
										{#if counts.unassessedCount > 0}
											<span class="block text-text-muted">
												<span class="font-mono tabular-nums">{counts.unassessedCount}</span> belum dinilai
											</span>
										{/if}
									</td>
								{/each}
							</tr>
						{/if}
					</tbody>
				{/each}
			</table>
		</div>
		<FleetPlantStatus
			prediction={overview.accumulated.plants}
			actual={overview.accumulated.actual.plants}
			through={summary.accumulatedThrough}
			labels={overview.statusLabels}
		/>
	{/if}
</section>
