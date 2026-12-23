<script lang="ts">
	import IconPlant from '~icons/tele/plant';
	import IconDownload from '~icons/ph/download-simple-light';
	import IconPlus from '~icons/ph/plus-light';
	import Badge from '$components/controls/Badge.svelte';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import Select from '$components/controls/Select.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';
	import { useGuideStep } from './guide-step';

	/** Halaman Laporan, dipakai dua tugas: membuat dan mengunduh. */
	let { task }: { task: 'create' | 'download' } = $props();

	const step = useGuideStep();
	const isDownload = $derived(task === 'download');

	const REPORTS = [
		{ period: '01/12/2026 – 23/12/2026', status: 'Diproses', tone: 'cyan' as const },
		{ period: '01/11/2026 – 30/11/2026', status: 'Selesai', tone: 'green' as const },
		{ period: '01/10/2026 – 31/10/2026', status: 'Selesai', tone: 'green' as const }
	];
	const PARAMETERS = [
		{ label: 'TMA Waduk', isChecked: true },
		{ label: 'Inflow', isChecked: true },
		{ label: 'Debit Turbin', isChecked: false }
	];
</script>

{#snippet plantAndCreate()}
	<div class="flex items-center gap-2">
		<div class="w-44">
			<Select
				ariaLabel="Pilih PLTA"
				value="grg"
				options={[{ value: 'grg', label: 'Garung · GRG' }]}
			>
				{#snippet leadingIcon()}<IconPlant />{/snippet}
			</Select>
		</div>
		<Button type="button" class="whitespace-nowrap">
			{#snippet leftIcon()}<IconPlus class="size-4.5" />{/snippet}
			Buat Laporan
		</Button>
	</div>
{/snippet}

{#snippet status(report: (typeof REPORTS)[number])}
	<Badge tone={report.tone} spinning={report.tone === 'cyan'}>{report.status}</Badge>
{/snippet}

{#snippet downloadButton(isReady: boolean)}
	<button type="button" disabled={!isReady} class="btn btn-ghost btn-sm">
		<IconDownload class="size-4" />
		Unduh Excel
	</button>
{/snippet}

<GuideWindow
	title="Laporan"
	hasPlantSwitcher={isDownload}
	sheetTitle="Buat Laporan"
	isSheetOpen={!isDownload && step() >= 2}
>
	{#snippet actions()}
		{#if !isDownload}
			<GuideTarget step={1}>{@render plantAndCreate()}</GuideTarget>
		{/if}
	{/snippet}

	<!-- Bukan `frame`: ia memotong isinya, termasuk nomor di atas badge. -->
	<div class="mt-2 rounded-xl border border-border-subtle bg-surface-raised">
		{#each REPORTS as report, index (report.period)}
			<div
				class="grid h-16 grid-cols-[1.5fr_1fr_auto] items-center gap-4 border-b border-border-subtle px-5 last:border-b-0"
			>
				<div class="min-w-0">
					<p class="text-sm font-medium text-text-primary">Laporan Parameter</p>
					<p class="font-mono text-xs text-text-muted tabular-nums">{report.period}</p>
				</div>
				{#if isDownload && index === 1}
					<GuideTarget step={1} class="w-fit">{@render status(report)}</GuideTarget>
					<GuideTarget step={2}>{@render downloadButton(true)}</GuideTarget>
				{:else}
					<div>{@render status(report)}</div>
					{@render downloadButton(index > 0)}
				{/if}
			</div>
		{/each}
	</div>

	{#snippet sheet()}
		<div class="flex flex-col gap-7">
			<GuideTarget step={2}>
				<div class="grid grid-cols-2 gap-2.5">
					<Input label="Dari tanggal" value="01/12/2026" />
					<Input label="Sampai tanggal" value="23/12/2026" />
				</div>
			</GuideTarget>
			<GuideTarget step={3}>
				<p class="field-label">Parameter</p>
				<div class="mt-1.5 border-t border-border-subtle">
					{#each PARAMETERS as parameter (parameter.label)}
						<div
							class="flex items-center gap-2.5 border-b border-border-subtle py-2 text-sm text-text-secondary last:border-b-0"
						>
							<input
								type="checkbox"
								checked={parameter.isChecked}
								class="size-4 accent-brand-primary-strong"
							/>
							{parameter.label}
						</div>
					{/each}
				</div>
			</GuideTarget>
		</div>
	{/snippet}
	{#snippet sheetFooter()}
		<GuideTarget step={4}>
			<Button type="button">
				{#snippet leftIcon()}<IconPlus class="size-4.5" />{/snippet}
				Buat Laporan
			</Button>
		</GuideTarget>
	{/snippet}
</GuideWindow>
