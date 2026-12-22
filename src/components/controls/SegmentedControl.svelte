<script lang="ts" generics="T extends string | number">
	interface Option {
		value: T;
		label: string;
	}

	interface Props {
		value: T;
		onChange: (value: T) => void;
		options: Option[];
		ariaLabel: string;
	}

	let { value, onChange, options, ariaLabel }: Props = $props();
</script>

<div role="radiogroup" aria-label={ariaLabel} class="segmented">
	{#each options as option (String(option.value))}
		<button
			type="button"
			role="radio"
			aria-checked={option.value === value}
			onclick={() => onChange(option.value)}
			class="segmented-item"
		>
			{option.label}
		</button>
	{/each}
</div>
