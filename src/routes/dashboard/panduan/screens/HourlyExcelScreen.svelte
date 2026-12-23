<script lang="ts">
	import IconDownload from '~icons/ph/download-simple-light';
	import Badge from '$components/controls/Badge.svelte';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import Tabs from '$components/ui/Tabs.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';
	import { useGuideStep } from './guide-step';

	const step = useGuideStep();
	const PERIODS = ['01/11/2026 – 30/11/2026', '01/10/2026 – 31/10/2026'];
</script>

<GuideWindow
	title="Laporan"
	hasPlantSwitcher
	sheetTitle="Unduh Excel per jam"
	isSheetOpen={step() >= 2}
>
	<Tabs
		idPrefix="panduan-excel-per-jam"
		ariaLabel="Jenis laporan"
		items={[
			{ value: 'timeseries', label: 'Laporan Parameter' },
			{ value: 'hidrologi', label: 'Laporan Hidrologi' }
		]}
		activeValue="timeseries"
		onChange={() => {}}
	/>
	<div class="mt-8 flex items-center justify-between gap-3">
		<div class="w-64"><Input placeholder="Cari nama laporan…" aria-label="Cari laporan" /></div>
		<GuideTarget step={1}>
			<button type="button" class="btn btn-ghost btn-sm">
				<IconDownload class="size-4" />
				Excel per jam
			</button>
		</GuideTarget>
	</div>
	<div class="frame mt-5">
		{#each PERIODS as period (period)}
			<div
				class="flex h-16 items-center justify-between border-b border-border-subtle px-5 last:border-b-0"
			>
				<div>
					<p class="text-sm font-medium text-text-primary">Laporan Parameter</p>
					<p class="font-mono text-xs text-text-muted">{period}</p>
				</div>
				<Badge tone="green">Selesai</Badge>
			</div>
		{/each}
	</div>

	{#snippet sheet()}
		<GuideTarget step={2} class="grid grid-cols-2 gap-3">
			<Input label="Dari" value="01/12/2026" />
			<Input label="Sampai" value="23/12/2026" />
		</GuideTarget>
	{/snippet}
	{#snippet sheetFooter()}
		<GuideTarget step={3}>
			<Button type="button">
				{#snippet leftIcon()}<IconDownload class="size-4.5" />{/snippet}
				Unduh Excel
			</Button>
		</GuideTarget>
	{/snippet}
</GuideWindow>
