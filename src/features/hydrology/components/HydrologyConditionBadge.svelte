<script lang="ts">
	import { hydrologyConditionTone, type HydrologyConditionTone } from '../condition';

	/**
	 * Kondisi hidrologi sebagai teks berbingkai, warnanya bergeser dari merah
	 * (Kering) ke biru (Basah) — permintaan review klien 13 Nov 2026. Isian di
	 * luar kelima kelas tampil polos tanpa bingkai.
	 */
	let { value }: { value: string } = $props();

	const TONE_CLASSES: Record<HydrologyConditionTone, string> = {
		kering: 'border-status-danger-strong text-status-danger-strong',
		'normal-kering': 'border-status-warning-strong text-status-warning-strong',
		normal: 'border-status-success-strong text-status-success-strong',
		'normal-basah': 'border-brand-primary-strong text-brand-primary-pressed',
		basah: 'border-chart-series-2 text-chart-series-2'
	};

	const tone = $derived(hydrologyConditionTone(value));
</script>

{#if tone}
	<span
		class={`inline-flex items-center rounded-md border-2 px-2 py-0.5 text-xs font-semibold tracking-wide whitespace-nowrap uppercase ${TONE_CLASSES[tone]}`}
	>
		{value}
	</span>
{:else}
	<span class="text-sm text-text-primary">{value}</span>
{/if}
