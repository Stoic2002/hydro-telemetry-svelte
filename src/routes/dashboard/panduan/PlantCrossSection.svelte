<script lang="ts">
	import drawing from './plant-cross-section.svg';
	import type { GuideTerm, GuideTermId } from './guide';

	/**
	 * Penampang PLTA dengan delapan istilah Hidrologi Harian. Skema, bukan ukuran
	 * sebenarnya. Gambar dasarnya berkas SVG; garis dan tulisan istilahnya digambar
	 * di sini supaya yang dipilih bisa disorot.
	 */
	let { terms }: { terms: GuideTerm[] } = $props();

	let selectedId = $state<GuideTermId>('inflow');

	/** Letak titik nomor tiap istilah, dalam ruang gambar 1062 x 380. */
	const LABELS: Record<GuideTermId, { x: number; y: number; width: number }> = {
		inflow: { x: 112, y: 180, width: 72 },
		'spill-level': { x: 194, y: 107, width: 140 },
		'reservoir-level': { x: 194, y: 169, width: 108 },
		'effective-volume': { x: 330, y: 181, width: 120 },
		'minimum-level': { x: 194, y: 227, width: 130 },
		'turbine-flow': { x: 556, y: 356, width: 110 },
		'tailrace-level': { x: 926, y: 289, width: 112 },
		head: { x: 918, y: 212, width: 64 }
	};
	const ZONES = [
		{ name: 'Hulu', x: 20, width: 52, class: 'fill-zone-hulu', ink: 'fill-zone-hulu-ink' },
		{ name: 'Bendungan', x: 486, width: 92, class: 'fill-zone-dam', ink: 'fill-zone-dam-ink' },
		{ name: 'Hilir', x: 990, width: 52, class: 'fill-zone-hilir', ink: 'fill-zone-hilir-ink' }
	];

	const isSelected = (id: GuideTermId) => selectedId === id;
	const lineWidth = (id: GuideTermId) => (isSelected(id) ? 3 : 1.3);
</script>

<div class="flex flex-col gap-5">
	<svg
		viewBox="0 0 1062 380"
		class="block w-full rounded-xl"
		role="img"
		aria-label="Penampang PLTA: waduk di hulu, bendungan dan gedung PLTA di tengah, sungai di hilir"
	>
		<defs>
			<marker
				id="panah-penampang"
				viewBox="0 0 8 8"
				refX="7"
				refY="4"
				markerWidth="8"
				markerHeight="8"
				markerUnits="userSpaceOnUse"
				orient="auto-start-reverse"
			>
				<path d="M1 1L7 4L1 7" fill="none" stroke="context-stroke" stroke-width="1.4" />
			</marker>
		</defs>
		<image href={drawing} width="1062" height="380" />

		{#if isSelected('effective-volume')}
			<path d="M0 152H474L436 208H0Z" class="fill-surface-raised" opacity="0.28" />
		{/if}
		<g fill="none">
			<path
				d="M30 180H96"
				class="stroke-surface-raised"
				stroke-width={lineWidth('inflow')}
				marker-end="url(#panah-penampang)"
			/>
			<path
				d="M0 126H491"
				class="stroke-status-warning-strong"
				stroke-width={lineWidth('spill-level')}
				stroke-dasharray="5 4"
			/>
			<path
				d="M0 152H474"
				class="stroke-surface-raised"
				stroke-width={lineWidth('reservoir-level')}
			/>
			<path
				d="M308 157V203"
				class="stroke-surface-raised"
				stroke-width={lineWidth('effective-volume')}
				marker-start="url(#panah-penampang)"
				marker-end="url(#panah-penampang)"
			/>
			<path
				d="M0 208H436"
				class="stroke-surface-raised"
				stroke-width={lineWidth('minimum-level')}
				stroke-dasharray="5 4"
			/>
			<path
				d="M394 281C470 284 540 326 640 326C692 326 712 312 744 307"
				class="stroke-surface-raised"
				stroke-width={lineWidth('turbine-flow')}
				stroke-dasharray="7 6"
				marker-end="url(#panah-penampang)"
			/>
			<path
				d="M855 270H1062"
				class="stroke-text-primary"
				stroke-width={lineWidth('tailrace-level')}
			/>
			<path d="M474 152H912" class="stroke-text-primary" stroke-dasharray="2 4" />
			<path
				d="M900 157V265"
				class="stroke-text-primary"
				stroke-width={lineWidth('head')}
				marker-start="url(#panah-penampang)"
				marker-end="url(#panah-penampang)"
			/>
		</g>

		<g font-size="12.5" font-weight="600">
			{#each ZONES as zone (zone.name)}
				<rect x={zone.x} y="18" width={zone.width} height="24" rx="12" class={zone.class} />
				<text x={zone.x + zone.width / 2} y="34.4" text-anchor="middle" class={zone.ink}>
					{zone.name}
				</text>
			{/each}
		</g>
		<text
			x="771"
			y="168"
			text-anchor="middle"
			font-size="12.5"
			font-weight="600"
			stroke-width="3"
			stroke-linejoin="round"
			paint-order="stroke"
			class="fill-text-primary stroke-surface-raised"
		>
			Gedung PLTA
		</text>

		{#each terms as term, index (term.id)}
			{@const label = LABELS[term.id]}
			{@const active = isSelected(term.id)}
			<g
				transform={`translate(${label.x} ${label.y})`}
				font-size="12.5"
				font-weight="500"
				data-term={term.id}
				data-active={active}
			>
				<!-- Selalu berlatar: gambarnya bertekstur, tulisan polos hilang di atasnya. -->
				<rect
					x="-12"
					y="-12"
					width={label.width}
					height="24"
					rx="12"
					stroke-width="1.5"
					class={active
						? 'fill-brand-primary-strong stroke-surface-raised'
						: 'fill-surface-raised stroke-transparent'}
				/>
				<circle r="8.5" class={active ? 'fill-surface-raised' : 'fill-brand-primary-strong'} />
				<text
					y="3.8"
					text-anchor="middle"
					font-size="11"
					font-weight="600"
					class={active ? 'fill-brand-primary-pressed' : 'fill-surface-raised'}
				>
					{index + 1}
				</text>
				<text x="14" y="4.3" class={active ? 'fill-surface-raised' : 'fill-text-primary'}>
					{term.name}
				</text>
			</g>
		{/each}
	</svg>

	<ol class="grid gap-1 sm:grid-cols-2 xl:grid-cols-4">
		{#each terms as term, index (term.id)}
			{@const active = isSelected(term.id)}
			<li>
				<button
					type="button"
					aria-pressed={active}
					onclick={() => (selectedId = term.id)}
					class={`flex h-full w-full cursor-pointer gap-3 rounded-xl px-3 py-3 text-left transition-colors ${
						active ? 'bg-surface-overlay' : 'hover:bg-control'
					}`}
				>
					<span
						class={`flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums ${
							active
								? 'border-brand-primary-strong bg-brand-primary-strong text-surface-raised'
								: 'border-border-strong bg-surface-raised text-text-secondary'
						}`}
					>
						{index + 1}
					</span>
					<span class="min-w-0 pt-px">
						<span class="block text-sm font-semibold text-text-primary">{term.name}</span>
						<span class="mt-0.5 block text-compact leading-relaxed text-text-secondary">
							{term.meaning}
						</span>
					</span>
				</button>
			</li>
		{/each}
	</ol>
	<p class="text-xs text-text-muted">Skema, bukan ukuran sebenarnya.</p>
</div>
