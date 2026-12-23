<script lang="ts">
	import InfoTip from './InfoTip.svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		/** Label induk yang tampil tipis di atas judul, mis. nama menu bertingkat. */
		eyebrow?: string;
		title: string;
		/** Satu kalimat ringkas. Judul halaman tidak memakai ikon dekoratif. */
		description: string;
		/** Keterangan tambahan, tampil sebagai (i) dengan tooltip di ujung deskripsi. */
		descriptionHint?: string;
		/** Filter atau aksi utama, ditempatkan di kanan judul. */
		actions?: Snippet;
		class?: string;
	}

	/**
	 * Kepala halaman yang sama di sepuluh layar: judul tebal yang langsung
	 * disambung keterangannya, filter/aksi di kanan. Keterangannya 14px, bukan
	 * seukuran judul (permintaan 22 Des 2026: kalimatnya menyaingi judul). Tanpa garis bawah — jarak yang memisahkannya dari konten.
	 *
	 * Tinggi minimumnya setinggi pemilih PLTA (36px): tanpa itu judul dan isi
	 * halaman bergeser 8px saat berpindah ke tab atau halaman tanpa pemilih.
	 */
	let {
		eyebrow,
		title,
		description,
		descriptionHint,
		actions,
		class: className = ''
	}: Props = $props();
</script>

<header
	class={`flex flex-col justify-between gap-x-8 gap-y-4 xl:min-h-9 xl:flex-row xl:items-end ${className}`}
>
	<div class="flex min-w-0 flex-col gap-1">
		{#if eyebrow}
			<span class="text-compact text-text-muted">{eyebrow}</span>
		{/if}
		<div>
			<h1 class="page-title inline">{title}</h1>
			<p class="page-description ml-2 inline">
				{description}
				{#if descriptionHint}
					<InfoTip label="Keterangan halaman" text={descriptionHint} class="ml-0.5" />
				{/if}
			</p>
		</div>
	</div>

	{#if actions}
		<div class="flex shrink-0 flex-wrap items-center gap-2">{@render actions()}</div>
	{/if}
</header>
