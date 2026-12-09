<script lang="ts">
	import type { Snippet } from 'svelte';
	import { HYDROLOGY_ZONES, getDamImagery, type HydrologyZone, type Plant } from '$features/plta';
	import DamHydrologyMap from '$features/plta/components/DamHydrologyMap.svelte';
	import type { DailyTelemetryUploadTarget } from '$features/telemetry-upload';
	import GenericHydrologySchematic from './GenericHydrologySchematic.svelte';
	import HydrologyMetricCard from './HydrologyMetricCard.svelte';
	import type { MetricSection } from './presentation';

	interface Props {
		plant: Pick<Plant, 'code' | 'name'>;
		plantName: string;
		upstreamSections: MetricSection[];
		damSections: MetricSection[];
		downstreamSections: MetricSection[];
		/** Tanpa ini tombol "Input data" tidak dirender — dipakai untuk Viewer. */
		onUpload?: (target: DailyTelemetryUploadTarget) => void;
		/** Kontrol tambahan pada zona tertentu; zona lain tidak terpengaruh. */
		zoneControls?: Partial<Record<HydrologyZone, Snippet>>;
		/** Kunci metrik tempat kontrol zona ditempelkan; lihat `HydrologyMetricCard`. */
		zoneControlBeforeKeys?: Partial<Record<HydrologyZone, string>>;
		/** Aksi di sebelah judul tiap kartu zona; menerima zona kartunya. */
		zoneAction?: Snippet<[HydrologyZone]>;
		/** Zona yang ditampilkan (mode tampilan); bawaannya ketiganya. */
		zones?: readonly HydrologyZone[];
		/** Baris sudah disaring mode tampilan; lihat `HydrologyMetricCard`. */
		isFiltered?: boolean;
		/** Pesan kartu yang tidak punya baris setelah disaring. */
		emptyMessage?: string;
	}

	let {
		plant,
		plantName,
		upstreamSections,
		damSections,
		downstreamSections,
		onUpload,
		zoneControls,
		zoneControlBeforeKeys,
		zoneAction,
		zones = HYDROLOGY_ZONES,
		isFiltered = false,
		emptyMessage
	}: Props = $props();

	/** Satu zona saja: kartunya selebar halaman dan barisnya dua kolom. */
	const isSingleZone = $derived(zones.length === 1);

	let activeZone = $state<HydrologyZone | null>(null);
	let failedImageUrl = $state<string | null>(null);

	// Kartu diikat supaya memilih zona di peta bisa memindahkan fokus ke kartunya.
	let cardElements = $state<Record<HydrologyZone, HTMLElement | null>>({
		upstream: null,
		dam: null,
		downstream: null
	});

	const imagery = $derived(getDamImagery(plant));
	const imageLoadFailed = $derived(Boolean(imagery && failedImageUrl === imagery.imageUrl));

	const sectionsByZone = $derived<Record<HydrologyZone, MetricSection[]>>({
		upstream: upstreamSections,
		dam: damSections,
		downstream: downstreamSections
	});

	function selectZone(zone: HydrologyZone) {
		activeZone = zone;
		const card = cardElements[zone];
		card?.focus({ preventScroll: true });
		card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
	}

	function changeHighlight(zone: HydrologyZone, isHighlighted: boolean) {
		if (isHighlighted) {
			activeZone = zone;
			return;
		}
		if (activeZone === zone) activeZone = null;
	}
</script>

{#snippet zoneCards()}
	{#each zones as zone (zone)}
		{#snippet headerAction()}
			{@render zoneAction?.(zone)}
		{/snippet}
		<HydrologyMetricCard
			bind:element={cardElements[zone]}
			{zone}
			isHighlighted={activeZone === zone}
			onHighlightChange={(isHighlighted) => changeHighlight(zone, isHighlighted)}
			sections={sectionsByZone[zone]}
			zoneControl={zoneControls?.[zone]}
			zoneControlBeforeKey={zoneControlBeforeKeys?.[zone]}
			headerAction={zoneAction ? headerAction : undefined}
			{onUpload}
			{isFiltered}
			{emptyMessage}
			isWide={isSingleZone}
		/>
	{/each}
{/snippet}

{#if !imagery || imageLoadFailed}
	<!--
		Tanpa foto bendungan — atau ketika fotonya gagal dimuat — kartu berdiri
		sendiri dan skema generik yang menggantikan perannya sebagai penjelas
		urutan aliran. Inilah yang membuat fitur ini aman dirilis sebelum berkas
		fotonya ada di `static/dam/`.
	-->
	<!--
		`items-start`: tiap kartu setinggi jumlah parameternya sendiri. Tanpa itu
		grid meregangkan ketiganya setinggi kartu terpanjang, sehingga zona dengan
		10 parameter menyisakan ruang kosong sepanjang zona dengan 41 parameter.
	-->
	<div
		class={`grid items-start divide-y divide-border-subtle overflow-hidden rounded-xl border border-border-subtle bg-surface-raised lg:divide-x lg:divide-y-0 ${isSingleZone ? '' : 'lg:grid-cols-3'}`}
	>
		{@render zoneCards()}
	</div>
	<div class="mt-5">
		<GenericHydrologySchematic {plantName} />
	</div>
{:else}
	<div class="overflow-hidden rounded-xl border border-border-subtle bg-surface-raised">
		<DamHydrologyMap
			{imagery}
			{activeZone}
			onActiveZoneChange={(zone) => (activeZone = zone)}
			onImageError={() => (failedImageUrl = imagery.imageUrl)}
			onZoneSelect={selectZone}
		/>
		<div
			class={`grid items-start divide-y divide-border-subtle border-t border-border-subtle lg:divide-x lg:divide-y-0 ${isSingleZone ? '' : 'lg:grid-cols-3'}`}
		>
			{@render zoneCards()}
		</div>
	</div>
{/if}
