<script lang="ts">
	interface Props {
		isActive: boolean;
		onChange: (isActive: boolean) => void;
		label?: string;
		disabled?: boolean;
		/** Teks keadaan; bawaannya Aktif/Nonaktif untuk status akun. */
		activeLabel?: string;
		inactiveLabel?: string;
		/**
		 * `end` (bawaan): rata kanan selebar isinya, untuk form user. `stretch`:
		 * selebar wadahnya, untuk daftar sakelar dan panel samping.
		 */
		align?: 'end' | 'stretch';
		/**
		 * `field` (bawaan): sakelar berbingkai dengan label, untuk form. `inline`:
		 * hanya sakelarnya, untuk sel tabel — `label` tetap dibacakan lewat
		 * `aria-label`.
		 */
		variant?: 'field' | 'inline';
	}

	let {
		isActive,
		onChange,
		label = 'Status akun',
		disabled = false,
		activeLabel = 'Aktif',
		inactiveLabel = 'Nonaktif',
		align = 'end',
		variant = 'field'
	}: Props = $props();

	const statusLabel = $derived(isActive ? activeLabel : inactiveLabel);
</script>

{#if variant === 'inline'}
	{@render toggle()}
{:else}
	<div
		class={`flex h-9 items-center justify-between gap-3 rounded-lg border border-border-subtle px-3 ${
			align === 'end' ? 'self-end' : 'self-stretch'
		}`}
	>
		<span class="min-w-0 truncate text-sm text-text-secondary" title={label}>{label}</span>
		{@render toggle()}
	</div>
{/if}

{#snippet toggle()}
	<button
		type="button"
		role="switch"
		aria-checked={isActive}
		aria-label={`${label}: ${statusLabel}`}
		{disabled}
		onclick={() => onChange(!isActive)}
		class={`flex min-h-7 shrink-0 cursor-pointer items-center gap-2 text-compact disabled:cursor-not-allowed disabled:opacity-50 ${
			isActive ? 'text-text-primary' : 'text-text-muted'
		}`}
	>
		<!--
			Aktif = hijau (status), bukan cyan: di tabel User Management dan Katalog
			setiap baris punya sakelar, dan cyan akan tersebar di seluruh tabel. Hanya
			jalurnya yang berwarna; teksnya sudah menyebut keadaannya.
		-->
		<span
			class={`relative h-[18px] w-[34px] rounded-full transition-colors ${isActive ? 'bg-status-success-strong' : 'bg-disabled'}`}
		>
			<span
				class={`absolute top-0.5 left-0.5 size-3.5 rounded-full bg-surface-raised transition-transform ${
					isActive ? 'translate-x-4' : 'translate-x-0'
				}`}
			></span>
		</span>
		<span>{statusLabel}</span>
	</button>
{/snippet}
