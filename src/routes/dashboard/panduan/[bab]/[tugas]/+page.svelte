<script lang="ts">
	import IconArrowRight from '~icons/ph/arrow-right';
	import IconCaretDown from '~icons/ph/caret-down-light';
	import { page } from '$app/state';

	import EmptyState from '$components/ui/EmptyState.svelte';
	import { authStore } from '$features/auth';
	import GuideExample from '../../GuideExample.svelte';
	import GuideNotes from '../../GuideNotes.svelte';
	import GuideText from '../../GuideText.svelte';
	import PlantCrossSection from '../../PlantCrossSection.svelte';
	import GuideWalkthrough from '../../GuideWalkthrough.svelte';
	import { guideDestination } from '../../chapter-links';
	import {
		GUIDE_CHAPTERS,
		GUIDE_PATH,
		filterGuideByAccess,
		findGuideTask,
		guideTaskPath
	} from '../../guide';

	const task = $derived(
		findGuideTask(
			filterGuideByAccess(GUIDE_CHAPTERS, authStore.user),
			page.params.bab,
			page.params.tugas
		)
	);
	const destination = $derived(task ? guideDestination(task.chapter, task.block) : null);
	const siblings = $derived(task ? task.chapter.blocks.filter((item) => item !== task.block) : []);
</script>

{#if !task}
	<div class="flex flex-1 flex-col items-start gap-4">
		<EmptyState
			class="w-full"
			title="Panduan ini tidak ditemukan"
			description="Alamatnya mungkin berubah, atau tidak tersedia untuk peran akun Anda."
		/>
		<a href={GUIDE_PATH} class="btn btn-ghost btn-sm">Buka Panduan</a>
	</div>
{:else}
	{@const { chapter, block } = task}
	<article class="flex flex-1 flex-col gap-8">
		<header class="flex flex-wrap items-end justify-between gap-4">
			<div class="min-w-0">
				<nav aria-label="Letak halaman" class="text-compact text-text-muted">
					<a href={GUIDE_PATH} class="hover:text-text-primary">Panduan</a>
					<span aria-hidden="true">›</span>
					<a href={`${GUIDE_PATH}#bab-${chapter.id}`} class="hover:text-text-primary"
						>{chapter.title}</a
					>
				</nav>
				<h1 class="page-title mt-1">{block.title}</h1>
			</div>
			{#if destination}
				<a href={destination.href} class="btn btn-ghost btn-sm shrink-0">
					Buka {destination.label}
					<IconArrowRight class="size-3.5" aria-hidden="true" />
				</a>
			{/if}
		</header>

		{#if block.terms}
			<PlantCrossSection terms={block.terms} />
		{:else if block.screen && block.steps}
			{#key block}
				<GuideWalkthrough screen={block.screen} steps={block.steps} />
			{/key}

			{#if block.notes}
				<!-- Terlipat: langkahnya sudah cukup, ini untuk yang perlu batas dan pengecualiannya. -->
				{#key block}
					<details class="group max-w-3xl border-y border-border-subtle">
						<summary
							class="flex cursor-pointer list-none items-center justify-between gap-3 py-3 text-sm font-semibold text-text-primary [&::-webkit-details-marker]:hidden"
						>
							Rincian
							<IconCaretDown
								class="size-4 shrink-0 text-text-muted transition-transform group-open:rotate-180"
								aria-hidden="true"
							/>
						</summary>
						<div class="pb-5">
							<GuideNotes notes={block.notes} />
							{#if block.example}<GuideExample id={block.example} />{/if}
						</div>
					</details>
				{/key}
			{/if}
		{:else}
			<div class="flex max-w-3xl flex-col gap-5">
				{#if block.steps}
					<ol class="flex flex-col gap-3">
						{#each block.steps as step, index (index)}
							<li class="flex gap-3 text-sm leading-relaxed text-text-secondary">
								<span
									aria-hidden="true"
									class="flex size-6 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface-raised text-xs font-semibold tabular-nums"
								>
									{index + 1}
								</span>
								<span class="min-w-0 pt-px"><GuideText text={step} /></span>
							</li>
						{/each}
					</ol>
				{/if}
				{#if block.example}<GuideExample id={block.example} />{/if}
				{#if block.notes}<GuideNotes notes={block.notes} />{/if}
			</div>
		{/if}

		{#if siblings.length > 0}
			<nav aria-labelledby="panduan-lain" class="max-w-3xl">
				<h2 id="panduan-lain" class="text-sm font-semibold text-text-primary">
					Lainnya di {chapter.title}
				</h2>
				<ul class="mt-1.5 grid gap-x-10 sm:grid-cols-2">
					{#each siblings as item (item.title)}
						<li class="border-b border-border-subtle">
							<a
								href={guideTaskPath(chapter.id, item.title)}
								class="block py-2 text-sm text-text-secondary transition-colors hover:text-brand-primary-strong"
							>
								{item.title}
							</a>
						</li>
					{/each}
				</ul>
			</nav>
		{/if}
	</article>
{/if}
