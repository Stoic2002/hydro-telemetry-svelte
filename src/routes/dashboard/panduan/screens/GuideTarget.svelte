<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useGuideStep, useHoveredGuideStep } from './guide-step';

	interface Props {
		/** Nomor langkah yang menunjuk elemen ini, mulai dari 1. */
		step: number;
		/** `side`: nomor di tepi kiri, untuk baris tabel dan butir menu yang berimpitan. */
		badge?: 'corner' | 'side';
		class?: string;
		children: Snippet;
	}

	/**
	 * Membungkus elemen yang harus ditekan atau dibaca pada satu langkah: nomor di
	 * pojoknya, dan bingkai bila langkah itu sedang dibaca. Nomornya menempel ke
	 * elemen, bukan ke koordinat, jadi tetap tepat bila susunan gambarnya berubah.
	 */
	let { step, badge = 'corner', class: className = '', children }: Props = $props();

	const currentStep = useGuideStep();
	const hoveredStep = useHoveredGuideStep();
	const isActive = $derived(currentStep() === step);
	const isHovered = $derived(hoveredStep() === step);
</script>

<div
	class={`relative rounded-lg ${className} ${
		isActive
			? `outline-2 outline-brand-primary-strong ${badge === 'side' ? 'z-10' : 'outline-offset-[6px]'}`
			: ''
	}`}
	data-guide-step={step}
	data-active={isActive}
>
	{@render children()}
	<span
		data-guide-badge
		class={`absolute z-10 flex size-6 items-center justify-center rounded-full border text-xs font-semibold tabular-nums transition-colors ${
			badge === 'side' ? 'top-1/2 -left-[18px] -translate-y-1/2' : '-top-[18px] -left-[18px]'
		} ${
			isActive
				? 'border-brand-primary-strong bg-brand-primary-strong text-surface-raised'
				: isHovered
					? 'border-brand-primary-strong bg-surface-raised text-brand-primary-strong'
					: 'border-border-strong bg-surface-raised text-text-secondary'
		}`}
	>
		{step}
	</span>
</div>
