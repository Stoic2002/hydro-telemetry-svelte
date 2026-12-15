<script lang="ts">
	import { QueryClientProvider, type QueryClient } from '@tanstack/svelte-query';
	import type { Plant } from '$features/plta';
	import FlowSchemeSheet from './FlowSchemeSheet.svelte';

	/** Pembungkus khusus test: query dan mutation butuh `QueryClient`. */
	let {
		queryClient,
		plant,
		onClose = () => {}
	}: { queryClient: QueryClient; plant: Plant; onClose?: () => void } = $props();
</script>

<QueryClientProvider client={queryClient}>
	<FlowSchemeSheet isOpen {plant} {onClose} />
</QueryClientProvider>
