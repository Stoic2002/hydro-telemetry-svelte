<script lang="ts">
	import { page } from '$app/state';
	import contoursUrl from '$shared/assets/soedirman-contours.svg';

	/**
	 * Galat yang tidak tertangkap rute mana pun, terutama alamat yang tidak
	 * dikenal (mis. bookmark lama atau salah ketik). Tanpa berkas ini SvelteKit
	 * menampilkan "404 Not Found" polos tanpa jalan kembali. Halaman ini di luar
	 * layout dashboard, jadi tautan kembali harus ada di sini sendiri; Overview
	 * mengantar ke login bila sesinya sudah habis.
	 */
	const isNotFound = $derived(page.status === 404);
</script>

<svelte:head>
	<title
		>{isNotFound ? 'Halaman tidak ditemukan' : 'Terjadi gangguan'} — Sistem Telemetering PLTA</title
	>
</svelte:head>

<!--
	Kontur Waduk PB Soedirman hanya di dalam angka kodenya (pilihan user 23 Des
	2026). Versi dua kolom seperti login sempat dicoba dan ditolak: halaman salah
	alamat terbaca sebagai diminta masuk lagi.
-->
<main class="flex min-h-dvh items-center justify-center bg-surface-base px-4 py-8">
	<div class="flex w-full max-w-[640px] flex-col items-center text-center">
		<svg viewBox="0 0 640 230" class="w-full" role="img" aria-label={`Kode ${page.status}`}>
			<defs>
				<clipPath id="kode-galat">
					<text x="320" y="204" class="code">{page.status}</text>
				</clipPath>
			</defs>
			<g clip-path="url(#kode-galat)">
				<image href={contoursUrl} x="-10" y="-205" width="672" height="592" />
				<!-- Menggelapkan latar gambar sedikit; aslinya nyaris sewarna halaman. -->
				<rect width="640" height="230" fill="#eff8fa" class="mix-blend-multiply" />
			</g>
			<text x="320" y="204" class="code" fill="none" stroke="#0b4a59" stroke-width="1.6">
				{page.status}
			</text>
		</svg>

		<h1 class="page-title mt-7">
			{isNotFound ? 'Halaman tidak ditemukan' : 'Halaman ini gagal ditampilkan'}
		</h1>
		<p class="mt-2 max-w-[400px] text-sm text-text-muted">
			{isNotFound
				? 'Alamat yang dibuka tidak ada di aplikasi ini. Periksa kembali alamatnya, atau kembali ke Overview.'
				: 'Terjadi gangguan saat menyiapkan halaman. Kembali ke Overview, lalu coba buka lagi.'}
		</p>
		<a href="/dashboard/overview" class="btn btn-primary mt-6">Kembali ke Overview</a>
	</div>
</main>

<style>
	.code {
		font-family: var(--font-sans);
		font-size: 270px;
		font-weight: 700;
		letter-spacing: -6px;
		text-anchor: middle;
	}
</style>
