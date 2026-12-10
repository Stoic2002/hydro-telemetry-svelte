<script lang="ts">
	import IconPencil from '~icons/ph/pencil-simple';
	import IconPlus from '~icons/ph/plus';
	import IconTrash from '~icons/ph/trash';
	import Button from '$components/controls/Button.svelte';
	import Skeleton from '$components/controls/Skeleton.svelte';
	import ConfirmDialog from '$components/ui/ConfirmDialog.svelte';
	import { authStore, canManagePlants } from '$features/auth';
	import {
		createDeleteRiverBasinMutation,
		createPlantCatalogQuery,
		createRiverBasinsQuery,
		getPLTAErrorMessage,
		getRiverBasinDeleteErrorMessage,
		type RiverBasin
	} from '$features/plta';
	import RiverBasinFormSheet from '$features/plta/components/RiverBasinFormSheet.svelte';
	import { notificationStore } from '$shared/lib/notification.svelte';
	import CatalogTable from './CatalogTable.svelte';
	import { PAGE_LIMIT } from './model';

	const canManage = $derived(canManagePlants(authStore.user));
	let isFormOpen = $state(false);
	let editingRiverBasin = $state<RiverBasin | null>(null);

	function openForm(riverBasin: RiverBasin | null) {
		editingRiverBasin = riverBasin;
		isFormOpen = true;
	}

	/**
	 * Hapus hanya ditawarkan untuk Wilayah Sungai tanpa PLTA (Swagger 6 Nov
	 * 2026): gunanya membereskan salah ketik kode, yang tidak bisa diubah. WS
	 * yang masih membawahi PLTA ditolak server `409`, jadi tombolnya tidak
	 * dirender selama jumlah PLTA belum diketahui atau lebih dari nol.
	 */
	const deleteMutation = createDeleteRiverBasinMutation();
	let riverBasinToDelete = $state<RiverBasin | null>(null);

	function canDelete(riverBasin: RiverBasin): boolean {
		return plantsCatalogQuery.isSuccess && !plantCountsByRiverBasin[riverBasin.id];
	}

	async function confirmDelete() {
		const target = riverBasinToDelete;
		if (!target) return;

		try {
			await deleteMutation.mutateAsync(target.id);
			// Menghapus baris terakhir di halaman terakhir meninggalkan tabel kosong.
			if (riverBasins.length === 1 && page > 1) page -= 1;
			notificationStore.addToast({
				type: 'success',
				message: `Wilayah Sungai ${target.code} telah dihapus`
			});
			riverBasinToDelete = null;
		} catch (error) {
			notificationStore.addToast({
				type: 'error',
				message: getRiverBasinDeleteErrorMessage(error)
			});
		}
	}

	let page = $state(1);
	let searchInput = $state('');
	let search = $state('');

	const riverBasinsQuery = createRiverBasinsQuery(() => ({
		page,
		limit: PAGE_LIMIT,
		search: search || undefined
	}));
	const plantsCatalogQuery = createPlantCatalogQuery();

	// Jumlah PLTA per wilayah sungai tidak disediakan endpoint-nya, jadi dihitung
	// dari katalog PLTA yang memang sudah dimuat untuk sidebar.
	const plantCountsByRiverBasin = $derived.by(() => {
		// Objek biasa, bukan Map: nilainya dibangun ulang setiap kali katalog
		// berubah dan tidak pernah dimutasi setelah itu, jadi tidak perlu struktur
		// reaktif seperti `SvelteMap`.
		const counts: Record<string, number> = {};
		for (const plant of plantsCatalogQuery.data ?? []) {
			counts[plant.riverBasinId] = (counts[plant.riverBasinId] ?? 0) + 1;
		}
		return counts;
	});

	const riverBasins = $derived(riverBasinsQuery.data?.items ?? []);
	const totalPages = $derived(Math.max(riverBasinsQuery.data?.pages ?? 1, 1));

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
</script>

<CatalogTable
	columns={[
		{ key: 'code', label: 'Kode', class: 'w-px whitespace-nowrap' },
		{ key: 'name', label: 'Wilayah Sungai' },
		{ key: 'description', label: 'Deskripsi', class: 'w-[38%]' },
		{ key: 'plants', label: 'Jumlah PLTA', class: 'w-36 text-center' },
		...(canManage ? [{ key: 'action', label: 'Aksi', class: 'w-44' }] : [])
	]}
	minWidthClass="min-w-[760px]"
	{searchInput}
	searchPlaceholder="Cari kode atau nama…"
	onSearchInputChange={(value) => (searchInput = value)}
	onSearch={applySearch}
	onClearSearch={search || searchInput ? clearSearch : undefined}
	isLoading={riverBasinsQuery.isLoading}
	isFetching={riverBasinsQuery.isFetching || plantsCatalogQuery.isFetching}
	isError={riverBasinsQuery.isError}
	errorMessage={riverBasinsQuery.isError ? getPLTAErrorMessage(riverBasinsQuery.error) : undefined}
	onRetry={() => {
		void riverBasinsQuery.refetch();
		if (plantsCatalogQuery.isError) void plantsCatalogQuery.refetch();
	}}
	isEmpty={riverBasins.length === 0}
	emptyTitle={search ? 'Wilayah sungai tidak ditemukan' : 'Belum ada wilayah sungai'}
	emptyDescription={search
		? 'Coba gunakan kata kunci lain atau bersihkan pencarian.'
		: 'Server belum memiliki data wilayah sungai yang dapat ditampilkan.'}
	{page}
	{totalPages}
	total={riverBasinsQuery.data?.total ?? 0}
	itemLabel="wilayah sungai"
	onPreviousPage={() => (page = Math.max(page - 1, 1))}
	onNextPage={() => (page = Math.min(page + 1, totalPages))}
>
	{#snippet actions()}
		{#if canManage}
			<Button type="button" size="sm" onclick={() => openForm(null)} class="whitespace-nowrap">
				{#snippet leftIcon()}<IconPlus class="size-4" />{/snippet}
				Tambah Wilayah Sungai
			</Button>
		{/if}
	{/snippet}

	{#snippet rows()}
		{#each riverBasins as riverBasin (riverBasin.id)}
			<tr
				class="border-b border-surface-overlay transition-colors last:border-b-0 hover:bg-surface-base/60"
			>
				<!-- Kode tidak dipatah: WS-BENGAWAN-SOLO dulu terbelah di tanda hubung. -->
				<td
					class="px-3.5 py-2.5 font-mono text-xs font-medium whitespace-nowrap text-text-secondary tabular-nums"
				>
					{riverBasin.code}
				</td>
				<td class="px-3.5 py-2.5 text-sm font-medium text-text-primary">{riverBasin.name}</td>
				<td class="px-3.5 py-2.5 text-xs leading-normal text-text-muted">
					<span class="line-clamp-2">{riverBasin.description || '—'}</span>
				</td>
				<td class="px-3.5 py-2.5 text-center text-sm font-medium text-text-secondary">
					{#if plantsCatalogQuery.isPending}
						<Skeleton class="mx-auto h-3.5 w-8 rounded-sm" />
					{:else if plantsCatalogQuery.isError}
						—
					{:else}
						{plantCountsByRiverBasin[riverBasin.id] ?? 0}
					{/if}
				</td>
				{#if canManage}
					<td class="px-3.5 py-2.5">
						<div class="flex items-center gap-1.5">
							<button
								type="button"
								onclick={() => openForm(riverBasin)}
								aria-label={`Ubah Wilayah Sungai ${riverBasin.name}`}
								class="btn btn-ghost btn-sm"
							>
								<IconPencil class="size-3.5" aria-hidden="true" />
								Ubah
							</button>
							{#if canDelete(riverBasin)}
								<button
									type="button"
									onclick={() => (riverBasinToDelete = riverBasin)}
									aria-label={`Hapus Wilayah Sungai ${riverBasin.name}`}
									class="btn btn-ghost btn-sm text-status-danger-strong"
								>
									<IconTrash class="size-3.5" aria-hidden="true" />
									Hapus
								</button>
							{/if}
						</div>
					</td>
				{/if}
			</tr>
		{/each}
	{/snippet}
</CatalogTable>

{#if canManage}
	<RiverBasinFormSheet
		isOpen={isFormOpen}
		riverBasin={editingRiverBasin}
		onClose={() => (isFormOpen = false)}
	/>

	<ConfirmDialog
		isOpen={riverBasinToDelete !== null}
		title="Hapus Wilayah Sungai?"
		confirmLabel="Ya, Hapus"
		isConfirming={deleteMutation.isPending}
		onConfirm={() => void confirmDelete()}
		onClose={() => (riverBasinToDelete = null)}
	>
		{#snippet description()}
			<strong>{riverBasinToDelete?.code}</strong> · {riverBasinToDelete?.name} akan dihapus. Wilayah Sungai
			ini belum membawahi PLTA, jadi tidak ada data lain yang ikut terhapus.
		{/snippet}
	</ConfirmDialog>
{/if}
