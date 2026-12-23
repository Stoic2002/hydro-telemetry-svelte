<script lang="ts">
	import IconArrowRight from '~icons/ph/arrow-right';
	import Select from '$components/controls/Select.svelte';
	import MonthlyEnergyChart from '../../MonthlyEnergyChart.svelte';
	import { MONTHS } from '../../plta/[pltaId]/telemetering/presentation';
	import ComparisonRow from './ComparisonRow.svelte';
	import GuideTable from './GuideTable.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';
	import { useGuideStep } from './guide-step';

	const step = useGuideStep();

	const PERIOD = [
		{ label: 'Dari', month: 'Januari' },
		{ label: 'Sampai', month: 'Desember' }
	];

	const TARGETS = [118, 112, 121, 108, 86, 62, 48, 41, 46, 70, 98, 115];
	const runningTotal = (values: number[]) =>
		values.map((_, index) => values.slice(0, index + 1).reduce((sum, value) => sum + value, 0));
	const accumulated = runningTotal(TARGETS);
	const ENERGY_MONTHS = MONTHS.map((name, index) => {
		const values = (value: number) => ({
			target: value,
			prediction: Math.round(value * 1.04),
			actual: Math.round(value * 0.97)
		});
		return {
			month: index + 1,
			shortLabel: name.slice(0, 3),
			label: `${name} 2026`,
			monthly: values(TARGETS[index]),
			accumulated: values(accumulated[index])
		};
	});
</script>

<GuideWindow title="Overview">
	{#if step() === 5}
		<!-- Halaman digulir ke grafik di bawah kartu ringkasan. -->
		<GuideTarget step={5} class="mt-2 ml-1">
			<p class="section-title">
				Energi seluruh PLTA 2026
				<span class="font-normal text-text-muted">Jumlah seluruh PLTA per bulan</span>
			</p>
			<div class="frame mt-3 h-[330px] p-5">
				<MonthlyEnergyChart months={ENERGY_MONTHS} />
			</div>
		</GuideTarget>
	{:else}
		<p class="section-title">
			Ringkasan hidrologi seluruh PLTA
			<span class="font-normal text-text-muted">Januari–Desember 2026</span>
		</p>
		<div class="mt-6 flex items-center justify-between">
			<GuideTarget step={1} class="flex items-center gap-4">
				{#each PERIOD as item (item.label)}
					<div class="flex items-center gap-2">
						<span class="text-compact text-text-muted">{item.label}</span>
						<div class="w-28">
							<Select
								ariaLabel={item.label}
								controlSize="sm"
								value={item.month}
								options={[{ value: item.month, label: item.month }]}
							/>
						</div>
					</div>
				{/each}
			</GuideTarget>
			<GuideTarget step={2}>
				<span class="flex items-center gap-1 text-compact font-medium text-brand-primary-strong">
					Unduh laporan Excel
					<IconArrowRight class="size-4" />
				</span>
			</GuideTarget>
		</div>
		<div class="mt-5">
			<GuideTable
				grid="minmax(0,1.1fr) minmax(0,0.55fr) minmax(0,1.45fr) minmax(0,1.45fr)"
				columns={['Parameter', 'Target', 'Prediksi', 'Realisasi']}
			>
				<GuideTarget step={3} badge="side">
					<ComparisonRow label="Energi" unit="GWh" values={['1.025', '1.066', '994']} />
					<ComparisonRow
						label="Prosentase agregat terhadap target"
						values={[null, '104,00', '97,00']}
						kind="achievement"
					/>
				</GuideTarget>
				<GuideTarget step={4} badge="side">
					<ComparisonRow label="Energi akumulasi" unit="GWh" values={['1.025', '1.066', '994']} />
					<ComparisonRow
						label="Prosentase agregat terhadap target"
						values={[null, '104,00', '97,00']}
						kind="achievement"
					/>
					<div class="grid grid-cols-(--guide-cols) gap-x-3 px-4 py-2">
						<span class="col-span-2 pl-3 text-text-muted">Status per PLTA</span>
						<span>13 tercapai</span>
						<span>9 tercapai</span>
					</div>
				</GuideTarget>
			</GuideTable>
		</div>
	{/if}
</GuideWindow>
