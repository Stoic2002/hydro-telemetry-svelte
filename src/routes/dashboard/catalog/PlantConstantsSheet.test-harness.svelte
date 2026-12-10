<script lang="ts">
	import { QueryClientProvider, type QueryClient } from '@tanstack/svelte-query';
	import type { Plant } from '$features/plta';
	import PlantConstantsSheet from './PlantConstantsSheet.svelte';

	/** Pembungkus khusus test: mutation dan query riwayat butuh `QueryClient`. */
	let {
		queryClient,
		plant,
		onClose = () => {}
	}: { queryClient: QueryClient; plant: Plant; onClose?: () => void } = $props();
</script>

<QueryClientProvider client={queryClient}>
	<PlantConstantsSheet isOpen {plant} {onClose} />
</QueryClientProvider>
