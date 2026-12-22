<script lang="ts">
	/**
	 * Indikator refetch: garis tipis di atas tabel, isi tabel tetap tampil.
	 * Jangan mengosongkan tabel saat data sedang diperbarui. Garisnya menumpang
	 * di atas isi (`-mb-0.5`), supaya kepala tabel menempel ke tepi bingkai.
	 */
	let { isRefetching }: { isRefetching: boolean } = $props();
</script>

<div aria-hidden="true" class="relative z-10 -mb-0.5 h-0.5 shrink-0">
	{#if isRefetching}
		<div class="refetch-bar"></div>
	{/if}
</div>
