<script lang="ts">
	import IconPencil from '~icons/ph/pencil-simple-light';
	import IconSliders from '~icons/ph/sliders-horizontal-light';
	import IconDrop from '~icons/ph/drop-light';
	import IconPlus from '~icons/ph/plus-light';
	import Button from '$components/controls/Button.svelte';
	import OverflowMenu from '$components/ui/OverflowMenu.svelte';
	import { authStore, canManagePlants } from '$features/auth';
	import {
		createPLTAListQuery,
		createRiverBasinsQuery,
		getPLTAErrorMessage,
		type Plant
	} from '$features/plta';
	import PlantFormSheet from '$features/plta/components/PlantFormSheet.svelte';
	import CatalogTable from './CatalogTable.svelte';
	import FlowSchemeSheet from './FlowSchemeSheet.svelte';
	import PlantConstantsSheet from './PlantConstantsSheet.svelte';
	import { PAGE_LIMIT, RIVER_BASIN_LOOKUP_LIMIT, formatCoordinate } from './model';

	let { onOpenTags }: { onOpenTags: (pltaId: string) => void } = $props();

	const canManage = $derived(canManagePlants(authStore.user));
	let isFormOpen = $state(false);
	let editingPlant = $state<Plant | null>(null);

	function openForm(plant: Plant | null) {
		editingPlant = plant;
		isFormOpen = true;
	}

	let isConstantsOpen = $state(false);
	let constantsPlant = $state<Plant | null>(null);

	function openConstants(plant: Plant) {
		constantsPlant = plant;
		isConstantsOpen = true;
	}

	let isFlowSchemeOpen = $state(false);
	let flowSchemePlant = $state<Plant | null>(null);

	function openFlowScheme(plant: Plant) {
		flowSchemePlant = plant;
		isFlowSchemeOpen = true;
	}

	let page = $state(1);
	let searchInput = $state('');
	let search = $state('');

	const plantsQuery = createPLTAListQuery(() => ({
		page,
		limit: PAGE_LIMIT,
		search: search || undefined
	}));

	// Nama wilayah sungai diambil sekali dalam satu halaman besar, bukan per baris:
	// respons PLTA hanya membawa `riverBasinId`.
	const riverBasinsQuery = createRiverBasinsQuery(() => ({
		page: 1,
		limit: RIVER_BASIN_LOOKUP_LIMIT
	}));

	const riverBasinNames = $derived(
		Object.fromEntries(
			(riverBasinsQuery.data?.items ?? []).map(
				(riverBasin) => [riverBasin.id, riverBasin.name] as const
			)
		)
	);

	const plants = $derived(plantsQuery.data?.items ?? []);
	const totalPages = $derived(Math.max(plantsQuery.data?.pages ?? 1, 1));
	const tableError = $derived(
		plantsQuery.isError
			? plantsQuery.error
			: riverBasinsQuery.isError
				? riverBasinsQuery.error
				: undefined
	);

	function applySearch(event: SubmitEvent) {
		event.preventDefault();
		search = searchInput.trim();
		page = 1;
	}

	function clearSearch() {
		searchInput = '';
		search = '';
		page = 1;
	}

	function formatCapacity(capacityMw: number | null): string {
		if (capacityMw === null) return '—';
		return `${capacityMw.toLocaleString('id-ID', { maximumFractionDigits: 2 })} MW`;
	}
</script>

<!--
	Lebar minimum 930 px = jumlah lebar kolom, supaya tombol ⋯ di ujung kanan
	terlihat di laptop 1280 px dengan sidebar terbuka (±970 px). Dulu 1120 lalu
	1056 px, dan tombol itu tersembunyi di balik gulir samping.
-->
<CatalogTable
	columns={[
		{ key: 'order', label: 'Urutan', class: 'w-16' },
		{ key: 'plant', label: 'PLTA', class: 'min-w-40' },
		{ key: 'river-basin', label: 'Wilayah Sungai', class: 'min-w-36' },
		{ key: 'capacity', label: 'Kapasitas', class: 'w-24' },
		{ key: 'coordinates', label: 'Koordinat', class: 'whitespace-nowrap' },
		{ key: 'status', label: 'Status', class: 'w-24' },
		{ key: 'action', label: 'Aksi', class: canManage ? 'w-48' : 'w-36' }
	]}
	minWidthClass="min-w-[930px]"
	{searchInput}
	searchPlaceholder="Cari kode atau nama PLTA…"
	onSearchInputChange={(value) => (searchInput = value)}
	onSearch={applySearch}
	onClearSearch={search || searchInput ? clearSearch : undefined}
	isLoading={plantsQuery.isLoading || riverBasinsQuery.isLoading}
	isFetching={plantsQuery.isFetching || riverBasinsQuery.isFetching}
	isError={Boolean(tableError)}
	errorMessage={tableError ? getPLTAErrorMessage(tableError) : undefined}
	onRetry={() => {
		void plantsQuery.refetch();
		void riverBasinsQuery.refetch();
	}}
	isEmpty={plants.length === 0}
	emptyTitle={search ? 'PLTA tidak ditemukan' : 'Belum ada PLTA'}
	emptyDescription={search
		? 'Coba gunakan kata kunci lain atau bersihkan pencarian.'
		: 'Server belum memiliki data PLTA yang dapat ditampilkan.'}
	{page}
	{totalPages}
	total={plantsQuery.data?.total ?? 0}
	itemLabel="PLTA"
	onPreviousPage={() => (page = Math.max(page - 1, 1))}
	onNextPage={() => (page = Math.min(page + 1, totalPages))}
>
	{#snippet actions()}
		{#if canManage}
			<Button type="button" size="sm" onclick={() => openForm(null)} class="whitespace-nowrap">
				{#snippet leftIcon()}<IconPlus class="size-4.5" />{/snippet}
				Tambah PLTA
			</Button>
		{/if}
	{/snippet}

	{#snippet rows()}
		{#each plants as plant (plant.id)}
			<tr>
				<!-- Urutan server (Swagger 12 Nov 2026); tabel tidak mengurutkan ulang. -->
				<td class="font-mono tabular-nums">
					{plant.order ?? '—'}
				</td>
				<td>
					<div class="flex min-w-0 flex-col">
						<span class="truncate font-medium text-text-primary">{plant.name}</span>
						<span class="font-mono text-xs font-medium text-text-muted">{plant.code}</span>
					</div>
				</td>
				<td>
					{riverBasinNames[plant.riverBasinId] ?? 'Wilayah sungai tidak ditemukan'}
				</td>
				<td class="font-mono tabular-nums">
					{formatCapacity(plant.capacityMw)}
				</td>
				<td class="font-mono whitespace-nowrap text-text-muted">
					{formatCoordinate(plant.latitude)}, {formatCoordinate(plant.longitude)}
				</td>
				<td>
					<span class="inline-flex items-center gap-1.5">
						<span
							class={`size-2 rounded-full ${plant.isActive ? 'bg-status-success-strong' : 'bg-disabled'}`}
						></span>
						{plant.isActive ? 'Aktif' : 'Nonaktif'}
					</span>
				</td>
				<td>
					<div class="flex items-center gap-2">
						<button type="button" onclick={() => onOpenTags(plant.id)} class="btn btn-ghost btn-sm">
							Lihat Parameter
						</button>
						<!--
							Aksi admin di balik ⋯ (permintaan Robi 15 Des 2026): empat tombol
							sebaris dinilai terlalu ramai. Lihat Parameter tetap terlihat
							karena dipakai semua peran.
						-->
						{#if canManage}
							<OverflowMenu
								size="sm"
								ariaLabel={`Aksi PLTA ${plant.name}`}
								items={[
									{ label: 'Ubah', icon: IconPencil, onSelect: () => openForm(plant) },
									{ label: 'Konstanta', icon: IconSliders, onSelect: () => openConstants(plant) },
									{ label: 'Skema debit', icon: IconDrop, onSelect: () => openFlowScheme(plant) }
								]}
							/>
						{/if}
					</div>
				</td>
			</tr>
		{/each}
	{/snippet}
</CatalogTable>

{#if canManage}
	<PlantFormSheet
		isOpen={isFormOpen}
		plant={editingPlant}
		riverBasins={riverBasinsQuery.data?.items ?? []}
		onClose={() => (isFormOpen = false)}
	/>
	<PlantConstantsSheet
		isOpen={isConstantsOpen}
		plant={constantsPlant}
		onClose={() => (isConstantsOpen = false)}
	/>
	<FlowSchemeSheet
		isOpen={isFlowSchemeOpen}
		plant={flowSchemePlant}
		onClose={() => (isFlowSchemeOpen = false)}
	/>
{/if}
