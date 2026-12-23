<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import Tabs from '$components/ui/Tabs.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';

	type Tab = 'ws' | 'plta' | 'tags';

	interface Props extends Omit<ComponentProps<typeof GuideWindow>, 'title'> {
		tab: Tab;
		/** Langkah yang menunjuk deretan tabnya. */
		tabStep?: number;
		/** Isian saring di kiri dan tombol Tambah di kanan, di atas tabel. */
		toolbar?: Snippet;
	}

	/** Halaman Katalog Data dengan tab aslinya; tabelnya dari pemanggil. */
	let { tab, tabStep, toolbar, children, ...windowProps }: Props = $props();
</script>

{#snippet tabs()}
	<Tabs
		idPrefix="panduan-katalog"
		ariaLabel="Jenis katalog data"
		items={[
			{ value: 'ws' as const, label: 'Wilayah Sungai' },
			{ value: 'plta' as const, label: 'PLTA' },
			{ value: 'tags' as const, label: 'Tag & Parameter' }
		]}
		activeValue={tab}
		onChange={() => {}}
	/>
{/snippet}

<GuideWindow title="Katalog Data" {...windowProps}>
	{#if tabStep}
		<GuideTarget step={tabStep} class="mt-2 ml-1">{@render tabs()}</GuideTarget>
	{:else}
		{@render tabs()}
	{/if}
	{#if toolbar}
		<div class="mt-8 flex items-center justify-between gap-6">{@render toolbar()}</div>
	{/if}
	<div class="mt-6">{@render children()}</div>
</GuideWindow>
