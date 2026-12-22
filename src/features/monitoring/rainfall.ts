import type { MonitoringParameterLatest } from './model';

/**
 * Hujan terukur dari penakar hujan (ARR) milik PLTA sendiri — pengukuran,
 * bukan perkiraan seperti citra awan Himawari di peta yang sama.
 *
 * Yang sudah dipastikan backend (Swagger dan catatan 9 Des 2026, poin A3):
 *
 * - ARR Soedirman (`ARR_GI`, `ARR_ST01..03`) = **akumulasi mm sejak awal jam**,
 *   diperbarui ±10 menit dan kembali ke 0 tiap pergantian jam. Total satu jam
 *   = nilai terbesar dalam (HH:00, HH+1:00]. ARR PJT (Sidorejo, Wadaslintang)
 *   sudah satu nilai total per jam.
 * - `/trends` dengan `resolution=1h` menyajikan curah hujan sebagai **total per
 *   jam** untuk kedua jenis itu, jadi angkanya langsung mm/jam dan bisa
 *   dipetakan ke kategori intensitas BMKG. Dulu FE mengambil nilai mentah dan
 *   meringkas 60 menit bergulir dengan maksimum, yang bisa mencampur dua jam.
 * - **Sejak 17 Des 2026 titik `1h` berlabel AKHIR jam** (Swagger; dibuktikan
 *   di staging: hujan 12:26–12:56 tercatat di titik 13:00), dan jam berjalan
 *   menjadi titik pada waktu permintaan (mis. 10:42 = total 10:00–10:42).
 *   Titik itu hanya ada bila penakar sudah mengirim di jam itu. Sampai 16 Des
 *   titik berlabel awal jam — `rainHourFromPoint` menerjemahkannya.
 * - Penakar mengirim 0 saat kering. Jadi 0 berarti tidak hujan, sedangkan
 *   tidak ada pembacaan berarti penakarnya bermasalah — keduanya harus tampil
 *   berbeda.
 * - Waktu ARR Soedirman di `/monitoring/.../latest` dulu tertinggal
 *   berhari-hari; bug cache itu diperbaiki backend 4 Okt 2026. Waktu snapshot
 *   tetap dipadukan dengan jam terakhir yang berdata di `/trends`.
 */

/**
 * Jam yang ditimbang: jam berjalan (total sementara) dan satu jam sebelumnya
 * yang sudah lengkap. Yang lebih besar yang ditampilkan, supaya hujan yang
 * baru turun langsung terlihat tanpa menunggu jamnya selesai.
 */
export const RAIN_HOURS_CONSIDERED = 2;

const HOUR_MS = 60 * 60_000;

/**
 * Lewat dari ini tanpa pembacaan, penakar dianggap tidak mengirim. Sama dengan
 * ambang merah sensor per jam di Hidrologi Harian: dua pembacaan terlewat.
 */
export const RAIN_GAUGE_STALE_MINUTES = 180;

/** Total hujan satu jam; `start` = awal jam yang dijumlah. */
export interface RainHour {
	start: string;
	total: number;
}

/**
 * Titik `1h` `/trends` → jam yang dijumlahnya. Titik tepat di pergantian jam
 * menutup jam sebelumnya (10:00 = 09:00–10:00); titik di tengah jam adalah jam
 * berjalan sampai waktu permintaan (10:42 = 10:00–sekarang). Pergantian jam
 * UTC sama dengan WIB (+7 jam bulat).
 */
export function rainHourFromPoint(time: string, total: number): RainHour {
	const end = Date.parse(time);
	if (Number.isNaN(end)) return { start: time, total };
	const start = Math.ceil(end / HOUR_MS) * HOUR_MS - HOUR_MS;
	return { start: new Date(start).toISOString(), total };
}

export interface RainStationWindow {
	station: string;
	/** Waktu pembacaan terakhir menurut snapshot monitoring. */
	latestTime: string | null;
	/** Total per jam sepanjang `RAIN_GAUGE_STALE_MINUTES` terakhir. */
	hours: RainHour[];
}

/**
 * Kategori intensitas hujan per jam menurut BMKG: ringan 1–5, sedang 5–10,
 * lebat 10–20, sangat lebat > 20 mm/jam. Di bawah 1 mm/jam ditulis "Sangat
 * ringan" supaya setiap hujan terukur punya kategori (keputusan tim 11 Des
 * 2026).
 */
export type RainIntensity = 'Sangat ringan' | 'Ringan' | 'Sedang' | 'Lebat' | 'Sangat lebat';

export function rainIntensity(mmPerHour: number): RainIntensity {
	if (mmPerHour < 1) return 'Sangat ringan';
	if (mmPerHour < 5) return 'Ringan';
	if (mmPerHour < 10) return 'Sedang';
	if (mmPerHour <= 20) return 'Lebat';
	return 'Sangat lebat';
}

export interface RainPeak extends RainHour {
	station: string;
	/** Jam berjalan: totalnya masih bisa bertambah sampai jam itu selesai. */
	inProgress: boolean;
}

export type MeasuredRainStatus = 'raining' | 'dry' | 'stale';

export interface MeasuredRain {
	pltaId: string;
	status: MeasuredRainStatus;
	/** Jumlah stasiun hujan di PLTA ini, termasuk yang tidak mengirim. */
	stationCount: number;
	/** Jam dengan total tertinggi di antara stasiun; hanya terisi saat `raining`. */
	peak: RainPeak | null;
	/** Pembacaan terakhir dari stasiun yang masih mengirim, atau yang terakhir sama sekali bila semuanya diam. */
	latestTime: string | null;
}

/** Stasiun `rainfall` dalam satu snapshot monitoring. */
export function rainGauges(
	parameters: MonitoringParameterLatest[]
): { station: string; time: string | null }[] {
	return parameters
		.filter((parameter) => parameter.parameter === 'rainfall')
		.map((parameter) => ({ station: parameter.station, time: parameter.time }));
}

function timestamp(value: string | null): number | null {
	if (!value) return null;
	const parsed = Date.parse(value);
	return Number.isNaN(parsed) ? null : parsed;
}

function latestOf(times: (string | null)[]): string | null {
	return times.reduce<string | null>((latest, time) => {
		const current = timestamp(time);
		if (current === null) return latest;
		const previous = timestamp(latest);
		return previous === null || current > previous ? time : latest;
	}, null);
}

export function summarizeMeasuredRain(
	pltaId: string,
	stations: RainStationWindow[],
	now: number
): MeasuredRain {
	const staleBefore = now - RAIN_GAUGE_STALE_MINUTES * 60_000;
	const currentHour = Math.floor(now / HOUR_MS) * HOUR_MS;
	const windowStart = currentHour - (RAIN_HOURS_CONSIDERED - 1) * HOUR_MS;

	// Awal jam dari bucket berdata ikut dihitung sebagai bukti mengirim. Lebih
	// awal dari pembacaan aslinya, jadi tidak pernah membuat penakar tampak
	// lebih segar dari kenyataan.
	const withLatest = stations.map((station) => ({
		...station,
		latestTime: latestOf([station.latestTime, ...station.hours.map((hour) => hour.start)])
	}));
	const reporting = withLatest.filter((station) => {
		const latest = timestamp(station.latestTime);
		return latest !== null && latest >= staleBefore;
	});

	if (reporting.length === 0) {
		return {
			pltaId,
			status: 'stale',
			stationCount: stations.length,
			peak: null,
			latestTime: latestOf(withLatest.map((station) => station.latestTime))
		};
	}

	const peak = reporting
		.flatMap((station) =>
			station.hours.map((hour) => ({
				...hour,
				station: station.station,
				at: timestamp(hour.start)
			}))
		)
		.filter((hour) => hour.at !== null && hour.at >= windowStart && hour.at <= currentHour)
		.reduce<RainPeak | null>(
			(highest, { at, ...hour }) =>
				hour.total > 0 && (!highest || hour.total > highest.total)
					? { ...hour, inProgress: at === currentHour }
					: highest,
			null
		);

	return {
		pltaId,
		status: peak ? 'raining' : 'dry',
		stationCount: stations.length,
		peak,
		latestTime: latestOf(reporting.map((station) => station.latestTime))
	};
}
