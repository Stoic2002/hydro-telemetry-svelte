<script lang="ts" generics="TValue extends string">
	interface TabItem {
		value: TValue;
		label: string;
	}

	interface Props {
		/** Dipakai sebagai awalan id `tab`/`panel` agar `aria-controls` unik. */
		idPrefix: string;
		ariaLabel: string;
		items: TabItem[];
		activeValue: TValue;
		onChange: (value: TValue) => void;
		class?: string;
	}

	/**
	 * Tab bersambung, serupa `SegmentedControl` (kelas `segmented`).
	 *
	 * Panel isinya dirender pemanggil, dengan `id="{idPrefix}-panel-{value}"` dan
	 * `aria-labelledby="{idPrefix}-tab-{value}"` supaya hubungan tab-panelnya
	 * terbaca pembaca layar.
	 */
	let {
		idPrefix,
		ariaLabel,
		items,
		activeValue,
		onChange,
		class: className = ''
	}: Props = $props();
</script>

<div role="tablist" aria-label={ariaLabel} class={`segmented w-fit ${className}`}>
	{#each items as item (item.value)}
		<button
			id={`${idPrefix}-tab-${item.value}`}
			type="button"
			role="tab"
			aria-selected={item.value === activeValue}
			aria-controls={`${idPrefix}-panel-${item.value}`}
			onclick={() => onChange(item.value)}
			class="segmented-item"
		>
			{item.label}
		</button>
	{/each}
</div>
