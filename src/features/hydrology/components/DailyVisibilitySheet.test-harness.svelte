<script lang="ts">
	import { QueryClientProvider, type QueryClient } from '@tanstack/svelte-query';
	import type { DailyReportPanel } from '../model';
	import DailyVisibilitySheet from './DailyVisibilitySheet.svelte';

	/**
	 * Pembungkus khusus test: sheet memanggil query dan mutation yang butuh
	 * `QueryClient` di context.
	 */
	let {
		queryClient,
		pltaId,
		panel = 'hulu',
		canRename = false,
		canSetEntryMode = false,
		onClose = () => {}
	}: {
		queryClient: QueryClient;
		pltaId: string;
		panel?: DailyReportPanel;
		canRename?: boolean;
		canSetEntryMode?: boolean;
		onClose?: () => void;
	} = $props();
</script>

<QueryClientProvider client={queryClient}>
	<DailyVisibilitySheet
		isOpen
		{pltaId}
		{panel}
		{canRename}
		{canSetEntryMode}
		plantName="Soedirman"
		{onClose}
	/>
</QueryClientProvider>
