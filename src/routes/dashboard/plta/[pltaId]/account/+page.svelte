<script lang="ts">
	import { z } from 'zod';
	import { goto } from '$app/navigation';
	import IconSignOut from '~icons/ph/sign-out-light';

	import { ApiError } from '$api/http';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import ConfirmDialog from '$components/ui/ConfirmDialog.svelte';
	import ErrorState from '$components/ui/ErrorState.svelte';
	import InfoTip from '$components/ui/InfoTip.svelte';
	import PageHeader from '$components/ui/PageHeader.svelte';
	import {
		createChangeCurrentPasswordMutation,
		createUpdateCurrentUserMutation
	} from '$features/users';
	import { Form } from '$shared/lib/form.svelte';
	import { authStore } from '$features/auth';
	import { notificationStore } from '$shared/lib/notification.svelte';

	const profileSchema = z.object({
		fullName: z.string().trim().min(3, 'Nama minimal 3 karakter'),
		// `novalidate` di form: pesan Zod berbahasa Indonesia, bukan gelembung
		// bawaan browser berbahasa Inggris (temuan QA T3).
		email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid')
	});

	const passwordSchema = z
		.object({
			currentPassword: z.string().min(1, 'Password saat ini wajib diisi'),
			newPassword: z
				.string()
				.min(8, 'Password baru minimal 8 karakter')
				.max(128, 'Password baru maksimal 128 karakter'),
			confirmPassword: z.string().min(1, 'Konfirmasi password wajib diisi')
		})
		.refine((values) => values.newPassword === values.confirmPassword, {
			path: ['confirmPassword'],
			message: 'Konfirmasi belum sama dengan password baru'
		});

	function getAccountErrorMessage(error: unknown): string {
		if (!ApiError.isApiError(error)) return 'Terjadi kesalahan. Silakan coba kembali';
		if (error.status === 0) return 'Tidak dapat terhubung ke server';
		if (error.status === 400 || error.status === 401) return 'Password saat ini tidak sesuai';
		if (error.status === 409) return 'Email sudah digunakan pengguna lain';
		if (error.status === 422) return 'Data tidak lolos validasi server';
		return error.message;
	}

	const updateProfileMutation = createUpdateCurrentUserMutation();
	const changePasswordMutation = createChangeCurrentPasswordMutation();

	const user = $derived(authStore.user);

	const profileForm = new Form({
		schema: profileSchema,
		initial: { fullName: '', email: '' },
		onSubmit: async (values) => {
			try {
				await updateProfileMutation.mutateAsync({
					fullName: values.fullName,
					email: values.email
				});
				const profileRefreshed = await authStore.refreshProfile();
				notificationStore.addToast({
					type: profileRefreshed ? 'success' : 'info',
					message: profileRefreshed
						? 'Profil berhasil diperbarui'
						: 'Profil tersimpan, tetapi data sesi belum dapat dimuat ulang'
				});
			} catch (error) {
				notificationStore.addToast({ type: 'error', message: getAccountErrorMessage(error) });
			}
		}
	});

	const passwordForm = new Form({
		schema: passwordSchema,
		initial: { currentPassword: '', newPassword: '', confirmPassword: '' },
		onSubmit: async ({ currentPassword, newPassword }) => {
			try {
				await changePasswordMutation.mutateAsync({ currentPassword, newPassword });
				passwordForm.reset();
				notificationStore.addToast({
					type: 'success',
					message: 'Password berhasil diubah. Silakan masuk kembali'
				});
				void authStore.logout();
				await goto('/login', { replaceState: true });
			} catch (error) {
				notificationStore.addToast({ type: 'error', message: getAccountErrorMessage(error) });
			}
		}
	});

	let isLogoutAllOpen = $state(false);
	let isLoggingOutAll = $state(false);

	/**
	 * Mencabut SEMUA token akun ini di server — semua perangkat, termasuk yang
	 * ini — untuk token yang dicurigai bocor. Gagal = sesi tetap utuh dan galatnya
	 * tampil, supaya pengguna tidak mengira tokennya sudah dicabut.
	 */
	async function logoutAllDevices() {
		isLoggingOutAll = true;
		try {
			await authStore.logoutAll();
			isLogoutAllOpen = false;
			notificationStore.addToast({
				type: 'success',
				message: 'Anda sudah keluar dari semua perangkat. Silakan masuk kembali'
			});
			await goto('/login', { replaceState: true });
		} catch (error) {
			notificationStore.addToast({ type: 'error', message: getAccountErrorMessage(error) });
		} finally {
			isLoggingOutAll = false;
		}
	}

	// Profil bisa tiba setelah halaman terpasang (mis. saat sesi baru dipulihkan),
	// jadi nilai awal form mengikuti begitu datanya ada.
	$effect(() => {
		if (user) {
			profileForm.setInitial({ fullName: user.name, email: user.email });
		}
	});
</script>

<div class="flex flex-1 flex-col gap-8">
	<PageHeader title="Profil Saya" description="Ubah data diri dan password akun Anda" />

	{#if !user}
		<!--
			Tanpa profil sesi, kedua form hanya akan menampilkan field kosong dan
			menyimpan data ke akun yang tidak diketahui.
		-->
		<div class="panel">
			<ErrorState
				title="Data akun belum dapat dimuat"
				description="Data akun Anda belum tersedia di perangkat ini. Muat ulang data akun, atau masuk kembali bila masalahnya berlanjut."
				retryLabel="Muat ulang data akun"
				onRetry={() => void authStore.refreshProfile()}
				class="py-10"
			/>
		</div>
	{:else}
		<!-- Tiga panel sejajar jarak 16; tombol tiap form di dasar panelnya. -->
		<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
			<section aria-labelledby="profile-title" class="panel flex flex-col gap-5 p-6">
				<h2 id="profile-title" class="card-title">Informasi Profil</h2>

				<form
					novalidate
					onsubmit={(event) => profileForm.submit(event)}
					class="flex flex-1 flex-col"
				>
					<div class="flex flex-col gap-4">
						<dl class="divide-y divide-border-subtle border-y border-border-subtle text-compact">
							<div class="flex items-center justify-between gap-3 py-2.5">
								<dt class="flex items-center gap-1 text-text-muted">
									Username
									<InfoTip
										label="Keterangan username dan peran"
										text="Username dan peran dikelola admin dan tidak bisa diubah dari halaman ini."
									/>
								</dt>
								<dd class="font-medium text-text-primary">@{user.username}</dd>
							</div>
							<div class="flex items-center justify-between gap-3 py-2.5">
								<dt class="text-text-muted">Peran</dt>
								<dd class="font-medium text-text-primary">{user.role}</dd>
							</div>
						</dl>

						<Input
							label="Nama Lengkap"
							bind:value={profileForm.values.fullName}
							error={profileForm.errors.fullName}
						/>
						<Input
							label="Email"
							type="email"
							bind:value={profileForm.values.email}
							error={profileForm.errors.email}
						/>
					</div>

					<div class="mt-auto pt-6">
						<Button
							type="submit"
							variant="primary"
							size="sm"
							isLoading={updateProfileMutation.isPending}
						>
							{updateProfileMutation.isPending ? 'Menyimpan…' : 'Simpan Profil'}
						</Button>
					</div>
				</form>
			</section>

			<section aria-labelledby="password-title" class="panel flex flex-col gap-5 p-6">
				<div>
					<h2 id="password-title" class="card-title">Ganti Password</h2>
					<p class="mt-1 text-compact text-text-muted">
						Setelah password berubah, Anda akan keluar dari aplikasi dan perlu masuk kembali.
					</p>
				</div>

				<form
					novalidate
					onsubmit={(event) => passwordForm.submit(event)}
					class="flex flex-1 flex-col"
				>
					<div class="flex flex-col gap-4">
						<Input
							label="Password Saat Ini"
							type="password"
							autocomplete="current-password"
							bind:value={passwordForm.values.currentPassword}
							error={passwordForm.errors.currentPassword}
						/>
						<Input
							label="Password Baru"
							type="password"
							autocomplete="new-password"
							bind:value={passwordForm.values.newPassword}
							error={passwordForm.errors.newPassword}
						/>
						<Input
							label="Konfirmasi Password Baru"
							type="password"
							autocomplete="new-password"
							bind:value={passwordForm.values.confirmPassword}
							error={passwordForm.errors.confirmPassword}
						/>
					</div>

					<div class="mt-auto pt-6">
						<Button
							type="submit"
							variant="primary"
							size="sm"
							isLoading={changePasswordMutation.isPending}
							disabled={!passwordForm.isValid}
						>
							{changePasswordMutation.isPending ? 'Mengubah…' : 'Ubah Password'}
						</Button>
					</div>
				</form>
			</section>
		</div>

		<section
			aria-labelledby="sessions-title"
			class="panel -mt-4 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:gap-8"
		>
			<div class="min-w-0">
				<h2 id="sessions-title" class="card-title">Sesi di perangkat lain</h2>
				<p class="mt-1 max-w-[70ch] text-compact text-text-muted">
					Bila Anda curiga akun dipakai di perangkat lain, keluarkan semua sesi sekaligus. Semua
					perangkat, termasuk yang ini, harus masuk kembali.
				</p>
			</div>
			<Button
				type="button"
				variant="ghost"
				size="sm"
				onclick={() => (isLogoutAllOpen = true)}
				class="shrink-0 whitespace-nowrap text-status-danger-strong"
			>
				{#snippet leftIcon()}<IconSignOut class="size-4.5" />{/snippet}
				Keluar dari semua perangkat
			</Button>
		</section>
	{/if}
</div>

<ConfirmDialog
	isOpen={isLogoutAllOpen}
	variant="warning"
	title="Keluar dari semua perangkat?"
	confirmLabel={isLoggingOutAll ? 'Mengeluarkan…' : 'Ya, keluar dari semua'}
	cancelLabel="Batal"
	isConfirming={isLoggingOutAll}
	onConfirm={() => void logoutAllDevices()}
	onClose={() => (isLogoutAllOpen = false)}
>
	{#snippet icon()}<IconSignOut class="size-5" />{/snippet}
	{#snippet description()}
		Semua sesi akun ini dicabut, termasuk di perangkat ini. Anda dan siapa pun yang memakai akun ini
		harus masuk kembali.
	{/snippet}
</ConfirmDialog>
