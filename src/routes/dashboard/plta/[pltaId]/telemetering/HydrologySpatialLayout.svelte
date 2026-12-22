<script lang="ts">
	import IconExternalLink from '~icons/ph/arrow-square-out-light';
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
		/**
		 * Legenda penanda sumber, di antara citra bendungan dan kartu zona —
		 * tepat di atas angka yang ditandainya (permintaan tim 15 Des 2026;
		 * dulu di kepala halaman dan dinilai terlalu jauh dari datanya).
		 */
		legend?: Snippet;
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
		emptyMessage,
		legend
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
		fotonya ada di `features/plta/dam/`.
	-->
	<div>
		{#if legend}
			<div class="mb-3">{@render legend()}</div>
		{/if}
		<div
			class={`frame grid divide-y divide-border-subtle lg:divide-x lg:divide-y-0 ${isSingleZone ? '' : 'lg:grid-cols-3'}`}
		>
			{@render zoneCards()}
		</div>
	</div>
	<div class="mt-4">
		<GenericHydrologySchematic {plantName} />
	</div>
{:else}
	<!--
		Citra dan ketiga zona dua frame terpisah; legenda sumber di antaranya,
		tepat di atas angka yang ditandainya.
	-->
	<div>
		<div class="overflow-hidden rounded-lg">
			<DamHydrologyMap
				{imagery}
				{activeZone}
				onActiveZoneChange={(zone) => (activeZone = zone)}
				onImageError={() => (failedImageUrl = imagery.imageUrl)}
				onZoneSelect={selectZone}
			/>
		</div>
		<!--
			Tautan peta di sini, bukan melayang di atas citra: di Jelok ia menimpa
			penanda Hilir (22 Des 2026).
		-->
		<div class="my-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5">
			<div>{@render legend?.()}</div>
			<a
				href={imagery.mapUrl}
				target="_blank"
				rel="noreferrer"
				class="inline-flex items-center gap-1 text-compact font-medium text-brand-primary-strong hover:text-brand-primary-pressed"
			>
				Buka peta satelit
				<IconExternalLink class="size-4" aria-hidden="true" />
			</a>
		</div>
		<div
			class={`frame grid divide-y divide-border-subtle lg:divide-x lg:divide-y-0 ${isSingleZone ? '' : 'lg:grid-cols-3'}`}
		>
			{@render zoneCards()}
		</div>
	</div>
{/if}
