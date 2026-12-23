<script lang="ts">
	import IconPencil from '~icons/ph/pencil-simple-light';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import Select from '$components/controls/Select.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';
	import { useGuideStep } from './guide-step';

	const step = useGuideStep();

	const ROWS = ['Kondisi hidrologi', 'Inflow', 'Energi', 'Energi akumulasi'];
	const CONDITIONS = [
		{ label: 'Target', value: 'Normal' },
		{ label: 'Prediksi', value: 'Basah' },
		{ label: 'Realisasi', value: 'Normal' }
	];
	const NUMBERS = [
		{ label: 'Target Inflow', value: '5,10' },
		{ label: 'Realisasi Inflow', value: '4,85' },
		{ label: 'Target Produksi Energi Listrik', value: '6,20' }
	];
</script>

<GuideWindow
	title="Garung"
	hasPlantSwitcher
	sheetTitle="Input Hidrologi Bulanan"
	isSheetOpen={step() >= 2}
>
	{#snippet actions()}
		<div class="w-32">
			<Select ariaLabel="Bulan" value="12" options={[{ value: '12', label: 'Desember' }]} />
		</div>
	{/snippet}

	<div class="mt-2 flex items-center justify-between">
		<p class="section-title">Ringkasan Desember 2026</p>
		<GuideTarget step={1}>
			<Button type="button" size="sm" variant="ghost">
				{#snippet leftIcon()}<IconPencil class="size-4" />{/snippet}
				Input data
			</Button>
		</GuideTarget>
	</div>
	<div class="frame mt-5">
		<table class="list-table">
			<thead>
				<tr><th>Parameter</th><th>Target</th><th>Prediksi</th><th>Realisasi</th></tr>
			</thead>
			<tbody>
				{#each ROWS as row (row)}
					<tr>
						<td>{row}</td>
						<td class="text-text-muted">N/A</td>
						<td class="text-text-muted">N/A</td>
						<td class="text-text-muted">N/A</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	{#snippet sheet()}
		<div class="flex flex-col gap-7">
			<GuideTarget step={2}>
				<p class="text-sm font-semibold text-text-strong">Kondisi hidrologi</p>
				<div class="mt-2.5 grid grid-cols-3 gap-2.5">
					{#each CONDITIONS as item (item.label)}
						<Select
							label={item.label}
							value={item.value}
							options={[{ value: item.value, label: item.value }]}
						/>
					{/each}
				</div>
			</GuideTarget>
			<GuideTarget step={3}>
				<p class="text-sm font-semibold text-text-strong">Inflow dan energi bulan ini</p>
				<div class="mt-2.5 flex flex-col gap-2.5">
					{#each NUMBERS as item (item.label)}
						<Input label={item.label} value={item.value} />
					{/each}
				</div>
			</GuideTarget>
		</div>
	{/snippet}
	{#snippet sheetFooter()}
		<GuideTarget step={4}><Button type="button">Simpan Data</Button></GuideTarget>
	{/snippet}
</GuideWindow>
