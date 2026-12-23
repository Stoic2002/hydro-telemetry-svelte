<script lang="ts" module>
	import IconBinoculars from '~icons/ph/binoculars-light';
	import IconWaves from '~icons/ph/waves-light';
	import IconHydrograph from '~icons/tele/hydrograph';
	import IconReport from '~icons/tele/report';
	import IconSiteMap from '~icons/tele/site-map';

	const ITEMS = [
		{ label: 'Overview', icon: IconSiteMap },
		{ label: 'Telemetering', icon: IconWaves },
		{ label: 'Forecasting', icon: IconBinoculars },
		{ label: 'Tren & Grafik', icon: IconHydrograph },
		{ label: 'Laporan', icon: IconReport }
	];

	export type GuideSidebarItem = 'Overview' | 'Telemetering' | 'Tren & Grafik';
</script>

<script lang="ts">
	import IconCaretUpDown from '~icons/ph/caret-up-down-light';
	import IconUser from '~icons/ph/identification-card-light';
	import IconLogout from '~icons/ph/sign-out-light';
	import IconGuide from '~icons/tele/guide';
	import logoUrl from '$shared/assets/logo.png';
	import GuideTarget from './GuideTarget.svelte';

	interface Props {
		active?: GuideSidebarItem;
		/** Langkah yang menunjuk menu aktif itu. */
		activeStep?: number;
		/** Langkah yang menunjuk nama akun. */
		accountStep?: number;
		/** Butir menu akun yang ditunjuk sebuah langkah. */
		accountItem?: { label: 'Profil Saya' | 'Keluar'; step: number };
		isAccountMenuOpen?: boolean;
	}

	/** Sidebar beserta menu akunnya, untuk tugas yang dimulai dari sana. */
	let { active, activeStep, accountStep, accountItem, isAccountMenuOpen = false }: Props = $props();

	const ACCOUNT_ITEMS = [
		{ label: 'Profil Saya', icon: IconUser },
		{ label: 'Panduan', icon: IconGuide },
		{ label: 'Keluar', icon: IconLogout }
	];
</script>

{#snippet navItem(entry: (typeof ITEMS)[number])}
	<div
		class={`flex h-8 items-center gap-2.5 rounded-full px-3 text-compact ${
			entry.label === active
				? 'bg-control-active font-medium text-text-primary'
				: 'text-text-secondary'
		}`}
	>
		<entry.icon class="size-5 shrink-0 text-text-subtle" />
		{entry.label}
	</div>
{/snippet}

{#snippet accountEntry(entry: (typeof ACCOUNT_ITEMS)[number])}
	<div class={`menu-item ${entry.label === 'Keluar' ? 'text-status-danger-strong' : ''}`}>
		<entry.icon class="size-4.5 shrink-0" />
		{entry.label}
	</div>
{/snippet}

{#snippet account()}
	<div class="flex items-center gap-2.5 rounded-lg p-1.5">
		<span
			class="flex size-8 shrink-0 items-center justify-center rounded-full bg-control-active text-xs font-semibold text-text-strong"
			>AR</span
		>
		<span class="min-w-0 flex-1">
			<span class="block truncate text-compact font-medium text-text-primary">Andi Rahman</span>
			<span class="block text-2xs text-text-muted">Operator PLTA</span>
		</span>
		<IconCaretUpDown class="size-4.5 shrink-0 text-text-muted" />
	</div>
{/snippet}

<div class="relative flex w-[212px] shrink-0 flex-col border-r border-border-subtle">
	<div class="flex h-[72px] items-center gap-2 px-5">
		<img src={logoUrl} alt="" class="size-8 rounded-md object-contain" />
		<div>
			<p class="text-sm leading-tight font-semibold text-text-primary">PLTA Monitoring</p>
			<p class="text-2xs text-text-muted">Jawa Tengah</p>
		</div>
	</div>
	<div class="flex flex-1 flex-col gap-0.5 px-5 py-2">
		{#each ITEMS as entry (entry.label)}
			{#if entry.label === active && activeStep}
				<GuideTarget step={activeStep} badge="side">{@render navItem(entry)}</GuideTarget>
			{:else}
				{@render navItem(entry)}
			{/if}
		{/each}
	</div>
	<div class="border-t border-border-subtle px-5 py-3">
		{#if accountStep}
			<GuideTarget step={accountStep}>{@render account()}</GuideTarget>
		{:else}
			{@render account()}
		{/if}
	</div>
	{#if isAccountMenuOpen}
		<div data-guide-layer class="menu absolute bottom-[84px] left-5 z-20 w-52">
			{#each ACCOUNT_ITEMS as entry (entry.label)}
				{#if entry.label === 'Keluar'}<div class="my-1 h-px bg-border-subtle"></div>{/if}
				{#if entry.label === accountItem?.label}
					<GuideTarget step={accountItem.step} badge="side"
						>{@render accountEntry(entry)}</GuideTarget
					>
				{:else}
					{@render accountEntry(entry)}
				{/if}
			{/each}
		</div>
	{/if}
</div>
