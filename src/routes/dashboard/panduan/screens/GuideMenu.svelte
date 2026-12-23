<script lang="ts">
	import type { Component } from 'svelte';
	import IconDots from '~icons/ph/dots-three-bold';
	import GuideTarget from './GuideTarget.svelte';

	export interface GuideMenuItem {
		label: string;
		icon: Component<{ class?: string }>;
		/** Butir yang ditunjuk sebuah langkah; tanpa ini hanya ikut tampil. */
		step?: number;
		tone?: 'danger';
	}

	interface Props {
		/** Langkah yang menunjuk tombol ⋯-nya. */
		step: number;
		isOpen: boolean;
		items: GuideMenuItem[];
	}

	/** Tombol ⋯ di baris tabel beserta menunya yang terbuka (rupa `OverflowMenu`). */
	let { step, isOpen, items }: Props = $props();
</script>

{#snippet item(entry: GuideMenuItem)}
	<div class={`menu-item ${entry.tone === 'danger' ? 'text-status-danger-strong' : ''}`}>
		<entry.icon class={`size-4.5 shrink-0 ${entry.tone === 'danger' ? '' : 'text-text-muted'}`} />
		{entry.label}
	</div>
{/snippet}

<div class="relative">
	<GuideTarget {step}>
		<span class="btn btn-ghost btn-sm size-8 px-0">
			<IconDots class="size-4.5 text-text-secondary" />
		</span>
	</GuideTarget>
	{#if isOpen}
		<div data-guide-layer class="menu absolute top-10 right-0 z-20 w-48">
			{#each items as entry (entry.label)}
				{#if entry.tone === 'danger'}<div class="my-1 h-px bg-border-subtle"></div>{/if}
				{#if entry.step}
					<GuideTarget step={entry.step} badge="side">{@render item(entry)}</GuideTarget>
				{:else}
					{@render item(entry)}
				{/if}
			{/each}
		</div>
	{/if}
</div>
