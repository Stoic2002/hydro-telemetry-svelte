<script lang="ts">
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import type { MetricRow } from '../../plta/[pltaId]/telemetering/presentation';
	import MetricRowItem from '../../plta/[pltaId]/telemetering/MetricRowItem.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';
	import { useGuideStep } from './guide-step';

	/** `input`: mengetik nilai. `delete`: tab Hapus Data untuk data yang salah unggah. */
	let { task = 'input' }: { task?: 'input' | 'delete' } = $props();

	const step = useGuideStep();
	const noop = () => {};

	const ROWS: MetricRow[] = [
		{
			label: 'TMA Waduk',
			value: '1.312,40',
			unit: 'mdpl',
			source: 'Realtime',
			sourceType: 'api'
		},
		{
			label: 'Target TMA',
			value: '1.312,00',
			unit: 'mdpl',
			source: 'Input',
			sourceType: 'input'
		},
		{ label: 'Inflow', value: '4,12', unit: 'm³/s', source: 'Formulasi', sourceType: 'formula' }
	];
	const INPUT_ROW: MetricRow = $derived({
		label: 'Rencana Debit Irigasi',
		...(task === 'input'
			? { value: 'N/A', hasData: false }
			: { value: '25,00', unit: 'm³/s', hasData: true }),
		source: 'Input',
		sourceType: 'input',
		uploadTarget: {
			label: 'Rencana Debit Irigasi',
			parameter: 'plan_outflow_irigasi',
			unit: 'm³/s',
			stations: [{ station: '', label: 'Default' }]
		}
	});
	const TABS = ['Input Manual', 'Upload Excel', 'Hapus Data'];
	const RANGE = [
		{ label: 'Dari', time: '00.00' },
		{ label: 'Sampai', time: '23.59' }
	];
	const selectedTab = $derived(task === 'input' ? 'Input Manual' : 'Hapus Data');
</script>

<GuideWindow
	title="Garung"
	hasPlantSwitcher
	sheetTitle="Input Data Harian"
	isSheetOpen={step() >= 2}
	dialog={task === 'delete'
		? {
				title: 'Hapus data manual Rencana Debit Irigasi?',
				text: 'Data dari 23 Desember 2026 00.00 sampai 23 Desember 2026 23.59 akan dihapus dan tidak dapat dikembalikan.',
				confirmLabel: 'Ya, Hapus',
				step: 5
			}
		: undefined}
>
	<div class="mt-2 rounded-xl border border-border-subtle bg-surface-raised">
		<div class="border-b border-border-subtle px-5 py-3"><p class="card-title">Hulu</p></div>
		<div class="divide-y divide-border-subtle px-5">
			{#each ROWS as row (row.label)}<MetricRowItem {row} onUpload={noop} />{/each}
		</div>
		<div class="border-t border-border-subtle px-5 py-3">
			<GuideTarget step={1}><MetricRowItem row={INPUT_ROW} onUpload={noop} /></GuideTarget>
		</div>
	</div>

	{#snippet sheet()}
		<div class="flex flex-col gap-8">
			<GuideTarget step={2}>
				<div class="segmented w-full">
					{#each TABS as tab (tab)}
						<button
							type="button"
							role="tab"
							aria-selected={tab === selectedTab}
							class="segmented-item flex-1">{tab}</button
						>
					{/each}
				</div>
			</GuideTarget>
			<GuideTarget step={3}>
				{#if task === 'input'}
					<div class="grid grid-cols-[1.3fr_1fr_1fr] gap-3">
						<Input label="Tanggal" value="23/12/2026" />
						<Input label="Jam" value="07.00" />
						<Input label="Nilai (m³/s)" value="2,50" />
					</div>
				{:else}
					<div class="flex flex-col gap-4">
						{#each RANGE as item (item.label)}
							<div>
								<p class="mb-2 text-xs font-medium text-text-muted">{item.label}</p>
								<div class="grid grid-cols-2 gap-3">
									<Input label="Tanggal" value="23/12/2026" />
									<Input label="Jam" value={item.time} />
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</GuideTarget>
		</div>
	{/snippet}
	{#snippet sheetFooter()}
		<GuideTarget step={4}>
			<Button type="button" variant={task === 'input' ? 'primary' : 'danger'}>
				{task === 'input' ? 'Simpan Data' : 'Hapus Data'}
			</Button>
		</GuideTarget>
	{/snippet}
</GuideWindow>
