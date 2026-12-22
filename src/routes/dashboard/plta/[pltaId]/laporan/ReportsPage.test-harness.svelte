<script lang="ts">
	import { QueryClientProvider, type QueryClient } from '@tanstack/svelte-query';
	import { setActivePLTAContext, type ActivePLTA } from '$features/plta/active-plta-context';
	import ReportsPage from './+page.svelte';

	/** Pembungkus khusus test: halaman Laporan membaca PLTA aktif dari context. */
	let { queryClient, activePLTA }: { queryClient: QueryClient; activePLTA: ActivePLTA } = $props();

	setActivePLTAContext(() => activePLTA);
</script>

<QueryClientProvider client={queryClient}>
	<ReportsPage />
</QueryClientProvider>
