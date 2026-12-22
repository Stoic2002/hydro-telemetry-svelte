<script lang="ts">
	import { goto } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { tick } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';

	import IconLayoutDashboard from '~icons/ph/squares-four';
	import IconActivity from '~icons/ph/activity';
	import IconTrendingUp from '~icons/ph/trend-up';
	import IconChart from '~icons/ph/chart-bar';
	import IconFileText from '~icons/ph/file-text';
	import IconUpload from '~icons/ph/cloud-arrow-up';
	import IconDatabase from '~icons/ph/database';
	import IconUsers from '~icons/ph/users';
	import IconLogout from '~icons/ph/sign-out';
	import IconSidebar from '~icons/ph/sidebar-simple';
	import IconCaretDoubleLeft from '~icons/ph/caret-double-left';
	import IconMenu from '~icons/ph/list';
	import IconX from '~icons/ph/x';

	import {
		UPLOAD_PATH,
		createPlantCatalogQuery,
		getPLTADashboardPath,
		getUnscopedDashboardPath,
		isValidPLTAId,
		type PLTADashboardPage
	} from '../../features/plta';
	import { findForecastingPlant } from '../../features/forecasting';
	import {
		authStore,
		canAccessDataTools,
		canManageUsers,
		canUploadMonthlyHydrology,
		loginPath
	} from '../../features/auth';
	import { queryClient } from '$core/query-client';
	import AppErrorBoundary from '../../components/ui/AppErrorBoundary.svelte';
	import ConfirmDialog from '../../components/ui/ConfirmDialog.svelte';
	import DashboardPageSkeleton from '../../components/skeletons/DashboardPageSkeleton.svelte';
	import { getDashboardSkeletonVariant } from '../../components/skeletons/dashboardSkeletonVariant';
	import NavGroup from './NavGroup.svelte';
	import NavItem from './NavItem.svelte';
	import NavSubItem from './NavSubItem.svelte';
	import ProfileMenu from './ProfileMenu.svelte';
	import logoUrl from '$shared/assets/logo.png';
	import {
		isSidebarShortcut,
		readSidebarMode,
		toggleHidden,
		writeSidebarMode,
		type SidebarMode,
		type VisibleSidebarMode
	} from './sidebar-mode';

	let { children } = $props();

	let isMobileSidebarOpen = $state(false);
	let isLogoutDialogOpen = $state(false);
	let mobileMenuButton = $state<HTMLButtonElement | null>(null);
	let mobileCloseButton = $state<HTMLButtonElement | null>(null);

	/**
	 * Di bawah `lg` sidebar hanya digeser keluar layar. Tanpa `inert`, tautannya
	 * tetap masuk urutan Tab dan fokus keyboard menghilang ke luar layar.
	 */
	const isDesktop = new MediaQuery('min-width: 1024px', true);

	const browserStorage = typeof localStorage === 'undefined' ? undefined : localStorage;
	/**
	 * Tiga mode di layar `lg` ke atas (`sidebar-mode.ts`); diingat per browser.
	 * Di layar kecil sidebar selalu laci lebar penuh, jadi `collapsed` dan
	 * `isSidebarHidden` hanya benar di desktop — dulu membuka laci mobile harus
	 * menyetel ulang `collapsed = false` lebih dulu.
	 */
	const initialSidebarMode = readSidebarMode(browserStorage);
	let sidebarMode = $state<SidebarMode>(initialSidebarMode);
	let lastVisibleMode = $state<VisibleSidebarMode>(
		initialSidebarMode === 'collapsed' ? 'collapsed' : 'expanded'
	);
	/**
	 * Selama tersembunyi sidebar tetap selebar mode tampil terakhirnya. Dulu
	 * `collapsed` ikut `false` saat tersembunyi, jadi rail melebar ke 256 px di
	 * luar layar: menyembunyikan dan memunculkannya kembali terlihat melebar
	 * dulu lalu menyusut ke rail.
	 */
	const visibleMode = $derived<VisibleSidebarMode>(
		sidebarMode === 'hidden' ? lastVisibleMode : sidebarMode
	);
	const collapsed = $derived(isDesktop.current && visibleMode === 'collapsed');
	const isSidebarHidden = $derived(isDesktop.current && sidebarMode === 'hidden');
	const isSidebarInert = $derived(isDesktop.current ? isSidebarHidden : !isMobileSidebarOpen);
	const shortcutLabel =
		typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)
			? '⌘B'
			: 'Ctrl+B';

	/**
	 * Satu rupa untuk tombol di kepala sidebar dan pemuncul saat tersembunyi.
	 * Ikon panel selalu 18 px dari kiri dan atas layar — tepat di tengah rail
	 * 72 px — jadi tidak bergeser di mode mana pun.
	 */
	const SIDEBAR_TOGGLE_CLASS =
		'hidden size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-overlay hover:text-text-primary lg:flex';

	let sidebarElement = $state<HTMLElement | null>(null);
	let collapseButton = $state<HTMLButtonElement | null>(null);
	let showSidebarButton = $state<HTMLButtonElement | null>(null);

	async function setSidebarMode(next: SidebarMode) {
		const focusWasInSidebar = sidebarElement?.contains(document.activeElement) ?? false;
		const focusWasOnShowButton = document.activeElement === showSidebarButton;
		sidebarMode = next;
		if (next !== 'hidden') lastVisibleMode = next;
		writeSidebarMode(browserStorage, next);
		await tick();
		// Fokus tidak boleh tertinggal di sidebar yang kini `inert`, atau di
		// tombol pemunculnya yang hilang. Pintasan dari tengah halaman tidak
		// memindahkan fokus.
		if (next === 'hidden' && focusWasInSidebar) showSidebarButton?.focus();
		if (next !== 'hidden' && focusWasOnShowButton) collapseButton?.focus();
	}

	const plantsQuery = createPlantCatalogQuery();

	const user = $derived(authStore.user);
	const showDataTools = $derived(canAccessDataTools(user));
	const showUserManagement = $derived(canManageUsers(user));
	const showMonthlyUpload = $derived(canUploadMonthlyHydrology(user));
	const isTelemeteringActive = $derived(page.url.pathname.includes('/telemetering'));

	/**
	 * Skeleton hanya untuk perpindahan ke halaman LAIN.
	 *
	 * Mengubah filter memakai `goto` juga menyalakan `navigating`, dan dulu itu
	 * menukar isi `<main>` dengan skeleton — yang berarti halamannya di-mount
	 * ulang dan seluruh state lokalnya hilang. Gejalanya: memilih unit DMN di
	 * Hidrologi Harian membuat kartu zona yang sudah dibuka kembali ringkas.
	 * Berpindah PLTA pun tidak lagi menukar layar: rute-nya sama, hanya
	 * parameternya berubah, dan tiap query sudah menangani keadaan memuatnya
	 * sendiri.
	 */
	const isLeavingPage = $derived(
		Boolean(navigating.to) && navigating.to?.route.id !== page.route.id
	);

	/**
	 * Sesi yang habis di tengah pemakaian. Guard `load` hanya berjalan saat
	 * berpindah halaman, jadi tanpa ini operator yang refresh token-nya ditolak
	 * tetap di layar yang sama dengan seluruh query gagal — dan baru terlempar
	 * ke login saat mengeklik menu. Halaman asalnya dibawa, sehingga sesudah
	 * login ia kembali ke sana. Keluar lewat tombol tidak diantar kembali.
	 */
	$effect(() => {
		if (!authStore.isInitialized || authStore.isAuthenticated || authStore.endedByUser) return;
		void goto(loginPath(page.url, { expired: true }), { replaceState: true });
	});

	const selectedPLTAId = $derived.by(() => {
		const routePLTAId = page.params.pltaId;
		if (isValidPLTAId(routePLTAId)) return routePLTAId;

		const plants = plantsQuery.data ?? [];
		return (plants.find((plant) => plant.isActive) ?? plants[0])?.id;
	});

	/**
	 * Langsung ke halaman PLTA Soedirman begitu katalog dimuat, supaya penanda
	 * menu aktif cocok dengan alamatnya. Sebelum itu, alamat tanpa `pltaId` yang
	 * mengalihkan ke PLTA yang sama.
	 */
	const forecastingPath = $derived.by(() => {
		const plant = findForecastingPlant(plantsQuery.data ?? []);
		return plant
			? getPLTADashboardPath(plant.id, 'forecasting')
			: getUnscopedDashboardPath('forecasting');
	});

	function dashboardPath(target: PLTADashboardPage): string {
		return selectedPLTAId
			? getPLTADashboardPath(selectedPLTAId, target)
			: getUnscopedDashboardPath(target);
	}

	async function openMobileSidebar() {
		isMobileSidebarOpen = true;
		await tick();
		mobileCloseButton?.focus();
	}

	function closeMobileSidebar() {
		if (!isMobileSidebarOpen) return;
		isMobileSidebarOpen = false;
		// Fokus kembali ke tombol pembuka, bukan hilang bersama sidebar yang
		// kini `inert`. Berpindah halaman lewat tautan tidak terganggu: fokusnya
		// diatur ulang oleh navigasi SvelteKit.
		if (!isDesktop.current) mobileMenuButton?.focus();
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && isMobileSidebarOpen && !isDesktop.current) {
			closeMobileSidebar();
			return;
		}
		if (isDesktop.current && isSidebarShortcut(event)) {
			event.preventDefault();
			void setSidebarMode(toggleHidden(sidebarMode, lastVisibleMode));
		}
	}

	async function handleLogout() {
		isLogoutDialogOpen = false;
		// Sesi lokal sudah bersih begitu `logout()` dipanggil; pencabutan token di
		// server berjalan di belakang (SPA tidak membatalkannya saat pindah halaman).
		void authStore.logout();
		await goto('/login', { replaceState: true });
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<div class="flex min-h-screen min-w-0 bg-surface-base">
	{#if isMobileSidebarOpen}
		<button
			type="button"
			aria-label="Tutup menu navigasi"
			class="fixed inset-0 z-30 cursor-default bg-surface-inverse/35 backdrop-blur-[1px] lg:hidden"
			onclick={closeMobileSidebar}
		></button>
	{/if}

	<aside
		bind:this={sidebarElement}
		inert={isSidebarInert}
		class={`fixed inset-y-0 left-0 z-40 flex w-64 max-w-[85vw] flex-col border-r border-border-subtle bg-surface-raised transition-[width,transform] duration-300 ${
			isSidebarHidden ? 'lg:-translate-x-full' : 'lg:translate-x-0'
		} ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'} ${
			collapsed ? 'lg:w-[72px]' : 'lg:w-64'
		}`}
	>
		<!--
			Ikon panel di kiri logo = lebar ⇄ rail. Di kedua mode, dan pada
			pemuncul saat tersembunyi, ikonnya 18 px dari kiri dan atas layar
			(tengah rail 72 px), jadi tidak pernah bergeser. Tombol sembunyikan
			ada di dasar sidebar, di atas menu akun (16 Des 2026).
		-->
		<div
			class={`flex h-[72px] shrink-0 items-center gap-2 border-b border-border-subtle px-4 ${
				collapsed ? 'lg:justify-center lg:px-0' : ''
			}`}
		>
			<button
				bind:this={collapseButton}
				type="button"
				aria-label={collapsed ? 'Perluas menu navigasi' : 'Ciutkan menu navigasi'}
				aria-expanded={!collapsed}
				title={collapsed ? 'Perluas menu' : 'Ciutkan menu'}
				class={`${SIDEBAR_TOGGLE_CLASS} ${collapsed ? '' : 'lg:ml-0.5'}`}
				onclick={() => void setSidebarMode(collapsed ? 'expanded' : 'collapsed')}
			>
				<IconSidebar class="size-5" />
			</button>

			<div
				class={`flex min-w-0 items-center gap-2.5 overflow-hidden ${collapsed ? 'lg:hidden' : ''}`}
			>
				<img src={logoUrl} alt="Logo" class="size-9 shrink-0 rounded-md object-contain" />
				<div class="flex flex-col whitespace-nowrap">
					<span class="font-sans text-base leading-tight font-bold text-text-primary">
						PLTA Monitoring
					</span>
					<span class="font-sans text-2xs leading-normal text-text-muted">Jawa Tengah</span>
				</div>
			</div>

			<button
				bind:this={mobileCloseButton}
				type="button"
				aria-label="Tutup menu navigasi"
				class="ml-auto flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-muted hover:bg-surface-overlay lg:hidden"
				onclick={closeMobileSidebar}
			>
				<IconX class="size-5" />
			</button>
		</div>

		<!--
			Klik di mana pun dalam nav menutup sidebar mobile. Tidak perlu penanganan
			keyboard tersendiri: yang bisa diklik di dalamnya hanya tautan, dan Enter
			pada tautan tetap memicu click.
		-->
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
		<nav class="flex flex-1 flex-col gap-0.5 overflow-y-auto p-3" onclick={closeMobileSidebar}>
			<NavItem href={getUnscopedDashboardPath('overview')} end {collapsed} label="Overview">
				{#snippet icon()}<IconLayoutDashboard class="size-[18px]" />{/snippet}
			</NavItem>

			<NavGroup
				label="Telemetering"
				{collapsed}
				href={dashboardPath('telemetering/bulanan')}
				isActive={isTelemeteringActive}
			>
				{#snippet icon()}<IconActivity class="size-[18px]" />{/snippet}
				<NavSubItem
					inFlyout={collapsed}
					onNavigate={closeMobileSidebar}
					href={dashboardPath('telemetering/bulanan')}
					label="Hidrologi Bulanan"
				/>
				<NavSubItem
					inFlyout={collapsed}
					onNavigate={closeMobileSidebar}
					href={dashboardPath('telemetering/harian')}
					label="Hidrologi Harian"
				/>
			</NavGroup>

			<NavItem href={forecastingPath} {collapsed} label="Forecasting">
				{#snippet icon()}<IconTrendingUp class="size-[18px]" />{/snippet}
			</NavItem>

			<NavItem href={dashboardPath('trends')} {collapsed} label="Tren & Grafik">
				{#snippet icon()}<IconChart class="size-[18px]" />{/snippet}
			</NavItem>

			<NavItem href={dashboardPath('laporan')} {collapsed} label="Laporan">
				{#snippet icon()}<IconFileText class="size-[18px]" />{/snippet}
			</NavItem>

			{#if showMonthlyUpload}
				<!-- Excel bulanan, prakiraan hujan, dan kurva EVA per PLTA dalam satu menu. -->
				<NavItem href={UPLOAD_PATH} {collapsed} label="Upload">
					{#snippet icon()}<IconUpload class="size-[18px]" />{/snippet}
				</NavItem>
			{/if}

			{#if showDataTools}
				<NavItem href="/dashboard/catalog" end {collapsed} label="Katalog Data">
					{#snippet icon()}<IconDatabase class="size-[18px]" />{/snippet}
				</NavItem>
			{/if}

			{#if showUserManagement}
				<NavItem href={dashboardPath('user-management')} {collapsed} label="User Management">
					{#snippet icon()}<IconUsers class="size-[18px]" />{/snippet}
				</NavItem>
			{/if}
		</nav>

		<!--
			Hanya di desktop: di layar kecil sidebar adalah laci yang ditutup lewat
			× di kepalanya. Rupanya mengikuti `NavItem` supaya terbaca sebagai
			bagian dari menu, dengan nama di mode lebar dan ikon saja di rail.
		-->
		<div class="hidden shrink-0 px-3 pb-2 lg:block">
			<button
				type="button"
				aria-label="Sembunyikan menu navigasi"
				title={`Sembunyikan menu (${shortcutLabel})`}
				class={`flex w-full cursor-pointer items-center gap-2.5 overflow-hidden rounded-lg px-3 py-1.5 text-sm whitespace-nowrap text-text-muted transition-colors duration-[0.12s] hover:bg-surface-overlay hover:text-text-primary ${
					collapsed ? 'justify-center px-0 py-2' : ''
				}`}
				onclick={() => void setSidebarMode('hidden')}
			>
				<IconCaretDoubleLeft aria-hidden="true" class="size-[18px] shrink-0" />
				{#if !collapsed}
					<span class="font-sans text-sm text-text-secondary">Sembunyikan menu</span>
				{/if}
			</button>
		</div>

		<!--
			Satu pemicu untuk semua urusan akun: profil, panduan, dan keluar. Dulu
			nama pengguna langsung membuka Profil dan ada ikon keluar kecil di
			sebelahnya — dua sasaran klik berdempetan, dan satu di antaranya aksi
			yang memutus sesi.
		-->
		{#if user}
			<div
				class={`shrink-0 border-t border-border-subtle p-2 transition-all duration-300 ${
					collapsed ? 'lg:flex lg:justify-center' : ''
				}`}
			>
				<ProfileMenu
					{user}
					{collapsed}
					accountHref={dashboardPath('account')}
					onNavigate={closeMobileSidebar}
					onLogout={() => {
						closeMobileSidebar();
						isLogoutDialogOpen = true;
					}}
				/>
			</div>
		{/if}
	</aside>

	{#if isSidebarHidden}
		<!--
			Pemuncul di titik layar yang sama dengan tombol mode di kepala sidebar
			(kiri 18 px, atas 18 px), dengan rupa yang sama. Satu klik kembali ke
			mode tampil terakhir (lebar atau rail). `<main>` diberi selokan
			kiri 64 px selama sidebar tersembunyi, jadi tombol ini tidak pernah
			menutupi judul halaman, juga saat digulir.
		-->
		<button
			bind:this={showSidebarButton}
			type="button"
			aria-label="Tampilkan menu navigasi"
			aria-expanded="false"
			title={`Tampilkan menu (${shortcutLabel})`}
			class={`fixed top-[18px] left-[18px] z-30 ${SIDEBAR_TOGGLE_CLASS}`}
			onclick={() => void setSidebarMode(lastVisibleMode)}
		>
			<IconSidebar class="size-5" />
		</button>
	{/if}

	<div
		class={`flex min-h-screen min-w-0 flex-1 flex-col transition-[margin] duration-300 ${
			isSidebarHidden ? 'lg:ml-0' : collapsed ? 'lg:ml-[72px]' : 'lg:ml-64'
		}`}
	>
		<header
			class="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-border-subtle bg-surface-raised/95 px-4 backdrop-blur lg:hidden"
		>
			<button
				bind:this={mobileMenuButton}
				type="button"
				aria-label="Buka menu navigasi"
				aria-expanded={isMobileSidebarOpen}
				class="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border-subtle text-text-subtle hover:bg-surface-base"
				onclick={() => void openMobileSidebar()}
			>
				<IconMenu class="size-5" />
			</button>
			<img src={logoUrl} alt="" class="size-8 rounded-md object-contain" />
			<span class="min-w-0 truncate text-sm font-semibold text-text-strong">PLTA Monitoring</span>
		</header>

		<main
			class={`mx-auto w-full max-w-[1440px] min-w-0 flex-1 p-3 sm:p-4 lg:p-6 ${
				isSidebarHidden ? 'lg:pl-16' : ''
			}`}
		>
			{#if isLeavingPage && navigating.to}
				<!--
					Padanan `<Suspense>` di versi React. Tujuan navigasi sudah diketahui
					sebelum datanya sampai, jadi bentuk shimmer bisa langsung sesuai
					halaman yang dituju — bukan kerangka generik.
				-->
				<DashboardPageSkeleton variant={getDashboardSkeletonVariant(navigating.to.url.pathname)} />
			{:else}
				<AppErrorBoundary
					scope="dashboard-page"
					resetKey={page.url.pathname}
					onReset={() => queryClient.resetQueries()}
				>
					{@render children()}
				</AppErrorBoundary>
			{/if}
		</main>
	</div>
</div>

<ConfirmDialog
	isOpen={isLogoutDialogOpen}
	title="Keluar dari aplikasi?"
	confirmLabel="Ya, Keluar"
	cancelLabel="Tetap Masuk"
	onConfirm={handleLogout}
	onClose={() => (isLogoutDialogOpen = false)}
>
	{#snippet icon()}<IconLogout class="size-5" />{/snippet}
	{#snippet description()}
		Sesi Anda di perangkat ini akan diakhiri. Anda perlu masuk kembali untuk mengakses dashboard.
	{/snippet}
</ConfirmDialog>
