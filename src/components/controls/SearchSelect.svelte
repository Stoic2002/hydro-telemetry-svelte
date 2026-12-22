<script lang="ts">
	import { Command, Popover } from 'bits-ui';
	import IconCaretDown from '~icons/ph/caret-down';
	import IconCheck from '~icons/ph/check-light';
	import IconSearch from '~icons/ph/magnifying-glass-light';
	import { searchOptions, type SearchSelectOption } from './search-options';

	interface Props {
		options: SearchSelectOption[];
		value: string;
		onValueChange: (value: string) => void;
		ariaLabel: string;
		searchPlaceholder: string;
		/** Tulisan saat tidak ada yang cocok. */
		emptyText: string;
		disabled?: boolean;
	}

	/**
	 * Pemilih berkolom cari untuk daftar panjang. `Select` biasa cukup untuk
	 * pilihan yang terbaca sekali lihat; daftar tren PB Soedirman berisi 25
	 * grafik dan yang dicari klien ada di urutan ke-21 (22 Des 2026).
	 */
	let {
		options,
		value,
		onValueChange,
		ariaLabel,
		searchPlaceholder,
		emptyText,
		disabled = false
	}: Props = $props();

	let isOpen = $state(false);
	let query = $state('');
	/** Baris yang disorot keyboard/kursor, bukan yang terpilih. */
	let highlighted = $state('');

	const selectedLabel = $derived(options.find((option) => option.value === value)?.label ?? '');

	const matches = $derived(searchOptions(options, query));

	function handleOpenChange(open: boolean) {
		if (!open) return;
		query = '';
		highlighted = value;
	}

	function handleQueryInput(text: string) {
		// Enter langsung memilih hasil teratas.
		highlighted = searchOptions(options, text)[0]?.value ?? '';
	}

	function choose(next: string) {
		isOpen = false;
		if (next !== value) onValueChange(next);
	}
</script>

<Popover.Root bind:open={isOpen} onOpenChange={handleOpenChange}>
	<Popover.Trigger
		{disabled}
		aria-label={`${ariaLabel}: ${selectedLabel}`}
		class="field relative flex h-8 cursor-pointer items-center pr-8 text-compact"
	>
		<span class="min-w-0 flex-1 truncate text-left">{selectedLabel}</span>
		<IconCaretDown
			class="pointer-events-none absolute right-2.5 size-3.5 text-text-muted"
			aria-hidden="true"
		/>
	</Popover.Trigger>

	<Popover.Portal>
		<Popover.Content
			side="bottom"
			align="start"
			sideOffset={6}
			class="menu z-200 w-[max(var(--bits-popover-anchor-width),20rem)] max-w-[calc(100vw-2rem)] overflow-hidden"
		>
			<Command.Root shouldFilter={false} loop bind:value={highlighted} label={ariaLabel}>
				<div class="relative flex items-center border-b border-border-subtle pb-1">
					<IconSearch
						class="pointer-events-none absolute left-2.5 size-4 text-text-muted"
						aria-hidden="true"
					/>
					<Command.Input
						bind:value={query}
						oninput={(event) => handleQueryInput(event.currentTarget.value)}
						placeholder={searchPlaceholder}
						aria-label={searchPlaceholder}
						class="h-8 w-full bg-transparent pr-2.5 pl-8.5 text-compact text-text-primary outline-none placeholder:text-text-placeholder"
					/>
				</div>
				<Command.List
					class="max-h-[min(360px,calc(var(--bits-popover-content-available-height)-3rem))] overflow-x-hidden overflow-y-auto pt-1"
				>
					<Command.Viewport>
						{#each matches as option (option.value)}
							<Command.Item
								value={option.value}
								onSelect={() => choose(option.value)}
								class="menu-item data-selected:bg-surface-overlay data-selected:text-text-primary"
							>
								<span class="min-w-0 flex-1">
									<span
										class={`block ${option.value === value ? 'font-medium text-text-primary' : ''}`}
									>
										{option.label}
									</span>
									{#if option.detail}
										<!-- Dibungkus, bukan dipotong: isinya justru yang sedang dicari. -->
										<span class="mt-0.5 block text-xs leading-snug text-text-muted">
											{option.detail}
										</span>
									{/if}
								</span>
								{#if option.value === value}
									<IconCheck class="size-4 shrink-0 text-brand-primary-strong" />
									<span class="sr-only">(sedang ditampilkan)</span>
								{/if}
							</Command.Item>
						{/each}
						{#if matches.length === 0}
							<p role="status" class="px-2.5 py-3 text-compact text-text-muted">{emptyText}</p>
						{/if}
					</Command.Viewport>
				</Command.List>
			</Command.Root>
		</Popover.Content>
	</Popover.Portal>
</Popover.Root>
