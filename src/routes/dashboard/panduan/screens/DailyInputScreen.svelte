<script lang="ts">
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import type { MetricRow } from '../../plta/[pltaId]/telemetering/presentation';
	import MetricRowItem from '../../plta/[pltaId]/telemetering/MetricRowItem.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';
	import { useGuideStep } from './guide-step';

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
	const INPUT_ROW: MetricRow = {
		label: 'Rencana Debit Irigasi',
		value: 'N/A',
		source: 'Input',
		sourceType: 'input',
		hasData: false,
		uploadTarget: {
			label: 'Rencana Debit Irigasi',
			parameter: 'plan_outflow_irigasi',
			unit: 'm³/s',
			stations: [{ station: '', label: 'Default' }]
		}
	};
	const TABS = ['Input Manual', 'Upload Excel', 'Hapus Data'];
</script>

<GuideWindow
	title="Garung"
	hasPlantSwitcher
	sheetTitle="Input Data Harian"
	isSheetOpen={step() >= 2}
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
					{#each TABS as tab, index (tab)}
						<button
							type="button"
							role="tab"
							aria-selected={index === 0}
							class="segmented-item flex-1">{tab}</button
						>
					{/each}
				</div>
			</GuideTarget>
			<GuideTarget step={3}>
				<div class="grid grid-cols-[1.3fr_1fr_1fr] gap-3">
					<Input label="Tanggal" value="23/12/2026" />
					<Input label="Jam" value="07.00" />
					<Input label="Nilai (m³/s)" value="2,50" />
				</div>
			</GuideTarget>
		</div>
	{/snippet}
	{#snippet sheetFooter()}
		<GuideTarget step={4}><Button type="button">Simpan Data</Button></GuideTarget>
	{/snippet}
</GuideWindow>
