<script lang="ts">
	import IconCheck from '~icons/ph/check-circle-fill';
	import IconWarning from '~icons/ph/warning-circle-fill';
	import Badge from '$components/controls/Badge.svelte';

	/**
	 * Kesimpulan pencapaian terhadap target dari server. "Tidak tercapai"
	 * merah dengan tanda seru, sesuai review klien 13 Nov 2026 — dulu kuning
	 * "Belum tercapai" tanpa ikon.
	 */
	let { achieved }: { achieved: boolean } = $props();
</script>

<Badge tone={achieved ? 'green' : 'red'}>
	{#snippet icon()}
		{#if achieved}
			<IconCheck class="size-3.5" aria-hidden="true" />
		{:else}
			<IconWarning class="size-3.5" aria-hidden="true" />
		{/if}
	{/snippet}
	{achieved ? 'Tercapai' : 'Tidak tercapai'}
</Badge>
