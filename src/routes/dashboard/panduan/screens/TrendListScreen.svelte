<script lang="ts">
	import IconGrip from '~icons/ph/dots-six-vertical-light';
	import IconPlus from '~icons/ph/plus-light';
	import IconSliders from '~icons/ph/sliders-horizontal-light';
	import IconX from '~icons/ph/x-light';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import Select from '$components/controls/Select.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';
	import { useGuideStep } from './guide-step';

	const step = useGuideStep();
	const ITEMS = [
		{ name: 'TMA Waduk', group: 'Muka air' },
		{ name: 'Target TMA', group: 'Muka air' }
	];
	const LINE =
		'M0 92 C40 84 62 60 104 64 S176 104 220 96 S300 40 350 46 S430 78 470 70 S560 28 600 34';
</script>

<GuideWindow
	title="Tren & Grafik"
	sheetTitle="Atur daftar tren"
	isSheetOpen={step() >= 2}
	hasPlantSwitcher
>
	{#snippet actions()}
		<GuideTarget step={1} class="mr-2">
			<Button type="button" variant="ghost" size="sm">
				{#snippet leftIcon()}<IconSliders class="size-4.5" />{/snippet}
				Atur daftar tren
			</Button>
		</GuideTarget>
	{/snippet}

	<div class="mt-3 rounded-xl border border-border-subtle bg-surface-raised px-5 py-4">
		<p class="card-title">TMA Waduk <span class="metric-unit">mdpl</span></p>
		<svg viewBox="0 0 600 150" class="mt-3 block w-full" fill="none" aria-hidden="true">
			{#each [20, 60, 100, 140] as y (y)}
				<path d={`M0 ${y}H600`} class="stroke-border-subtle" />
			{/each}
			<path d={LINE} class="stroke-brand-primary-strong" stroke-width="2.5" />
		</svg>
	</div>

	{#snippet sheet()}
		<div class="flex flex-col gap-6">
			<GuideTarget step={2} class="flex items-end gap-2">
				<div class="min-w-0 flex-1">
					<Select
						label="Tambah metrik"
						value="inflow"
						options={[{ value: 'inflow', label: 'Inflow' }]}
					/>
				</div>
				<Button type="button" variant="ghost">
					{#snippet leftIcon()}<IconPlus class="size-4.5" />{/snippet}
					Tambah
				</Button>
			</GuideTarget>
			{#each ITEMS as item, index (item.name)}
				<div class="flex items-center gap-1.5">
					<IconGrip class="size-5 shrink-0 text-text-muted" />
					<div class="min-w-0 flex-1">
						<div class="flex items-center justify-between text-sm text-text-secondary">
							{item.name}
							<IconX class="size-4.5 text-text-muted" />
						</div>
						<div class="mt-2 grid grid-cols-[1fr_120px] gap-7">
							<Input size="sm" aria-label="Nama khusus" placeholder="Nama khusus (opsional)" />
							{#if index === 0}
								<GuideTarget step={3}
									><Input size="sm" aria-label="Grup" value={item.group} /></GuideTarget
								>
							{:else}
								<Input size="sm" aria-label="Grup" value={item.group} />
							{/if}
						</div>
					</div>
				</div>
			{/each}
		</div>
	{/snippet}
	{#snippet sheetFooter()}
		<GuideTarget step={4}><Button type="button">Simpan daftar</Button></GuideTarget>
	{/snippet}
</GuideWindow>
