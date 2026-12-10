<script lang="ts">
	import IconCheck from '~icons/ph/check-circle-fill';
	import IconWarning from '~icons/ph/warning-circle-fill';
	import Badge from '$components/controls/Badge.svelte';
	import { DEFAULT_STATUS_LABELS, type AchievementStatusLabels } from '../energy-unit';

	/**
	 * Kesimpulan pencapaian terhadap target dari server. "Tidak tercapai"
	 * merah dengan tanda seru, sesuai review klien 13 Nov 2026 — dulu kuning
	 * "Belum tercapai" tanpa ikon.
	 *
	 * Teksnya dari `label_status` server (Swagger 10 Des 2026) bila dikirim
	 * pemanggil; tanda serunya tetap ikon, bukan bagian teks.
	 */
	let {
		achieved,
		labels = DEFAULT_STATUS_LABELS
	}: { achieved: boolean; labels?: AchievementStatusLabels } = $props();
</script>

<Badge tone={achieved ? 'green' : 'red'}>
	{#snippet icon()}
		{#if achieved}
			<IconCheck class="size-3.5" aria-hidden="true" />
		{:else}
			<IconWarning class="size-3.5" aria-hidden="true" />
		{/if}
	{/snippet}
	{achieved ? labels.achieved : labels.notAchieved}
</Badge>
