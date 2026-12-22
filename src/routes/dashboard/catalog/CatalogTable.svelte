<script lang="ts" module>
	export interface CatalogColumn {
		key: string;
		label: string;
		class?: string;
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import SearchForm from '$components/controls/SearchForm.svelte';
	import EmptyState from '$components/ui/EmptyState.svelte';
	import ErrorState from '$components/ui/ErrorState.svelte';
	import RefetchBar from '$components/ui/RefetchBar.svelte';
	import TablePagination from '$components/ui/TablePagination.svelte';
	import ResourceTableSkeleton from '$components/skeletons/ResourceTableSkeleton.svelte';
	import { PAGE_LIMIT } from './model';

	interface Props {
		columns: CatalogColumn[];
		minWidthClass: string;
		searchInput: string;
		searchPlaceholder: string;
		onSearchInputChange: (value: string) => void;
		onSearch: (event: SubmitEvent) => void;
		onClearSearch?: () => void;
		filters?: Snippet;
		/** Aksi di ujung kanan baris filter, mis. tombol Tambah khusus admin. */
		actions?: Snippet;
		isLoading: boolean;
		isFetching: boolean;
		isError: boolean;
		errorMessage?: string;
		onRetry: () => void;
		isEmpty: boolean;
		emptyTitle: string;
		emptyDescription: string;
		page: number;
		totalPages: number;
		total: number;
		itemLabel: string;
		onPreviousPage: () => void;
		onNextPage: () => void;
		rows: Snippet;
	}

	let {
		columns,
		minWidthClass,
		searchInput,
		searchPlaceholder,
		onSearchInputChange,
		onSearch,
		onClearSearch,
		filters,
		actions,
		isLoading,
		isFetching,
		isError,
		errorMessage,
		onRetry,
		isEmpty,
		emptyTitle,
		emptyDescription,
		page,
		totalPages,
		total,
		itemLabel,
		onPreviousPage,
		onNextPage,
		rows
	}: Props = $props();
</script>

<div class="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center">
	<SearchForm
		value={searchInput}
		onValueChange={onSearchInputChange}
		placeholder={searchPlaceholder}
		ariaLabel={searchPlaceholder}
		onSubmit={onSearch}
		onClear={onClearSearch}
		class={`lg:shrink-0 ${filters ? 'lg:w-66' : 'lg:w-80'}`}
	/>

	{#if filters}
		<div class="flex flex-wrap items-center gap-2">{@render filters()}</div>
	{/if}

	<div class="flex items-center justify-between gap-3 lg:ml-auto">
		{#if !isLoading && !isError}
			<span class="text-compact text-text-muted">{total} {itemLabel}</span>
		{/if}
		{@render actions?.()}
	</div>
</div>

<section class="frame mt-4">
	<RefetchBar isRefetching={isFetching && !isLoading} />

	<div class="overflow-x-auto">
		<table class={`list-table ${minWidthClass}`}>
			<thead>
				<tr>
					{#each columns as column (column.key)}
						<th scope="col" class={column.class}>
							{column.label}
						</th>
					{/each}
				</tr>
			</thead>
			<tbody aria-busy={isLoading || isFetching}>
				{#if isLoading}
					<ResourceTableSkeleton rows={PAGE_LIMIT} columns={columns.length} />
				{:else if isError}
					<tr>
						<td colspan={columns.length}>
							<ErrorState
								title="Data belum bisa dimuat"
								description={errorMessage ?? 'Sambungan ke server terputus sebentar.'}
								{onRetry}
							/>
						</td>
					</tr>
				{:else if isEmpty}
					<tr>
						<td colspan={columns.length} class="p-4">
							<EmptyState title={emptyTitle} description={emptyDescription} />
						</td>
					</tr>
				{:else}
					{@render rows()}
				{/if}
			</tbody>
		</table>
	</div>

	{#if !isLoading && !isError}
		<TablePagination
			{page}
			{totalPages}
			{total}
			pageSize={PAGE_LIMIT}
			{itemLabel}
			isBusy={isFetching}
			onPrevious={onPreviousPage}
			onNext={onNextPage}
		/>
	{/if}
</section>
