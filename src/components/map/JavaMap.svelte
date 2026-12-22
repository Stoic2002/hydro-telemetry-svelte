<script lang="ts">
	import type { Snippet } from 'svelte';
	import { geoMercator, geoPath } from 'd3-geo';
	import type { FeatureCollection, Geometry, GeoJsonProperties, LineString } from 'geojson';
	import IconCloudRain from '~icons/ph/cloud-rain-light';

	import Badge from '$components/controls/Badge.svelte';
	import MapSkeleton from '$components/skeletons/MapSkeleton.svelte';
	import { createMeasuredRainQuery, type MeasuredRain } from '$features/monitoring';
	import {
		createPlantCatalogQuery,
		getPLTAErrorMessage,
		getPlantDisplayName
	} from '$features/plta';
	import { formatTimeWIB } from '$shared/lib/date';
	import { formatMetric } from '$shared/utils/number';
	import { getLabelCoordinate } from './label-placement';
	import { placeMarkerLabels } from './marker-label-placement';
	import { spreadMarkers, type SpreadMarker } from './marker-spread';
	import { fitAboveOverlay } from './projection';
	import InfoTip from '$components/ui/InfoTip.svelte';
	import { CLOUD_TIERS } from './cloud-mask';
	import {
		MEASURED_RAIN_COLOR,
		RAIN_LEVELS,
		describeMeasuredRain,
		rainLevel
	} from './measured-rain';
	import { createCloudImageryQuery, createMapLayersQuery, type RiverProperties } from './queries';

	interface Props {
		onPLTAClick: (pltaId: string) => void;
		showPrecipitation?: boolean;
		projectionConfig?: { center?: [number, number]; scale?: number };
		/**
		 * Kartu yang menempel di dasar peta, kiri kolom Awan Hujan/Legenda — di
		 * Overview: ringkasan hidrologi seluruh PLTA. Bagian bawah peta adalah laut
		 * di selatan Jawa. Hanya dari `lg`: di layar sempit kartu menutupi peta,
		 * jadi pemanggil menaruhnya di bawah peta.
		 */
		bottomOverlay?: Snippet;
	}

	let { onPLTAClick, showPrecipitation = false, projectionConfig, bottomOverlay }: Props = $props();

	/**
	 * `react-simple-maps` tidak punya padanan Svelte, jadi `d3-geo` dipakai
	 * langsung: `geoMercator()` untuk proyeksi dan `geoPath()` untuk menghasilkan
	 * atribut `d`. Library itu sendiri sebenarnya pembungkus tipis di atas kedua
	 * fungsi ini, jadi hasilnya justru lebih sedikit lapisan.
	 */

	// Bounding box di sekitar Jawa Tengah dengan skala besar untuk tampilan luas.
	const DEFAULT_PROJECTION = {
		scale: 22000,
		center: [110.1, -7.42] as [number, number]
	};

	const MAP_VIEWBOX = { width: 800, height: 600 } as const;

	const CITY_LABEL_OFFSETS: Record<string, { x: number; y: number }> = {
		'Kota Magelang': { x: -36, y: 11 },
		'Kota Pekalongan': { x: -4, y: -15 },
		'Kota Salatiga': { x: 13, y: 12 },
		'Kota Semarang': { x: 13, y: -14 },
		'Kota Surakarta': { x: 15, y: -10 },
		'Kota Tegal': { x: -14, y: -13 }
	};

	const plantsQuery = createPlantCatalogQuery();
	const mapLayersQuery = createMapLayersQuery();
	const cloudQuery = createCloudImageryQuery(() => showPrecipitation);

	let hoveredId = $state<string | null>(null);
	/** Dipisahkan dari hover agar cincin fokus hanya tampil untuk keyboard. */
	let focusedId = $state<string | null>(null);
	/**
	 * Sakelar citra awan dikendalikan operator setelah peta tampil, tetapi nilai
	 * awalnya mengikuti prop. `$derived` yang bisa ditulis ulang memberi keduanya:
	 * ia disetel ulang saat prop berubah, dan tetap boleh diubah dari sakelar.
	 */
	let isPrecipitationVisible = $derived(showPrecipitation);

	let mapContainer = $state<HTMLDivElement | null>(null);
	let mapSize = $state<{ width: number; height: number }>({ ...MAP_VIEWBOX });

	const plantList = $derived(plantsQuery.data ?? []);

	/**
	 * Hujan dari penakar milik PLTA sendiri, pelengkap citra awan yang hanya
	 * perkiraan. Tidak bergantung pada sakelar Awan Hujan: sakelar itu mengatur
	 * lapisan citra, sedangkan hujan terukur ditempel di penanda PLTA.
	 */
	const measuredRainQuery = createMeasuredRainQuery(
		() => plantList.map((plant) => plant.riverBasinId).filter(Boolean),
		() => showPrecipitation
	);
	const measuredRainByPlant = $derived(
		new Map<string, MeasuredRain>((measuredRainQuery.data ?? []).map((rain) => [rain.pltaId, rain]))
	);
	/**
	 * Mengikuti urutan daftar PLTA dari server (`urutan`, Swagger 12 Nov 2026:
	 * jangan diurutkan ulang di FE) — dulu urut abjad nama. PLTA tanpa koordinat
	 * tetap masuk daftar walau tidak ada di peta.
	 */
	const measuredRainList = $derived(
		plantList.flatMap((plant) => {
			const rain = (measuredRainQuery.data ?? []).find((entry) => entry.pltaId === plant.id);
			return rain ? [{ plant, rain, description: describeMeasuredRain(rain) }] : [];
		})
	);
	/**
	 * Yang kering diringkas jadi satu baris; hanya yang hujan atau penakarnya
	 * diam yang dirinci. Dulu karena panelnya menimpa legenda di dalam peta;
	 * sejak keduanya di luar peta (13 Nov 2026), ringkasan tetap dipakai supaya
	 * kolom sampingnya tidak lebih tinggi dari peta.
	 */
	const dryRainEntries = $derived(
		measuredRainList.filter(({ description }) => description.tone === 'dry')
	);
	const notableRainEntries = $derived(
		measuredRainList.filter(({ description }) => description.tone !== 'dry')
	);

	const hasRainingMarker = $derived(
		measuredRainList.some(
			({ plant, rain }) =>
				rain.status === 'raining' && plant.latitude !== null && plant.longitude !== null
		)
	);
	const mapLayers = $derived(mapLayersQuery.data ?? null);
	const cloudImagery = $derived(cloudQuery.data ?? null);

	const cloudStatus = $derived(
		cloudQuery.isPending
			? cloudQuery.fetchStatus === 'idle'
				? 'idle'
				: 'loading'
			: cloudQuery.isError
				? 'error'
				: 'ready'
	);

	const isMapReady = $derived(Boolean(mapLayers && !plantsQuery.isPending));

	/**
	 * Lapisan hujan dimuat sesudah peta: citra awan dari NASA GIBS (±1–2 dtk)
	 * dan hujan terukur dari snapshot monitoring per Wilayah Sungai (±3 dtk di
	 * staging, 17 Des 2026, hampir seluruhnya menunggu server). Peta tidak
	 * ditahan; selama itu panel Awan Hujan menampilkan shimmer di tempat isinya
	 * dan pojok peta memberi tahu lapisannya menyusul. Dulu bagian Hujan terukur
	 * tidak dirender sama sekali sampai datanya ada, lalu muncul tiba-tiba.
	 */
	const isMeasuredRainLoading = $derived(
		measuredRainQuery.isPending && measuredRainQuery.fetchStatus !== 'idle'
	);
	const isCloudLoading = $derived(isPrecipitationVisible && cloudStatus === 'loading');
	const isRainLayerLoading = $derived(
		showPrecipitation && (isCloudLoading || isMeasuredRainLoading)
	);

	$effect(() => {
		const container = mapContainer;
		if (!container || !isMapReady) return;

		const updateMapSize = ({ width, height }: { width: number; height: number }) => {
			const nextWidth = Math.max(1, Math.round(width));
			const nextHeight = Math.max(1, Math.round(height));
			if (mapSize.width === nextWidth && mapSize.height === nextHeight) return;
			mapSize = { width: nextWidth, height: nextHeight };
		};

		updateMapSize(container.getBoundingClientRect());
		const observer = new ResizeObserver(([entry]) => {
			if (entry) updateMapSize(entry.contentRect);
		});
		observer.observe(container);

		return () => observer.disconnect();
	});

	/**
	 * Tinggi kartu yang menempel di dasar peta (0 saat tersembunyi di bawah
	 * `lg`). Proyeksi menyesuaikan diri supaya seluruh penanda PLTA berada di
	 * atas kartu — lihat `fitAboveOverlay`.
	 */
	let bottomOverlayHeight = $state(0);

	/** Ruang label nama di atas penanda dan lingkaran penanda di bawah titiknya. */
	const MARKER_LABEL_SPACE_PX = 26;
	const MARKER_RADIUS_SPACE_PX = 14;
	/** Batas utara dan selatan Jawa Tengah, dipakai bila belum ada PLTA berkoordinat. */
	const FALLBACK_LATITUDES = [-6.4, -8.2] as const;

	function buildProjection(scale: number, offsetY: number) {
		const config = projectionConfig ?? DEFAULT_PROJECTION;
		// Tanpa geseran ke kiri: panel Awan Hujan dan legenda kini di luar peta
		// (review klien 13 Nov 2026), jadi tidak ada daratan yang tertutup.
		const center = config.center ?? DEFAULT_PROJECTION.center;

		return geoMercator()
			.center(center)
			.scale(scale)
			.translate([mapSize.width / 2, mapSize.height / 2 + offsetY]);
	}

	const projection = $derived.by(() => {
		const config = projectionConfig ?? DEFAULT_PROJECTION;
		const viewportScale = Math.min(
			mapSize.width / MAP_VIEWBOX.width,
			mapSize.height / MAP_VIEWBOX.height
		);
		const effectiveScale = (config.scale ?? DEFAULT_PROJECTION.scale) * viewportScale;
		const base = buildProjection(effectiveScale, 0);

		// Rentang y isi peta pada proyeksi dasar: penanda PLTA, atau batas
		// provinsi selama katalog PLTA belum berkoordinat.
		const plantYs = plantList.flatMap((plant) =>
			plant.longitude === null || plant.latitude === null
				? []
				: [base([plant.longitude, plant.latitude])?.[1] ?? Number.NaN]
		);
		const ys = (
			plantYs.length > 0
				? plantYs
				: FALLBACK_LATITUDES.map((latitude) => base([110, latitude])?.[1] ?? Number.NaN)
		).filter(Number.isFinite);
		if (ys.length === 0) return base;

		const fit = fitAboveOverlay({
			mapHeight: mapSize.height,
			overlayHeight: bottomOverlayHeight,
			contentTop: Math.min(...ys) - MARKER_LABEL_SPACE_PX,
			contentBottom: Math.max(...ys) + MARKER_RADIUS_SPACE_PX
		});
		if (fit.scaleFactor === 1 && fit.offsetY === 0) return base;
		return buildProjection(effectiveScale * fit.scaleFactor, fit.offsetY);
	});

	const path = $derived(geoPath(projection));

	// Pengelompokan 555 fitur sungai hanya bergantung pada datanya, bukan pada
	// ukuran peta maupun penanda yang sedang disorot.
	const riverLayers = $derived.by(() => {
		const rivers = mapLayers?.rivers;
		if (!rivers) return null;

		const byOrder = (
			predicate: (order: number) => boolean
		): FeatureCollection<LineString, RiverProperties> => ({
			type: 'FeatureCollection',
			features: rivers.features.filter((feature) => predicate(feature.properties.strahlerOrder))
		});

		return {
			tributaries: byOrder((order) => order === 4),
			secondaryRivers: byOrder((order) => order === 5),
			primaryRivers: byOrder((order) => order >= 6)
		};
	});

	// Centroid dihitung dari 6.069 titik dan tidak bergantung pada ukuran peta,
	// jadi cukup sekali per kumpulan data.
	const regencyLabels = $derived.by(() => {
		const regencies = mapLayers?.regencies;
		if (!regencies) return [];

		return regencies.features.flatMap((feature) => {
			const name = String(feature.properties?.namobj || feature.properties?.wadmkk || '').trim();
			if (!name) return [];

			const coordinate = getLabelCoordinate(feature.geometry);
			return coordinate ? [{ name, coordinate }] : [];
		});
	});

	const labelResponsiveFactor = $derived(
		mapSize.width < 480 ? 0.62 : mapSize.width < 768 ? 0.78 : 1
	);
	const labelFontSize = $derived(mapSize.width < 480 ? 5.8 : mapSize.width < 768 ? 7 : 8.5);

	/**
	 * Posisi layar tiap penanda PLTA. Yang berdempet disebar melingkar dan diberi
	 * garis ke koordinat aslinya (lihat `marker-spread.ts`); dihitung ulang saat
	 * proyeksi berubah karena jaraknya diukur dalam piksel.
	 */
	const markerPositions = $derived.by(() => {
		const points = plantList.flatMap((plant) => {
			if (plant.longitude === null || plant.latitude === null) return [];
			const position = projection([plant.longitude, plant.latitude]);
			if (!position || !Number.isFinite(position[0]) || !Number.isFinite(position[1])) return [];
			return [{ id: plant.id, x: position[0], y: position[1] }];
		});
		return new Map<string, SpreadMarker>(
			spreadMarkers(points).map((marker) => [marker.id, marker])
		);
	});

	/**
	 * Lebar nama PLTA terukur, dengan fonta yang sama seperti `<text>` di bawah.
	 * Perkiraan per huruf meleset untuk nama berhuruf lebar, dan klaster
	 * Banjarnegara masih bertempelan (review klien 13 Nov 2026). Tanpa kanvas
	 * (mis. jsdom) kembali ke perkiraan di `marker-label-placement.ts`.
	 */
	let labelMeasure: CanvasRenderingContext2D | null | undefined;
	function measureLabelWidth(text: string): number | undefined {
		if (typeof document === 'undefined') return undefined;
		if (labelMeasure === undefined) {
			try {
				labelMeasure = document.createElement('canvas').getContext('2d');
			} catch {
				labelMeasure = null;
			}
			if (labelMeasure) {
				const family =
					getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim() ||
					'sans-serif';
				labelMeasure.font = `600 10.5px ${family}`;
			}
		}
		const width = labelMeasure?.measureText(text).width;
		return width && Number.isFinite(width) ? width : undefined;
	}

	/** Sisi nama tiap penanda supaya nama tidak saling tindih (temuan QA T10). */
	const labelPlacements = $derived(
		placeMarkerLabels(
			plantList.flatMap((plant) => {
				const marker = markerPositions.get(plant.id);
				if (!marker) return [];
				const text = getPlantDisplayName(plant);
				return [{ id: plant.id, x: marker.x, y: marker.y, text, width: measureLabelWidth(text) }];
			})
		)
	);

	const hoveredPlant = $derived(
		hoveredId ? (plantList.find((plant) => plant.id === hoveredId) ?? null) : null
	);

	const isCloudLayerVisible = $derived(
		showPrecipitation && isPrecipitationVisible && cloudStatus === 'ready' && cloudImagery !== null
	);

	/** Sudut gambar awan di proyeksi peta; keduanya Mercator, jadi cukup dua titik. */
	const cloudImageBox = $derived.by(() => {
		if (!cloudImagery) return null;
		const { west, east, north, south } = cloudImagery.bounds;
		const northWest = projection([west, north]);
		const southEast = projection([east, south]);
		if (!northWest || !southEast) return null;

		return {
			x: northWest[0],
			y: northWest[1],
			width: southEast[0] - northWest[0],
			height: southEast[1] - northWest[1]
		};
	});

	/**
	 * Satu piksel Himawari (±2 km) tergambar belasan piksel layar. Tanpa
	 * pelunakan, awan tampil sebagai blok-blok bersudut tajam yang menutupi
	 * penanda dan nama PLTA. Kabur selebar setengah piksel citra membulatkan
	 * tepinya tanpa menggeser letak awannya.
	 */
	const mapId = $props.id();
	const cloudFilterId = `cloud-soften-${mapId}`;
	const cloudBlur = $derived(
		cloudImagery && cloudImageBox ? (cloudImageBox.width / cloudImagery.pixelWidth) * 0.5 : 0
	);

	const hasError = $derived(mapLayersQuery.isError || plantsQuery.isError);

	function shapePath(
		geography: FeatureCollection<Geometry, GeoJsonProperties>
	): string | undefined {
		return path(geography) ?? undefined;
	}
</script>

<!--
	Poligon kabupaten di `central-java-regencies.json` berputar berlawanan arah
	jarum jam (konvensi GeoJSON RFC 7946), sedangkan `d3-geo` membaca cincin
	seperti itu sebagai "seluruh bola dunia kecuali poligon ini". Hasilnya isian
	di sini menutupi seluruh bidang peta, bukan hanya Jawa Tengah — dan clip-path
	yang dulu memakai bentuk yang sama tidak pernah memotong apa pun.

	Itu dibiarkan dengan sengaja: isian ini berfungsi sebagai latar peta, dan
	overlay awan memang ingin terlihat sampai ke laut dan provinsi tetangga.
	Kalau suatu saat butuh bentuk Jawa Tengah yang benar (clip, isian terpisah),
	balik dulu urutan titik tiap cincin, misalnya dengan memeriksa
	`geoArea(feature) > 2 * Math.PI`.
-->
{#snippet centralJavaShape(fill: string, outline: string)}
	{#if mapLayers}
		{@const d = shapePath(mapLayers.regencies)}
		<g pointer-events="none">
			<path {d} fill="none" stroke={outline} stroke-width={3} stroke-linejoin="round" />
			<path {d} {fill} />
		</g>
	{/if}
{/snippet}

{#snippet cloudTierSwatch(sizeClass: string)}
	<!-- Dari tingkat teringan ke terberat, kiri ke kanan. -->
	<div
		class={`flex shrink-0 overflow-hidden rounded-sm opacity-50 ${sizeClass}`}
		aria-hidden="true"
	>
		{#each [...CLOUD_TIERS].reverse() as tier (tier.tier)}
			<div class="h-full flex-1" style:background-color={tier.color}></div>
		{/each}
	</div>
{/snippet}

{#if hasError}
	<div class="flex min-h-[420px] flex-col items-center justify-center gap-3 text-center">
		<p class="text-sm font-medium text-status-danger-strong">
			{mapLayersQuery.isError
				? 'Data batas wilayah peta gagal dimuat.'
				: getPLTAErrorMessage(plantsQuery.error)}
		</p>
		<button
			type="button"
			onclick={() => {
				if (mapLayersQuery.isError) void mapLayersQuery.refetch();
				else void plantsQuery.refetch();
			}}
			class="btn btn-ghost btn-sm text-status-danger-strong"
		>
			{mapLayersQuery.isError ? 'Muat ulang peta' : 'Muat ulang data PLTA'}
		</button>
	</div>
{:else if !mapLayers || plantsQuery.isPending}
	<MapSkeleton />
{:else}
	<!--
		Peta dan kolom sampingnya (Awan Hujan + Legenda). Review klien 13 Nov
		2026: kedua panel itu di luar peta — dulu melayang di sisi kanan peta dan
		menutupi daratan, sehingga pusat peta harus digeser ke kiri. Di bawah `lg`
		kolomnya turun ke bawah peta.
	-->
	<div class="flex w-full min-w-0 flex-col gap-4 lg:flex-row lg:items-start">
		<div
			bind:this={mapContainer}
			class="frame relative flex h-[clamp(280px,55vw,560px)] w-full min-w-0 flex-1 items-center justify-center select-none"
		>
			<svg
				width={mapSize.width}
				height={mapSize.height}
				viewBox={`0 0 ${mapSize.width} ${mapSize.height}`}
				class="block h-full w-full"
			>
				{@render centralJavaShape(isCloudLayerVisible ? '#f1f1f1' : '#f9f9f9', '#c7c7c7')}

				{#if isCloudLayerVisible && cloudImagery && cloudImageBox}
					<!--
					Satu gambar untuk seluruh petak: petak-petaknya sudah digabung di
					kanvas saat awannya dipisahkan dari latar, jadi tidak ada sambungan
					antarpetak yang bisa meninggalkan garis rambut.
				-->
					<!--
					Sengaja tidak dipotong ke batas Jawa Tengah: awan di atas laut dan
					provinsi tetangga menunjukkan badai yang sedang mendekat.
				-->
					<!--
					Opasitas 0,5 (dulu 0,72): pada 0,72 awan oranye/ungu menenggelamkan
					penanda, nama PLTA, dan batas kabupaten di bawahnya.
				-->
					<defs>
						<filter id={cloudFilterId} x="-5%" y="-5%" width="110%" height="110%">
							<feGaussianBlur stdDeviation={cloudBlur} />
						</filter>
					</defs>
					<g aria-label="Citra awan hujan Himawari terbaru" opacity={0.5} pointer-events="none">
						<image
							filter={`url(#${cloudFilterId})`}
							href={cloudImagery.imageUrl}
							x={cloudImageBox.x}
							y={cloudImageBox.y}
							width={cloudImageBox.width}
							height={cloudImageBox.height}
							preserveAspectRatio="none"
						/>
					</g>
				{/if}

				<!-- Batas kabupaten/kota. -->
				<g pointer-events="none" aria-label="Batas kabupaten dan kota di Jawa Tengah">
					{#each mapLayers.regencies.features as feature, index (index)}
						<path
							d={path(feature) ?? undefined}
							fill="transparent"
							stroke="#6e6e6e"
							stroke-width={0.42}
							vector-effect="non-scaling-stroke"
						/>
					{/each}
				</g>

				{#if riverLayers}
					<g
						aria-label="Jaringan aliran sungai Jawa Tengah"
						fill="none"
						stroke-linecap="round"
						stroke-linejoin="round"
						pointer-events="none"
					>
						<path
							d={path(riverLayers.tributaries) ?? undefined}
							stroke="var(--color-map-river)"
							stroke-opacity={0.68}
							stroke-width={0.85}
							vector-effect="non-scaling-stroke"
						/>
						<path
							d={path(riverLayers.secondaryRivers) ?? undefined}
							stroke="#0284c7"
							stroke-opacity={0.86}
							stroke-width={1.4}
							vector-effect="non-scaling-stroke"
						/>
						<path
							d={path(riverLayers.primaryRivers) ?? undefined}
							stroke="#0369a1"
							stroke-width={2.1}
							vector-effect="non-scaling-stroke"
						/>
					</g>
				{/if}

				<g aria-label="Nama kabupaten dan kota di Jawa Tengah" pointer-events="none">
					{#each regencyLabels as label, index (`${label.name}-${index}`)}
						{@const centroid = projection(label.coordinate)}
						{#if centroid && Number.isFinite(centroid[0]) && Number.isFinite(centroid[1])}
							{@const offset = CITY_LABEL_OFFSETS[label.name]}
							{@const labelX = centroid[0] + (offset?.x ?? 0) * labelResponsiveFactor}
							{@const labelY = centroid[1] + (offset?.y ?? 0) * labelResponsiveFactor}
							{@const isCity = label.name.startsWith('Kota ')}
							<g>
								{#if offset}
									<!-- Garis penghubung ke centroid asli, untuk label yang digeser. -->
									<line
										x1={centroid[0]}
										y1={centroid[1]}
										x2={labelX}
										y2={labelY}
										stroke="#6e6e6e"
										stroke-opacity={0.72}
										stroke-width={0.65}
										vector-effect="non-scaling-stroke"
									/>
								{/if}
								<text
									x={labelX}
									y={labelY}
									text-anchor="middle"
									dominant-baseline="central"
									fill="#6e6e6e"
									style:font-family="var(--font-sans)"
									font-size={labelFontSize}
									font-weight={500}
									letter-spacing={0.08}
									stroke="#ffffff"
									stroke-opacity={0.94}
									stroke-width={2.5}
									stroke-linejoin="round"
									paint-order="stroke"
								>
									{#if isCity}
										<tspan x={labelX} dy={-labelFontSize * 0.42} font-size={labelFontSize * 0.72}>
											Kota
										</tspan>
										<tspan x={labelX} dy={labelFontSize * 0.92}>{label.name.slice(5)}</tspan>
									{:else}
										{label.name}
									{/if}
								</text>
							</g>
						{/if}
					{/each}
				</g>

				<!--
				Garis penghubung penanda yang disebar, digambar lebih dulu supaya berada
				di bawah seluruh penanda. Titik kecil di ujungnya = koordinat asli.
			-->
				<g pointer-events="none" aria-hidden="true">
					{#each markerPositions.values() as marker (marker.id)}
						{#if marker.isDisplaced}
							<line
								x1={marker.anchorX}
								y1={marker.anchorY}
								x2={marker.x}
								y2={marker.y}
								stroke="#6e6e6e"
								stroke-opacity={0.7}
								stroke-width={1}
							/>
							<circle cx={marker.anchorX} cy={marker.anchorY} r={2} fill="#6e6e6e" />
						{/if}
					{/each}
				</g>

				{#each plantList as plant (plant.id)}
					{#if plant.longitude !== null && plant.latitude !== null}
						{@const marker = markerPositions.get(plant.id)}
						{@const position = marker ? [marker.x, marker.y] : null}
						{#if position}
							{@const isHighlighted = hoveredId === plant.id}
							{@const isFocused = focusedId === plant.id}
							{@const statusColor = plant.isActive ? '#0891b2' : '#9b9b9b'}
							{@const plantName = getPlantDisplayName(plant)}
							{@const rain = measuredRainByPlant.get(plant.id)}
							{@const isRaining = rain?.status === 'raining'}
							{@const label = labelPlacements.get(plant.id)}
							<g
								transform={`translate(${position[0]} ${position[1]})`}
								role="button"
								tabindex="0"
								aria-label={`Buka telemetering ${plantName}${
									rain ? `. ${describeMeasuredRain(rain).spoken}` : ''
								}`}
								onclick={() => onPLTAClick(plant.id)}
								onpointerenter={() => (hoveredId = plant.id)}
								onpointerleave={() => (hoveredId = null)}
								onfocus={() => {
									focusedId = plant.id;
									hoveredId = plant.id;
								}}
								onblur={() => {
									focusedId = null;
									hoveredId = null;
								}}
								onkeydown={(event) => {
									if (event.key !== 'Enter' && event.key !== ' ') return;
									// Spasi menggulirkan halaman bila tidak dicegat.
									event.preventDefault();
									onPLTAClick(plant.id);
								}}
								class="cursor-pointer outline-none"
							>
								{#if isFocused}
									<circle
										r={26}
										fill="none"
										stroke="var(--color-brand-primary-strong)"
										stroke-width={2}
										stroke-dasharray="4 3"
									/>
								{/if}
								<circle
									r={isHighlighted ? 20 : 12}
									fill={statusColor}
									fill-opacity={isHighlighted ? 0.2 : 0.1}
								/>
								{#if isRaining}
									{@const ring = RAIN_LEVELS[rainLevel(rain?.peak?.total ?? 0)]}
									<!--
									Cincin + tetes: bentuk, bukan hanya warna, yang membedakan
									PLTA yang sedang hujan dan selebat apa. Angkanya ada di tooltip.
								-->
									<circle
										r={ring.radius + (isHighlighted ? 3 : 0)}
										fill={MEASURED_RAIN_COLOR}
										fill-opacity={ring.fillOpacity}
										stroke={MEASURED_RAIN_COLOR}
										stroke-width={ring.strokeWidth}
									/>
									<path
										d="M 0 -5 C 0 -5 -4 0 -4 2.5 A 4 4 0 0 0 4 2.5 C 4 0 0 -5 0 -5 Z"
										transform={`translate(${ring.radius + (isHighlighted ? 2 : 0)} ${-ring.radius + (isHighlighted ? 0 : 2)})`}
										fill={MEASURED_RAIN_COLOR}
										stroke="#ffffff"
										stroke-width={1.5}
									/>
								{/if}
								<circle
									r={isHighlighted ? 7 : 5}
									fill={statusColor}
									stroke="#ffffff"
									stroke-width={2}
								/>
								<!--
								Nama PLTA lebih tegas daripada nama kabupaten (abu, 500) dan diberi
								halo putih: dulu keduanya setara dan nama PLTA tenggelam di klaster
								Wonosobo–Banjarnegara. Kontrasnya penuh, tanpa opacity.
							-->
								<!--
								Sisi nama dipilih per penanda (`marker-label-placement.ts`); saat
								disorot, nama hanya bergeser menjauh dari titik yang membesar.
							-->
								<text
									text-anchor={label?.anchor ?? 'middle'}
									x={(label?.x ?? 0) * (isHighlighted ? 1.5 : 1)}
									y={label
										? label.y +
											(isHighlighted && label.side === 'top'
												? -8
												: isHighlighted && label.side === 'bottom'
													? 6
													: 0)
										: isHighlighted
											? -26
											: -16}
									aria-hidden="true"
									stroke="#ffffff"
									stroke-width={3}
									stroke-linejoin="round"
									paint-order="stroke"
									class={`font-sans font-semibold transition-all ${
										isHighlighted
											? 'fill-text-primary text-[12px]'
											: 'fill-text-strong text-[10.5px]'
									}`}
								>
									{plantName}
								</text>
							</g>
						{/if}
					{/if}
				{/each}
			</svg>

			{#if hoveredPlant}
				<div
					class="menu pointer-events-none absolute inset-x-3 top-3 p-3 sm:inset-x-auto sm:top-4 sm:left-4 sm:min-w-[250px] sm:p-4"
				>
					<div class="mb-3 flex items-start justify-between gap-3">
						<h4 class="min-w-0 font-sans text-sm font-semibold text-text-strong">
							{getPlantDisplayName(hoveredPlant)}
						</h4>
						<Badge tone={hoveredPlant.isActive ? 'green' : 'slate'}>
							{hoveredPlant.isActive ? 'Aktif' : 'Tidak aktif'}
						</Badge>
					</div>
					<div class="space-y-2">
						<div class="flex items-center justify-between gap-3">
							<span class="text-xs text-text-muted">Kode</span>
							<span class="metric-value text-sm">{hoveredPlant.code}</span>
						</div>
						<div class="flex items-center justify-between gap-3">
							<span class="text-xs text-text-muted">Kapasitas</span>
							<span class="metric-value text-sm">
								{formatMetric(hoveredPlant.capacityMw, 1)}<span class="metric-unit ml-1">MW</span>
							</span>
						</div>
						{#if measuredRainByPlant.get(hoveredPlant.id)}
							{@const description = describeMeasuredRain(measuredRainByPlant.get(hoveredPlant.id)!)}
							<div class="flex items-center justify-between gap-3">
								<span class="text-xs text-text-muted">Hujan terukur</span>
								<span
									class={`text-right text-xs font-medium ${
										description.tone === 'stale'
											? 'text-status-warning-strong'
											: description.tone === 'rain'
												? 'text-text-primary'
												: 'text-text-secondary'
									}`}
								>
									{description.text}
								</span>
							</div>
						{/if}
						<div class="flex items-center justify-between gap-3">
							<span class="text-xs text-text-muted">Koordinat</span>
							<span class="text-right font-mono text-xs text-text-secondary">
								{hoveredPlant.latitude?.toFixed(4)}, {hoveredPlant.longitude?.toFixed(4)}
							</span>
						</div>
					</div>
					<div
						class="mt-4 flex items-center gap-1 border-t border-border-subtle pt-3 text-xs font-medium text-brand-primary-strong"
					>
						Klik untuk detail telemetering →
					</div>
				</div>
			{/if}

			{#if isRainLayerLoading}
				<!-- Kanan atas: kiri atas dipakai kartu sorot PLTA, kiri bawah penunjuk utara. -->
				<div
					class="pointer-events-none absolute top-3 right-3 z-10 flex items-center gap-2 rounded-full bg-surface-raised/90 px-3 py-1.5 text-xs text-text-muted backdrop-blur-sm sm:top-4 sm:right-4"
				>
					<span aria-hidden="true" class="size-2 animate-pulse rounded-full bg-brand-primary-strong"
					></span>
					Memuat lapisan hujan…
				</div>
			{/if}

			{#if plantList.length === 0}
				<div
					class="absolute inset-x-4 top-4 rounded-lg bg-surface-raised/95 px-4 py-3 text-center text-sm text-text-muted backdrop-blur-sm"
				>
					Belum ada PLTA yang dapat ditampilkan pada peta.
				</div>
			{/if}

			<!--
			Penunjuk utara (review klien 13 Nov 2026). Proyeksinya Mercator tanpa
			rotasi, jadi utara selalu tepat ke atas. Pojok kiri bawah: kiri atas
			dipakai kartu sorot PLTA.
		-->
			<div
				role="img"
				aria-label="Arah utara ke atas"
				class={`pointer-events-none absolute bottom-3 left-3 z-10 flex flex-col items-center sm:bottom-4 sm:left-4 ${bottomOverlay ? 'lg:hidden' : ''}`}
			>
				<span class="font-sans text-2xs leading-none font-semibold text-text-strong">U</span>
				<svg width="22" height="30" viewBox="0 0 22 30" aria-hidden="true" class="mt-0.5">
					<path
						d="M11 1 L19 27 L11 21 L3 27 Z"
						fill="#ffffff"
						stroke="var(--color-text-secondary)"
						stroke-width="1.2"
						stroke-linejoin="round"
					/>
					<path d="M11 1 L11 21 L3 27 Z" fill="var(--color-text-secondary)" />
				</svg>
			</div>

			{#if bottomOverlay}
				<div
					class="pointer-events-none absolute right-3 bottom-3 left-3 z-10 hidden lg:block xl:right-4 xl:bottom-4 xl:left-4"
				>
					<!--
					Selebar isinya, rata kiri — bukan merentang sampai kolom kanan. Kartu
					yang merentang menutupi penanda di pantai selatan (Wonogiri, x ≈ 75%
					lebar peta); isi kartunya hanya ±640px.
				-->
					<div class="pointer-events-auto w-fit max-w-full" bind:clientHeight={bottomOverlayHeight}>
						{@render bottomOverlay()}
					</div>
				</div>
			{/if}
		</div>

		<!--
			Kolom samping di luar peta: Awan Hujan lalu Legenda. Di `sm`–`lg` keduanya
			berdampingan di bawah peta, di `lg` ke atas menumpuk di kanan peta.
		-->
		<aside
			aria-label="Lapisan dan legenda peta"
			class="flex w-full shrink-0 flex-col gap-4 sm:flex-row sm:items-start lg:w-[232px] lg:flex-col lg:items-stretch"
		>
			{#if showPrecipitation}
				<div class="panel min-w-0 flex-1 p-4 lg:flex-none">
					<div class="flex items-center justify-between gap-3">
						<span class="flex items-center gap-1.5 text-sm font-semibold text-text-primary">
							<IconCloudRain class="size-4 shrink-0 text-text-muted" aria-hidden="true" />
							Awan Hujan
							<InfoTip
								label="Keterangan citra awan hujan"
								text="Perkiraan dari suhu puncak awan (Himawari-9), bukan hujan terukur."
							/>
						</span>
						<button
							type="button"
							role="switch"
							aria-checked={isPrecipitationVisible}
							aria-label={isPrecipitationVisible
								? 'Matikan citra awan hujan'
								: 'Nyalakan citra awan hujan'}
							onclick={() => (isPrecipitationVisible = !isPrecipitationVisible)}
							class={`relative h-[18px] w-8 shrink-0 cursor-pointer rounded-full transition-colors ${
								isPrecipitationVisible ? 'bg-brand-primary-strong' : 'bg-border-strong'
							}`}
						>
							<span
								class={`absolute top-0.5 left-0.5 size-3.5 rounded-full bg-surface-raised transition-transform ${
									isPrecipitationVisible ? 'translate-x-[14px]' : 'translate-x-0'
								}`}
							></span>
						</button>
					</div>

					{#if isPrecipitationVisible}
						<div role="status" class="mt-3 border-t border-border-subtle pt-3">
							<p
								class="flex items-center justify-between gap-2 text-xs font-medium text-text-secondary"
							>
								<span>Citra terakhir</span>
								{#if cloudStatus === 'ready' && cloudImagery}
									<span class="font-mono text-xs text-text-primary tabular-nums">
										{formatTimeWIB(cloudImagery.time)} WIB
									</span>
								{:else if cloudStatus === 'error'}
									<span class="text-status-warning-strong">Tidak tersedia</span>
								{:else if cloudStatus === 'loading'}
									<span aria-hidden="true" class="skeleton-shimmer h-3.5 w-16 rounded"></span>
									<span class="sr-only">Memuat citra awan…</span>
								{/if}
							</p>
							{#if cloudStatus === 'loading'}
								<div aria-hidden="true" class="mt-2 flex flex-col gap-1.5">
									<div class="skeleton-shimmer h-1.5 w-full rounded-full"></div>
									<div class="flex justify-between">
										<div class="skeleton-shimmer h-3 w-14 rounded"></div>
										<div class="skeleton-shimmer h-3 w-12 rounded"></div>
									</div>
									<div class="skeleton-shimmer h-3 w-40 rounded"></div>
								</div>
							{/if}
							{#if cloudStatus === 'ready' && cloudImagery}
								{#if cloudImagery.hasRainClouds}
									<div class="mt-2">
										{@render cloudTierSwatch('h-1.5 w-full')}
										<p class="mt-1 flex justify-between text-xs text-text-muted">
											<span>{CLOUD_TIERS.at(-1)?.label}</span>
											<span>{CLOUD_TIERS[0].label}</span>
										</p>
									</div>
								{:else}
									<p class="mt-1 text-xs text-text-muted">
										Tidak ada awan hujan di atas Jawa Tengah.
									</p>
								{/if}
								<a
									href="https://worldview.earthdata.nasa.gov/"
									target="_blank"
									rel="noreferrer"
									class="mt-1 block text-xs font-medium text-brand-primary-strong underline underline-offset-2"
								>
									Himawari-9 (JMA) via NASA GIBS
								</a>
							{/if}
						</div>
					{/if}

					<!--
						Di luar sakelar citra: hujan terukur tetap relevan walau lapisan
						awan dimatikan. Daftar, bukan hanya penanda, karena sebagian PLTA
						berpenakar belum punya koordinat dan tidak muncul di peta.
					-->
					{#if isMeasuredRainLoading || measuredRainQuery.isError || measuredRainList.length > 0}
						<div role="status" class="mt-3 border-t border-border-subtle pt-3">
							<p class="text-xs font-medium text-text-secondary">
								Hujan terukur
								<span class="font-normal text-text-muted">· total per jam</span>
							</p>
							{#if isMeasuredRainLoading}
								<div aria-hidden="true" class="mt-1.5 flex flex-col gap-1.5">
									<div class="skeleton-shimmer h-3 w-full rounded"></div>
									<div class="skeleton-shimmer h-3 w-24 rounded"></div>
									<div class="skeleton-shimmer h-3 w-36 rounded"></div>
								</div>
								<span class="sr-only">Memuat hujan terukur…</span>
							{:else if measuredRainQuery.isError}
								<p class="mt-1 text-xs text-status-warning-strong">Tidak tersedia</p>
							{:else}
								{#if dryRainEntries.length > 0}
									<p
										class="mt-1 text-xs text-text-muted"
										title={dryRainEntries
											.map(
												({ plant, description }) =>
													`${getPlantDisplayName(plant)}: ${description.text}`
											)
											.join('\n')}
									>
										Tidak hujan di {dryRainEntries.length === measuredRainList.length
											? 'semua'
											: dryRainEntries.length} PLTA berpenakar
									</p>
								{/if}
								{#if notableRainEntries.length > 0}
									<ul class="mt-1 flex flex-col gap-1">
										{#each notableRainEntries as { plant, description } (plant.id)}
											<li class="flex flex-col">
												<span
													class="flex items-baseline justify-between gap-2 text-xs text-text-primary"
												>
													{getPlantDisplayName(plant)}
													{#if description.parts}
														<span class="shrink-0 font-medium">{description.parts.value}</span>
													{/if}
												</span>
												<span
													class={`text-xs ${
														description.tone === 'stale'
															? 'text-status-warning-strong'
															: 'text-text-muted'
													}`}
												>
													{description.parts?.detail ?? description.text}
												</span>
											</li>
										{/each}
									</ul>
								{/if}
							{/if}
						</div>
					{/if}
				</div>
			{/if}

			<div class="panel flex min-w-0 flex-1 flex-col gap-2.5 p-4 lg:flex-none">
				<span class="text-sm font-semibold text-text-primary">Legenda</span>
				<div class="flex flex-col gap-1.5">
					<div class="flex items-center gap-2">
						<div
							class="h-2.5 w-3.5 shrink-0 rounded-sm border border-border-strong bg-surface-overlay"
						></div>
						<span class="text-xs text-text-secondary">Jawa Tengah</span>
					</div>
					<div class="flex items-center gap-2">
						<div class="w-3.5 shrink-0 border-t border-dashed border-text-placeholder"></div>
						<span class="text-xs text-text-secondary">Batas Kab/Kota</span>
					</div>
					<div class="flex items-center gap-2">
						<div class="h-0.5 w-3.5 shrink-0 rounded-full bg-map-river"></div>
						<span class="text-xs text-text-secondary">Jaringan Sungai</span>
					</div>
					{#if isCloudLayerVisible}
						<!-- Satu baris saja; skala per tingkat ada di panel sakelar. -->
						<div class="flex items-center gap-2">
							{@render cloudTierSwatch('h-2.5 w-3.5')}
							<span class="text-xs text-text-secondary">Awan Hujan</span>
						</div>
					{/if}
					<div class="flex items-center gap-2">
						<div class="size-2.5 shrink-0 rounded-full bg-brand-primary-strong"></div>
						<span class="text-xs text-text-secondary">PLTA</span>
					</div>
					{#if hasRainingMarker}
						<!-- Satu baris contoh cincin, supaya kolom ini tidak lebih tinggi dari peta. -->
						<div class="mt-1 flex flex-col gap-1">
							<span class="text-xs text-text-secondary">Hujan terukur (mm/jam)</span>
							<div class="flex items-center gap-3">
								{#each Object.values(RAIN_LEVELS) as level (level.label)}
									<span class="flex items-center gap-1.5 text-xs text-text-secondary">
										<svg viewBox="-16 -16 32 32" class="size-5 shrink-0" aria-hidden="true">
											<circle
												r={level.radius}
												fill={MEASURED_RAIN_COLOR}
												fill-opacity={level.fillOpacity}
												stroke={MEASURED_RAIN_COLOR}
												stroke-width={level.strokeWidth}
											/>
											<circle r={5} class="fill-brand-primary-strong" />
										</svg>
										{level.label}
									</span>
								{/each}
							</div>
						</div>
					{/if}
				</div>
				<span
					class="hidden border-t border-border-subtle pt-2.5 text-xs leading-tight text-text-muted sm:block"
					title="Batas wilayah: BIG · Jaringan sungai: HydroRIVERS/HydroSHEDS"
				>
					Batas: BIG · Sungai: HydroRIVERS{showPrecipitation && cloudStatus === 'ready'
						? ' · Awan: Himawari-9'
						: ''}
				</span>
			</div>
		</aside>
	</div>
{/if}
