<script lang="ts">
	import { MAP_PLANTS, REGENCY_PATH, RIVER_PATH } from './central-java-map';

	/** Peta Overview yang disederhanakan: batas kabupaten, sungai besar, dan beberapa PLTA. */
	let { hasClouds = false, class: className = '' }: { hasClouds?: boolean; class?: string } =
		$props();

	const CLOUDS = [
		{ cx: 175, cy: 175, rx: 78, ry: 40, color: '#38bdf8' },
		{ cx: 200, cy: 180, rx: 42, ry: 22, color: '#f59e0b' },
		{ cx: 470, cy: 235, rx: 70, ry: 34, color: '#38bdf8' }
	];
</script>

<svg viewBox="0 0 600 330" class={`block w-full ${className}`} aria-hidden="true">
	<path d={REGENCY_PATH} class="fill-surface-raised stroke-border-strong" stroke-width="1" />
	<path d={RIVER_PATH} class="stroke-map-river" stroke-width="1.6" fill="none" opacity="0.8" />
	{#if hasClouds}
		<g opacity="0.45" style="filter: blur(9px)">
			{#each CLOUDS as cloud (cloud.cx)}
				<ellipse cx={cloud.cx} cy={cloud.cy} rx={cloud.rx} ry={cloud.ry} fill={cloud.color} />
			{/each}
		</g>
	{/if}
	{#each MAP_PLANTS as plant (plant.name)}
		<circle
			cx={plant.x}
			cy={plant.y}
			r="6"
			class="fill-brand-primary-strong stroke-surface-raised"
			stroke-width="2"
		/>
		<text x={plant.x + 11} y={plant.y + 4} class="fill-text-primary text-[12px] font-medium">
			{plant.name}
		</text>
	{/each}
</svg>
