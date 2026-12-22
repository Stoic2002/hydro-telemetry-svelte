// @vitest-environment jsdom
//
// Berbeda dari berkas uji lain di lapisan ini, `auth-session` menyentuh
// `sessionStorage` dan `BroadcastChannel`, jadi ia butuh DOM. Penandaan
// dilakukan per berkas supaya project `server` tetap berjalan di Node — itu yang
// membuat ketergantungan DOM yang tidak disengaja pada lapisan domain langsung
// ketahuan sebagai kegagalan, bukan lolos diam-diam.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiError } from './api-error';

/**
 * `auth-session` menyimpan status sesi pada level modul, jadi setiap kasus uji
 * memuat ulang modulnya agar tidak saling mewarisi keadaan.
 */
type AuthSessionModule = typeof import('./auth-session');

const STORAGE_KEY = 'tele.auth.session';

const TOKENS = {
	access_token: 'access-1',
	refresh_token: 'refresh-1',
	token_type: 'bearer'
};

const NEXT_TOKENS = {
	access_token: 'access-2',
	refresh_token: 'refresh-2',
	token_type: 'bearer'
};

function jsonResponse(body: unknown, status = 200): Response {
	return {
		ok: status >= 200 && status < 300,
		status,
		statusText: String(status),
		url: '/api/v1/auth/refresh',
		json: () => Promise.resolve(body)
	} as unknown as Response;
}

/** Promise yang penyelesaiannya dikendalikan dari kasus uji. */
function deferred<T>() {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((res) => {
		resolve = res;
	});
	return { promise, resolve };
}

let fetchMock: ReturnType<typeof vi.fn>;

async function loadModule(): Promise<AuthSessionModule> {
	vi.resetModules();
	return import('./auth-session');
}

beforeEach(() => {
	window.sessionStorage.clear();
	fetchMock = vi.fn();
	vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('penyimpanan token', () => {
	it('menyimpan dan membaca kembali token dari sessionStorage', async () => {
		const auth = await loadModule();
		auth.setAuthTokens(TOKENS);

		expect(auth.getAccessToken()).toBe('access-1');
		expect(JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? '{}')).toEqual(TOKENS);
	});

	it('membuang isi storage yang tidak sesuai kontrak', async () => {
		window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ access_token: '' }));
		const auth = await loadModule();

		expect(auth.getAuthTokens()).toBeNull();
		expect(window.sessionStorage.getItem(STORAGE_KEY)).toBeNull();
	});

	it('tidak roboh saat isi storage bukan JSON', async () => {
		window.sessionStorage.setItem(STORAGE_KEY, 'bukan json');
		const auth = await loadModule();

		expect(auth.getAuthTokens()).toBeNull();
	});

	it('memberi tahu pelanggan saat sesi dibuat dan dihapus', async () => {
		const auth = await loadModule();
		const listener = vi.fn();
		const unsubscribe = auth.subscribeToAuthSession(listener);

		auth.setAuthTokens(TOKENS);
		expect(listener).toHaveBeenLastCalledWith(
			expect.objectContaining({ access_token: 'access-1' })
		);

		auth.clearAuthTokens();
		expect(listener).toHaveBeenLastCalledWith(null);

		unsubscribe();
		auth.setAuthTokens(TOKENS);
		expect(listener).toHaveBeenCalledTimes(2);
	});
});

describe('refreshAuthSession', () => {
	// Kanal sunyi: `BroadcastChannel` asli mengantar pesan ke salinan modul dari
	// kasus uji sebelumnya, yang lalu menjawab sebagai "tab lain".
	beforeEach(() => {
		vi.stubGlobal(
			'BroadcastChannel',
			class {
				addEventListener() {}
				postMessage() {}
			}
		);
	});

	it('tidak menghubungi server bila belum ada sesi', async () => {
		const auth = await loadModule();

		await expect(auth.refreshAuthSession()).resolves.toBeNull();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('menyimpan token baru dan mengirim refresh token yang berlaku', async () => {
		const auth = await loadModule();
		auth.setAuthTokens(TOKENS);
		fetchMock.mockResolvedValue(jsonResponse(NEXT_TOKENS));

		await expect(auth.refreshAuthSession()).resolves.toEqual(NEXT_TOKENS);
		expect(auth.getAccessToken()).toBe('access-2');

		const [, init] = fetchMock.mock.calls[0];
		expect(JSON.parse(init.body)).toEqual({ refresh_token: 'refresh-1' });
		expect(init.method).toBe('POST');
	});

	it('menggabungkan panggilan bersamaan menjadi satu request', async () => {
		const auth = await loadModule();
		auth.setAuthTokens(TOKENS);
		const pending = deferred<Response>();
		fetchMock.mockReturnValue(pending.promise);

		const first = auth.refreshAuthSession();
		const second = auth.refreshAuthSession();
		expect(first).toBe(second);

		pending.resolve(jsonResponse(NEXT_TOKENS));
		await expect(first).resolves.toEqual(NEXT_TOKENS);
		// Tanpa penggabungan ini, setiap request 401 yang bersamaan akan memicu
		// refresh sendiri-sendiri dan saling membatalkan token.
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it('memulai request baru setelah refresh sebelumnya selesai', async () => {
		const auth = await loadModule();
		auth.setAuthTokens(TOKENS);
		fetchMock.mockResolvedValue(jsonResponse(NEXT_TOKENS));

		await auth.refreshAuthSession();
		await auth.refreshAuthSession();

		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it('membuang respons yang datang setelah logout, bukan menghidupkan sesi', async () => {
		const auth = await loadModule();
		auth.setAuthTokens(TOKENS);
		const pending = deferred<Response>();
		fetchMock.mockReturnValue(pending.promise);

		const refreshing = auth.refreshAuthSession();
		auth.clearAuthTokens();
		pending.resolve(jsonResponse(NEXT_TOKENS));

		await expect(refreshing).resolves.toBeNull();
		// Inilah inti proteksinya: sesi yang sudah dihapus tidak boleh hidup lagi
		// karena respons yang terlanjur di jalan.
		expect(auth.getAuthTokens()).toBeNull();
		expect(window.sessionStorage.getItem(STORAGE_KEY)).toBeNull();
	});

	it('membuang respons bila pengguna lain sudah login saat refresh berjalan', async () => {
		const auth = await loadModule();
		auth.setAuthTokens(TOKENS);
		const pending = deferred<Response>();
		fetchMock.mockReturnValue(pending.promise);

		const refreshing = auth.refreshAuthSession();
		auth.setAuthTokens({ ...NEXT_TOKENS, refresh_token: 'refresh-lain' });
		pending.resolve(jsonResponse(NEXT_TOKENS));

		await expect(refreshing).resolves.toBeNull();
		expect(auth.getAuthTokens()?.refresh_token).toBe('refresh-lain');
	});

	it.each([401, 422])('menghapus sesi saat server menolak dengan %i', async (status) => {
		const auth = await loadModule();
		auth.setAuthTokens(TOKENS);
		fetchMock.mockResolvedValue(jsonResponse({ detail: 'ditolak' }, status));

		await expect(auth.refreshAuthSession()).resolves.toBeNull();
		expect(auth.getAuthTokens()).toBeNull();
	});

	it('melempar dan mempertahankan sesi saat server sedang gangguan', async () => {
		const auth = await loadModule();
		auth.setAuthTokens(TOKENS);
		fetchMock.mockResolvedValue(jsonResponse({}, 503));

		await expect(auth.refreshAuthSession()).rejects.toMatchObject({ status: 503 });
		// 5xx bersifat sementara; token tidak boleh ikut dibuang.
		expect(auth.getAccessToken()).toBe('access-1');
	});

	it('menghapus sesi saat respons refresh tidak sesuai kontrak', async () => {
		const auth = await loadModule();
		auth.setAuthTokens(TOKENS);
		fetchMock.mockResolvedValue(jsonResponse({ access_token: 'ada', refresh_token: '' }));

		await expect(auth.refreshAuthSession()).rejects.toMatchObject({ status: 502 });
		expect(auth.getAuthTokens()).toBeNull();
	});

	it('melaporkan server tak terjangkau sebagai kegagalan jaringan', async () => {
		const auth = await loadModule();
		auth.setAuthTokens(TOKENS);
		fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

		const error = await auth.refreshAuthSession().catch((caught: ApiError) => caught);

		expect(error).toMatchObject({ status: 0, statusText: 'Network Error' });
		expect(auth.getAccessToken()).toBe('access-1');
	});

	it('membuka kunci refresh setelah kegagalan, bukan mengunci selamanya', async () => {
		const auth = await loadModule();
		auth.setAuthTokens(TOKENS);
		fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

		await auth.refreshAuthSession().catch(() => null);
		fetchMock.mockResolvedValue(jsonResponse(NEXT_TOKENS));

		await expect(auth.refreshAuthSession()).resolves.toEqual(NEXT_TOKENS);
	});
});

describe('logout lintas tab', () => {
	it('menyiarkan logout hanya bila diminta', async () => {
		const auth = await loadModule();
		const postMessage = vi.spyOn(BroadcastChannel.prototype, 'postMessage');

		auth.setAuthTokens(TOKENS);
		auth.clearAuthTokens();
		expect(postMessage).not.toHaveBeenCalled();

		auth.setAuthTokens(TOKENS);
		auth.clearAuthTokens({ broadcast: true });
		expect(postMessage).toHaveBeenCalledWith({ type: 'logout' });

		postMessage.mockRestore();
	});
});

/**
 * Dua "tab" = dua salinan modul. `BroadcastChannel` jsdom tidak mengirim ke
 * kanal di modul lain, jadi pesan diantar tangan lewat kanal palsu yang
 * mencatat `postMessage` dan meneruskannya ke pendengar kanal lain.
 */
describe('berbagi sesi ke tab baru', () => {
	class FakeChannel {
		static all: FakeChannel[] = [];
		listeners: ((event: MessageEvent) => void)[] = [];
		constructor() {
			FakeChannel.all.push(this);
		}
		addEventListener(_type: string, listener: (event: MessageEvent) => void) {
			this.listeners.push(listener);
		}
		postMessage(data: unknown) {
			for (const channel of FakeChannel.all) {
				if (channel === this) continue;
				queueMicrotask(() =>
					channel.listeners.forEach((listener) => listener({ data } as MessageEvent))
				);
			}
		}
	}

	beforeEach(() => {
		FakeChannel.all = [];
		vi.stubGlobal('BroadcastChannel', FakeChannel);
	});

	/** Satu modul per tab; sessionStorage dikosongkan supaya tab baru benar-benar tanpa sesi. */
	async function openTab(): Promise<AuthSessionModule> {
		const tab = await loadModule();
		tab.getAuthTokens();
		return tab;
	}

	it('tab baru mengambil sesi dari tab yang sedang login', async () => {
		const first = await openTab();
		first.setAuthTokens(TOKENS);
		window.sessionStorage.clear();

		const second = await openTab();
		await expect(second.requestSessionFromOtherTabs()).resolves.toEqual(TOKENS);
		expect(second.getAuthTokens()).toEqual(TOKENS);
	});

	it('tanpa tab lain yang login, menyerah sesudah batas waktu', async () => {
		const tab = await openTab();
		await expect(tab.requestSessionFromOtherTabs(20)).resolves.toBeNull();
		expect(tab.getAuthTokens()).toBeNull();
	});

	/** Tab yang sudah login; storage dikosongkan karena jsdom membaginya antar-"tab". */
	async function openSignedInTab(tokens = TOKENS): Promise<AuthSessionModule> {
		window.sessionStorage.clear();
		const tab = await openTab();
		tab.setAuthTokens(tokens);
		return tab;
	}
	const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

	it('dua tab me-refresh bersamaan: yang kalah cepat memakai token tab lain', async () => {
		const slow = await openSignedInTab();
		const fast = await openSignedInTab();
		const slowResponse = deferred<Response>();
		fetchMock
			.mockReturnValueOnce(slowResponse.promise)
			.mockResolvedValueOnce(jsonResponse(NEXT_TOKENS));

		const slowRefresh = slow.refreshAuthSession();
		await fast.refreshAuthSession();
		await flush();
		slowResponse.resolve(jsonResponse({ ...NEXT_TOKENS, access_token: 'tidak-dipakai' }));

		// Dulu `null`: simpan data yang menunggu refresh ini gagal 401.
		await expect(slowRefresh).resolves.toEqual(NEXT_TOKENS);
		expect(slow.getAuthTokens()).toEqual(NEXT_TOKENS);
	});

	it('tab yang melewatkan siaran rotasi mengambil penggantinya, bukan mengakhiri sesi', async () => {
		const active = await openSignedInTab();
		fetchMock.mockResolvedValueOnce(jsonResponse(NEXT_TOKENS));
		await active.refreshAuthSession();
		await flush();
		// Dibuka sesudah siaran lewat, dengan refresh token yang sudah ditukar.
		const frozen = await openSignedInTab();
		fetchMock.mockResolvedValueOnce(jsonResponse({ detail: 'sudah ditukar' }, 401));

		await expect(frozen.refreshAuthSession()).resolves.toEqual(NEXT_TOKENS);
		expect(active.getAuthTokens()).toEqual(NEXT_TOKENS);
	});

	it('sesi yang ditolak server hanya mengeluarkan tab bersesi sama', async () => {
		const expired = await openSignedInTab();
		const twin = await openSignedInTab();
		const other = await openSignedInTab({ ...TOKENS, refresh_token: 'refresh-akun-lain' });
		fetchMock.mockResolvedValue(jsonResponse({ detail: 'ditolak' }, 401));

		await expect(expired.refreshAuthSession()).resolves.toBeNull();
		await flush();

		expect(expired.getAuthTokens()).toBeNull();
		expect(twin.getAuthTokens()).toBeNull();
		expect(other.getAuthTokens()?.refresh_token).toBe('refresh-akun-lain');
	});

	it('logout selama refresh tidak dihidupkan lagi oleh token tab lain', async () => {
		const active = await openSignedInTab();
		fetchMock.mockResolvedValueOnce(jsonResponse(NEXT_TOKENS));
		await active.refreshAuthSession();
		await flush();
		const leaving = await openSignedInTab();
		fetchMock.mockResolvedValueOnce(jsonResponse({}, 401));

		const refreshing = leaving.refreshAuthSession();
		leaving.clearAuthTokens();
		await expect(refreshing).resolves.toBeNull();
		await flush();
		expect(leaving.getAuthTokens()).toBeNull();
	});

	it('rotasi refresh token ikut ke tab bersesi sama, tidak ke tab berakun lain', async () => {
		const rotating = await openTab();
		rotating.setAuthTokens(TOKENS);
		window.sessionStorage.clear();
		const sharing = await openTab();
		sharing.setAuthTokens(TOKENS);
		window.sessionStorage.clear();
		const other = await openTab();
		other.setAuthTokens({ ...TOKENS, refresh_token: 'refresh-akun-lain' });

		fetchMock.mockResolvedValue(jsonResponse(NEXT_TOKENS));
		await rotating.refreshAuthSession();
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(sharing.getAuthTokens()).toEqual(NEXT_TOKENS);
		expect(other.getAuthTokens()?.refresh_token).toBe('refresh-akun-lain');
	});
});
