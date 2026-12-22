<script lang="ts" module>
	export type BannerTone = 'info' | 'warning' | 'danger' | 'success';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import IconX from '~icons/ph/x-light';

	interface Props {
		tone: BannerTone;
		/** Judul singkat; isi banner masuk ke `children` sebagai kalimat penjelas. */
		title?: string;
		children: Snippet;
		/** Mengganti penanda bulat bawaan, misalnya dengan ikon. */
		icon?: Snippet;
		class?: string;
		/** Bila diisi, banner punya tombol tutup. Yang menyimpan status tertutupnya pemanggil. */
		onDismiss?: () => void;
		dismissLabel?: string;
	}

	let {
		tone,
		title,
		children,
		icon,
		class: className = '',
		onDismiss,
		dismissLabel = 'Tutup pesan'
	}: Props = $props();

	const TONE_CONFIG: Record<
		BannerTone,
		{ container: string; marker: string; title: string; body: string }
	> = {
		info: {
			container: 'bg-status-info-soft',
			marker: 'bg-status-info text-white',
			title: 'text-status-info',
			body: 'text-text-strong'
		},
		warning: {
			container: 'bg-status-warning-soft',
			marker: 'bg-status-warning-strong text-white',
			title: 'text-status-warning-strong',
			body: 'text-text-strong'
		},
		danger: {
			container: 'bg-status-danger-soft',
			marker: 'bg-status-danger-strong text-white',
			title: 'text-status-danger-strong',
			body: 'text-text-strong'
		},
		success: {
			container: 'bg-status-success-soft',
			marker: 'bg-status-success-strong text-white',
			title: 'text-status-success-strong',
			body: 'text-text-strong'
		}
	};

	const config = $derived(TONE_CONFIG[tone]);
</script>

<div
	role={tone === 'danger' ? 'alert' : undefined}
	class={`flex items-start gap-2.5 rounded-lg px-4 py-3 ${config.container} ${className}`}
>
	<span
		aria-hidden="true"
		class={`mt-px flex size-[18px] shrink-0 items-center justify-center rounded-full font-mono text-2xs font-semibold ${config.marker}`}
	>
		{#if icon}{@render icon()}{:else}!{/if}
	</span>
	<div class="min-w-0 flex-1">
		{#if title}
			<p class={`text-sm font-medium ${config.title}`}>{title}</p>
		{/if}
		<div class={`${title ? 'mt-0.5' : ''} text-sm leading-relaxed ${config.body}`}>
			{@render children()}
		</div>
	</div>
	{#if onDismiss}
		<button
			type="button"
			onclick={onDismiss}
			aria-label={dismissLabel}
			title={dismissLabel}
			class={`-mt-0.5 -mr-1 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-black/5 ${config.title}`}
		>
			<IconX class="size-4" aria-hidden="true" />
		</button>
	{/if}
</div>
