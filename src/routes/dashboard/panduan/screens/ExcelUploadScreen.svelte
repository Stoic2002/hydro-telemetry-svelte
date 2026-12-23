<script lang="ts">
	import IconDownload from '~icons/ph/download-simple-light';
	import FileDropzone from '$components/controls/FileDropzone.svelte';
	import Input from '$components/controls/Input.svelte';
	import SegmentedControl from '$components/controls/SegmentedControl.svelte';
	import Select from '$components/controls/Select.svelte';
	import SelectedFile from '$components/controls/SelectedFile.svelte';
	import StatusToggle from '$components/controls/StatusToggle.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import UploadWindow from './UploadWindow.svelte';
	import { useGuideStep } from './guide-step';

	type Kind = 'monthly' | 'daily' | 'elevation';

	/** Tiga tab Excel di Upload: susunannya sama, isi panel kanannya yang berbeda. */
	let { kind }: { kind: Kind } = $props();

	const step = useGuideStep();
	const noop = () => {};

	/** Kurva EVA punya dua langkah lebih banyak, jadi nomornya bergeser. */
	const STEPS = {
		monthly: { fill: 2, drop: 3, send: 4 },
		daily: { fill: 2, drop: 3, send: 4 },
		elevation: { fill: 3, drop: 4, send: 6 }
	} as const;
	const TABS = { monthly: 'excel', daily: 'harian', elevation: 'eva' } as const;
	const HINTS = {
		monthly: '.xlsx · maksimum 5 MB · satu baris per PLTA',
		daily: '.xlsx · maksimum 5 MB · satu baris per PLTA per tanggal',
		elevation: '.xlsx · maksimum 5 MB'
	} as const;
	const FILE_NAMES = {
		monthly: 'hidrologi-bulanan-desember.xlsx',
		daily: 'hidrologi-harian-desember.xlsx',
		elevation: 'kurva-eva-garung.xlsx'
	} as const;

	/** Angka contoh; `null` = sel berlatar gelap yang tidak berlaku untuk PLTA itu. */
	const SHEETS: Record<Kind, { head: string[]; rows: (string | null)[][] }> = {
		monthly: {
			head: ['kode_plta', 'nama_plta', 'Kondisi', 'Inflow', 'Energi'],
			rows: [
				['PLTA-GRG', 'Garung', 'Normal', '5,10', '6,20'],
				['PLTA-JLO', 'Jelok', 'Basah', '7,40', '9,15'],
				['PLTA-KTG1', 'Ketenger', 'Normal', '7,25', '5,30']
			]
		},
		daily: {
			head: ['kode_plta', 'tanggal', 'Target TMA', 'Rencana irigasi'],
			rows: [
				['PLTA-GRG', '01/12/2026', '1.312,00', null],
				['PLTA-GRG', '02/12/2026', '1.312,10', null],
				['PLTA-JLO', '01/12/2026', '463,20', '2,50']
			]
		},
		elevation: {
			head: ['Elevasi', 'Volume', 'Area'],
			rows: [
				['1.300,00', '2,10', '0,45'],
				['1.305,00', '4,85', '0,62'],
				['1.310,00', '8,40', '0,81']
			]
		}
	};

	const at = $derived(STEPS[kind]);
	const isFileChosen = $derived(step() > at.drop);
	const file = $derived(new File([new Uint8Array(18_432)], FILE_NAMES[kind]));
</script>

{#snippet downloadTemplate()}
	<button type="button" class="btn btn-ghost btn-sm w-full">
		<IconDownload class="size-4" />
		Unduh Template
	</button>
{/snippet}

<UploadWindow tab={TABS[kind]}>
	<div
		class={`grid items-start gap-9 ${
			kind === 'elevation' ? 'grid-cols-[minmax(0,1fr)_288px]' : 'grid-cols-[minmax(0,1fr)_220px]'
		}`}
	>
		<div class="flex flex-col gap-7">
			{#if step() === at.fill}
				<GuideTarget step={at.fill}>
					<div class="overflow-hidden rounded-lg border border-border-subtle bg-surface-raised">
						<table class="list-table">
							<thead>
								<tr
									>{#each SHEETS[kind].head as head (head)}<th>{head}</th>{/each}</tr
								>
							</thead>
							<tbody>
								{#each SHEETS[kind].rows as row, rowIndex (rowIndex)}
									<tr>
										{#each row as cell, index (index)}
											<td class={cell === null ? 'bg-border-strong' : ''}>{cell ?? ''}</td>
										{/each}
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</GuideTarget>
			{:else if isFileChosen}
				<GuideTarget step={at.drop}>
					<SelectedFile {file} error={null} onClear={noop} />
				</GuideTarget>
				<GuideTarget step={at.send}>
					{#if kind === 'daily'}
						<p class="field-label mb-1.5">Sel kosong di berkas</p>
						<SegmentedControl
							ariaLabel="Perlakuan sel kosong"
							value="skip"
							onChange={noop}
							options={[
								{ value: 'skip', label: 'Dilewati' },
								{ value: 'carry-forward', label: 'Isi nilai terakhir' }
							]}
						/>
					{/if}
					<button
						type="button"
						class={`btn btn-primary w-full ${kind === 'daily' ? 'mt-2.5' : ''}`}
					>
						{kind === 'elevation' ? 'Unggah ke Server' : 'Unggah sekarang'}
					</button>
				</GuideTarget>
			{:else}
				<GuideTarget step={at.drop}>
					<FileDropzone
						accept=".xlsx"
						title="Tarik file Excel ke area ini"
						hint={HINTS[kind]}
						onSelect={noop}
					/>
				</GuideTarget>
			{/if}
		</div>

		{#if kind === 'elevation'}
			<div class="panel flex flex-col gap-6 px-5 pt-5 pb-4">
				<GuideTarget step={1} class="flex flex-col gap-3">
					<Select label="PLTA" value="grg" options={[{ value: 'grg', label: 'Garung · GRG' }]} />
					<Select label="Tahun data" value="2026" options={[{ value: '2026', label: '2026' }]} />
				</GuideTarget>
				<GuideTarget step={5}>
					<StatusToggle
						label="Setelah diproses"
						activeLabel="Publish"
						inactiveLabel="Draft"
						align="stretch"
						isActive={step() >= 5}
						onChange={noop}
					/>
				</GuideTarget>
				<GuideTarget step={2}>{@render downloadTemplate()}</GuideTarget>
			</div>
		{:else}
			<GuideTarget step={1}>
				<div class="panel flex flex-col gap-3 p-4">
					<p class="card-title">Template</p>
					{#if kind === 'monthly'}
						<Select label="Bulan" value="12" options={[{ value: '12', label: 'Desember' }]} />
						<Select label="Tahun" value="2026" options={[{ value: '2026', label: '2026' }]} />
					{:else}
						<Input label="Dari" value="01/12/2026" />
						<Input label="Sampai" value="31/12/2026" />
						<Select
							label="Baris per tanggal"
							value="daily"
							options={[{ value: 'daily', label: 'Satu baris per tanggal' }]}
						/>
					{/if}
					{@render downloadTemplate()}
				</div>
			</GuideTarget>
		{/if}
	</div>
</UploadWindow>
