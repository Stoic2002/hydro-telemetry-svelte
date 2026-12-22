<script lang="ts">
	import { QueryClientProvider, type QueryClient } from '@tanstack/svelte-query';
	import DailyQueryProbe from './DailyQueryProbe.test-harness.svelte';

	/** Pembungkus khusus test: query butuh `QueryClient` dari context. */
	let {
		queryClient,
		pltaId,
		isLive
	}: { queryClient: QueryClient; pltaId: string; isLive: boolean } = $props();
</script>

<QueryClientProvider client={queryClient}>
	<DailyQueryProbe {pltaId} {isLive} />
</QueryClientProvider>
