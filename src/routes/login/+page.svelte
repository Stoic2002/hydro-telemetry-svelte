<script lang="ts">
	import { z } from 'zod';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import IconOperator from '~icons/tele/operator';
	import IconPassword from '~icons/ph/password-light';
	import IconEye from '~icons/ph/eye-light';
	import IconEyeSlash from '~icons/ph/eye-slash-light';
	import Button from '$components/controls/Button.svelte';
	import Input from '$components/controls/Input.svelte';
	import Banner from '$components/ui/Banner.svelte';
	import { Form } from '$shared/lib/form.svelte';
	import logoUrl from '$shared/assets/logo.png';
	import contoursUrl from '$shared/assets/soedirman-contours.svg';
	import {
		RETURN_PATH_PARAM,
		SESSION_EXPIRED_PARAM,
		SESSION_EXPIRED_VALUE,
		authStore,
		safeReturnPath
	} from '$features/auth';

	const loginSchema = z.object({
		username: z.string().trim().min(1, 'Username wajib diisi'),
		password: z.string().min(1, 'Password wajib diisi')
	});

	let showPassword = $state(false);

	const isSessionExpired = $derived(
		page.url.searchParams.get(SESSION_EXPIRED_PARAM) === SESSION_EXPIRED_VALUE
	);

	const form = new Form({
		schema: loginSchema,
		initial: { username: '', password: '' },
		onSubmit: async ({ username, password }) => {
			authStore.clearError();
			const success = await authStore.login(username, password);
			// Kembali ke halaman yang dibuka sebelum sesi habis, bukan ke Overview.
			if (success) {
				await goto(safeReturnPath(page.url.searchParams.get(RETURN_PATH_PARAM)), {
					replaceState: true
				});
			}
		}
	});

	const copyrightYear = new Date().getFullYear();
</script>

<!--
	Dua kolom mulai `lg`: isian di kiri, kontur Waduk PB Soedirman di kanan
	(`docs/redesign.md`, Layar tanpa kerangka). Di layar lebih sempit gambarnya
	disembunyikan supaya isian tetap di tengah.
-->
<div
	class="grid min-h-screen w-full overflow-x-hidden bg-surface-base font-sans lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
>
	<main class="flex items-center justify-center p-6">
		<div class="flex w-full max-w-[360px] flex-col gap-8">
			<div class="flex flex-col items-center gap-5 text-center lg:items-start lg:text-left">
				<img src={logoUrl} alt="Logo PLN Indonesia Power" class="size-14 object-contain" />
				<div>
					<h1 class="page-title">PLTA Monitoring</h1>
					<p class="page-description">UBP Mrica · Jawa Tengah</p>
				</div>
			</div>

			<form onsubmit={(event) => form.submit(event)} class="flex w-full flex-col gap-4">
				<h2 class="sr-only">Masuk ke akun Anda</h2>

				{#if authStore.error}
					<Banner tone="danger">{authStore.error}</Banner>
				{:else if isSessionExpired}
					<Banner tone="warning">Sesi Anda sudah berakhir. Masuk lagi untuk melanjutkan.</Banner>
				{/if}

				<!--
				Field memakai `Input` (kelas `.field`) seperti seluruh aplikasi — dulu
				ditulis tangan dengan radius penampung 20px. Pesan galat terhubung ke
				isiannya lewat `aria-describedby` di dalam `Input`.
			-->
				<Input
					id="username"
					label="Username"
					placeholder="contoh: budi.santoso"
					autocomplete="username"
					bind:value={form.values.username}
					error={form.errors.username}
					oninput={() => {
						form.clearError('username');
						authStore.clearError();
					}}
				>
					{#snippet leftIcon()}<IconOperator class="size-4.5" aria-hidden="true" />{/snippet}
				</Input>

				<!-- Tanpa placeholder "••••": titik-titik terbaca seperti password yang sudah terisi. -->
				<Input
					id="password"
					label="Password"
					type={showPassword ? 'text' : 'password'}
					autocomplete="current-password"
					bind:value={form.values.password}
					error={form.errors.password}
					oninput={() => {
						form.clearError('password');
						authStore.clearError();
					}}
				>
					{#snippet leftIcon()}<IconPassword class="size-4.5" aria-hidden="true" />{/snippet}
					{#snippet rightIcon()}
						<button
							type="button"
							aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
							onclick={() => (showPassword = !showPassword)}
							class="flex cursor-pointer rounded-sm text-text-muted transition-colors hover:text-text-secondary"
						>
							{#if showPassword}
								<IconEyeSlash class="size-4.5" aria-hidden="true" />
							{:else}
								<IconEye class="size-4.5" aria-hidden="true" />
							{/if}
						</button>
					{/snippet}
				</Input>

				<Button
					type="submit"
					variant="primary"
					isLoading={authStore.isLoading}
					size="lg"
					class="mt-2 w-full"
				>
					{authStore.isLoading ? 'Memproses…' : 'Masuk'}
				</Button>
			</form>

			<!--
			Huruf biasa, tahun dari jam perangkat. Dulu huruf kapital berjarak lebar
			dengan tahun tertulis mati; tagline berbahasa Inggris dan kisi latar
			beropasitas 2% (praktis tak terlihat) juga dihapus.
		-->
			<footer class="text-center text-xs text-text-muted lg:text-left">
				PLN Indonesia Power © {copyrightYear}
			</footer>
		</div>
	</main>

	<!-- Latar gambar ditulis di sini juga supaya kolomnya tidak kosong selama SVG dimuat. -->
	<div class="hidden p-4 pl-0 lg:block" aria-hidden="true">
		<div class="relative h-full overflow-hidden rounded-xl bg-[#eef8f9]">
			<img src={contoursUrl} alt="" class="absolute inset-0 size-full object-cover" />
			<p
				class="absolute bottom-4 left-4 rounded-md bg-[#eef8f9] px-2 py-1 text-xs font-medium text-brand-primary-pressed"
			>
				Waduk PB Soedirman
			</p>
		</div>
	</div>
</div>
