<script lang="ts">
	import { createDailyHydrologyQuery } from './queries';

	let { pltaId, isLive }: { pltaId: string; isLive: boolean } = $props();

	const query = createDailyHydrologyQuery(
		() => pltaId,
		() => ({}),
		() => isLive
	);
</script>

<p data-testid="date">{query.data?.daily?.date ?? 'memuat'}</p>
