<script lang="ts">
	import GuideText from './GuideText.svelte';

	let { notes }: { notes: string[] } = $props();
</script>

<ul class="flex flex-col gap-2">
	{#each notes as note, index (index)}
		<li class="flex gap-2.5 text-sm leading-relaxed text-text-secondary">
			<!--
				Titik biasa, bukan ikon (i): di seluruh aplikasi (i) berarti "ada tooltip
				di sini", dan di Panduan ia tidak bisa diklik.
			-->
			<span aria-hidden="true" class="mx-1.5 mt-[9px] size-1 shrink-0 rounded-full bg-text-muted"
			></span>
			<span class="min-w-0"><GuideText text={note} /></span>
		</li>
	{/each}
</ul>
