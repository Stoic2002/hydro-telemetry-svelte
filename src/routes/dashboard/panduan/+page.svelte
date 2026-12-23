<script lang="ts">
	import IconCaretDown from '~icons/ph/caret-down-light';
	import IconSearch from '~icons/ph/magnifying-glass-light';

	import Input from '$components/controls/Input.svelte';
	import EmptyState from '$components/ui/EmptyState.svelte';
	import PageHeader from '$components/ui/PageHeader.svelte';
	import { authStore } from '$features/auth';
	import GuideNotes from './GuideNotes.svelte';
	import {
		GUIDE_CHAPTERS,
		filterGuideByAccess,
		guideTaskPath,
		featuredGuideTasks,
		searchGuide
	} from './guide';

	/**
	 * Halaman depan Panduan: daftar tugas, bukan isinya. Sampai 23 Des 2026
	 * seluruh isi (±5.700 kata) ada di satu halaman yang disusun per menu, dan
	 * orang harus menebak menunya dulu sebelum menemukan caranya.
	 */
	let query = $state('');

	const readableChapters = $derived(filterGuideByAccess(GUIDE_CHAPTERS, authStore.user));
	const visibleChapters = $derived(searchGuide(readableChapters, query));
	const isSearching = $derived(query.trim().length > 0);
	const matchedBlockCount = $derived(
		visibleChapters.reduce((total, chapter) => total + chapter.blocks.length, 0)
	);

	const featured = $derived(featuredGuideTasks(readableChapters));
	/** Pertanyaan umum dijawab langsung di sini: jawabannya hanya satu dua kalimat. */
	const taskChapters = $derived(visibleChapters.filter((chapter) => chapter.id !== 'faq'));
	const faq = $derived(visibleChapters.find((chapter) => chapter.id === 'faq'));
</script>

<div class="flex flex-1 flex-col gap-8">
	<PageHeader
		title="Panduan Penggunaan"
		description="Pilih yang ingin Anda lakukan. Isinya menyesuaikan peran akun Anda"
	/>

	<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
		<div class="w-full sm:w-96">
			<Input
				type="search"
				bind:value={query}
				placeholder="Cari, mis. unduh laporan"
				aria-label="Cari di panduan"
				maxlength={100}
			>
				{#snippet leftIcon()}<IconSearch class="size-4.5" />{/snippet}
			</Input>
		</div>
		{#if isSearching && visibleChapters.length > 0}
			<p class="text-xs text-text-muted" role="status">
				{matchedBlockCount} bagian cocok dengan “{query.trim()}”
			</p>
		{/if}
	</div>

	{#if visibleChapters.length === 0}
		<EmptyState
			title="Panduan tidak ditemukan"
			description="Coba kata lain, misalnya nama menu seperti “upload” atau “laporan”."
		/>
	{:else}
		{#if !isSearching && featured.length > 0}
			<section aria-labelledby="panduan-mulai">
				<h2 id="panduan-mulai" class="section-title">Mulai dari sini</h2>
				<ul class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
					{#each featured as { chapter, block } (block.title)}
						<li>
							<a
								href={guideTaskPath(chapter.id, block.title)}
								class="panel block px-5 py-4 transition-colors hover:bg-control-hover"
							>
								<span class="block text-sm font-semibold text-text-primary">{block.title}</span>
								<span class="mt-0.5 block text-xs text-text-muted">
									{chapter.title} · {block.terms
										? `${block.terms.length} istilah`
										: `${block.steps?.length} langkah`}
								</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if taskChapters.length > 0}
			<!-- Kolom CSS, bukan grid: panjang tiap menu jauh berbeda dan grid menyisakan lubang. -->
			<div class="gap-x-10 sm:columns-2 xl:columns-3">
				{#each taskChapters as chapter (chapter.id)}
					<section
						id={`bab-${chapter.id}`}
						aria-labelledby={`bab-${chapter.id}-judul`}
						class="mb-9 scroll-mt-6 break-inside-avoid"
					>
						<h2 id={`bab-${chapter.id}-judul`} class="text-sm font-semibold text-text-primary">
							{chapter.title}
						</h2>
						<ul class="mt-1.5">
							{#each chapter.blocks as block (block.title)}
								<li class="border-b border-border-subtle">
									<a
										href={guideTaskPath(chapter.id, block.title)}
										class="block py-2 text-sm text-text-secondary transition-colors hover:text-brand-primary-strong"
									>
										{block.title}
									</a>
								</li>
							{/each}
						</ul>
					</section>
				{/each}
			</div>
		{/if}

		{#if faq}
			<section id="bab-faq" aria-labelledby="bab-faq-judul" class="max-w-3xl scroll-mt-6">
				<h2 id="bab-faq-judul" class="section-title">{faq.title}</h2>
				<div class="mt-2">
					{#each faq.blocks as block (block.title)}
						<details class="group border-b border-border-subtle" open={isSearching}>
							<summary
								class="flex cursor-pointer list-none items-center justify-between gap-3 py-3 text-sm text-text-primary [&::-webkit-details-marker]:hidden"
							>
								{block.title}
								<IconCaretDown
									class="size-4 shrink-0 text-text-muted transition-transform group-open:rotate-180"
									aria-hidden="true"
								/>
							</summary>
							<div class="pb-4"><GuideNotes notes={block.notes ?? []} /></div>
						</details>
					{/each}
				</div>
			</section>
		{/if}
	{/if}
</div>
