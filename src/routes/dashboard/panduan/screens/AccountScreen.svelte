<script lang="ts">
	import IconSignOut from '~icons/ph/sign-out-light';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import CentralJavaMap from './CentralJavaMap.svelte';
	import GuideSidebar from './GuideSidebar.svelte';
	import GuideTarget from './GuideTarget.svelte';
	import GuideWindow from './GuideWindow.svelte';
	import { useGuideStep } from './guide-step';

	type Task = 'sign-out' | 'profile' | 'password' | 'sessions';

	/** Empat tugas yang dimulai dari nama akun di dasar sidebar. */
	let { task }: { task: Task } = $props();

	const step = useGuideStep();
	const isOnProfile = $derived(task !== 'sign-out' && step() >= 3);
	const dialog = $derived(
		task === 'sign-out'
			? {
					title: 'Keluar dari aplikasi?',
					text: 'Sesi Anda di perangkat ini akan diakhiri. Anda perlu masuk kembali untuk mengakses dashboard.',
					confirmLabel: 'Ya, Keluar',
					cancelLabel: 'Tetap Masuk',
					step: 3
				}
			: task === 'sessions'
				? {
						title: 'Keluar dari semua perangkat?',
						text: 'Semua sesi akun ini dicabut, termasuk di perangkat ini. Anda dan siapa pun yang memakai akun ini harus masuk kembali.',
						confirmLabel: 'Ya, keluar dari semua',
						step: 4
					}
				: undefined
	);
</script>

<GuideWindow title={isOnProfile ? 'Profil Saya' : 'Overview'} {dialog}>
	{#snippet sidebar()}
		<GuideSidebar
			active={isOnProfile ? undefined : 'Overview'}
			accountStep={1}
			accountItem={{ label: task === 'sign-out' ? 'Keluar' : 'Profil Saya', step: 2 }}
			isAccountMenuOpen={step() === 2}
		/>
	{/snippet}

	{#if !isOnProfile}
		<CentralJavaMap />
	{:else if task === 'profile'}
		<div class="panel flex max-w-sm flex-col gap-6 p-6">
			<p class="card-title">Informasi Profil</p>
			<GuideTarget step={3} class="flex flex-col gap-4">
				<Input label="Nama Lengkap" value="Andi Rahman" />
				<Input label="Email" value="andi@contoh.co.id" />
			</GuideTarget>
			<div class="mt-2 flex">
				<GuideTarget step={4}><Button type="button" size="sm">Simpan Profil</Button></GuideTarget>
			</div>
		</div>
	{:else if task === 'password'}
		<div class="panel flex max-w-sm flex-col gap-6 p-5">
			<p class="card-title">Ganti Password</p>
			<GuideTarget step={3}>
				<Input label="Password Saat Ini" type="password" value="contoh-lama" />
			</GuideTarget>
			<GuideTarget step={4} class="flex flex-col gap-3">
				<Input label="Password Baru" type="password" value="contoh-baru" />
				<Input label="Konfirmasi Password Baru" type="password" value="contoh-baru" />
			</GuideTarget>
			<div class="flex">
				<GuideTarget step={5}><Button type="button" size="sm">Ubah Password</Button></GuideTarget>
			</div>
		</div>
	{:else}
		<div class="panel flex flex-col items-start gap-7 p-6">
			<div>
				<p class="card-title">Sesi di perangkat lain</p>
				<p class="mt-1 text-compact text-text-muted">
					Bila Anda curiga akun dipakai di perangkat lain, keluarkan semua sesi sekaligus.
				</p>
			</div>
			<GuideTarget step={3}>
				<Button type="button" variant="ghost" size="sm" class="text-status-danger-strong">
					{#snippet leftIcon()}<IconSignOut class="size-4.5" />{/snippet}
					Keluar dari semua perangkat
				</Button>
			</GuideTarget>
		</div>
	{/if}
</GuideWindow>
