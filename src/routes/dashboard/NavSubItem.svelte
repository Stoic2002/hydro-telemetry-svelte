<script lang="ts">
	import { page } from '$app/state';
	import { isNavActive } from './nav-active';

	interface Props {
		href: string;
		label: string;
		/** Panel mengambang tidak perlu indentasi — tidak ada induk di atasnya. */
		inFlyout?: boolean;
		onNavigate?: () => void;
	}

	let { href, label, inFlyout = false, onNavigate }: Props = $props();

	const isActive = $derived(isNavActive(page.url.pathname, href));
</script>

<a
	{href}
	onclick={onNavigate}
	aria-current={isActive ? 'page' : undefined}
	class={`flex h-8 items-center text-compact whitespace-nowrap transition-colors duration-150 ${
		inFlyout ? 'rounded-lg px-2.5' : 'rounded-full pr-3 pl-[42px]'
	} ${
		isActive
			? 'bg-control-active font-medium text-text-primary'
			: 'text-text-secondary hover:bg-control'
	}`}
>
	{label}
</a>
