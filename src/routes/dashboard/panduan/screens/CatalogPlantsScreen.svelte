<script lang="ts">
	import IconPencil from '~icons/ph/pencil-simple-light';
	import IconPipe from '~icons/ph/pipe-light';
	import IconPlus from '~icons/ph/plus-light';
	import IconRuler from '~icons/ph/ruler-light';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import SegmentedControl from '$components/controls/SegmentedControl.svelte';
	import Select from '$components/controls/Select.svelte';
	import CatalogWindow from './CatalogWindow.svelte';
	import GuideMenu from './GuideMenu.svelte';
	import GuideTable from './GuideTable.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import { useGuideStep } from './guide-step';

	type Task = 'add' | 'constants' | 'flow';

	/** Tiga tugas admin di tab PLTA. */
	let { task }: { task: Task } = $props();

	const step = useGuideStep();
	const noop = () => {};

	const PLANTS = [
		{ name: 'PB Soedirman', code: 'PLTA-SDR', basin: 'Serayu Bogowonto', capacity: '180,9 MW' },
		{ name: 'Garung', code: 'PLTA-GRG', basin: 'Serayu Bogowonto', capacity: '26,4 MW' },
		{ name: 'Jelok', code: 'PLTA-JLK', basin: 'Jratunseluna', capacity: '20,5 MW' }
	];
	const MENU = $derived([
		{ label: 'Ubah', icon: IconPencil },
		{ label: 'Konstanta', icon: IconRuler, step: task === 'constants' ? 2 : undefined },
		{ label: 'Skema debit', icon: IconPipe, step: task === 'flow' ? 2 : undefined }
	]);
	const SHEET = $derived(
		{
			add: { title: 'Tambah PLTA', opensAt: 2, saveStep: 4, saveLabel: 'Tambah' },
			constants: { title: 'Konstanta PLTA', opensAt: 3, saveStep: 4, saveLabel: 'Simpan' },
			flow: { title: 'Skema debit unit', opensAt: 3, saveStep: 5, saveLabel: 'Simpan' }
		}[task]
	);
</script>

<CatalogWindow
	tab="plta"
	sheetTitle={SHEET.title}
	isSheetOpen={step() >= SHEET.opensAt}
	sheet={{ add: addSheet, constants: constantsSheet, flow: flowSheet }[task]}
	sheetFooter={footer}
>
	{#snippet toolbar()}
		<div class="w-64">
			<Input size="sm" aria-label="Cari" placeholder="Cari kode atau nama PLTA…" />
		</div>
		{#if task === 'add'}
			<GuideTarget step={1}>
				<Button type="button" size="sm">
					{#snippet leftIcon()}<IconPlus class="size-4.5" />{/snippet}
					Tambah PLTA
				</Button>
			</GuideTarget>
		{:else}
			<Button type="button" size="sm">
				{#snippet leftIcon()}<IconPlus class="size-4.5" />{/snippet}
				Tambah PLTA
			</Button>
		{/if}
	{/snippet}

	<GuideTable
		grid="1.3fr 1.3fr 0.8fr 1.5fr"
		columns={['PLTA', 'Wilayah Sungai', 'Kapasitas', 'Aksi']}
	>
		{#each PLANTS as plant, index (plant.code)}
			<div class="grid grid-cols-(--guide-cols) items-center gap-x-3 px-4 py-2.5">
				<span>
					<span class="block font-medium text-text-primary">{plant.name}</span>
					<span class="block font-mono text-xs text-text-muted">{plant.code}</span>
				</span>
				<span>{plant.basin}</span>
				<span class="font-mono">{plant.capacity}</span>
				<span class="flex items-center gap-4">
					<span class="btn btn-ghost btn-sm whitespace-nowrap">Lihat Parameter</span>
					{#if index === 0 && task !== 'add'}
						<GuideMenu step={1} isOpen={step() === 2} items={MENU} />
					{:else}
						<span class="btn btn-ghost btn-sm size-8 px-0">···</span>
					{/if}
				</span>
			</div>
		{/each}
	</GuideTable>
</CatalogWindow>

{#snippet addSheet()}
	<div class="flex flex-col gap-8">
		<GuideTarget step={2} class="flex flex-col gap-4">
			<div class="grid grid-cols-[1fr_1.4fr] gap-3">
				<Input label="Kode" value="PLTA-KTG1" />
				<Input label="Nama" value="Ketenger" />
			</div>
			<Select
				label="Wilayah Sungai"
				value="ws"
				options={[{ value: 'ws', label: 'Serayu Bogowonto' }]}
			/>
		</GuideTarget>
		<GuideTarget step={3} class="grid grid-cols-2 gap-3">
			<Input label="Lintang" value="-7,32" />
			<Input label="Bujur" value="109,21" />
		</GuideTarget>
	</div>
{/snippet}

{#snippet constantsSheet()}
	<GuideTarget step={3} class="flex flex-col gap-3">
		<p class="field-label">Batas TMA</p>
		<div class="grid grid-cols-2 gap-3">
			<Input label="TMA batas limpas (mdpl)" value="231" />
			<Input label="TMA MOL (mdpl)" value="224,5" />
		</div>
		<p class="field-label mt-2">Unit pembangkit</p>
		<div class="grid grid-cols-2 gap-3">
			<Input label="SWC acuan (m³/kWh)" value="4,1" />
			<Input label="Jumlah unit" value="3" />
		</div>
	</GuideTarget>
{/snippet}

{#snippet scheme(value: string)}
	<SegmentedControl
		ariaLabel="Skema debit unit"
		{value}
		onChange={noop}
		options={[
			{ value: 'debit_terukur', label: 'Debit terukur' },
			{ value: 'swc_konstan', label: 'SWC konstan' }
		]}
	/>
{/snippet}

{#snippet flowSheet()}
	<div class="flex flex-col gap-4">
		<div class="panel flex flex-col gap-7 p-5">
			<div class="flex items-center justify-between">
				<p class="text-sm font-semibold text-text-primary">Unit 1</p>
				<GuideTarget step={3}>{@render scheme('debit_terukur')}</GuideTarget>
			</div>
			<GuideTarget step={4} class="grid grid-cols-[110px_1fr] gap-3">
				<Select label="Protokol" value="opcua" options={[{ value: 'opcua', label: 'OPC UA' }]} />
				<Input label="Node ID" value="ns=2;s=SDR.T1.DEBIT" />
			</GuideTarget>
		</div>
		<div class="panel flex items-center justify-between p-5">
			<p class="text-sm font-semibold text-text-primary">Unit 2</p>
			{@render scheme('swc_konstan')}
		</div>
	</div>
{/snippet}

{#snippet footer()}
	<GuideTarget step={SHEET.saveStep}>
		<Button type="button">{SHEET.saveLabel}</Button>
	</GuideTarget>
{/snippet}
