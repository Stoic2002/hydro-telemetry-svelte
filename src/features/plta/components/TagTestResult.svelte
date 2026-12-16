<script lang="ts">
	import Banner from '$components/ui/Banner.svelte';
	import { formatDateWIB } from '$shared/lib/date';
	import type { TagSourceQuality, TagSourceTestResult } from '../model';

	interface Props {
		result: TagSourceTestResult;
	}

	let { result }: Props = $props();

	/**
	 * Hasil uji sumber REST / OPC UA (Swagger 15 Des 2026). `pesan` server
	 * ditampilkan apa adanya sebagai vonisnya; sisanya angka pendukung dan
	 * rincian teknis untuk mencari Jalur nilai.
	 */
	const QUALITY_LABEL: Record<TagSourceQuality, string> = {
		good: 'Baik',
		impossible: 'Tidak wajar — tersimpan bertanda, tidak ikut perhitungan',
		uncertain: 'Tidak pasti — tidak tersimpan',
		bad: 'Buruk — tidak tersimpan'
	};

	const tone = $derived(
		!result.isSuccess
			? 'danger'
			: result.quality === null || result.quality === 'good'
				? 'success'
				: 'warning'
	);
	const title = $derived(
		!result.isSuccess
			? 'Sumber belum terbaca'
			: tone === 'success'
				? 'Sumber terbaca'
				: 'Terbaca, tetapi perlu diperiksa'
	);

	function formatValue(value: number | null): string {
		return value === null
			? '—'
			: new Intl.NumberFormat('id-ID', { maximumFractionDigits: 6 }).format(value);
	}

	const facts = $derived(
		[
			['Nilai tersimpan', formatValue(result.value)],
			['Nilai mentah', formatValue(result.rawValue)],
			['Mutu', result.quality ? QUALITY_LABEL[result.quality] : '—'],
			[
				'Waktu sumber',
				// `formatDateWIB` sudah memuat jam dan "WIB"; dulu jamnya ditempel lagi
				// sehingga tertulis "16 Des 2026 10:46 WIB 10:46 WIB".
				result.sourceTime ? formatDateWIB(result.sourceTime) : '—'
			],
			result.details.httpStatus !== null
				? ['Status HTTP', String(result.details.httpStatus)]
				: null,
			result.details.status ? ['Status OPC', result.details.status] : null,
			result.details.valueType ? ['Tipe nilai', result.details.valueType] : null,
			['Lama baca', `${formatValue(result.durationMs)} ms`]
		].filter((fact): fact is string[] => fact !== null)
	);
</script>

<div class="flex flex-col gap-2" aria-live="polite">
	<Banner {tone} {title}>
		{result.message}
	</Banner>
	<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
		{#each facts as [label, value] (label)}
			<dt class="text-text-muted">{label}</dt>
			<dd class="text-text-primary tabular-nums">{value}</dd>
		{/each}
	</dl>
	{#if result.details.list && result.details.list.length > 0}
		<details class="text-xs">
			<summary class="cursor-pointer text-text-secondary">
				Elemen respons ({result.details.list.length})
			</summary>
			<ul class="mt-1.5 flex max-h-48 flex-col gap-0.5 overflow-y-auto font-mono">
				{#each result.details.list as item, index (index)}<li>{item}</li>{/each}
			</ul>
		</details>
	{/if}
	{#if result.details.excerpt}
		<details class="text-xs">
			<summary class="cursor-pointer text-text-secondary">Cuplikan respons</summary>
			<pre
				class="mt-1.5 max-h-60 overflow-auto rounded-lg bg-surface-overlay p-2.5 font-mono text-[11px] leading-4 whitespace-pre-wrap">{result
					.details.excerpt}</pre>
		</details>
	{/if}
</div>
