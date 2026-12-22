<script lang="ts">
	import type { Component } from 'svelte';
	import { DropdownMenu } from 'bits-ui';
	import IconDots from '~icons/ph/dots-three-bold';

	export interface OverflowMenuItem {
		label: string;
		icon?: Component<{ class?: string; 'aria-hidden'?: 'true' }>;
		onSelect: () => void;
		/** `danger` = aksi merusak (Hapus); dipisah garis dari item di atasnya. */
		tone?: 'default' | 'danger';
		disabled?: boolean;
	}

	interface Props {
		/** Wajib: pemicunya hanya ikon. */
		ariaLabel: string;
		items: readonly OverflowMenuItem[];
		/** `sm` untuk sel aksi baris tabel (15 Des 2026); `md` setinggi kontrol kepala halaman. */
		size?: 'sm' | 'md';
	}

	/**
	 * Menu ⋯ untuk aksi yang jarang dipakai di kepala halaman — pengaturan
	 * admin dan sejenisnya — supaya tidak sebaris setara dengan filter yang
	 * dipakai setiap hari. Pemicunya berbingkai setinggi kontrol `md`: ikon polos
	 * tanpa bingkai tidak terlihat tim (23 Okt 2026).
	 */
	let { ariaLabel, items, size = 'md' }: Props = $props();
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		aria-label={ariaLabel}
		title={ariaLabel}
		class={`btn btn-ghost shrink-0 px-0 ${size === 'sm' ? 'btn-sm size-8' : 'size-9'}`}
	>
		<IconDots class="size-4.5 text-text-secondary" aria-hidden="true" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Portal>
		<DropdownMenu.Content align="end" sideOffset={6} class="menu z-200 min-w-52">
			{#each items as item, index (item.label)}
				{#if item.tone === 'danger' && index > 0}
					<DropdownMenu.Separator class="my-1 h-px bg-border-subtle" />
				{/if}
				<DropdownMenu.Item
					onSelect={item.onSelect}
					disabled={item.disabled}
					class={`menu-item ${
						item.tone === 'danger'
							? 'text-status-danger-strong data-highlighted:bg-status-danger-soft data-highlighted:text-status-danger-strong'
							: ''
					}`}
				>
					{#if item.icon}
						<item.icon
							class={`size-4.5 shrink-0 ${item.tone === 'danger' ? '' : 'text-text-muted'}`}
							aria-hidden="true"
						/>
					{/if}
					{item.label}
				</DropdownMenu.Item>
			{/each}
		</DropdownMenu.Content>
	</DropdownMenu.Portal>
</DropdownMenu.Root>
