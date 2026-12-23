<script lang="ts">
	import type { Snippet } from 'svelte';
	import IconPlant from '~icons/tele/plant';
	import Select from '$components/controls/Select.svelte';

	interface Props {
		title: string;
		/** Pemilih PLTA di kanan judul, seperti di halaman aslinya. */
		hasPlantSwitcher?: boolean;
		actions?: Snippet;
		children: Snippet;
		/** Panel geser yang menutupi sisi kanan, bila langkahnya sudah sampai di sana. */
		sheetTitle?: string;
		isSheetOpen?: boolean;
		sheet?: Snippet;
		sheetFooter?: Snippet;
	}

	/** Kerangka satu halaman dalam ukuran kecil: judul, aksi, isi, dan panel geser. */
	let {
		title,
		hasPlantSwitcher = false,
		actions,
		children,
		sheetTitle = '',
		isSheetOpen = false,
		sheet,
		sheetFooter
	}: Props = $props();
</script>

<div class="relative flex h-[500px] min-w-[700px] flex-col overflow-hidden bg-surface-base">
	<div class="flex items-center justify-between gap-3 px-7 pt-7">
		<p class="page-title">{title}</p>
		<div class="flex items-center gap-3">
			{@render actions?.()}
			{#if hasPlantSwitcher}
				<div class="w-44">
					<Select
						ariaLabel="Pilih PLTA"
						value="grg"
						options={[{ value: 'grg', label: 'Garung · GRG' }]}
					>
						{#snippet leadingIcon()}<IconPlant />{/snippet}
					</Select>
				</div>
			{/if}
		</div>
	</div>

	<div class="min-h-0 flex-1 px-7 pt-6">{@render children()}</div>

	{#if sheet && isSheetOpen}
		<div class="absolute inset-0 z-20 bg-scrim"></div>
		<div
			class="absolute inset-y-0 right-0 z-20 flex w-[400px] flex-col border-l border-border-subtle bg-surface-raised shadow-panel"
		>
			<p class="px-7 pt-5 text-lg font-semibold tracking-[-0.015em] text-text-primary">
				{sheetTitle}
			</p>
			<div class="min-h-0 flex-1 overflow-hidden px-7 pt-6">{@render sheet()}</div>
			{#if sheetFooter}
				<div class="flex justify-end border-t border-border-subtle px-7 py-4">
					{@render sheetFooter()}
				</div>
			{/if}
		</div>
	{/if}
</div>
