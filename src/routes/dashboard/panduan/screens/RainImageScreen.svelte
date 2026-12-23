<script lang="ts">
	import IconCloudRain from '~icons/ph/cloud-rain-light';
	import IconImagePlus from '~icons/ph/image-square-light';
	import IconTrash from '~icons/ph/trash-light';
	import IconUpload from '~icons/ph/upload-simple-light';
	import Button from '$components/controls/Button.svelte';
	import Select from '$components/controls/Select.svelte';
	import { MONTHLY_IMAGE_KIND_LABEL } from '$features/hydrology/monthly-image';
	import GuideTarget from './GuideTarget.svelte';
	import UploadWindow from './UploadWindow.svelte';
	import { useGuideStep } from './guide-step';

	const step = useGuideStep();
	const TITLES = Object.values(MONTHLY_IMAGE_KIND_LABEL);
</script>

{#snippet uploadButton()}
	<Button type="button" size="sm" variant="ghost">
		{#snippet leftIcon()}<IconUpload class="size-4" />{/snippet}
		Unggah
	</Button>
{/snippet}

<UploadWindow
	tab="prakiraan"
	sheetTitle={`Unggah ${TITLES[0]}`}
	isSheetOpen={step() >= 2}
	{sheet}
	{sheetFooter}
>
	<div class="flex flex-col gap-3">
		{#each TITLES as title, index (title)}
			<div class="panel flex items-center justify-between gap-3 px-5 py-3">
				<div class="flex items-center gap-3">
					<IconCloudRain class="size-5 text-text-muted" />
					<p class="text-sm font-semibold text-text-primary">{title}</p>
				</div>
				<div class="flex items-center gap-3">
					{#if index === 0}
						<GuideTarget step={1}>{@render uploadButton()}</GuideTarget>
					{:else}
						{@render uploadButton()}
					{/if}
					<Button type="button" size="sm" variant="ghost" class="text-status-danger-strong">
						{#snippet leftIcon()}<IconTrash class="size-4" />{/snippet}
						Hapus
					</Button>
				</div>
			</div>
		{/each}
	</div>
</UploadWindow>

{#snippet sheet()}
	<div class="flex flex-col gap-8">
		<GuideTarget step={2} class="grid grid-cols-2 gap-3">
			<Select label="Bulan" value="12" options={[{ value: '12', label: 'Desember' }]} />
			<Select label="Tahun" value="2026" options={[{ value: '2026', label: '2026' }]} />
		</GuideTarget>
		<GuideTarget step={3}>
			<div
				class="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border-strong bg-surface-overlay px-5 py-8 text-center"
			>
				<IconImagePlus class="size-6 text-text-muted" />
				<span class="text-sm font-medium text-text-secondary">
					{step() > 3 ? 'curah-hujan-desember.png' : 'Pilih gambar peta hujan'}
				</span>
				<span class="text-xs text-text-muted">PNG, JPG, atau JPEG · maksimal 5 MB</span>
			</div>
		</GuideTarget>
	</div>
{/snippet}
{#snippet sheetFooter()}
	<GuideTarget step={4}><Button type="button">Unggah Gambar</Button></GuideTarget>
{/snippet}
