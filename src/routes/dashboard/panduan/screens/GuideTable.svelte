<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Lebar kolom CSS grid; barisnya memakai `grid-cols-(--guide-cols)`. */
		grid: string;
		columns: string[];
		children: Snippet;
	}

	/**
	 * Tabel contoh dari `div`: satu baris utuh harus bisa dibungkus `GuideTarget`
	 * dan nomornya keluar dari tepi tabel, yang tidak mungkin pada `<tr>`.
	 */
	let { grid, columns, children }: Props = $props();
</script>

<div
	class="rounded-xl border border-border-subtle bg-surface-raised text-compact text-text-secondary"
	style:--guide-cols={grid}
>
	<div
		class="grid grid-cols-(--guide-cols) items-center gap-x-3 rounded-t-xl bg-surface-overlay px-4 py-2 font-semibold text-text-primary"
	>
		{#each columns as column (column)}<span>{column}</span>{/each}
	</div>
	<div class="divide-y divide-border-subtle border-t border-border-subtle">
		{@render children()}
	</div>
</div>
