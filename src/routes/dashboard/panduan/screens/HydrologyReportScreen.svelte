<script lang="ts">
	import IconDownload from '~icons/ph/download-simple-light';
	import Select from '$components/controls/Select.svelte';
	import Tabs from '$components/ui/Tabs.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';

	const REPORTS = ['Laporan Hidrologi Bulanan', 'Laporan Hidrologi Harian'];
</script>

<GuideWindow title="Laporan">
	<GuideTarget step={1} class="w-fit">
		<Tabs
			idPrefix="panduan-laporan-hidrologi"
			ariaLabel="Jenis laporan"
			items={[
				{ value: 'timeseries', label: 'Laporan Parameter' },
				{ value: 'hidrologi', label: 'Laporan Hidrologi' }
			]}
			activeValue="hidrologi"
			onChange={() => {}}
		/>
	</GuideTarget>

	<div class="mt-9 flex items-end gap-9">
		<GuideTarget step={2} class="flex gap-3">
			<div class="w-32">
				<Select
					label="Bulan"
					controlSize="sm"
					value="12"
					options={[{ value: '12', label: 'Desember' }]}
				/>
			</div>
			<div class="w-24">
				<Select
					label="Tahun"
					controlSize="sm"
					value="2026"
					options={[{ value: '2026', label: '2026' }]}
				/>
			</div>
		</GuideTarget>
		<GuideTarget step={3} class="w-48">
			<Select
				label="Cakupan PLTA"
				controlSize="sm"
				value="semua"
				options={[{ value: 'semua', label: 'Seluruh PLTA' }]}
			/>
		</GuideTarget>
	</div>

	<GuideTarget step={4} class="mt-9 grid grid-cols-2 gap-4">
		{#each REPORTS as report (report)}
			<div class="panel p-5">
				<p class="card-title">{report}</p>
				<p class="mt-1 text-sm text-text-muted">Desember 2026 · Seluruh PLTA</p>
				<button type="button" class="btn btn-ghost btn-sm mt-6">
					<IconDownload class="size-4" />
					Unduh Excel
				</button>
			</div>
		{/each}
	</GuideTarget>
</GuideWindow>
