<script lang="ts">
	import IconTurbine from '~icons/tele/turbine';
	import type { MetricRow } from '../../plta/[pltaId]/telemetering/presentation';
	import MetricRowItem from '../../plta/[pltaId]/telemetering/MetricRowItem.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';
	import { useGuideStep } from './guide-step';

	const step = useGuideStep();
	const noop = () => {};
	const UNITS = [1, 2, 3];

	/** Nilainya ikut penyebutnya, seperti di halaman asli: 9,40 jam × 120,6 ÷ 100. */
	const rows = $derived<MetricRow[]>([
		{
			label: 'Service Hour Full Load',
			value: step() === 3 ? '11,34' : '9,40',
			unit: 'jam',
			source: 'Formulasi',
			sourceType: 'formula'
		},
		{
			label: 'DMN Beban Penuh',
			value: step() === 3 ? '100' : '120,6',
			unit: 'MW',
			source: 'Formulasi',
			sourceType: 'formula'
		}
	]);
</script>

<GuideWindow title="PB Soedirman">
	<div class="mt-2 rounded-xl border border-border-subtle bg-surface-raised">
		<div class="border-b border-border-subtle px-5 py-3"><p class="card-title">Hulu</p></div>
		<!-- Susunan `DmnUnitPicker`, dipecah supaya tiap bagiannya punya nomor. -->
		<div class="flex flex-col gap-7 px-7 pt-7 pb-6">
			<GuideTarget step={1} class="flex items-center justify-between">
				<span class="flex items-center gap-1.5 text-compact font-medium text-text-strong">
					<IconTurbine class="size-4 text-text-muted" />
					Pilih Beban Unit untuk Perkiraan Service Hour
				</span>
				<span class="font-mono text-xs font-medium text-text-primary">
					{step() === 3 ? '100 MW · manual' : '120,6 MW'}
				</span>
			</GuideTarget>
			<div class="flex items-center gap-10">
				<GuideTarget step={2}>
					<div class="segmented">
						{#each UNITS as unit (unit)}
							<button
								type="button"
								role="switch"
								aria-checked={step() !== 3 && unit < 3}
								class="segmented-item">U{unit}</button
							>
						{/each}
					</div>
				</GuideTarget>
				<GuideTarget step={3} class="flex h-8 items-center gap-2">
					{#if step() === 3}
						<span class="field flex h-8 w-24 items-center text-compact">100</span>
						<span class="btn btn-ghost btn-sm">Terapkan</span>
					{:else}
						<span class="px-1.5 text-compact text-brand-primary-strong">DMN manual</span>
					{/if}
				</GuideTarget>
			</div>
		</div>
		<div class="divide-y divide-border-subtle border-t border-border-subtle px-5">
			{#each rows as row (row.label)}<MetricRowItem {row} onUpload={noop} />{/each}
		</div>
	</div>
</GuideWindow>
