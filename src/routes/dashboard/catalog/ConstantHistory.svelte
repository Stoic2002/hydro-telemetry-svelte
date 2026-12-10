<script lang="ts">
	import { createUploadAuditQuery } from '$features/audit';
	import { constantChangeLines } from '$features/plta';
	import { formatDayMonthYearTimeWIB } from '$shared/lib/date';

	/**
	 * Riwayat perubahan konstanta satu PLTA (`GET /audit/uploads?jenis=konstanta`,
	 * Swagger 10 Des 2026), di dasar sheet Konstanta. Daftar ringkas, bukan
	 * `UploadHistoryPanel`: tabel itu selebar 680 px dan kolom periode/jumlahnya
	 * tidak berarti untuk perubahan konstanta, sedangkan sheet hanya 480 px.
	 */
	let { pltaId }: { pltaId: string } = $props();

	const LIMIT = 5;

	const historyQuery = createUploadAuditQuery(() => ({
		page: 1,
		limit: LIMIT,
		kind: 'konstanta',
		pltaId
	}));

	const entries = $derived(historyQuery.data?.items ?? []);
	const total = $derived(historyQuery.data?.total ?? 0);
</script>

<section class="flex flex-col gap-3 border-t border-surface-overlay pt-5">
	<div>
		<h3 class="field-label">Riwayat perubahan</h3>
		<p class="mt-0.5 text-xs text-text-muted">
			Perubahan konstanta PLTA ini, terbaru lebih dulu{total > LIMIT
				? ` (${LIMIT} dari ${total})`
				: ''}.
		</p>
	</div>

	{#if historyQuery.isLoading}
		<p class="text-xs text-text-muted" role="status">Memuat riwayat…</p>
	{:else if historyQuery.isError}
		<p class="text-xs text-text-muted">Riwayat belum dapat dimuat.</p>
	{:else if entries.length === 0}
		<p class="text-xs text-text-muted">Belum ada perubahan yang tercatat.</p>
	{:else}
		<ol class="flex flex-col divide-y divide-border-subtle">
			{#each entries as entry (entry.id)}
				<li class="flex flex-col gap-1 py-2.5 first:pt-0">
					<span class="text-xs text-text-muted">
						{formatDayMonthYearTimeWIB(entry.createdAt)} · {entry.username ?? 'Akun terhapus'}
					</span>
					{#each constantChangeLines(entry.details) as line (line.key)}
						<span class="text-xs text-text-secondary">
							<span class="font-medium text-text-primary">{line.label}</span>:
							<span class="font-mono tabular-nums">{line.before}</span>
							→ <span class="font-mono tabular-nums">{line.after}</span>
						</span>
					{/each}
				</li>
			{/each}
		</ol>
	{/if}
</section>
