/** Batas server untuk Excel time-series 13 kolom (deprecated); lebih panjang ditolak 400. */
export const MAX_TIMESERIES_DAYS = 62;

/**
 * Batas Excel data tren (`…/data.xlsx`) yang dipakai FE. Server membatasi
 * 100.000 baris; per jam itu ±11 tahun, tetapi berkas sebesar itu tidak
 * berguna dibuka di Excel — satu tahun cukup dan tetap jauh di bawah batas.
 */
export const MAX_TREND_EXPORT_DAYS = 366;

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDate(value: string): number | null {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
	const time = Date.parse(`${value}T00:00:00Z`);
	return Number.isNaN(time) ? null : time;
}

/** Jumlah hari inklusif antara dua tanggal `YYYY-MM-DD`; `null` bila tidak sah. */
export function timeseriesRangeDays(start: string, end: string): number | null {
	const from = parseDate(start);
	const to = parseDate(end);
	if (from === null || to === null) return null;
	return Math.round((to - from) / DAY_MS) + 1;
}

/**
 * Pesan untuk rentang yang pasti ditolak server, supaya permintaannya tidak
 * dikirim sia-sia. `null` = sah.
 */
export function timeseriesRangeError(
	start: string,
	end: string,
	maxDays: number = MAX_TIMESERIES_DAYS
): string | null {
	const days = timeseriesRangeDays(start, end);
	if (days === null) return 'Isi tanggal awal dan akhir.';
	if (days < 1) return 'Tanggal akhir tidak boleh sebelum tanggal awal.';
	if (days > maxDays) return `Rentang maksimal ${maxDays} hari.`;
	return null;
}

/** `YYYY-MM-DD` digeser `days` hari (boleh negatif). */
export function shiftIsoDate(value: string, days: number): string {
	const time = parseDate(value);
	if (time === null) return value;
	return new Date(time + days * DAY_MS).toISOString().slice(0, 10);
}

/**
 * Batas FE laporan per parameter (`POST /reports`, `timeseries`). Server tidak
 * membatasi rentangnya (Swagger 15 Des 2026), tetapi tiap bulan menjadi satu
 * sheet per parameter; setahun = 12 sheet per parameter, sudah cukup besar.
 */
export const MAX_PARAMETER_REPORT_DAYS = 366;

/**
 * Batas periode laporan per parameter. Server membaca tanggalnya dalam WIB dan
 * mengabaikan jamnya; tanpa zona = WIB, dan akhir hari terakhir dikirim
 * `23:59:59` sesuai contoh Swagger (`period_end` harus setelah `period_start`,
 * jadi laporan satu hari tetap sah).
 */
export function parameterReportPeriod(start: string, end: string) {
	return { periodStart: `${start}T00:00:00`, periodEnd: `${end}T23:59:59` };
}

/**
 * `type` hanya label riwayat (isi laporan ditentukan periodenya): satu hari =
 * harian, 1 Jan–31 Des satu tahun = tahunan, selain itu bulanan.
 */
export function parameterReportType(start: string, end: string): 'daily' | 'monthly' | 'yearly' {
	if (start === end) return 'daily';
	if (start.slice(0, 4) === end.slice(0, 4) && start.endsWith('-01-01') && end.endsWith('-12-31')) {
		return 'yearly';
	}
	return 'monthly';
}

/** Tanggal pertama dan terakhir bulan (`YYYY-MM-DD`), bulan 1–12. */
export function monthDateRange(year: number, month: number): { start: string; end: string } {
	const padded = String(month).padStart(2, '0');
	const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
	return {
		start: `${year}-${padded}-01`,
		end: `${year}-${padded}-${String(lastDay).padStart(2, '0')}`
	};
}
