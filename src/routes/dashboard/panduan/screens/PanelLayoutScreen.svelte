<script lang="ts">
	import IconReset from '~icons/ph/arrow-counter-clockwise-light';
	import IconGrip from '~icons/ph/dots-six-vertical-light';
	import IconSliders from '~icons/ph/sliders-horizontal-light';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import StatusToggle from '$components/controls/StatusToggle.svelte';
	import type { MetricRow } from '../../plta/[pltaId]/telemetering/presentation';
	import MetricRowItem from '../../plta/[pltaId]/telemetering/MetricRowItem.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';
	import { useGuideStep } from './guide-step';

	/** `arrange`: sembunyikan dan urutkan. `rename`: ganti nama, khusus admin. */
	let { task }: { task: 'arrange' | 'rename' } = $props();

	const step = useGuideStep();
	const noop = () => {};

	const ROWS: MetricRow[] = [
		{ label: 'TMA Waduk', value: '1.312,40', unit: 'mdpl', source: 'Realtime', sourceType: 'api' },
		{ label: 'pH Air', value: 'N/A', source: 'Realtime', sourceType: 'api', hasData: false },
		{ label: 'Inflow', value: '4,12', unit: 'm³/s', source: 'Formulasi', sourceType: 'formula' }
	];
</script>

{#snippet grip()}
	<span class="flex h-9 w-8 shrink-0 items-center justify-center text-text-muted">
		<IconGrip class="size-5" />
	</span>
{/snippet}

{#snippet toggle(label: string, isActive: boolean)}
	<StatusToggle
		{label}
		{isActive}
		activeLabel="Tampil"
		inactiveLabel="Sembunyi"
		align="stretch"
		onChange={noop}
	/>
{/snippet}

<GuideWindow
	title="Garung"
	hasPlantSwitcher
	sheetTitle="Atur tampilan Hulu"
	isSheetOpen={step() >= 2}
>
	<div class="mt-2 rounded-xl border border-border-subtle bg-surface-raised">
		<div class="flex items-center gap-5 border-b border-border-subtle px-5 py-3">
			<p class="card-title">Hulu</p>
			<GuideTarget step={1}>
				<span class="icon-btn"><IconSliders class="size-4.5" /></span>
			</GuideTarget>
		</div>
		<div class="divide-y divide-border-subtle px-5">
			{#each ROWS as row (row.label)}<MetricRowItem {row} onUpload={noop} />{/each}
		</div>
	</div>

	{#snippet sheet()}
		{#if task === 'arrange'}
			<div class="flex flex-col gap-3">
				<div class="flex items-center gap-1">
					{@render grip()}
					<div class="flex-1">{@render toggle('TMA Waduk', true)}</div>
				</div>
				<div class="mt-3 flex items-center gap-1">
					{@render grip()}
					<GuideTarget step={2} class="flex-1">{@render toggle('pH Air', step() < 2)}</GuideTarget>
				</div>
				<GuideTarget step={3} class="mt-6 flex items-center gap-1">
					{@render grip()}
					<div class="flex-1">{@render toggle('Inflow', true)}</div>
				</GuideTarget>
			</div>
		{:else}
			<div class="flex flex-col gap-6">
				<div class="flex items-center gap-2">
					{@render grip()}
					<GuideTarget step={2} class="flex-1">
						<Input size="sm" aria-label="Nama TMA Waduk" value="Muka Air Waduk" />
					</GuideTarget>
					<GuideTarget step={3} class="ml-3">
						<span class="icon-btn"><IconReset class="size-4" /></span>
					</GuideTarget>
				</div>
				{#each ['pH Air', 'Inflow'] as name (name)}
					<div class="flex items-center gap-2">
						{@render grip()}
						<div class="flex-1"><Input size="sm" aria-label={`Nama ${name}`} value={name} /></div>
						<span class="ml-3 w-8"></span>
					</div>
				{/each}
			</div>
		{/if}
	{/snippet}
	{#snippet sheetFooter()}
		<GuideTarget step={4}><Button type="button">Simpan (1)</Button></GuideTarget>
	{/snippet}
</GuideWindow>
