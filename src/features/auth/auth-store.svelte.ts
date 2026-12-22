import type { User } from './model';
import { ApiError } from '../../api/http/api-error';
import {
	clearAuthTokens,
	getAuthTokens,
	requestSessionFromOtherTabs,
	setAuthTokens,
	subscribeToAuthSession
} from '../../api/http/auth-session';
import { authRepository } from './api/repository';
import { mapAuthUserToUIUser } from './model';

/** Batas tunggu pencabutan token saat keluar; sesudahnya halaman tetap berpindah. */
const LOGOUT_REVOKE_TIMEOUT_MS = 3_000;

/**
 * Sesi pengguna. Pengganti store Zustand di versi React.
 *
 * Tinggal di dalam `features/auth` karena ini state milik domain auth, bukan
 * lapisan tersendiri: yang membacanya adalah guard, halaman login, dan layar
 * yang menampilkan profil — semuanya lewat barrel `features/auth`.
 *
 * Token sendiri tetap tinggal di `api/http/auth-session` — store ini hanya
 * memegang profil dan status yang dibaca UI. Pemisahan itu dipertahankan supaya
 * lapisan transport tidak perlu mengenal model UI.
 */

let initializationPromise: Promise<void> | null = null;

function getLoginErrorMessage(error: unknown): string {
	if (!ApiError.isApiError(error)) {
		return 'Terjadi kesalahan saat masuk. Silakan coba kembali';
	}

	if (error.status === 0) return 'Tidak dapat terhubung ke server';
	if (error.status === 401) return 'Username atau password salah';
	if (error.status === 403) return 'Akun tidak memiliki izin untuk masuk';
	if (error.status === 422) return 'Username atau password tidak valid';
	if (error.status >= 500) return 'Server sedang mengalami gangguan';
	return error.message;
}

class AuthStore {
	user = $state<User | null>(null);
	isAuthenticated = $state(false);
	isInitialized = $state(false);
	isLoading = $state(false);
	error = $state<string | null>(null);
	/**
	 * `true` bila sesi diakhiri lewat tombol Keluar di tab ini. Membedakan
	 * keluar yang disengaja dari sesi yang habis sendiri (refresh token ditolak,
	 * dicabut admin, keluar di tab lain): hanya yang kedua yang diantar kembali
	 * ke halaman asal sesudah login.
	 */
	endedByUser = $state(false);
	/**
	 * `true` bila token yang tersimpan ditolak server saat sesi dipulihkan
	 * (refresh browser setelah sesi habis). Dibaca guard untuk menampilkan
	 * "Sesi Anda sudah berakhir" di layar login.
	 */
	sessionExpired = $state(false);

	async initialize(): Promise<void> {
		if (this.isInitialized) return;
		if (initializationPromise) return initializationPromise;

		initializationPromise = (async () => {
			// Tab baru tanpa sesi: ambil dari tab lain yang sedang login (T1).
			if (!getAuthTokens()) await requestSessionFromOtherTabs();
			if (!getAuthTokens()) {
				this.isInitialized = true;
				this.isLoading = false;
				return;
			}

			this.isLoading = true;
			this.error = null;

			try {
				const profile = await authRepository.getCurrentUser();
				if (!profile.is_active) {
					clearAuthTokens({ broadcast: true });
					this.user = null;
					this.isAuthenticated = false;
					this.isInitialized = true;
					this.isLoading = false;
					this.error = 'Akun sudah dinonaktifkan';
					return;
				}

				this.user = mapAuthUserToUIUser(profile);
				this.isAuthenticated = true;
				this.isInitialized = true;
				this.isLoading = false;
				this.error = null;
			} catch (error) {
				const isRejected =
					ApiError.isApiError(error) && (error.isUnauthorized || error.isForbidden);
				// Hanya tab bersesi sama; tab yang login dengan akun lain tidak ikut keluar.
				if (isRejected) {
					clearAuthTokens({ broadcast: 'same-session' });
				}

				this.user = null;
				this.isAuthenticated = false;
				this.isInitialized = true;
				this.isLoading = false;
				this.sessionExpired = isRejected;
				// Token yang ditolak bukan salah ketik: pesan login untuk 401 ("Username
				// atau password salah") dulu tampil di layar login sebelum pengguna
				// mengetik apa pun. Keadaan itu kini dijelaskan oleh `sessionExpired`.
				this.error = isRejected ? null : getLoginErrorMessage(error);
			}
		})().finally(() => {
			initializationPromise = null;
		});

		return initializationPromise;
	}

	async refreshProfile(): Promise<boolean> {
		try {
			const profile = await authRepository.getCurrentUser();
			if (!profile.is_active) {
				clearAuthTokens({ broadcast: true });
				this.user = null;
				this.isAuthenticated = false;
				this.isLoading = false;
				this.error = 'Akun sudah dinonaktifkan';
				return false;
			}

			this.user = mapAuthUserToUIUser(profile);
			this.error = null;
			return true;
		} catch (error) {
			this.error = getLoginErrorMessage(error);
			return false;
		}
	}

	async login(username: string, password: string): Promise<boolean> {
		this.isLoading = true;
		this.error = null;

		try {
			const tokens = await authRepository.login({ username, password });
			setAuthTokens(tokens);

			const profile = await authRepository.getCurrentUser();
			if (!profile.is_active) {
				clearAuthTokens();
				this.isLoading = false;
				this.error = 'Akun sudah dinonaktifkan';
				return false;
			}

			this.user = mapAuthUserToUIUser(profile);
			this.isAuthenticated = true;
			this.isInitialized = true;
			this.isLoading = false;
			this.error = null;
			this.endedByUser = false;
			this.sessionExpired = false;
			return true;
		} catch (error) {
			clearAuthTokens();
			this.user = null;
			this.isAuthenticated = false;
			this.isLoading = false;
			this.error = getLoginErrorMessage(error);
			return false;
		}
	}

	/**
	 * Keluar dari sesi ini. Sesi lokal dibersihkan LEBIH DULU supaya keluar
	 * terasa seketika dan tidak bisa gagal; sesudahnya token yang tadi dipakai
	 * dicabut di server (`POST /auth/logout`). Dulu keluar murni sisi klien —
	 * refresh token yang sempat tersalin tetap hidup sampai 7 hari.
	 *
	 * Pencabutan dibatasi waktu dan galatnya diabaikan: server selalu membalas
	 * 204, dan jaringan yang putus tidak boleh menahan pengguna di layar.
	 */
	async logout(): Promise<void> {
		const tokens = getAuthTokens();
		this.clearLocalSession();
		if (!tokens) return;

		await Promise.race([
			authRepository.logout(tokens).catch(() => undefined),
			new Promise<void>((resolve) => setTimeout(resolve, LOGOUT_REVOKE_TIMEOUT_MS))
		]);
	}

	/**
	 * Keluar dari SEMUA perangkat. Berbeda dengan `logout`, pencabutan di server
	 * harus berhasil dulu: kalau gagal, sesi lokal dipertahankan dan galatnya
	 * dilempar, supaya pengguna tidak mengira tokennya sudah dicabut padahal
	 * belum.
	 */
	async logoutAll(): Promise<void> {
		await authRepository.logoutAll();
		this.clearLocalSession();
	}

	private clearLocalSession(): void {
		// Disetel sebelum token dihapus: penghapusan token langsung memicu
		// penjaga sesi di layout dashboard, yang membaca tanda ini.
		this.endedByUser = true;
		clearAuthTokens({ broadcast: true });
		this.user = null;
		this.isAuthenticated = false;
		this.isInitialized = true;
		this.isLoading = false;
		this.error = null;
	}

	clearError(): void {
		this.error = null;
	}
}

export const authStore = new AuthStore();

// Logout dari tab lain menghapus token lewat BroadcastChannel; status di tab ini
// harus ikut turun tanpa menunggu request berikutnya gagal 401.
subscribeToAuthSession((tokens) => {
	if (!tokens) {
		authStore.user = null;
		authStore.isAuthenticated = false;
		authStore.isLoading = false;
	}
});
