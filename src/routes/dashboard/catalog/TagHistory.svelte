<script lang="ts">
	import Button from '$components/controls/Button.svelte';
	import { createUploadAuditQuery, uploadAuditActionLabel } from '$features/audit';
	import { tagChangeLines } from '$features/plta';
	import { formatDayMonthYearTimeWIB } from '$shared/lib/date';

	/**
	 * Riwayat konfigurasi tag satu PLTA (`GET /audit/uploads?jenis=tag`, Swagger
	 * 10 Des 2026) di bawah tabel Tag & Parameter: siapa menambah, mengubah, atau
	 * menghapus parameter, dan apa yang berubah. Semua peran boleh membacanya.
	 * Daftar ringkas seperti riwayat konstanta, bukan `UploadHistoryPanel`:
	 * kolom berkas, periode, dan jumlah titik tidak berarti untuk konfigurasi.
	 */
	let { pltaId }: { pltaId: string } = $props();

	const LIMIT = 8;
	let page = $state(1);

	// Berpindah PLTA kembali ke halaman pertama riwayatnya.
	$effect(() => {
		void pltaId;
		page = 1;
	});

	const historyQuery = createUploadAuditQuery(() => ({
		page,
		limit: LIMIT,
		kind: 'tag',
		pltaId
	}));

	const entries = $derived(historyQuery.data?.items ?? []);
	const total = $derived(historyQuery.data?.total ?? 0);
	const pages = $derived(Math.max(historyQuery.data?.pages ?? 1, 1));

	const ACTION_TONE: Record<string, string> = {
		buat: 'text-status-success-strong',
		ubah: 'text-brand-primary-strong',
		hapus: 'text-status-danger-strong'
	};
</script>

<section class="mt-5 rounded-xl border border-border-subtle bg-surface-raised p-4">
	<div class="flex flex-wrap items-baseline justify-between gap-2">
		<div>
			<h2 class="text-sm font-semibold text-text-primary">Riwayat konfigurasi</h2>
			<p class="mt-0.5 text-xs text-text-muted">
				Parameter PLTA ini yang ditambah, diubah, atau dihapus, terbaru lebih dulu.
			</p>
		</div>
		{#if total > LIMIT}
			<div class="flex items-center gap-2 text-xs text-text-muted">
				<span>Halaman {page} dari {pages}</span>
				<Button
					type="button"
					size="sm"
					variant="ghost"
					disabled={page <= 1 || historyQuery.isFetching}
					onclick={() => (page -= 1)}
				>
					Sebelumnya
				</Button>
				<Button
					type="button"
					size="sm"
					variant="ghost"
					disabled={page >= pages || historyQuery.isFetching}
					onclick={() => (page += 1)}
				>
					Berikutnya
				</Button>
			</div>
		{/if}
	</div>

	{#if historyQuery.isLoading}
		<p class="mt-3 text-xs text-text-muted" role="status">Memuat riwayat…</p>
	{:else if historyQuery.isError}
		<p class="mt-3 text-xs text-text-muted">Riwayat belum dapat dimuat.</p>
	{:else if entries.length === 0}
		<p class="mt-3 text-xs text-text-muted">Belum ada perubahan yang tercatat.</p>
	{:else}
		<ol class="mt-3 flex flex-col divide-y divide-border-subtle">
			{#each entries as entry (entry.id)}
				<li class="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0">
					<span class="text-xs text-text-muted">
						{formatDayMonthYearTimeWIB(entry.createdAt)} · {entry.username ?? 'Akun terhapus'}
					</span>
					<span class="text-sm text-text-primary">
						<span class={`font-medium ${ACTION_TONE[entry.action] ?? ''}`}>
							{uploadAuditActionLabel(entry.action)}
						</span>
						<span class="font-mono text-xs">{entry.parameter ?? '—'}</span>
						{#if entry.station}
							<span class="text-xs text-text-secondary">{`· ${entry.station}`}</span>
						{/if}
					</span>
					{#each tagChangeLines(entry.action, entry.details) as line (line.key)}
						<span class="flex min-w-0 gap-1 text-xs text-text-secondary">
							<span class="shrink-0 font-medium text-text-primary">{line.label}:</span>
							{#if line.before !== null}
								<span class="truncate font-mono" title={line.before}>{line.before}</span>
								<span class="shrink-0">→</span>
							{/if}
							<span class="truncate font-mono" title={line.after}>{line.after}</span>
						</span>
					{/each}
				</li>
			{/each}
		</ol>
	{/if}
</section>
