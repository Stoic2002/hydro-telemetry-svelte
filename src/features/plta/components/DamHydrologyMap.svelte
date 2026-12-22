<script lang="ts">
	import {
		HYDROLOGY_ZONES,
		HYDROLOGY_ZONE_PRESENTATION,
		fitDamFigureHeight,
		fitDamViewBox,
		projectDamAnchor,
		resolveDamZoneField,
		type DamImagery,
		type HydrologyZone
	} from '../dam-imagery';

	interface Props {
		imagery: DamImagery;
		activeZone: HydrologyZone | null;
		onActiveZoneChange: (zone: HydrologyZone | null) => void;
		onImageError: () => void;
		onZoneSelect: (zone: HydrologyZone) => void;
	}

	let { imagery, activeZone, onActiveZoneChange, onImageError, onZoneSelect }: Props = $props();

	const MARKER_HALO: Record<HydrologyZone, string> = {
		upstream: 'rgba(34,211,238,.24)',
		dam: 'rgba(245,158,11,.24)',
		downstream: 'rgba(52,211,153,.24)'
	};

	/**
	 * Garis arsiran hanya tampil di zona yang disorot. Arahnya dibedakan per
	 * zona, bukan 45° untuk semuanya.
	 */
	const ZONE_HATCH_ANGLE: Record<HydrologyZone, number> = {
		upstream: 30,
		dam: 105,
		downstream: 150
	};

	/** Zona lain meredup selama satu zona disorot. */
	function fieldOpacity(isMuted: boolean): number {
		return isMuted ? 0.3 : 1;
	}

	const MARKER_FILL: Record<HydrologyZone, string> = {
		upstream: 'fill-brand-primary',
		dam: 'fill-zone-dam',
		downstream: 'fill-status-success'
	};

	const MARKER_TEXT_FILL: Record<HydrologyZone, string> = {
		upstream: 'fill-zone-hulu-ink',
		dam: 'fill-zone-dam-ink',
		downstream: 'fill-zone-hilir-ink'
	};

	const frame = $derived(imagery.frame);

	function projectAnchor(zone: HydrologyZone) {
		return projectDamAnchor(imagery.anchors[zone], frame);
	}

	function zoneField(zone: HydrologyZone) {
		return resolveDamZoneField(zone, imagery.anchors[zone], frame);
	}

	/**
	 * Batas zona sebagai daftar titik, dipakai untuk warna, garis arsiran, dan
	 * garis tepi. Elips diubah jadi poligon di sini supaya kedua
	 * bentuk zona ditangani satu jalur yang sama.
	 */
	function zoneOutline(zone: HydrologyZone): string {
		const shape = zoneField(zone);
		if (shape.kind === 'polygon') return shape.points;

		const radians = (shape.angle * Math.PI) / 180;
		const cos = Math.cos(radians);
		const sin = Math.sin(radians);

		return Array.from({ length: 72 }, (_, index) => {
			const t = (2 * Math.PI * index) / 72;
			const ex = shape.rx * Math.cos(t);
			const ey = shape.ry * Math.sin(t);
			return `${shape.cx + ex * cos - ey * sin},${shape.cy + ex * sin + ey * cos}`;
		}).join(' ');
	}

	const flowPoints = $derived(
		HYDROLOGY_ZONES.map((zone) => {
			const { x, y } = projectAnchor(zone);
			return `${x},${y}`;
		}).join(' ')
	);

	let containerWidth = $state(0);
	let containerHeight = $state(0);

	/**
	 * Tinggi wadah dihitung dari lebarnya saja (bukan dari `containerHeight`,
	 * yang justru hasilnya), supaya tidak berputar. Sebelum lebar terukur,
	 * `aspect-ratio` di bawah yang berlaku.
	 */
	const figureHeight = $derived(
		fitDamFigureHeight(
			frame,
			HYDROLOGY_ZONES.map((zone) => projectAnchor(zone)),
			containerWidth
		)
	);

	const viewBox = $derived(
		fitDamViewBox(
			frame,
			HYDROLOGY_ZONES.map((zone) => projectAnchor(zone)),
			containerWidth,
			containerHeight
		)
	);

	/**
	 * Penanda digambar dalam satuan citra, jadi ikut mengecil bersama citranya.
	 * Di ponsel lingkarannya dulu tinggal ±4 px; di sini dijaga minimal
	 * `MIN_MARKER_RADIUS_PX`. Di lebar desktop pengalinya 1 — tampilan tidak berubah.
	 */
	const MARKER_RADIUS = 13;
	const MIN_MARKER_RADIUS_PX = 6;
	const markerScale = $derived.by(() => {
		if (containerWidth <= 0) return 1;
		const pxPerUnit = containerWidth / viewBox.width;
		return Math.min(3, Math.max(1, MIN_MARKER_RADIUS_PX / (MARKER_RADIUS * pxPerUnit)));
	});

	/**
	 * Di wadah sempit nama zona tidak muat berdampingan tanpa saling tumpuk;
	 * cukup nomornya, karena kartu zona tepat di bawah citra berjudul dengan nomor
	 * yang sama (1 Hulu · 2 Bendungan · 3 Hilir).
	 */
	const showZoneChips = $derived(containerWidth === 0 || containerWidth >= 480);
</script>

<figure
	class="relative max-h-[520px] min-h-[220px] w-full overflow-hidden bg-surface-inverse"
	style={`aspect-ratio: ${frame.width} / ${frame.height}${
		figureHeight === null ? '' : `; height: ${figureHeight}px`
	}`}
	bind:clientWidth={containerWidth}
	bind:clientHeight={containerHeight}
>
	<svg
		viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
		preserveAspectRatio="xMidYMid slice"
		role="group"
		aria-label={`Pemetaan hidrologi ${imagery.damName}`}
		class="absolute inset-0 h-full w-full"
	>
		<title>Pemetaan titik hulu, bendungan, dan hilir pada {imagery.damName}</title>

		<defs>
			<!--
				Garis alir diberi mata panah: tiga titik yang terhubung hanya
				menyatakan urutan, bukan ke arah mana air bergerak.
			-->
			<marker
				id="flow-arrow"
				viewBox="0 0 10 10"
				refX="8"
				refY="5"
				markerWidth="6"
				markerHeight="6"
				orient="auto-start-reverse"
			>
				<path d="M 0 0 L 10 5 L 0 10 z" fill="#ffffff" fill-opacity="0.85" />
			</marker>
			{#each HYDROLOGY_ZONES as zone (zone)}
				{@const accentColor = HYDROLOGY_ZONE_PRESENTATION[zone].accentColor}
				<!--
					Pola garis untuk zona yang disorot: terbaca di atas foto tanpa
					menutupi detail permukaannya seperti blok warna solid.
				-->
				<pattern
					id={`hatch-${zone}`}
					patternUnits="userSpaceOnUse"
					width="14"
					height="14"
					patternTransform={`rotate(${ZONE_HATCH_ANGLE[zone]})`}
				>
					<line x1="0" y1="0" x2="0" y2="14" stroke={accentColor} stroke-width="2" />
				</pattern>
			{/each}
			<!-- Batas zona sengaja melewati tepi citra; yang di luar citra dipotong. -->
			<clipPath id="dam-frame">
				<rect width={frame.width} height={frame.height} />
			</clipPath>
		</defs>

		<image
			href={imagery.imageUrl}
			x="0"
			y="0"
			width={frame.width}
			height={frame.height}
			preserveAspectRatio="xMidYMid slice"
			onerror={onImageError}
		/>
		<rect
			width={frame.width}
			height={frame.height}
			fill="#020617"
			opacity="0.06"
			pointer-events="none"
		/>

		<!-- Wilayah zona berada di bawah penanda supaya nomor tetap terbaca. -->
		{#each HYDROLOGY_ZONES as zone (zone)}
			{@const isActive = activeZone === zone}
			{@const isMuted = activeZone !== null && !isActive}
			{@const accentColor = HYDROLOGY_ZONE_PRESENTATION[zone].accentColor}
			{@const outline = zoneOutline(zone)}
			<!--
				Warna tipis dan garis tepi utuh: citranya tetap terbaca, dan tepi yang
				tegas membuat zonanya terbaca sebagai wilayah, bukan noda cahaya. Dulu
				garis arsiran selalu tampil dan menutupi detail citra (22 Des 2026).
			-->
			<g
				opacity={fieldOpacity(isMuted)}
				clip-path="url(#dam-frame)"
				pointer-events="none"
				class="transition-opacity duration-200"
			>
				<polygon
					points={outline}
					fill={accentColor}
					fill-opacity={isActive ? 0.28 : 0.16}
					class="transition-[fill-opacity] duration-200"
				/>
				<polygon
					points={outline}
					fill={`url(#hatch-${zone})`}
					opacity={isActive ? 0.55 : 0}
					class="transition-opacity duration-200"
				/>
				<polygon
					points={outline}
					fill="none"
					stroke={accentColor}
					stroke-width={isActive ? 2.5 : 1.75}
					stroke-opacity="0.9"
					stroke-linejoin="round"
					vector-effect="non-scaling-stroke"
				/>
			</g>
		{/each}

		<!--
			Garis alir hulu → bendungan → hilir: arah aliran air, bukan sekadar tiga
			titik yang berdiri sendiri.
		-->
		<polyline
			points={flowPoints}
			fill="none"
			stroke="#ffffff"
			stroke-width="3"
			stroke-opacity="0.6"
			stroke-dasharray="14 10"
			stroke-linecap="round"
			marker-end="url(#flow-arrow)"
			pointer-events="none"
			vector-effect="non-scaling-stroke"
		/>

		{#each HYDROLOGY_ZONES as zone (zone)}
			{@const anchor = projectAnchor(zone)}
			{@const presentation = HYDROLOGY_ZONE_PRESENTATION[zone]}
			{@const isActive = activeZone === zone}
			{@const isMuted = activeZone !== null && !isActive}
			{@const radius = isActive ? MARKER_RADIUS + 2 : MARKER_RADIUS}
			{@const chipWidth = 20 + presentation.title.length * 11}
			{@const flip = anchor.x > viewBox.x + viewBox.width * 0.7}
			{@const chipOffset = flip ? -(radius + 8 + chipWidth) : radius + 8}

			<g
				transform={`translate(${anchor.x} ${anchor.y}) scale(${markerScale})`}
				role="button"
				tabindex="0"
				aria-label={`Sorot parameter ${presentation.title}`}
				onclick={() => onZoneSelect(zone)}
				onkeydown={(event) => {
					if (event.key !== 'Enter' && event.key !== ' ') return;
					event.preventDefault();
					onZoneSelect(zone);
				}}
				onpointerenter={() => onActiveZoneChange(zone)}
				onpointerleave={() => onActiveZoneChange(null)}
				onfocus={() => onActiveZoneChange(zone)}
				onblur={() => onActiveZoneChange(null)}
				class="cursor-pointer transition-opacity duration-200"
				style={`opacity: ${isMuted ? 0.55 : 1}`}
			>
				{#if isActive}
					<circle r={radius + 5} fill={MARKER_HALO[zone]} />
				{/if}
				<circle
					r={radius}
					class={MARKER_FILL[zone]}
					stroke="#ffffff"
					stroke-width={2}
					vector-effect="non-scaling-stroke"
				/>
				<text
					text-anchor="middle"
					dominant-baseline="central"
					style:font-family="var(--font-mono)"
					font-weight={600}
					font-size={isActive ? 13 : 12}
					class={MARKER_TEXT_FILL[zone]}
				>
					{presentation.order}
				</text>

				<!--
					Nama zona ditulis di foto, bukan hanya nomor: tanpa ini pembaca harus
					bolak-balik ke legenda untuk tahu titik 2 itu bendungan. Label dibalik
					ke kiri bila penanda dekat tepi kanan supaya tidak terpotong.
				-->
				{#if showZoneChips}
					<g transform={`translate(${chipOffset} 0)`} pointer-events="none">
						<rect
							x={0}
							y={-15}
							rx={7}
							width={chipWidth}
							height={30}
							fill={presentation.accentColor}
							opacity={0.95}
						/>
						<text
							x={chipWidth / 2}
							y={1}
							text-anchor="middle"
							dominant-baseline="central"
							style:font-family="var(--font-sans)"
							font-weight={700}
							font-size={17}
							fill={presentation.accentTextColor}
						>
							{presentation.title}
						</text>
					</g>
				{/if}
			</g>
		{/each}
	</svg>
</figure>
