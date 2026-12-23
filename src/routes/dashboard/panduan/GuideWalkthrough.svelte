<script lang="ts">
	import GuideScreen from './GuideScreen.svelte';
	import GuideText from './GuideText.svelte';
	import type { GuideScreenId } from './guide';

	interface Props {
		screen: GuideScreenId;
		steps: string[];
	}

	/**
	 * Langkah di kiri, layarnya di kanan. Memilih langkah — di daftarnya atau langsung
	 * di gambar — memindahkan sorotan.
	 */
	let { screen, steps }: Props = $props();

	let current = $state(1);
</script>

<div class="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)] xl:gap-8">
	<div>
		<ol class="flex flex-col gap-1">
			{#each steps as step, index (index)}
				{@const isActive = current === index + 1}
				<li>
					<button
						type="button"
						aria-current={isActive ? 'step' : undefined}
						onclick={() => (current = index + 1)}
						class={`flex w-full cursor-pointer gap-3 rounded-xl px-3 py-3 text-left text-sm leading-relaxed text-text-secondary transition-colors ${
							isActive ? 'bg-surface-overlay' : 'hover:bg-control'
						}`}
					>
						<span
							class={`flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums ${
								isActive
									? 'border-brand-primary-strong bg-brand-primary-strong text-surface-raised'
									: 'border-border-strong bg-surface-raised text-text-secondary'
							}`}
						>
							{index + 1}
						</span>
						<span class="min-w-0"><GuideText text={step} /></span>
					</button>
				</li>
			{/each}
		</ol>

		<div class="mt-4 flex gap-2 pl-3">
			<button
				type="button"
				disabled={current === 1}
				onclick={() => (current -= 1)}
				class="btn btn-ghost btn-sm">Kembali</button
			>
			<button
				type="button"
				disabled={current === steps.length}
				onclick={() => (current += 1)}
				class="btn btn-primary btn-sm">Lanjut</button
			>
		</div>
	</div>

	<GuideScreen id={screen} step={current} onStepSelect={(step) => (current = step)} />
</div>
