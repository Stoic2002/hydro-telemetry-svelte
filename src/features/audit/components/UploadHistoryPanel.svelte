<script lang="ts">
	import IconSearch from '~icons/ph/magnifying-glass-light';
	import Badge from '$components/controls/Badge.svelte';
	import Input from '$components/controls/Input.svelte';
	import Select from '$components/controls/Select.svelte';
	import ResourceTableSkeleton from '$components/skeletons/ResourceTableSkeleton.svelte';
	import EmptyState from '$components/ui/EmptyState.svelte';
	import TablePagination from '$components/ui/TablePagination.svelte';
	import { formatDayMonthYearTimeWIB } from '$shared/lib/date';
	import { createUploadAuditQuery } from '../api/queries';
	import type { UploadAuditEntry, UploadAuditKind } from '../model';
	import {
		UPLOAD_AUDIT_KIND_OPTIONS,
		uploadAuditActionLabel,
		uploadAuditKindLabel,
		uploadAuditSubject
	} from '../presentation';

	interface Props {
		title?: string;
		description?: string;
		/**
		 * Bila diisi, jalur dipakukan ke satu jenis dan saringan jalurnya
		 * disembunyikan — panel ini menempel di bawah formulir unggah yang
		 * bersangkutan, jadi jalurnya sudah jelas dari konteksnya.
		 */
		kind?: UploadAuditKind;
		/** Membatasi ke satu PLTA. Kosongkan untuk riwayat lintas-PLTA. */
		pltaId?: string;
		emptyDescription?: string;
	}

	let {
		title = 'Riwayat unggah',
		description = 'Siapa memasukkan atau menghapus data manual, terbaru lebih dulu.',
		kind,
		pltaId,
		emptyDescription = 'Unggahan dan penghapusan akan tercatat di sini.'
	}: Props = $props();

	const PAGE_LIMIT = 10;

	const isKindLocked = $derived(Boolean(kind));
	const isScopedToPlta = $derived(Boolean(pltaId));

	let page = $state(1);
	let freeKind = $state('');
	let search = $state('');

	const historyQuery = createUploadAuditQuery(() => ({
		page,
		limit: PAGE_LIMIT,
		kind: (kind ?? freeKind) as UploadAuditKind | '',
		pltaId,
		search
	}));

	const data = $derived(historyQuery.data);
	const items = $derived(data?.items ?? []);

	const columns = $derived([
		'Waktu',
		...(isKindLocked ? [] : ['Jalur']),
		'Aksi',
		'Berkas / Parameter',
		...(isScopedToPlta ? [] : ['Cakupan']),
		'Periode data',
		'Jumlah'
	]);

	/** Satu atau dua potongan; tabel mematahkannya hanya di antara awal dan akhir. */
	function periodLabel(entry: UploadAuditEntry): string[] {
		const detailYear = entry.details?.tahun;
		const detailMonth = entry.details?.bulan;

		if (typeof detailYear === 'number' && typeof detailMonth === 'number') {
			return [`${String(detailMonth).padStart(2, '0')}/${detailYear}`];
		}

		if (!entry.periodStart) return ['—'];

		const start = formatDayMonthYearTimeWIB(entry.periodStart);
		if (!entry.periodEnd || entry.periodEnd === entry.periodStart) return [start];

		return [`${start} –`, formatDayMonthYearTimeWIB(entry.periodEnd)];
	}
</script>

<section>
	<h2 class="card-title">{title}</h2>
	<p class="mt-0.5 text-sm text-text-muted">{description}</p>

	<div class="mt-3 flex flex-wrap items-end gap-3">
		<Input
			bind:value={search}
			oninput={() => (page = 1)}
			placeholder="Cari nama berkas atau parameter"
			size="sm"
			class="w-full sm:w-[260px]"
		>
			{#snippet leftIcon()}<IconSearch class="size-4.5" />{/snippet}
		</Input>

		{#if !isKindLocked}
			<Select
				ariaLabel="Filter jalur unggahan"
				bind:value={freeKind}
				onValueChange={() => (page = 1)}
				options={UPLOAD_AUDIT_KIND_OPTIONS}
				controlSize="sm"
				class="w-full sm:w-[180px]"
			/>
		{/if}
	</div>

	{#if historyQuery.isError}
		<EmptyState
			class="mt-3"
			title="Riwayat belum dapat dimuat"
			description="Silakan muat ulang halaman untuk mencoba lagi."
		/>
	{:else if historyQuery.isLoading}
		<!--
			Tabel, jadi skeleton — bukan teks "Memuat…". Kepala kolomnya yang asli,
			supaya lebar tabel tidak berubah saat data tiba.
		-->
		<div class="frame mt-3" role="status" aria-label="Memuat riwayat unggah">
			<div class="overflow-x-auto">
				<table class="list-table min-w-[600px]">
					<thead>
						<tr>
							{#each columns as head (head)}
								<th class={head === 'Jumlah' ? 'text-right' : ''}>{head}</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						<ResourceTableSkeleton columns={columns.length} rows={PAGE_LIMIT} />
					</tbody>
				</table>
			</div>
			<span class="sr-only">Memuat riwayat unggah...</span>
		</div>
	{:else if items.length === 0}
		<EmptyState class="mt-3" title="Belum ada riwayat" description={emptyDescription} />
	{:else}
		<div class="frame mt-3">
			<div class="overflow-x-auto">
				<table class="list-table min-w-[600px]">
					<thead>
						<tr>
							{#each columns as head (head)}
								<th class={head === 'Jumlah' ? 'text-right' : ''}>{head}</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						{#each items as entry (entry.id)}
							<tr>
								<!-- Pelaku di bawah waktunya: sebagai kolom sendiri tabel ini terpotong di 1366 px. -->
								<td class="whitespace-nowrap">
									{formatDayMonthYearTimeWIB(entry.createdAt)}
									<span class="block text-xs text-text-muted">
										{entry.username ? `oleh ${entry.username}` : 'Akun dihapus'}
									</span>
								</td>
								{#if !isKindLocked}
									<td class="whitespace-nowrap">
										{uploadAuditKindLabel(entry.kind)}
									</td>
								{/if}
								<td>
									<Badge tone={entry.action === 'hapus' ? 'red' : 'green'}>
										{uploadAuditActionLabel(entry.action)}
									</Badge>
								</td>
								<td class="w-full max-w-0">
									<!-- Dua baris, bukan dipotong: baris tabelnya memang sudah dua baris. -->
									<span class="line-clamp-2 wrap-anywhere" title={uploadAuditSubject(entry)}>
										{uploadAuditSubject(entry)}
									</span>
								</td>
								{#if !isScopedToPlta}
									<td class="whitespace-nowrap">
										<!--
										`plta_id` null berarti lintas-PLTA, bukan data yang hilang —
										dibedakan secara eksplisit supaya operator tidak menganggapnya
										catatan rusak.
									-->
										{#if entry.pltaId}
											<span class="font-mono">{entry.pltaCode ?? '—'}</span>
										{:else}
											Semua PLTA
										{/if}
									</td>
								{/if}
								<td>
									{#each periodLabel(entry) as part (part)}
										<span class="mr-1 inline-block whitespace-nowrap">{part}</span>
									{/each}
								</td>
								<td class="text-right font-mono whitespace-nowrap tabular-nums">
									{entry.count}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>

			{#if data}
				<TablePagination
					page={data.page}
					totalPages={data.pages}
					total={data.total}
					pageSize={data.limit}
					itemLabel="catatan"
					isBusy={historyQuery.isFetching}
					onPrevious={() => (page = Math.max(1, page - 1))}
					onNext={() => (page = Math.min(data.pages, page + 1))}
				/>
			{/if}
		</div>
	{/if}
</section>
