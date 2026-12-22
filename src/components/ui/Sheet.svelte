<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Dialog } from 'bits-ui';
	import IconX from '~icons/ph/x-light';
	import ConfirmDialog from './ConfirmDialog.svelte';

	interface Props {
		isOpen: boolean;
		title: string;
		description?: Snippet;
		children: Snippet;
		footer?: Snippet;
		isDismissible?: boolean;
		/**
		 * Isian sudah diubah tetapi belum disimpan. Klik di luar panel dan Escape
		 * — dua cara menutup yang sering tidak disengaja — lalu meminta
		 * konfirmasi dulu, bukan langsung membuang isian. Tombol tutup dan Batal
		 * tetap langsung menutup: keduanya pilihan yang disengaja.
		 */
		isDirty?: boolean;
		onClose: () => void;
	}

	/**
	 * Panel geser dari kanan untuk form buat/ubah/query. Form tidak pernah jadi
	 * halaman tersendiri.
	 *
	 * Kunci fokus, kunci scroll halaman, tutup dengan Escape, dan pengembalian
	 * fokus ke pemicu ditangani `bits-ui`. Di versi React ketiganya ditulis
	 * tangan di `shared/lib/useFocusTrap.ts`; berkas itu tidak ikut diport
	 * karena sudah tidak ada yang memakainya.
	 */
	let {
		isOpen,
		title,
		description,
		children,
		footer,
		isDismissible = true,
		isDirty = false,
		onClose
	}: Props = $props();

	let isDiscardConfirmOpen = $state(false);
	let content = $state<HTMLElement | null>(null);

	/**
	 * Fokus awal ke panelnya, bukan ke elemen pertama di dalamnya: pada panel
	 * yang keterangannya memuat ikon (i), fokus itu langsung membuka tooltip dan
	 * menutupi isian (22 Des 2026).
	 */
	function focusPanel(event: Event) {
		event.preventDefault();
		content?.focus();
	}

	function guardAccidentalClose(event: Event) {
		if (!isDismissible || !isDirty) return;
		event.preventDefault();
		isDiscardConfirmOpen = true;
	}

	function discardChanges() {
		isDiscardConfirmOpen = false;
		onClose();
	}
</script>

<Dialog.Root
	open={isOpen}
	onOpenChange={(open) => {
		if (!open) onClose();
	}}
>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-100 bg-scrim" />

		<Dialog.Content
			bind:ref={content}
			onOpenAutoFocus={focusPanel}
			interactOutsideBehavior={isDismissible ? 'close' : 'ignore'}
			escapeKeydownBehavior={isDismissible ? 'close' : 'ignore'}
			onInteractOutside={guardAccidentalClose}
			onEscapeKeydown={guardAccidentalClose}
			class="fixed inset-y-0 right-0 z-100 flex h-full w-full max-w-[480px] flex-col border-l border-border-subtle bg-surface-raised shadow-panel outline-none"
		>
			<header class="flex items-start justify-between gap-3 px-6 pt-5 pb-3">
				<div class="min-w-0 flex-1">
					<Dialog.Title
						class="text-lg leading-snug font-semibold tracking-[-0.015em] text-text-primary"
					>
						{title}
					</Dialog.Title>
					{#if description}
						<Dialog.Description class="mt-1 text-sm leading-normal text-text-muted">
							{@render description()}
						</Dialog.Description>
					{/if}
				</div>

				<Dialog.Close
					aria-label="Tutup panel"
					disabled={!isDismissible}
					class="icon-btn -mt-0.5 -mr-1.5"
				>
					<IconX class="size-4.5" />
				</Dialog.Close>
			</header>

			<div class="min-h-0 flex-1 overflow-y-auto px-6 pt-3 pb-6">
				{@render children()}
			</div>

			{#if footer}
				<footer class="border-t border-border-subtle px-6 py-4">
					{@render footer()}
				</footer>
			{/if}
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>

<ConfirmDialog
	isOpen={isDiscardConfirmOpen}
	variant="warning"
	title="Buang perubahan?"
	confirmLabel="Buang perubahan"
	cancelLabel="Lanjut mengisi"
	onConfirm={discardChanges}
	onClose={() => (isDiscardConfirmOpen = false)}
>
	{#snippet description()}
		Isian di panel <strong>{title}</strong> belum disimpan dan akan hilang.
	{/snippet}
</ConfirmDialog>
