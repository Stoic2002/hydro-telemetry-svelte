<script lang="ts">
	import { QueryClientProvider, type QueryClient } from '@tanstack/svelte-query';
	import TrendListSheet from './TrendListSheet.svelte';

	/** Pembungkus khusus test: query daftar, katalog, dan mutation butuh `QueryClient`. */
	let { queryClient }: { queryClient: QueryClient } = $props();
</script>

<QueryClientProvider client={queryClient}>
	<TrendListSheet isOpen pltaId="plta-1" plantName="Ketenger" onClose={() => {}} />
</QueryClientProvider>
