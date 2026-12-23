<script lang="ts">
	import type { Snippet } from 'svelte';
	import Tabs from '$components/ui/Tabs.svelte';
	import { UPLOAD_TABS } from '../../upload/model';
	import type { UploadTab } from '$features/plta';
	import GuideWindow from './GuideWindow.svelte';

	interface Props {
		tab: UploadTab;
		children: Snippet;
		sheetTitle?: string;
		isSheetOpen?: boolean;
		sheet?: Snippet;
		sheetFooter?: Snippet;
	}

	/** Halaman Upload dengan tab aslinya; isinya dari pemanggil. */
	let { tab, children, ...sheetProps }: Props = $props();
</script>

<GuideWindow title="Upload" {...sheetProps}>
	<Tabs
		idPrefix="panduan-upload"
		ariaLabel="Jenis unggahan"
		items={UPLOAD_TABS}
		activeValue={tab}
		onChange={() => {}}
	/>
	<div class="mt-8">{@render children()}</div>
</GuideWindow>
