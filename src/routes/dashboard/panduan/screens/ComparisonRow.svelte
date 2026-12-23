<script lang="ts">
	import AchievementBadge from '$features/hydrology/components/AchievementBadge.svelte';
	import HydrologyConditionBadge from '$features/hydrology/components/HydrologyConditionBadge.svelte';

	interface Props {
		label: string;
		unit?: string;
		/** Target, Prediksi, Realisasi; `null` = kolomnya tidak berlaku. */
		values: [string | null, string, string];
		/** `condition` = kondisi hidrologi, `achievement` = prosentase beserta kesimpulannya. */
		kind?: 'number' | 'condition' | 'achievement';
	}

	/** Satu baris tabel Target / Prediksi / Realisasi (Hidrologi Bulanan dan Overview). */
	let { label, unit, values, kind = 'number' }: Props = $props();

	const isAchieved = (value: string) => Number(value.replace(',', '.')) >= 100;
</script>

<div class="grid grid-cols-(--guide-cols) items-center gap-x-3 px-4 py-2">
	<span
		class={kind === 'achievement'
			? 'col-span-2 pl-3 text-text-muted'
			: 'font-semibold text-text-primary'}
	>
		{label}
		{#if unit}<span class="metric-unit font-normal">{unit}</span>{/if}
	</span>
	{#each values as value, index (index)}
		{#if value !== null}
			<span class="flex items-center gap-1.5">
				{#if kind === 'condition'}
					<HydrologyConditionBadge {value} />
				{:else}
					<span class="metric-value text-text-primary">{value}</span>
					{#if kind === 'achievement'}
						<span class="metric-unit">%</span>
						<AchievementBadge achieved={isAchieved(value)} />
					{/if}
				{/if}
			</span>
		{/if}
	{/each}
</div>
