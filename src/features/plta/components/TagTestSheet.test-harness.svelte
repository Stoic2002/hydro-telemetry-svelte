<script lang="ts">
	import { QueryClientProvider, type QueryClient } from '@tanstack/svelte-query';
	import type { PlantTag } from '../model';
	import TagTestSheet from './TagTestSheet.svelte';

	/** Pembungkus khusus test: mutation butuh `QueryClient` di context. */
	let { queryClient, tag }: { queryClient: QueryClient; tag: PlantTag } = $props();
</script>

<QueryClientProvider client={queryClient}>
	<TagTestSheet isOpen {tag} tagName="Beban U1" onClose={() => {}} />
</QueryClientProvider>
