<script lang="ts">
	import IconTrash from '~icons/ph/trash-light';
	import Badge from '$components/controls/Badge.svelte';
	import Button from '$components/controls/Button.svelte';
	import GuideTable from './GuideTable.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import UploadWindow from './UploadWindow.svelte';
	import { useGuideStep } from './guide-step';

	const step = useGuideStep();
	const isPublished = $derived(step() === 4);
</script>

<UploadWindow tab="eva">
	<div class="-mt-3">
		<p class="section-title mb-3">Status kurva seluruh PLTA</p>
		<GuideTable grid="1.4fr 1fr 1fr 0.8fr" columns={['PLTA', 'Status', 'Kurva berlaku', 'Draft']}>
			<div class="grid grid-cols-(--guide-cols) items-center gap-x-3 bg-control-active px-4 py-2">
				<GuideTarget
					step={2}
					badge="side"
					class="justify-self-start px-2 font-medium text-text-primary"
				>
					Garung
				</GuideTarget>
				<GuideTarget step={1} badge="side" class="justify-self-start px-2">
					<Badge tone={isPublished ? 'green' : 'amber'}>{isPublished ? 'Siap' : 'Draft'}</Badge>
				</GuideTarget>
				<span>{isPublished ? '2026' : '—'}</span>
				<span>{isPublished ? '—' : '2026'}</span>
			</div>
			<div class="grid grid-cols-(--guide-cols) items-center gap-x-3 px-4 py-2">
				<span class="px-2 font-medium text-text-primary">Ketenger</span>
				<span class="px-2"><Badge tone="slate">Belum ada</Badge></span>
				<span>—</span>
				<span>—</span>
			</div>
		</GuideTable>

		<p class="section-title mt-6 mb-3">Kurva Garung</p>
		<GuideTable grid="0.6fr 1fr 0.6fr 1.4fr" columns={['Tahun', 'Status', 'Titik', 'Aksi']}>
			<div class="grid grid-cols-(--guide-cols) items-center gap-x-3 px-4 py-3.5">
				<span class="font-medium text-text-primary">2026</span>
				<span class="flex gap-1.5">
					<Badge tone={isPublished ? 'green' : 'amber'}>{isPublished ? 'Published' : 'Draft'}</Badge
					>
					{#if isPublished}<Badge tone="cyan">Berlaku</Badge>{/if}
				</span>
				<span class="font-mono">120</span>
				{#if isPublished}
					<GuideTarget step={4} badge="side" class="justify-self-start">
						<Button type="button" size="sm" variant="ghost">Jadikan draft</Button>
					</GuideTarget>
				{:else}
					<span class="flex items-center gap-2">
						<GuideTarget step={3} badge="side">
							<Button type="button" size="sm" class="px-5">Publish</Button>
						</GuideTarget>
						<span class="btn btn-ghost btn-sm text-status-danger-strong">
							<IconTrash class="size-4" />
						</span>
					</span>
				{/if}
			</div>
		</GuideTable>
	</div>
</UploadWindow>
