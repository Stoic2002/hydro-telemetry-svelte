<script lang="ts">
	import IconPencil from '~icons/ph/pencil-simple-light';
	import IconPlay from '~icons/ph/play-light';
	import IconPlus from '~icons/ph/plus-light';
	import IconSearch from '~icons/ph/magnifying-glass-light';
	import IconTrash from '~icons/ph/trash-light';
	import IconPlant from '~icons/tele/plant';
	import Badge from '$components/controls/Badge.svelte';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import Select from '$components/controls/Select.svelte';
	import CatalogWindow from './CatalogWindow.svelte';
	import GuideMenu from './GuideMenu.svelte';
	import GuideTable from './GuideTable.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import { useGuideStep } from './guide-step';

	type Task = 'browse' | 'bounds' | 'add' | 'edit';

	/** Empat tugas di tab Tag & Parameter. `add` dan `edit` khusus admin. */
	let { task }: { task: Task } = $props();

	const step = useGuideStep();

	const TAGS = [
		{ name: 'TMA Waduk', protocol: 'opcua', bounds: '1.290 – 1.320' },
		{ name: 'Debit Turbin T1', protocol: 'opcua', bounds: '0 – 12' },
		{ name: 'Curah Hujan', protocol: 'rest', bounds: 'tanpa batas' }
	];
	const MENU = [
		{ label: 'Ubah', icon: IconPencil, step: 2 },
		{ label: 'Uji sumber', icon: IconPlay, step: 3 },
		{ label: 'Hapus', icon: IconTrash, step: 4, tone: 'danger' as const }
	];
	const hasActions = $derived(task !== 'browse' && task !== 'add');
</script>

{#snippet plantPicker()}
	<Select
		ariaLabel="Pilih PLTA"
		controlSize="sm"
		value="grg"
		options={[{ value: 'grg', label: 'Garung · GRG' }]}
	>
		{#snippet leadingIcon()}<IconPlant />{/snippet}
	</Select>
{/snippet}

{#snippet filters()}
	<div class="w-40">
		<Select
			ariaLabel="Filter protokol"
			controlSize="sm"
			value="all"
			options={[{ value: 'all', label: 'Semua protokol' }]}
		/>
	</div>
	<div class="w-36">
		<Select
			ariaLabel="Filter status tag"
			controlSize="sm"
			value="all"
			options={[{ value: 'all', label: 'Semua status' }]}
		/>
	</div>
{/snippet}

<CatalogWindow
	tab="tags"
	tabStep={task === 'browse' ? 1 : undefined}
	sheetTitle={task === 'bounds' ? 'Batas valid tag' : 'Tambah parameter'}
	isSheetOpen={(task === 'bounds' || task === 'add') && step() >= 2}
	sheet={task === 'bounds' ? boundsSheet : addSheet}
	sheetFooter={footer}
>
	{#snippet toolbar()}
		{#if task === 'browse'}
			<GuideTarget step={2} class="w-44">{@render plantPicker()}</GuideTarget>
			<GuideTarget step={3} class="flex flex-1 gap-2">
				{@render filters()}
				<span class="field flex h-8 min-w-0 flex-1 items-center gap-2 text-compact text-text-muted">
					<IconSearch class="size-4 shrink-0" /><span class="truncate">Cari parameter…</span>
				</span>
			</GuideTarget>
		{:else}
			<div class="flex gap-2">
				<div class="w-44">{@render plantPicker()}</div>
				{@render filters()}
			</div>
			{#if task === 'add'}
				<GuideTarget step={1}>
					<Button type="button" size="sm" class="whitespace-nowrap">
						{#snippet leftIcon()}<IconPlus class="size-4.5" />{/snippet}
						Tambah parameter
					</Button>
				</GuideTarget>
			{/if}
		{/if}
	{/snippet}

	<GuideTable
		grid={hasActions ? '1.4fr 0.8fr 1fr 0.8fr 1fr' : '1.4fr 0.8fr 1fr 0.8fr'}
		columns={['Parameter', 'Protokol', 'Kalibrasi', 'Status', ...(hasActions ? ['Aksi'] : [])]}
	>
		{#each TAGS as tag, index (tag.name)}
			<div class="grid grid-cols-(--guide-cols) items-center gap-x-3 px-4 py-3">
				<span class="font-medium text-text-primary">{tag.name}</span>
				<span><Badge tone="slate" mono>{tag.protocol}</Badge></span>
				<span class="font-mono text-text-muted">{tag.bounds}</span>
				<span class="flex items-center gap-1.5">
					<span class="size-2 rounded-full bg-status-success-strong"></span>Aktif
				</span>
				{#if task === 'bounds'}
					{#if index === 0}
						<GuideTarget step={1} badge="side" class="justify-self-start">
							{@render boundsButton()}
						</GuideTarget>
					{:else}
						<span>{@render boundsButton()}</span>
					{/if}
				{:else if task === 'edit'}
					{#if index === 0}
						<div class="flex"><GuideMenu step={1} isOpen={step() >= 2} items={MENU} /></div>
					{:else}
						<span class="btn btn-ghost btn-sm size-8 px-0">···</span>
					{/if}
				{/if}
			</div>
		{/each}
	</GuideTable>
</CatalogWindow>

{#snippet boundsButton()}
	<Button type="button" size="sm" variant="ghost" class="whitespace-nowrap">
		{#snippet leftIcon()}<IconPencil class="size-4" />{/snippet}
		Atur batas
	</Button>
{/snippet}

{#snippet boundsSheet()}
	<div class="flex flex-col gap-8">
		<div class="panel px-4 py-3.5">
			<p class="text-sm font-semibold text-text-strong">TMA Waduk</p>
			<p class="mt-1 text-xs text-text-muted">Batas tersimpan: tanpa batas</p>
		</div>
		<GuideTarget step={2} class="grid grid-cols-2 gap-4">
			<Input label="Batas bawah" value="1.290" />
			<Input label="Batas atas" value="1.320" />
		</GuideTarget>
	</div>
{/snippet}

{#snippet addSheet()}
	<div class="flex flex-col gap-7">
		<GuideTarget step={2} class="grid grid-cols-[1.4fr_1fr] gap-3">
			<Select label="Parameter" value="flow" options={[{ value: 'flow', label: 'Debit Turbin' }]} />
			<Input label="Station (opsional)" value="T2" />
		</GuideTarget>
		<GuideTarget step={3} class="flex flex-col gap-3">
			<Select label="Protokol" value="opcua" options={[{ value: 'opcua', label: 'OPC UA' }]} />
			<Input label="Node ID" value="ns=2;s=GRG.T2.DEBIT" />
		</GuideTarget>
		<GuideTarget step={4} class="flex items-center gap-3">
			<Button type="button" variant="ghost">
				{#snippet leftIcon()}<IconPlay class="size-4.5" />{/snippet}
				Uji sumber
			</Button>
			<span class="text-xs text-text-muted">Membaca nilai sekarang tanpa menyimpan.</span>
		</GuideTarget>
	</div>
{/snippet}

{#snippet footer()}
	<GuideTarget step={task === 'bounds' ? 3 : 5}>
		<Button type="button">{task === 'bounds' ? 'Simpan' : 'Tambah'}</Button>
	</GuideTarget>
{/snippet}
