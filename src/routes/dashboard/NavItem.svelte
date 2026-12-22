<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { isNavActive } from './nav-active';

	interface Props {
		href: string;
		icon: Snippet;
		label: string;
		collapsed: boolean;
		end?: boolean;
	}

	let { href, icon, label, collapsed, end = false }: Props = $props();

	const isActive = $derived(isNavActive(page.url.pathname, href, end));
</script>

<a
	{href}
	aria-current={isActive ? 'page' : undefined}
	title={collapsed ? label : undefined}
	class={`flex h-8 items-center gap-2.5 overflow-hidden rounded-full whitespace-nowrap transition-colors duration-150 ${
		isActive ? 'bg-control-active' : 'hover:bg-control'
	} ${collapsed ? 'mx-auto w-9 justify-center' : 'px-3'}`}
>
	<span
		aria-hidden="true"
		class={`shrink-0 ${isActive ? 'text-text-primary' : 'text-text-subtle'}`}
	>
		{@render icon()}
	</span>
	{#if !collapsed}
		<span
			class={`font-sans text-compact ${
				isActive ? 'font-medium text-text-primary' : 'text-text-secondary'
			}`}
		>
			{label}
		</span>
	{/if}
</a>
