<script lang="ts">
	import SourceMarker from '$components/controls/SourceMarker.svelte';
	import AchievementBadge from '$features/hydrology/components/AchievementBadge.svelte';
	import HydrologyConditionBadge from '$features/hydrology/components/HydrologyConditionBadge.svelte';
	import {
		MONTHLY_COLUMNS,
		type MetricSource,
		type MonthlyAchievementView,
		type MonthlyCell,
		type MonthlyComparison,
		type MonthlyColumn,
		type MonthlyComparisonRow
	} from './presentation';

	/**
	 * Parameter bulanan berpasangan: tiap baris satu parameter, kolomnya target,
	 * prediksi, dan realisasi — operator membandingkan ketiganya tanpa mencari
	 * baris yang saling berkaitan di daftar panjang. Sel tanpa padanan kosong,
	 * bukan `N/A` (dan sejak 14 Des 2026 juga bukan tanda hubung).
	 *
	 * Bergaris kisi penuh seperti lembar client (review klien 13 Nov 2026);
	 * dulu hanya garis horizontal dan kolomnya sulit diikuti.
	 */
	let { comparison }: { comparison: MonthlyComparison } = $props();

	const sourceClasses: Record<MetricSource, string> = {
		api: 'text-brand-primary-pressed',
		formula: 'text-source-formula-text',
		input: 'text-status-warning-strong',
		'constant-input': 'text-status-warning-strong',
		unavailable: 'text-text-muted'
	};

	const CELL = 'border border-border-subtle';

	/**
	 * Kolom Target yang tidak berlaku digabung ke sel nama barisnya (keputusan
	 * tim 14 Des 2026) — Kondisi hidrologi dan baris Prosentase tidak punya
	 * target. Dulu "—", lalu sempat sel kosong.
	 */
	function mergesTarget(cells: Partial<Record<MonthlyColumn, unknown>>): boolean {
		return cells.target === undefined;
	}

	function columnsFor(cells: Partial<Record<MonthlyColumn, unknown>>) {
		return mergesTarget(cells)
			? MONTHLY_COLUMNS.filter((column) => column.key !== 'target')
			: MONTHLY_COLUMNS;
	}
</script>

{#snippet value(cell: MonthlyCell, kind: MonthlyComparisonRow['kind'])}
	<span
		title={cell.source}
		class={`inline-flex items-center justify-end gap-[7px] ${sourceClasses[cell.sourceType]}`}
	>
		<!--
			Sel kosong tanpa penanda: garis pendek "belum tersedia" di depan N/A
			terbaca "– N/A" (minus).
		-->
		{#if cell.sourceType !== 'unavailable'}
			<SourceMarker type={cell.sourceType} />
		{/if}
		<span class="sr-only">{cell.source}</span>
		{#if kind === 'condition' && cell.sourceType !== 'unavailable'}
			<HydrologyConditionBadge value={cell.value} />
		{:else}
			<span
				class={`metric-value text-sm ${cell.sourceType === 'unavailable' ? 'text-text-muted' : 'text-text-primary'}`}
			>
				{cell.value}
			</span>
		{/if}
	</span>
{/snippet}

<!--
	Sel tanpa padanan dibiarkan kosong (permintaan tim 14 Des 2026): "—" tanpa
	nilai dinilai membingungkan. Pembaca layar tetap mendengar "Tidak berlaku".
	Kolom Target yang tidak berlaku tidak sampai ke sini: sel nama barisnya
	digabung ke kolom itu (`colspan`, lihat `mergesTarget`).
-->
{#snippet notApplicable()}
	<span class="sr-only">Tidak berlaku</span>
{/snippet}

{#snippet achievementRow(achievement: NonNullable<MonthlyComparisonRow['achievement']>)}
	<tr>
		<!--
			Menjorok dengan garis kiri: baris ini milik baris energi di atasnya,
			bukan parameter tersendiri. Tanpa itu operator mengira ada dua
			"prognosa" yang berbeda (13 Okt 2026).
		-->
		<th
			scope="row"
			colspan={mergesTarget(achievement) ? 2 : undefined}
			class={`${CELL} px-3 py-[9px] text-left text-xs font-normal text-text-muted`}
		>
			<span class="ml-1 block border-l-2 border-border-strong pl-2">
				Prosentase pencapaian terhadap target
			</span>
		</th>
		{#each columnsFor(achievement) as column (column.key)}
			{@const view = achievement[column.key]}
			<td class={`${CELL} px-3 py-[9px] text-right`}>
				{#if view}
					{@render achievementValue(view)}
				{:else}
					{@render notApplicable()}
				{/if}
			</td>
		{/each}
	</tr>
{/snippet}

{#snippet achievementValue(view: MonthlyAchievementView)}
	<span class="inline-flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
		<span
			class={`metric-value text-sm ${view.isAvailable ? 'text-text-primary' : 'text-text-muted'}`}
		>
			{view.value}{#if view.isAvailable}<span class="metric-unit ml-1">%</span>{/if}
		</span>
		{#if view.status}
			<AchievementBadge achieved={view.status === 'achieved'} labels={comparison.statusLabels} />
		{/if}
	</span>
{/snippet}

<table class="w-full border-collapse text-left">
	<thead>
		<tr class="bg-surface-base">
			<th scope="col" class={`${CELL} table-head-cell px-3 py-2 font-medium`}>Parameter</th>
			{#each MONTHLY_COLUMNS as column (column.key)}
				<th scope="col" class={`${CELL} table-head-cell px-3 py-2 text-right font-medium`}>
					{column.label}
				</th>
			{/each}
		</tr>
	</thead>
	<!--
		Satu <tbody> per parameter beserta baris pencapaiannya. Pemisah antar
		kelompok sengaja tebal (2px, `border-strong`, menang atas garis kisi 1px
		di `border-collapse`); pemisah tipis membuat dua baris pencapaian terbaca
		sebagai satu daftar.
	-->
	{#each comparison.rows as row, index (row.label)}
		<tbody class={index > 0 ? 'border-t-2 border-border-strong' : ''}>
			<tr class="align-top">
				<th
					scope="row"
					colspan={mergesTarget(row.cells) ? 2 : undefined}
					class={`${CELL} px-3 py-[9px] text-left font-normal`}
				>
					<span class="block text-sm text-text-secondary">
						{row.label}{#if row.unit}<span class="metric-unit ml-1">{row.unit}</span>{/if}
					</span>
				</th>
				{#each columnsFor(row.cells) as column (column.key)}
					{@const cell = row.cells[column.key]}
					<td class={`${CELL} px-3 py-[9px] text-right`}>
						{#if cell}
							{@render value(cell, row.kind)}
						{:else}
							{@render notApplicable()}
						{/if}
					</td>
				{/each}
			</tr>
			{#if row.achievement}
				{@render achievementRow(row.achievement)}
			{/if}
		</tbody>
	{/each}
</table>
