<script lang="ts">
	import type { Snippet } from 'svelte';
	import { AlertDialog } from 'bits-ui';
	import Button from '../controls/Button.svelte';

	type ConfirmDialogVariant = 'danger' | 'warning' | 'primary';

	interface Props {
		isOpen: boolean;
		title: string;
		description: Snippet;
		confirmLabel?: string;
		cancelLabel?: string;
		variant?: ConfirmDialogVariant;
		icon?: Snippet;
		isConfirming?: boolean;
		onConfirm: () => void;
		onClose: () => void;
	}

	/**
	 * Dialog konfirmasi untuk aksi destruktif (hapus, keluar). Memakai
	 * `AlertDialog`, bukan `Dialog`: perannya `alertdialog` dan tidak bisa
	 * ditutup dengan klik di luar — operator harus memilih salah satu tombol.
	 */
	let {
		isOpen,
		title,
		description,
		confirmLabel = 'Konfirmasi',
		cancelLabel = 'Batal',
		variant = 'danger',
		icon,
		isConfirming = false,
		onConfirm,
		onClose
	}: Props = $props();

	const variantStyles: Record<
		ConfirmDialogVariant,
		{ icon: string; button: 'danger' | 'primary' }
	> = {
		danger: { icon: 'text-status-danger-strong', button: 'danger' },
		warning: { icon: 'text-status-warning-strong', button: 'primary' },
		primary: { icon: 'text-brand-primary-strong', button: 'primary' }
	};

	const styles = $derived(variantStyles[variant]);
</script>

<AlertDialog.Root
	open={isOpen}
	onOpenChange={(open) => {
		if (!open) onClose();
	}}
>
	<AlertDialog.Portal>
		<AlertDialog.Overlay class="fixed inset-0 z-100 bg-scrim" />

		<AlertDialog.Content
			escapeKeydownBehavior={isConfirming ? 'ignore' : 'close'}
			class="fixed top-1/2 left-1/2 z-100 w-[calc(100vw-2rem)] max-w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border-subtle bg-surface-raised p-6 shadow-dialog outline-none"
		>
			<AlertDialog.Title
				class="flex items-center gap-2 text-lg leading-snug font-semibold tracking-[-0.015em] text-text-primary"
			>
				{#if icon}
					<span aria-hidden="true" class={`shrink-0 ${styles.icon}`}>{@render icon()}</span>
				{/if}
				{title}
			</AlertDialog.Title>

			<AlertDialog.Description
				class="mt-2 text-sm leading-relaxed text-text-secondary [&_strong]:font-semibold [&_strong]:text-text-primary"
			>
				{@render description()}
			</AlertDialog.Description>

			<div class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
				<Button
					type="button"
					variant="ghost"
					disabled={isConfirming}
					onclick={onClose}
					class="w-full sm:w-auto"
				>
					{cancelLabel}
				</Button>
				<Button
					type="button"
					variant={styles.button}
					isLoading={isConfirming}
					onclick={onConfirm}
					class="w-full sm:w-auto"
				>
					{isConfirming ? 'Memproses…' : confirmLabel}
				</Button>
			</div>
		</AlertDialog.Content>
	</AlertDialog.Portal>
</AlertDialog.Root>
