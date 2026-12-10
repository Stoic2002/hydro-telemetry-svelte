<script lang="ts">
	import Badge, { type BadgeTone } from '$components/controls/Badge.svelte';
	import type { UserRole } from '$features/auth';

	let { role }: { role: UserRole } = $props();

	/**
	 * Peran bukan status, jadi tidak diberi warna status atau aksen: Operator
	 * dulu amber (warna "perlu perhatian") dan admin cyan (warna aksen). Teksnya
	 * sudah membedakan peran; admin cukup ditegaskan dengan latar netral.
	 */
	const ROLE_TONE: Record<UserRole, BadgeTone> = {
		'Super Admin': 'slate',
		'Admin UBP': 'slate',
		'Operator PLTA': 'slate',
		Viewer: 'slate'
	};
</script>

<Badge tone={ROLE_TONE[role]}>{role}</Badge>
