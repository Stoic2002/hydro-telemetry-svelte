<script lang="ts">
	import { untrack } from 'svelte';
	import IconPlay from '~icons/ph/play-light';
	import Button from '$components/controls/Button.svelte';
	import Banner from '$components/ui/Banner.svelte';
	import Sheet from '$components/ui/Sheet.svelte';
	import { createTestTagSourceMutation } from '../api/queries';
	import { getTagTestErrorDetail } from '../error';
	import type { PlantTag, TagSourceTestResult } from '../model';
	import TagTestResult from './TagTestResult.svelte';

	interface Props {
		isOpen: boolean;
		tag: PlantTag;
		tagName: string;
		onClose: () => void;
	}

	let { isOpen, tag, tagName, onClose }: Props = $props();

	/**
	 * Uji sumber tag REST / OPC UA tersimpan (`POST /tags/{id}/uji`, khusus
	 * admin, Swagger 15 Des 2026). Langsung diuji saat dibuka; tidak menyimpan
	 * apa pun. OPC dibaca lewat sesi subscriber yang sudah berjalan, jadi node
	 * yang belum dilanggan bisa ±14 detik.
	 */
	const testMutation = createTestTagSourceMutation();
	let result = $state<TagSourceTestResult | null>(null);
	let failure = $state<{ message: string; problems: string[] } | null>(null);

	async function runTest(tagId: string) {
		result = null;
		failure = null;
		try {
			result = await testMutation.mutateAsync({ tagId });
		} catch (error) {
			failure = getTagTestErrorDetail(error);
		}
	}

	// Membuka sheet untuk tag lain menguji tag itu, bukan menampilkan hasil lama.
	// `untrack`: `runTest` membaca status mutation, dan tanpa ini setiap
	// perubahan status (pending → selesai) memicu uji baru tanpa henti — sheet
	// tertahan di "Menguji sumber…" (laporan 15 Des 2026).
	$effect(() => {
		const tagId = tag.id;
		if (isOpen) untrack(() => void runTest(tagId));
	});
</script>

<Sheet {isOpen} title="Uji sumber" {onClose}>
	{#snippet description()}
		Membaca nilai {tagName} dari sumbernya sekarang, tanpa menyimpan apa pun.
	{/snippet}

	<div class="flex flex-col gap-4">
		<p class="text-xs break-all text-text-muted">
			{tag.protocol === 'opcua' ? 'Node ID' : 'URL'}: <span class="font-mono">{tag.address}</span>
		</p>
		{#if testMutation.isPending}
			<p class="text-sm text-text-secondary" role="status">
				Menguji sumber…{tag.protocol === 'opcua'
					? ' Node yang belum dipantau bisa sampai ±14 detik.'
					: ''}
			</p>
		{:else if failure}
			<Banner tone="danger" title="Uji tidak bisa dijalankan">
				{failure.message}
				{#if failure.problems.length > 0}
					<ul class="list-disc pl-4">
						{#each failure.problems as problem (problem)}<li>{problem}</li>{/each}
					</ul>
				{/if}
			</Banner>
		{:else if result}
			<TagTestResult {result} />
		{/if}
	</div>

	{#snippet footer()}
		<div class="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
			<Button type="button" variant="ghost" onclick={onClose} class="w-full sm:w-auto">Tutup</Button
			>
			<Button
				type="button"
				isLoading={testMutation.isPending}
				disabled={testMutation.isPending}
				onclick={() => void runTest(tag.id)}
				class="w-full sm:w-auto"
			>
				{#snippet leftIcon()}<IconPlay class="size-4.5" />{/snippet}
				Uji lagi
			</Button>
		</div>
	{/snippet}
</Sheet>
