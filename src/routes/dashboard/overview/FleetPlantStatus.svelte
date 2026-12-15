<script lang="ts">
	import type {
		AchievementStatusLabels,
		OverviewPlantAchievement,
		OverviewPlantsByStatus
	} from '$features/hydrology';
	import AchievementBadge from '$features/hydrology/components/AchievementBadge.svelte';
	import { getPLTADashboardPath } from '$features/plta';
	import { formatNumber } from '$shared/utils/number';
	import { formatReportMonthKey } from '../hydrology-report';

	interface Props {
		prediction: OverviewPlantsByStatus;
		actual: OverviewPlantsByStatus;
		/** Bulan yang dinilai, mis. "September 2026". */
		through: string;
		labels: AchievementStatusLabels;
	}

	/**
	 * Daftar PLTA di balik hitungan "Status per PLTA" (permintaan tim 15 Des
	 * 2026, `plta_*` di `GET /hydrology/monthly/overview`). Dibaca dari blok
	 * akumulasi, sama dengan hitungannya, jadi satu PLTA muncul sekali.
	 * Sengaja terbuka, bukan lipatan: tim menilai isi lipatan tidak ketahuan.
	 * Tiap nama menuju Hidrologi Bulanan PLTA itu pada bulan yang dinilai.
	 */
	let { prediction, actual, through, labels }: Props = $props();

	const SIDES = $derived([
		{ key: 'prediction', title: 'Prediksi terhadap target', plants: prediction },
		{ key: 'actual', title: 'Realisasi terhadap target', plants: actual }
	]);

	function monthlyHref(plant: OverviewPlantAchievement): string {
		const [year, month] = plant.period.split('-');
		const base = getPLTADashboardPath(plant.pltaId, 'telemetering/bulanan');
		return year && month ? `${base}?tahun=${year}&bulan=${Number(month)}` : base;
	}

	/** Satu PLTA bisa muncul sekali per bulan di blok rentang; bulannya ditulis bila begitu. */
	function needsPeriod(list: OverviewPlantAchievement[]): boolean {
		return new Set(list.map((plant) => plant.pltaId)).size < list.length;
	}
</script>

<!--
	Daftar bernomor, satu PLTA per baris dengan persentase rata kanan
	(permintaan Robi 15 Des 2026; dulu nama berderet bersambung dan sulit
	dibaca). Lebih dari enam PLTA dibagi dua kolom, dibaca turun per kolom.
-->
{#snippet plantList(list: OverviewPlantAchievement[], tone: 'danger' | 'default' | 'muted')}
	{@const showPeriod = needsPeriod(list)}
	<ol class={`text-sm ${list.length > 6 ? 'gap-x-6 sm:columns-2' : ''}`}>
		{#each list as plant, index (`${plant.pltaId}-${plant.period}`)}
			<li class="flex break-inside-avoid items-baseline gap-2 py-0.5">
				<span class="w-5 shrink-0 text-right font-mono text-xs text-text-muted tabular-nums"
					>{index + 1}.</span
				>
				<span class="min-w-0 flex-1 truncate">
					{#if tone === 'muted'}
						<span class="text-text-muted">{plant.name}</span>
					{:else}
						<a
							href={monthlyHref(plant)}
							class={`hover:underline ${tone === 'danger' ? 'text-status-danger-strong' : 'text-text-primary'}`}
							>{plant.name}</a
						>
					{/if}
					{#if showPeriod}<span class="ml-1 text-xs text-text-muted"
							>{formatReportMonthKey(plant.period)}</span
						>{/if}
				</span>
				{#if plant.percent !== null}
					<span class="metric-value shrink-0 text-xs text-text-muted"
						>{formatNumber(plant.percent, 1)}%</span
					>
				{/if}
			</li>
		{/each}
	</ol>
{/snippet}

<section aria-label={`Status per PLTA s.d. ${through}`} class="mt-4">
	<h3 class="text-sm font-medium text-text-primary">
		Status per PLTA <span class="font-normal text-text-muted">· akumulasi s.d. {through}</span>
	</h3>
	<div class="mt-2 grid gap-3 md:grid-cols-2">
		{#each SIDES as side (side.key)}
			<div class="flex flex-col gap-3 rounded-lg border border-border-subtle p-3">
				<p class="text-xs font-medium text-text-secondary">{side.title}</p>
				{#if side.plants.notAchieved.length + side.plants.achieved.length === 0}
					<p class="text-sm text-text-muted">Belum ada PLTA yang bisa dinilai.</p>
				{/if}
				{#each [{ achieved: false, list: side.plants.notAchieved }, { achieved: true, list: side.plants.achieved }] as status (status.achieved)}
					{#if status.list.length > 0}
						<div class="flex flex-col gap-1.5">
							<span class="flex items-center gap-1.5">
								<AchievementBadge achieved={status.achieved} {labels} />
								<span class="font-mono text-xs text-text-muted tabular-nums"
									>{status.list.length} PLTA</span
								>
							</span>
							{@render plantList(status.list, status.achieved ? 'default' : 'danger')}
						</div>
					{/if}
				{/each}
				{#if side.plants.unassessed.length > 0}
					<div class="flex flex-col gap-1.5">
						<span class="text-xs font-medium text-text-muted"
							>Belum dinilai · {side.plants.unassessed.length} PLTA</span
						>
						{@render plantList(side.plants.unassessed, 'muted')}
					</div>
				{/if}
			</div>
		{/each}
	</div>
</section>
