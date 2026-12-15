import { ApiError } from '../../api/http';
import { apiFlowSchemeErrorSchema } from './api/schemas';

export function getPLTAErrorMessage(error: unknown): string {
	if (!ApiError.isApiError(error)) {
		return error instanceof Error ? error.message : 'Terjadi kesalahan saat memuat data PLTA';
	}

	if (error.status === 0) {
		return 'Tidak dapat terhubung ke server. Periksa VITE_API_BASE_URL dan pastikan backend sedang aktif.';
	}
	if (error.status === 403) return 'Anda tidak memiliki izin untuk mengakses data PLTA';
	if (error.status === 404) return 'Data PLTA tidak ditemukan';
	if (error.status === 422) return 'Filter data PLTA tidak lolos validasi server';

	return error.message;
}

/**
 * Galat saat menyimpan PLTA atau Wilayah Sungai. `400` membawa alasan dari
 * server (mis. kode sudah dipakai, Wilayah Sungai tidak dikenal), jadi pesan
 * server-nya yang tampil.
 */
export function getPLTASaveErrorMessage(error: unknown): string {
	if (ApiError.isApiError(error)) {
		if (error.status === 0) return 'Tidak dapat terhubung ke server. Coba lagi sebentar.';
		if (error.status === 403)
			return 'Hanya admin yang dapat mengubah data PLTA dan Wilayah Sungai.';
		if (error.status === 404) return 'Data ini sudah tidak ada di server. Muat ulang halaman.';
		if (error.status === 422) return 'Isian belum sesuai aturan server. Periksa kembali isiannya.';
		if (error.status >= 500) return 'Server sedang bermasalah. Perubahan belum tersimpan.';
		return error.message;
	}
	return error instanceof Error && error.message ? error.message : 'Perubahan belum tersimpan.';
}

/**
 * Galat uji sumber REST / OPC UA (Swagger 15 Des 2026). Kegagalan DI SUMBER
 * bukan galat — itu `isSuccess: false` di hasilnya. Yang sampai ke sini:
 * `400` isian ditolak (`detail.masalah[]`) atau tag bukan REST/OPC, dan galat
 * khusus OPC: `503` subscriber tak tersambung/OPC mati, `504` subscriber tak
 * menjawab, `429` antrean uji penuh.
 */
export function getTagTestErrorDetail(error: unknown): { message: string; problems: string[] } {
	if (ApiError.isApiError(error)) {
		if (error.status === 503) {
			return {
				message:
					'Pembaca OPC UA di server sedang tidak tersambung atau dimatikan, jadi belum bisa diuji.',
				problems: []
			};
		}
		if (error.status === 504) {
			return { message: 'Pembaca OPC UA tidak menjawab. Coba uji lagi.', problems: [] };
		}
		if (error.status === 429) {
			return { message: 'Antrean uji sedang penuh. Coba lagi sebentar.', problems: [] };
		}
		if (error.status === 403) {
			return { message: 'Hanya admin yang dapat menguji sumber parameter.', problems: [] };
		}
		if (error.status === 404) {
			return { message: 'Parameter ini sudah terhapus. Muat ulang halaman.', problems: [] };
		}
		if (error.status === 400) return getTagSaveErrorDetail(error);
	}
	return { message: getPLTASaveErrorMessage(error), problems: [] };
}

/** Galat saat menghapus Wilayah Sungai; `409` = masih membawahi PLTA. */
export function getRiverBasinDeleteErrorMessage(error: unknown): string {
	if (ApiError.isApiError(error) && error.status === 409) {
		return 'Wilayah Sungai ini masih membawahi PLTA. Pindahkan PLTA-nya ke Wilayah Sungai lain lebih dulu.';
	}
	if (ApiError.isApiError(error) && error.status === 404) {
		return 'Wilayah Sungai ini sudah terhapus. Muat ulang halaman.';
	}
	return getPLTASaveErrorMessage(error);
}

/**
 * Galat saat menghapus tag. `409` = deretnya masih dibaca rumus kustom; pesan
 * server menyebut kode rumusnya, jadi pesan itu yang tampil.
 */
export function getTagDeleteErrorMessage(error: unknown): string {
	if (ApiError.isApiError(error) && error.status === 409) {
		return error.message && error.message !== 'Conflict'
			? error.message
			: 'Parameter ini masih dipakai rumus kustom. Ubah rumusnya lebih dulu.';
	}
	if (ApiError.isApiError(error) && error.status === 404) {
		return 'Parameter ini sudah terhapus. Muat ulang halaman.';
	}
	if (ApiError.isApiError(error) && error.status === 403) {
		return 'Hanya admin yang dapat menghapus parameter.';
	}
	return getPLTASaveErrorMessage(error);
}

/**
 * Galat saat mendaftarkan tag. `400` membawa `detail.masalah[]` (satu kalimat
 * per konfigurasi yang ditolak). `409` = kombinasi PLTA, parameter, dan
 * station (KODE parameter kustom) sudah terdaftar, **atau** node OPC UA sudah
 * dipakai tag aktif lain (Swagger 15 Des 2026) — pesan server menyebut tag
 * itu, jadi pesan server yang tampil bila ada.
 */
export function getTagSaveErrorDetail(error: unknown): { message: string; problems: string[] } {
	if (ApiError.isApiError(error)) {
		if (error.status === 409) {
			return {
				message:
					error.message && error.message !== 'Conflict'
						? error.message
						: 'Parameter dengan station atau KODE yang sama sudah terdaftar di PLTA ini.',
				problems: []
			};
		}
		const details = error.details;
		const problems =
			typeof details === 'object' &&
			details !== null &&
			Array.isArray(Reflect.get(details, 'masalah'))
				? (Reflect.get(details, 'masalah') as unknown[]).filter(
						(item): item is string => typeof item === 'string'
					)
				: [];
		if (error.status === 400) {
			return {
				message: problems.length > 0 ? 'Konfigurasi tag ditolak server.' : error.message,
				problems
			};
		}
	}
	return { message: getPLTASaveErrorMessage(error), problems: [] };
}

/**
 * Galat saat menyimpan konstanta (`PATCH /plta/{id}/constants`). `422` dari
 * FastAPI membawa `detail[].loc` — kunci yang ditolak disebut dengan nama di
 * layar, bukan pesan pustaka berbahasa Inggris. `409` = konstanta yang sedang
 * ditimpa unggahan `const_*` tidak dapat dicatat; pesan server yang tampil.
 */
export function getConstantsSaveErrorMessage(
	error: unknown,
	labelOf: (key: string) => string | undefined
): string {
	if (ApiError.isApiError(error)) {
		if (error.status === 403) return 'Hanya admin yang dapat mengubah konstanta PLTA.';
		if (error.status === 409) {
			return error.message || 'Konstanta yang sedang ditimpa unggahan tidak dapat dicatat.';
		}
		if (error.status === 422 && Array.isArray(error.details)) {
			const labels = new Set<string>();
			for (const item of error.details as unknown[]) {
				const loc = typeof item === 'object' && item !== null ? Reflect.get(item, 'loc') : null;
				if (!Array.isArray(loc)) continue;
				const key = loc.find(
					(part): part is string => typeof part === 'string' && labelOf(part) !== undefined
				);
				if (key) labels.add(labelOf(key) as string);
			}
			if (labels.size > 0) {
				return `Server menolak isian: ${[...labels].join(', ')}. Periksa kembali nilainya.`;
			}
		}
	}
	return getPLTASaveErrorMessage(error);
}

/**
 * Galat `PUT /plta/{id}/skema-debit`. `400` (`GalatSkemaDebit`) = tidak ada
 * unit yang diubah; alasan per unit ditulis "Unit 3: …".
 */
export function getFlowSchemeSaveErrorDetail(error: unknown): {
	message: string;
	problems: string[];
} {
	if (ApiError.isApiError(error)) {
		if (error.status === 403) {
			return { message: 'Hanya admin yang dapat mengubah skema debit.', problems: [] };
		}
		const parsed = apiFlowSchemeErrorSchema.safeParse(error.details);
		if (error.status === 400 && parsed.success) {
			return {
				message: `${parsed.data.pesan} Tidak ada unit yang diubah.`,
				problems: [
					...Object.entries(parsed.data.tidak_dapat).map(
						([unit, reason]) => `Unit ${unit}: ${reason}`
					),
					...parsed.data.tidak_dikenal.map((unit) => `Unit ${unit}: tidak ada di PLTA ini`)
				]
			};
		}
	}
	return { message: getPLTASaveErrorMessage(error), problems: [] };
}
