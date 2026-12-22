<script lang="ts">
	import IconCloudRain from '~icons/ph/cloud-rain-light';
	import IconTrash from '~icons/ph/trash-light';
	import IconUpload from '~icons/ph/upload-simple-light';
	import Button from '$components/controls/Button.svelte';
	import UploadHistoryPanel from '$features/audit/components/UploadHistoryPanel.svelte';
	import HydrologyImageDeleteSheet from '$features/hydrology/components/HydrologyImageDeleteSheet.svelte';
	import HydrologyImageUploadSheet from '$features/hydrology/components/HydrologyImageUploadSheet.svelte';
	import { MONTHLY_IMAGE_KIND_LABEL, type MonthlyHydrologyImageKind } from '$features/hydrology';

	/**
	 * Unggah gambar hujan (prakiraan dan realisasi) ada di sini, bukan di Hidrologi Bulanan: satu
	 * gambar berlaku untuk seluruh PLTA, jadi menaruhnya di halaman yang ter-scope
	 * satu PLTA menyiratkan cakupan yang tidak benar.
	 *
	 * Periode tidak dipilih di panel ini melainkan di dalam sheet, karena bulan
	 * yang dituju baru relevan pada saat berkasnya dipilih.
	 */
	const IMAGE_KINDS: { kind: MonthlyHydrologyImageKind; description: string }[] = [
		{
			kind: 'prediksi_curah_hujan',
			description: 'Peta prediksi jumlah hujan bulanan.'
		},
		{
			kind: 'prediksi_sifat_hujan',
			description: 'Peta prediksi sifat hujan terhadap normalnya.'
		},
		{
			kind: 'realisasi_curah_hujan',
			description: 'Peta analisis jumlah hujan setelah bulannya berjalan.'
		},
		{
			kind: 'realisasi_sifat_hujan',
			description: 'Peta analisis sifat hujan setelah bulannya berjalan.'
		}
	];

	let uploadKind = $state<MonthlyHydrologyImageKind | null>(null);
	let deleteKind = $state<MonthlyHydrologyImageKind | null>(null);
</script>

<div class="flex flex-col gap-10">
	<section>
		<div class="grid gap-4 sm:grid-cols-2">
			{#each IMAGE_KINDS as item (item.kind)}
				{@const title = MONTHLY_IMAGE_KIND_LABEL[item.kind]}
				<article class="panel flex items-center justify-between gap-3 px-5 py-4">
					<div class="flex min-w-0 items-center gap-3">
						<IconCloudRain class="size-5 shrink-0 text-text-muted" aria-hidden="true" />
						<div class="min-w-0">
							<p class="truncate text-sm font-semibold text-text-primary">{title}</p>
							<p class="text-xs text-text-muted">{item.description}</p>
						</div>
					</div>
					<div class="flex shrink-0 items-center gap-1.5">
						<Button
							type="button"
							size="sm"
							variant="ghost"
							onclick={() => (uploadKind = item.kind)}
							class="whitespace-nowrap"
						>
							{#snippet leftIcon()}<IconUpload class="size-4" />{/snippet}
							Unggah
						</Button>
						<Button
							type="button"
							size="sm"
							variant="ghost"
							onclick={() => (deleteKind = item.kind)}
							aria-label={`Hapus gambar ${title}`}
							class="whitespace-nowrap text-status-danger-strong"
						>
							{#snippet leftIcon()}<IconTrash class="size-4" />{/snippet}
							Hapus
						</Button>
					</div>
				</article>
			{/each}
		</div>
	</section>

	<UploadHistoryPanel
		title="Riwayat gambar hujan"
		description="Gambar yang pernah diunggah atau dihapus, terbaru lebih dulu."
		kind="monthly_image"
		emptyDescription="Gambar hujan yang diunggah akan tercatat di sini."
	/>
</div>

{#if uploadKind}
	<HydrologyImageUploadSheet isOpen kind={uploadKind} onClose={() => (uploadKind = null)} />
{/if}

{#if deleteKind}
	<HydrologyImageDeleteSheet isOpen kind={deleteKind} onClose={() => (deleteKind = null)} />
{/if}
