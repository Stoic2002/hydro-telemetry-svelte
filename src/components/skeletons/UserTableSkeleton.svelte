<script lang="ts">
	import Skeleton from '../controls/Skeleton.svelte';

	let { rows = 10 }: { rows?: number } = $props();

	// Deretan <tr>, jadi dipasang di dalam <tbody> pemanggilnya.
</script>

{#each Array.from({ length: rows }, (_, index) => index) as index (index)}
	<tr aria-hidden="true">
		<td>
			<div class="flex items-center gap-3">
				<Skeleton class="size-8 shrink-0 rounded-full" />
				<div class="flex flex-col gap-2">
					<Skeleton class={`h-3 rounded ${index % 2 === 0 ? 'w-36' : 'w-44'}`} />
					<Skeleton class="h-2.5 w-52 max-w-[32vw] rounded" />
				</div>
			</div>
		</td>
		<td><Skeleton class="h-6 w-24 rounded-full" /></td>
		<td><Skeleton class="h-3 w-16 rounded" /></td>
		<td><Skeleton class="size-8 rounded-lg" /></td>
	</tr>
{/each}
