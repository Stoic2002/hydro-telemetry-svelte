<script lang="ts">
	import type { Snippet } from 'svelte';
	import IconCaretDown from '~icons/ph/caret-down';
	import IconCaretUp from '~icons/ph/caret-up';
	import { HYDROLOGY_ZONE_PRESENTATION, type HydrologyZone } from '$features/plta';
	import type { DailyTelemetryUploadTarget } from '$features/telemetry-upload';
	import MetricRowItem from './MetricRowItem.svelte';
	import type { MetricSection } from './presentation';

	interface Props {
		zone: HydrologyZone;
		isHighlighted?: boolean;
		onHighlightChange?: (isHighlighted: boolean) => void;
		sections: MetricSection[];
		onUpload?: (target: DailyTelemetryUploadTarget) => void;
		/**
		 * Kontrol milik zona ini, mis. pemilih penyebut DMN di Hulu. Dirender
		 * sebagai pita tepat di bawah header, bukan di antara baris metrik: daftar
		 * barisnya generik untuk ketiga zona, jadi menyisipkan kontrol di sana
		 * berarti mengistimewakan satu kunci metrik. Header sendiri terlalu sempit
		 * — ketiga kartu berbagi satu baris tiga kolom.
		 */
		zoneControl?: Snippet;
		/**
		 * Kunci metrik tempat `zoneControl` ditempelkan, tepat di atas barisnya —
		 * mis. pemilih unit beban di atas Service Hour Full Load (review klien 13
		 * Nov 2026; dulu di bawahnya). Kontrol ikut berpindah bila baris itu
		 * diurutkan ulang operator. Bila baris itu
		 * tidak tampil (disembunyikan operator atau terlipat di balik "Lihat
		 * semua"), kontrolnya kembali ke bawah header supaya tidak hilang.
		 */
		zoneControlBeforeKey?: string;
		/** Aksi kecil di sebelah judul zona, mis. ikon pengatur tampilan panel itu. */
		headerAction?: Snippet;
		/** Diikat pemanggil supaya kartu bisa difokuskan saat zonanya dipilih di peta. */
		element?: HTMLElement | null;
		/**
		 * Baris sudah disaring mode tampilan (Perlu perhatian, Ringkas, …): semua
		 * hasilnya ditampilkan tanpa batas ringkas lima baris — menyaring lalu
		 * melipat lagi menyembunyikan yang justru dicari operator.
		 */
		isFiltered?: boolean;
		/** Pesan bila tidak ada baris; bawaannya untuk panel yang memang kosong. */
		emptyMessage?: string;
		/** Baris dalam dua kolom dari `lg` — dipakai saat kartu ini tampil sendirian selebar halaman. */
		isWide?: boolean;
	}

	let {
		zone,
		isHighlighted = false,
		onHighlightChange,
		sections,
		onUpload,
		zoneControl,
		zoneControlBeforeKey,
		headerAction,
		element = $bindable(null),
		isFiltered = false,
		emptyMessage = 'Belum ada parameter untuk zona ini.',
		isWide = false
	}: Props = $props();

	const COMPACT_ROW_LIMIT = 5;

	let isExpanded = $state(false);

	const presentation = $derived(HYDROLOGY_ZONE_PRESENTATION[zone]);
	const rowCount = $derived(sections.reduce((total, section) => total + section.rows.length, 0));
	const canToggle = $derived(!isFiltered && !isWide && rowCount > COMPACT_ROW_LIMIT);
	const showAllRows = $derived(isExpanded || isFiltered || isWide);

	/**
	 * Batas ringkas berlaku untuk seluruh kartu, bukan per bagian: kalau setiap
	 * bagian memotong lima baris sendiri-sendiri, kartu dengan tiga bagian akan
	 * menampilkan lima belas baris dan tidak lagi ringkas.
	 *
	 * Baris sensor yang basi tetap tampil meski di luar lima baris pertama:
	 * sensor yang berhenti tidak boleh tersembunyi di balik "Lihat semua", dan
	 * tautan di banner ringkasan harus selalu menemukan barisnya.
	 */
	const visibleSections = $derived(
		sections.map((section, sectionIndex) => {
			const precedingRowCount = sections
				.slice(0, sectionIndex)
				.reduce((total, preceding) => total + preceding.rows.length, 0);
			const remainingVisibleRows = Math.max(0, COMPACT_ROW_LIMIT - precedingRowCount);

			return {
				...section,
				rows: showAllRows
					? section.rows
					: section.rows.filter(
							(row, index) => index < remainingVisibleRows || row.freshness?.level === 'stale'
						)
			};
		})
	);

	const isControlAnchored = $derived(
		zoneControlBeforeKey !== undefined &&
			visibleSections.some((section) =>
				section.rows.some((row) => row.key === zoneControlBeforeKey)
			)
	);
</script>

<article
	bind:this={element}
	tabindex="-1"
	onpointerenter={() => onHighlightChange?.(true)}
	onpointerleave={() => onHighlightChange?.(false)}
	onfocusin={() => onHighlightChange?.(true)}
	onfocusout={(event) => {
		if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
		onHighlightChange?.(false);
	}}
	class={`flex flex-col transition-colors duration-200 outline-none ${
		isHighlighted
			? `ring-2 ring-inset ${presentation.highlightSurfaceClassName} ${presentation.highlightRingClassName}`
			: ''
	}`}
>
	<div
		class={`flex items-center justify-between gap-2 border-b px-4 py-2.5 ${presentation.borderClassName}`}
	>
		<div class="flex items-center gap-2">
			<span
				class={`flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-xs font-medium ${presentation.badgeClassName}`}
			>
				{presentation.order}
			</span>
			<h3 class="text-sm font-semibold text-text-primary">{presentation.title}</h3>
			{@render headerAction?.()}
		</div>
		<span class="shrink-0 text-xs text-text-muted">{rowCount} parameter</span>
	</div>

	{#if zoneControl && !isControlAnchored}
		<div class={`border-b px-4 py-2.5 ${presentation.borderClassName}`}>
			{@render zoneControl()}
		</div>
	{/if}

	{#if rowCount === 0}
		<p class="px-4 py-3 text-xs text-text-muted">{emptyMessage}</p>
	{/if}

	{#snippet metricRow(row: MetricSection['rows'][number])}
		{#if zoneControl && isControlAnchored && row.key === zoneControlBeforeKey}
			<div class="py-2.5">
				{@render zoneControl()}
			</div>
		{/if}
		<MetricRowItem {row} {onUpload} />
	{/snippet}

	{#each visibleSections as section (section.title)}
		<section>
			{#if visibleSections.length > 1}
				<div class="table-head-cell px-4 py-2">{section.title}</div>
			{/if}
			{#if isWide}
				<!--
					Dua kolom saat kartu tampil sendirian, dibaca per kolom: separuh
					pertama turun di kiri, sisanya turun di kanan. Dulu satu grid dua
					kolom yang terisi per baris — urutan 1 di kiri, 2 di kanan, 3 di
					kiri — sehingga urutan panel terbaca acak (permintaan tim 9 Nov 2026).
					Di bawah `lg` kedua kolom menumpuk, jadi urutannya tetap 1 → n.
				-->
				{@const half = Math.ceil(section.rows.length / 2)}
				<div class="grid items-start px-4 lg:grid-cols-2 lg:gap-x-10">
					{#each [section.rows.slice(0, half), section.rows.slice(half)] as column, columnIndex (columnIndex)}
						<div
							class={`divide-y ${presentation.dividerClassName} ${
								columnIndex === 0 && half < section.rows.length
									? 'border-b border-surface-overlay lg:border-b-0'
									: ''
							}`}
						>
							{#each column as row (row.label)}
								{@render metricRow(row)}
							{/each}
						</div>
					{/each}
				</div>
			{:else}
				<div class={`divide-y ${presentation.dividerClassName} px-4`}>
					{#each section.rows as row (row.label)}
						{@render metricRow(row)}
					{/each}
				</div>
			{/if}
		</section>
	{/each}

	{#if canToggle}
		<button
			type="button"
			onclick={() => (isExpanded = !isExpanded)}
			aria-expanded={isExpanded}
			class="flex cursor-pointer items-center gap-1 px-4 py-2.5 text-left text-xs font-medium text-brand-primary-strong transition-colors hover:text-brand-primary-pressed"
		>
			{#if isExpanded}
				<IconCaretUp class="size-3.5" />
				Ringkas parameter
			{:else}
				<IconCaretDown class="size-3.5" />
				Lihat semua ({rowCount})
			{/if}
		</button>
	{/if}
</article>
