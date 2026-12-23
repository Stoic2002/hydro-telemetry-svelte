<script lang="ts">
	import IconPlant from '~icons/tele/plant';

	import Badge from '$components/controls/Badge.svelte';
	import SegmentedControl from '$components/controls/SegmentedControl.svelte';
	import Select from '$components/controls/Select.svelte';
	import StatusToggle from '$components/controls/StatusToggle.svelte';
	import SourceMarker, {
		DAILY_SOURCE_TYPES,
		SOURCE_MARKER_LABEL,
		type SourceMarkerType
	} from '$components/controls/SourceMarker.svelte';
	import Banner from '$components/ui/Banner.svelte';
	import Tabs from '$components/ui/Tabs.svelte';
	import RoleBadge from '$features/users/components/RoleBadge.svelte';
	import DmnUnitPicker from '../plta/[pltaId]/telemetering/harian/DmnUnitPicker.svelte';
	import type { GuideExampleId } from './guide';

	/**
	 * Contoh tampilan di samping teks panduan.
	 *
	 * Yang dirender adalah **komponen asli** aplikasi dengan data contoh, bukan
	 * gambar atau tiruan: kalau tombol atau badge di halaman sungguhan berubah
	 * bentuk, contoh di sini ikut berubah, jadi tidak pernah basi seperti
	 * screenshot. `DmnUnitPicker` diimpor langsung dari folder rute Telemetering
	 * karena hanya dipakai di sana dan di sini.
	 *
	 * Seluruh contoh dibungkus `inert`: tidak bisa diklik, difokus, atau dibaca
	 * pembaca layar. Teks panduan sudah menjelaskan isinya, dan kontrol yang bisa
	 * ditekan tapi tidak melakukan apa-apa hanya membingungkan operator.
	 */
	let { id }: { id: GuideExampleId } = $props();

	const noop = () => {};

	const SOURCE_TYPES: SourceMarkerType[] = DAILY_SOURCE_TYPES;

	const CAPTIONS: Record<GuideExampleId, string> = {
		'plant-switcher': 'Pemilih PLTA di kanan atas halaman',
		roles: 'Label peran di User Management',
		'source-markers': 'Penanda asal nilai',
		'dmn-picker': 'Pemilih unit beban penuh di zona hulu',
		'forecast-controls': 'Pilihan parameter dan horizon',
		'forecast-accuracy': 'Status kelayakan dan peringatannya',
		'upload-tabs': 'Tab jenis unggahan dan cakupannya',
		'excel-rejected': 'Pesan bila berkas ditolak',
		'user-status': 'Kolom Role dan Status di daftar pengguna'
	};
</script>

<figure class="frame mt-4">
	<figcaption
		class="flex items-center justify-between gap-2 border-b border-border-subtle px-4 py-2 text-xs text-text-muted"
	>
		<span class="font-medium text-text-secondary">Contoh tampilan</span>
		<span class="truncate">{CAPTIONS[id]}</span>
	</figcaption>

	<div inert class="flex min-w-0 flex-wrap items-center gap-3 p-4 select-none">
		{#if id === 'plant-switcher'}
			<Select
				ariaLabel="Pilih PLTA"
				value="sdr"
				options={[{ value: 'sdr', label: 'Soedirman · SDR' }]}
				class="w-full sm:w-[260px]"
			>
				{#snippet leadingIcon()}<IconPlant />{/snippet}
			</Select>
		{:else if id === 'roles'}
			<RoleBadge role="Viewer" />
			<RoleBadge role="Operator PLTA" />
			<RoleBadge role="Super Admin" />
		{:else if id === 'source-markers'}
			<ul class="grid w-full grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
				{#each SOURCE_TYPES as type (type)}
					<li class="flex items-center gap-2 text-xs text-text-secondary">
						<SourceMarker {type} />
						{SOURCE_MARKER_LABEL[type]}
					</li>
				{/each}
			</ul>
		{:else if id === 'dmn-picker'}
			<div class="w-full">
				<DmnUnitPicker
					units={[
						{ unit: 1, dmnMw: 60.3 },
						{ unit: 2, dmnMw: 60.3 },
						{ unit: 3, dmnMw: 60.4 }
					]}
					selectedUnits={[1, 2]}
					manualDmn={undefined}
					onChange={noop}
				/>
			</div>
		{:else if id === 'forecast-controls'}
			<SegmentedControl
				ariaLabel="Parameter forecasting"
				value="inflow"
				onChange={noop}
				options={[
					{ value: 'inflow', label: 'Inflow' },
					{ value: 'water_level', label: 'TMA Waduk' }
				]}
			/>
			<SegmentedControl
				ariaLabel="Horizon forecasting"
				value="24"
				onChange={noop}
				options={[
					{ value: '24', label: '24 Jam' },
					{ value: '168', label: '7 Hari' }
				]}
			/>
		{:else if id === 'forecast-accuracy'}
			<div class="flex w-full flex-col gap-3">
				<div class="flex flex-wrap items-center gap-2">
					<Badge tone="green">Layak</Badge>
					<Badge tone="red">Belum layak</Badge>
				</div>
				<Banner tone="warning" title="Akurasi model belum layak jadi acuan tunggal">
					Gunakan bersama data aktual dan pertimbangan operator.
				</Banner>
			</div>
		{:else if id === 'upload-tabs'}
			<div class="flex w-full flex-col gap-3">
				<Tabs
					idPrefix="panduan-upload"
					ariaLabel="Jenis unggahan"
					items={[
						{ value: 'excel', label: 'Excel Bulanan' },
						{ value: 'harian', label: 'Excel Harian' },
						{ value: 'prakiraan', label: 'Gambar Hujan' },
						{ value: 'eva', label: 'Input EVA' }
					]}
					activeValue="excel"
					onChange={noop}
				/>
				<div class="flex flex-wrap items-center gap-2">
					<Badge tone="slate">Berlaku untuk semua PLTA</Badge>
					<span class="text-xs text-text-muted">Excel Bulanan, Excel Harian, Gambar Hujan</span>
				</div>
				<div class="flex flex-wrap items-center gap-2">
					<Badge tone="slate">Per PLTA</Badge>
					<span class="text-xs text-text-muted">Input EVA</span>
				</div>
			</div>
		{:else if id === 'excel-rejected'}
			<Banner tone="danger" title="Berkas ditolak" class="w-full">
				Baris 7: kode_plta "XYZ" tidak dikenal.
			</Banner>
		{:else if id === 'user-status'}
			<!-- Sakelar yang sama dengan kolom Status di tabel pengguna. -->
			<div class="grid w-full grid-cols-[auto_1fr] items-center gap-x-6 gap-y-2.5">
				{#each [{ role: 'Operator PLTA' as const, isActive: true }, { role: 'Viewer' as const, isActive: false }] as item (item.role)}
					<RoleBadge role={item.role} />
					<div class="flex">
						<StatusToggle
							variant="inline"
							label={`Status akun ${item.role}`}
							isActive={item.isActive}
							onChange={() => {}}
						/>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</figure>
