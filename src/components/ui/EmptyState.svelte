<script lang="ts">
	import contoursUrl from '$shared/assets/soedirman-contours.svg';

	interface Props {
		title: string;
		/** Apa yang bisa dilakukan. Hanya dilewati di kotak kecil (`size="sm"`). */
		description?: string;
		/** `sm` untuk kotak selebar satu kolom, mis. Gambar Hujan. */
		size?: 'sm' | 'md';
		class?: string;
	}

	/**
	 * Keadaan kosong: panel abu tanpa garis, dua baris — apa yang tidak ada, lalu
	 * apa yang bisa dilakukan.
	 *
	 * Komponen ini *adalah* wadahnya, bukan isi dari wadah lain. Membungkusnya
	 * lagi dengan kartu akan melanggar aturan "jangan ada wadah di dalam wadah".
	 *
	 * Kontur waduk samar di atas teks adalah pilihan user (23 Des 2026) dari lima
	 * contoh. Ia harus habis memudar sebelum teksnya, jadi ruang di atas teks
	 * (`pt-*`) dan ujung mask berubah bersamaan.
	 */
	let { title, description, size = 'md', class: className = '' }: Props = $props();
</script>

<div
	class={`relative isolate flex flex-col justify-end overflow-hidden rounded-xl bg-surface-overlay px-6 text-center ${
		size === 'sm' ? 'pt-[70px] pb-6' : 'pt-[112px] pb-8'
	} ${className}`}
>
	<img
		src={contoursUrl}
		alt=""
		class="pointer-events-none absolute inset-0 -z-10 size-full [mask-image:linear-gradient(to_bottom,#000,transparent_58%)] object-cover object-[50%_30%] opacity-[0.42] mix-blend-multiply"
	/>
	<p class="text-sm font-semibold text-text-primary">{title}</p>
	{#if description}
		<p class="mt-1 text-sm text-text-muted">{description}</p>
	{/if}
</div>
