<script lang="ts">
	import Skeleton from '../controls/Skeleton.svelte';
	import type { DashboardSkeletonVariant } from './dashboardSkeletonVariant';

	let { variant = 'default' }: { variant?: DashboardSkeletonVariant } = $props();

	/** Deret indeks untuk `{#each}` — pengganti `Array.from(...).map()` di JSX. */
	function range(length: number): number[] {
		return Array.from({ length }, (_, index) => index);
	}
</script>

{#snippet pageHeading()}
	<div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
		<Skeleton class="h-7 w-96 max-w-[70vw] rounded" />
		<Skeleton class="h-9 w-44 max-w-full rounded-lg" />
	</div>
{/snippet}

{#snippet tableVariant()}
	<div class="flex flex-col gap-4">
		<div class="flex items-center justify-between gap-3">
			<Skeleton class="h-8 w-72 max-w-full rounded-lg" />
			<Skeleton class="h-8 w-32 rounded-lg" />
		</div>
		<div class="frame">
			<div class="h-9 bg-surface-overlay"></div>
			{#each range(8) as rowIndex (rowIndex)}
				<div
					class="grid grid-cols-[1.5fr_1fr_0.8fr_88px] gap-4 border-t border-border-subtle px-4 py-4"
				>
					{#each range(4) as columnIndex (columnIndex)}
						<Skeleton class="h-3 w-full rounded" />
					{/each}
				</div>
			{/each}
		</div>
	</div>
{/snippet}

{#snippet telemeteringVariant()}
	<div class="grid gap-x-8 gap-y-10 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
		<div>
			<Skeleton class="h-6 w-48 rounded" />
			<Skeleton class="mt-3 h-[380px] rounded-lg" />
		</div>
		<div>
			<Skeleton class="h-6 w-32 rounded" />
			<div class="mt-3 grid grid-cols-2 gap-3">
				{#each range(4) as index (index)}
					<Skeleton class="aspect-[4/3] rounded-lg" />
				{/each}
			</div>
		</div>
	</div>
	<div class="mt-4">
		<Skeleton class="h-6 w-28 rounded" />
		<Skeleton class="mt-3 h-[380px] rounded-lg" />
	</div>
{/snippet}

{#snippet trendsVariant()}
	<div class="flex flex-col gap-2 sm:flex-row">
		<Skeleton class="h-8 w-full rounded-lg sm:w-64" />
		<Skeleton class="h-8 w-full rounded-lg sm:w-56" />
	</div>
	<div class="flex flex-col gap-4">
		<div class="flex items-end justify-between gap-4">
			<Skeleton class="h-6 w-44 rounded" />
			<Skeleton class="h-14 w-40 rounded" />
		</div>
		<Skeleton class="h-[322px] rounded-lg" />
		<Skeleton class="h-[76px] rounded-xl" />
	</div>
{/snippet}

{#snippet forecastingVariant()}
	<Skeleton class="h-8 w-96 max-w-full rounded-lg" />
	<div class="flex flex-col gap-4">
		<Skeleton class="h-6 w-56 rounded" />
		<Skeleton class="h-[438px] rounded-lg" />
		<Skeleton class="h-[100px] rounded-xl" />
	</div>
{/snippet}

{#snippet loadingText()}
	<!--
		Form, dialog, dan panel kecil tidak memakai skeleton: bentuknya tidak
		sepadat tabel atau grafik, jadi kerangka palsu justru menambah kedipan.
		Teks ini yang menggantikannya.
	-->
	<p class="loading-text">Memuat…</p>
{/snippet}

<div role="status" aria-label="Memuat halaman" class="flex w-full flex-col gap-6">
	{@render pageHeading()}

	{#if variant === 'overview'}
		<!-- Sama dengan wadah peta Overview, supaya tidak melompat saat peta termuat. -->
		<div class="flex flex-col gap-4 lg:flex-row lg:items-start">
			<Skeleton class="h-[clamp(280px,55vw,560px)] min-w-0 flex-1 rounded-lg" />
			<div class="hidden w-[232px] shrink-0 flex-col gap-4 lg:flex">
				<Skeleton class="h-56 rounded-xl" />
				<Skeleton class="h-52 rounded-xl" />
			</div>
		</div>
	{:else if variant === 'telemetering'}
		{@render telemeteringVariant()}
	{:else if variant === 'trends'}
		{@render trendsVariant()}
	{:else if variant === 'forecasting'}
		{@render forecastingVariant()}
	{:else if variant === 'table'}
		{@render tableVariant()}
	{:else if variant === 'upload'}
		{@render loadingText()}
	{:else if variant === 'form'}
		{@render loadingText()}
	{:else}
		<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
			{#each range(3) as index (index)}
				<Skeleton class="h-28 rounded-xl" />
			{/each}
		</div>
		<Skeleton class="h-[360px] rounded-xl" />
	{/if}

	<span class="sr-only">Memuat halaman...</span>
</div>
