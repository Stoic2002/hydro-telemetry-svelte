<script lang="ts">
	import AchievementBadge from '$features/hydrology/components/AchievementBadge.svelte';
	import HydrologyConditionBadge from '$features/hydrology/components/HydrologyConditionBadge.svelte';
	import {
		MONTHLY_COLUMNS,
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
	<!--
		Tanpa penanda sumber (bulat biru Realtime, kotak jingga Input): penanda
		itu milik Hidrologi Harian, tempat asal tiap angka berbeda-beda. Di sini
		seluruh sel berasal dari data bulanan (Input data atau Excel Bulanan),
		jadi penandanya hanya mengulang hal yang sama (permintaan Robi 15 Des
		2026).
	-->
	<span title={cell.source} class="inline-flex items-center justify-end">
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
			Menjorok dan redup di bawah nama baris yang tebal: baris ini milik
			energi di atasnya, bukan parameter tersendiri. Tanpa pembeda itu operator
			mengira ada dua "prognosa" yang berbeda (13 Okt 2026).
		-->
		<th scope="row" colspan={mergesTarget(achievement) ? 2 : undefined} class="row-note">
			Prosentase pencapaian terhadap target
		</th>
		{#each columnsFor(achievement) as column (column.key)}
			{@const view = achievement[column.key]}
			<td class="text-right">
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

<!--
	Satu <tbody> per parameter beserta baris pencapaiannya, disekat garis yang
	lebih gelap supaya dua baris pencapaian tidak terbaca sebagai satu daftar.
-->
<div class="frame">
	<table class="grid-table">
		<thead>
			<tr>
				<th scope="col">Parameter</th>
				{#each MONTHLY_COLUMNS as column (column.key)}
					<th scope="col" class="text-right">{column.label}</th>
				{/each}
			</tr>
		</thead>
		{#each comparison.rows as row (row.label)}
			<tbody>
				<tr>
					<th scope="row" colspan={mergesTarget(row.cells) ? 2 : undefined} class="row-name">
						{row.label}{#if row.unit}<span class="metric-unit ml-1 font-normal">{row.unit}</span
							>{/if}
					</th>
					{#each columnsFor(row.cells) as column (column.key)}
						{@const cell = row.cells[column.key]}
						<td class="text-right">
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
</div>
