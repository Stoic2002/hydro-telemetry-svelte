<script lang="ts">
	import IconArrowRight from '~icons/ph/arrow-right';
	import IconSearch from '~icons/ph/magnifying-glass-light';

	import Input from '$components/controls/Input.svelte';
	import EmptyState from '$components/ui/EmptyState.svelte';
	import PageHeader from '$components/ui/PageHeader.svelte';
	import { authStore } from '$features/auth';
	import { UPLOAD_PATH, getUnscopedDashboardPath } from '$features/plta';
	import GuideExample from './GuideExample.svelte';
	import GuideText from './GuideText.svelte';
	import { GUIDE_CHAPTERS, filterGuideByAccess, searchGuide, type GuideChapterId } from './guide';

	/**
	 * Tautan ke menu yang dibahas. Rute tanpa `pltaId` dialihkan sendiri ke PLTA
	 * bawaan, jadi halaman ini tidak perlu memuat katalog PLTA.
	 */
	const CHAPTER_LINKS: Partial<Record<GuideChapterId, string>> = {
		overview: getUnscopedDashboardPath('overview'),
		telemetering: getUnscopedDashboardPath('telemetering'),
		forecasting: getUnscopedDashboardPath('forecasting'),
		tren: getUnscopedDashboardPath('trends'),
		laporan: getUnscopedDashboardPath('laporan'),
		upload: UPLOAD_PATH,
		katalog: '/dashboard/catalog',
		'user-management': getUnscopedDashboardPath('user-management'),
		profil: getUnscopedDashboardPath('account')
	};

	let query = $state('');

	const readableChapters = $derived(filterGuideByAccess(GUIDE_CHAPTERS, authStore.user));
	const visibleChapters = $derived(searchGuide(readableChapters, query));
	const isSearching = $derived(query.trim().length > 0);
	const matchedBlockCount = $derived(
		visibleChapters.reduce((total, chapter) => total + chapter.blocks.length, 0)
	);

	function anchorId(id: GuideChapterId): string {
		return `bab-${id}`;
	}
</script>

<div class="flex flex-1 flex-col gap-10">
	<PageHeader
		title="Panduan Penggunaan"
		description="Cara memakai setiap menu, disesuaikan dengan peran akun Anda"
	/>

	<div class="grid items-start gap-8 lg:grid-cols-[200px_minmax(0,1fr)] xl:gap-12">
		<aside class="flex flex-col gap-4 lg:sticky lg:top-6">
			<Input
				type="search"
				size="sm"
				bind:value={query}
				placeholder="Cari di panduan…"
				aria-label="Cari di panduan"
				maxlength={100}
			>
				{#snippet leftIcon()}<IconSearch class="size-4.5" />{/snippet}
			</Input>

			<nav aria-label="Daftar isi panduan" class="hidden lg:block">
				<p class="table-head-cell px-3">Daftar isi</p>
				<ul class="mt-2 flex flex-col gap-0.5">
					{#each visibleChapters as chapter (chapter.id)}
						<li>
							<a
								href={`#${anchorId(chapter.id)}`}
								class="flex h-8 items-center rounded-full px-3 text-compact text-text-secondary transition-colors hover:bg-control hover:text-text-primary"
							>
								{chapter.title}
							</a>
						</li>
					{/each}
				</ul>
			</nav>
		</aside>

		<div class="flex min-w-0 flex-col">
			{#if isSearching && visibleChapters.length > 0}
				<p class="mb-4 text-xs text-text-muted" role="status">
					{matchedBlockCount} bagian cocok dengan “{query.trim()}”
				</p>
			{/if}

			{#if visibleChapters.length === 0}
				<EmptyState
					title="Panduan tidak ditemukan"
					description="Coba kata lain, misalnya nama menu seperti “upload” atau “laporan”."
				/>
			{:else}
				{#each visibleChapters as chapter, chapterIndex (chapter.id)}
					{@const link = CHAPTER_LINKS[chapter.id]}
					<section
						id={anchorId(chapter.id)}
						aria-labelledby={`${anchorId(chapter.id)}-judul`}
						class={`scroll-mt-6 ${chapterIndex > 0 ? 'mt-10 border-t border-border-subtle pt-10' : ''}`}
					>
						<div class="flex flex-wrap items-start justify-between gap-3">
							<div class="min-w-0">
								<h2 id={`${anchorId(chapter.id)}-judul`} class="section-title">
									{chapter.title}
								</h2>
								<p class="mt-0.5 text-sm text-text-muted">{chapter.summary}</p>
							</div>

							{#if link}
								<a href={link} class="btn btn-ghost btn-sm shrink-0">
									Buka {chapter.title}
									<IconArrowRight class="size-3.5" aria-hidden="true" />
								</a>
							{/if}
						</div>

						<div class="mt-6 grid gap-x-10 gap-y-8 xl:grid-cols-2">
							{#each chapter.blocks as block (block.title)}
								<div class="min-w-0">
									<h3 class="text-sm font-semibold text-text-primary">{block.title}</h3>

									{#if block.steps}
										<ol class="mt-2.5 flex flex-col gap-2">
											{#each block.steps as step, stepIndex (stepIndex)}
												<li class="flex gap-2.5 text-sm leading-relaxed text-text-secondary">
													<span
														aria-hidden="true"
														class="w-4 shrink-0 font-semibold text-text-primary tabular-nums"
													>
														{stepIndex + 1}
													</span>
													<span class="min-w-0"><GuideText text={step} /></span>
												</li>
											{/each}
										</ol>
									{/if}

									{#if block.notes}
										<ul class={`flex flex-col gap-2 ${block.steps ? 'mt-3' : 'mt-2.5'}`}>
											{#each block.notes as note, noteIndex (noteIndex)}
												<li class="flex gap-2.5 text-sm leading-relaxed text-text-secondary">
													<!--
														Titik biasa, bukan ikon (i): di seluruh aplikasi (i) berarti
														"ada tooltip di sini", dan di Panduan ia tidak bisa diklik.
													-->
													<span
														aria-hidden="true"
														class="mx-1.5 mt-[9px] size-1 shrink-0 rounded-full bg-text-muted"
													></span>
													<span class="min-w-0"><GuideText text={note} /></span>
												</li>
											{/each}
										</ul>
									{/if}

									{#if block.example}
										<GuideExample id={block.example} />
									{/if}
								</div>
							{/each}
						</div>
					</section>
				{/each}
			{/if}
		</div>
	</div>
</div>
