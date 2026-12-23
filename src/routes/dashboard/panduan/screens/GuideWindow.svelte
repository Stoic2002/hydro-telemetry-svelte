<script lang="ts">
	import type { Snippet } from 'svelte';
	import IconPlant from '~icons/tele/plant';
	import Button from '$components/controls/Button.svelte';
	import Select from '$components/controls/Select.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import { useGuideStep } from './guide-step';

	interface GuideDialog {
		title: string;
		text: string;
		confirmLabel: string;
		cancelLabel?: string;
		tone?: 'primary' | 'danger';
		/** Langkah yang menunjuk tombol konfirmasinya; kotaknya tampil di langkah itu. */
		step: number;
	}

	interface Props {
		title: string;
		/** Pemilih PLTA di kanan judul, seperti di halaman aslinya. */
		hasPlantSwitcher?: boolean;
		actions?: Snippet;
		children: Snippet;
		/** Sidebar di kiri, untuk tugas yang dimulai dari menu. */
		sidebar?: Snippet;
		/** Panel geser yang menutupi sisi kanan, bila langkahnya sudah sampai di sana. */
		sheetTitle?: string;
		isSheetOpen?: boolean;
		sheet?: Snippet;
		sheetFooter?: Snippet;
		dialog?: GuideDialog;
	}

	/**
	 * Kerangka satu halaman dalam ukuran kecil: judul, aksi, isi, dan yang
	 * menutupinya. Yang menutupi ditandai `data-guide-layer` (lihat `guideStepAt`).
	 */
	let {
		title,
		hasPlantSwitcher = false,
		actions,
		children,
		sidebar,
		sheetTitle = '',
		isSheetOpen = false,
		sheet,
		sheetFooter,
		dialog
	}: Props = $props();

	const step = useGuideStep();
</script>

<div class="relative flex h-[500px] min-w-[700px] overflow-hidden bg-surface-base">
	{@render sidebar?.()}

	<div class="flex min-w-0 flex-1 flex-col">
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
	</div>

	{#if sheet && isSheetOpen}
		<div class="absolute inset-0 z-20 bg-scrim"></div>
		<div
			data-guide-layer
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

	{#if dialog && step() === dialog.step}
		<div class="absolute inset-0 z-30 flex items-center justify-center bg-scrim">
			<div
				data-guide-layer
				class="w-[400px] rounded-xl border border-border-subtle bg-surface-raised p-6 shadow-dialog"
			>
				<p class="text-lg leading-snug font-semibold tracking-[-0.015em] text-text-primary">
					{dialog.title}
				</p>
				<p class="mt-2 text-sm leading-relaxed text-text-secondary">{dialog.text}</p>
				<div class="mt-7 flex justify-end gap-6">
					<Button type="button" variant="ghost">{dialog.cancelLabel ?? 'Batal'}</Button>
					<GuideTarget step={dialog.step}>
						<Button type="button" variant={dialog.tone ?? 'danger'}>{dialog.confirmLabel}</Button>
					</GuideTarget>
				</div>
			</div>
		</div>
	{/if}
</div>
