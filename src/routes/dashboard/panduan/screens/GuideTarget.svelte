<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useGuideStep } from './guide-step';

	interface Props {
		/** Nomor langkah yang menunjuk elemen ini, mulai dari 1. */
		step: number;
		class?: string;
		children: Snippet;
	}

	/**
	 * Membungkus elemen yang harus ditekan atau dibaca pada satu langkah: nomor di
	 * pojoknya, dan bingkai bila langkah itu sedang dibaca. Nomornya menempel ke
	 * elemen, bukan ke koordinat, jadi tetap tepat bila susunan gambarnya berubah.
	 */
	let { step, class: className = '', children }: Props = $props();

	const currentStep = useGuideStep();
	const isActive = $derived(currentStep() === step);
</script>

<div
	class={`relative rounded-lg ${className} ${
		isActive ? 'outline-2 outline-offset-[6px] outline-brand-primary-strong' : ''
	}`}
	data-guide-step={step}
	data-active={isActive}
>
	{@render children()}
	<span
		class={`absolute -top-[18px] -left-[18px] z-10 flex size-6 items-center justify-center rounded-full border text-xs font-semibold tabular-nums transition-colors ${
			isActive
				? 'border-brand-primary-strong bg-brand-primary-strong text-surface-raised'
				: 'border-border-strong bg-surface-raised text-text-secondary'
		}`}
	>
		{step}
	</span>
</div>
