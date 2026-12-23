<script lang="ts">
	import IconPlus from '~icons/ph/plus-light';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import Select from '$components/controls/Select.svelte';
	import StatusToggle from '$components/controls/StatusToggle.svelte';
	import RoleBadge from '$features/users/components/RoleBadge.svelte';
	import GuideTable from './GuideTable.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';
	import { useGuideStep } from './guide-step';

	const step = useGuideStep();
	const noop = () => {};
	const USERS = [
		{ name: 'Andi Rahman', role: 'Operator PLTA' as const },
		{ name: 'Sari Wulandari', role: 'Viewer' as const },
		{ name: 'Dewi Lestari', role: 'Super Admin' as const }
	];
</script>

<GuideWindow title="User Management" sheetTitle="Tambah Pengguna" isSheetOpen={step() >= 2}>
	{#snippet actions()}
		<GuideTarget step={1}>
			<Button type="button">
				{#snippet leftIcon()}<IconPlus class="size-4.5" />{/snippet}
				Tambah User
			</Button>
		</GuideTarget>
	{/snippet}

	<div class="mt-3">
		<GuideTable grid="1.4fr 1fr 1fr" columns={['User', 'Role', 'Status']}>
			{#each USERS as user (user.name)}
				<div class="grid grid-cols-(--guide-cols) items-center gap-x-3 px-4 py-3">
					<span class="font-medium text-text-primary">{user.name}</span>
					<span><RoleBadge role={user.role} /></span>
					<span class="flex">
						<StatusToggle variant="inline" label={user.name} isActive onChange={noop} />
					</span>
				</div>
			{/each}
		</GuideTable>
	</div>

	{#snippet sheet()}
		<div class="flex flex-col gap-7">
			{#if step() < 3}
				<GuideTarget step={2} class="flex flex-col gap-2.5">
					<Input label="Nama Lengkap" value="Budi Santoso" />
					<Input label="Email" value="budi@contoh.co.id" />
					<Input label="Username" value="budi.santoso" />
					<Input label="Password Awal" type="password" value="contoh-awal" />
				</GuideTarget>
			{:else}
				<!-- Panel digulir ke bawah: dua isian terakhirnya. -->
				<Input label="Password Awal" type="password" value="contoh-awal" />
				<GuideTarget step={3} class="flex flex-col gap-4">
					<Select label="Peran" value="op" options={[{ value: 'op', label: 'Operator PLTA' }]} />
					<StatusToggle label="Status akun" align="stretch" isActive onChange={noop} />
				</GuideTarget>
			{/if}
		</div>
	{/snippet}
	{#snippet sheetFooter()}
		<GuideTarget step={4}><Button type="button">Simpan Pengguna</Button></GuideTarget>
	{/snippet}
</GuideWindow>
