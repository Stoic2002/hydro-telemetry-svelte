import { rainIntensity, type MeasuredRain } from '$features/monitoring';
import { formatDayMonthTimeWIB, formatTimeWIB } from '$shared/lib/date';
import { formatMetric } from '$shared/utils/number';

/** Warna cincin penanda PLTA yang penakarnya mencatat hujan (`chart-series-2`). */
export const MEASURED_RAIN_COLOR = '#2563eb';

export type RainLevel = 'light' | 'moderate' | 'heavy';

/**
 * Bentuk cincin penanda per tingkat hujan: makin lebat makin besar, tebal, dan
 * terisi — bukan hanya warna. Tiga tingkat, bukan lima kategori BMKG, karena
 * lima ukuran cincin tidak bisa dibedakan di peta; kategorinya tetap tertulis
 * di panel. Dulu 0,2 dan 60 mm/jam tampil sama (22 Des 2026).
 */
export const RAIN_LEVELS: Record<
	RainLevel,
	{
		/** Batas mm/jam untuk legenda. */ label: string;
		radius: number;
		strokeWidth: number;
		fillOpacity: number;
	}
> = {
	light: { label: '< 5', radius: 9, strokeWidth: 1.5, fillOpacity: 0 },
	moderate: { label: '5–10', radius: 11, strokeWidth: 2.5, fillOpacity: 0.18 },
	heavy: { label: '≥ 10', radius: 14, strokeWidth: 3, fillOpacity: 0.45 }
};

/** Batasnya mengikuti kategori BMKG di `rainIntensity`. */
export function rainLevel(mmPerHour: number): RainLevel {
	const intensity = rainIntensity(mmPerHour);
	if (intensity === 'Lebat' || intensity === 'Sangat lebat') return 'heavy';
	return intensity === 'Sedang' ? 'moderate' : 'light';
}

export interface MeasuredRainDescription {
	/** Ringkas untuk daftar dan tooltip, mis. "0,2 mm · 10:00". */
	text: string;
	/** `text` dipecah untuk daftar dua baris; hanya saat hujan. */
	parts?: { value: string; detail: string };
	/** Kalimat utuh untuk pembaca layar. */
	spoken: string;
	tone: 'rain' | 'dry' | 'stale';
}

const HOUR_MS = 60 * 60_000;

/**
 * Teks status hujan terukur: total jam itu (mm/jam), kategori intensitas BMKG,
 * dan jamnya. Jam berjalan ditulis "10:00–sekarang" — totalnya masih bisa
 * bertambah, jadi kategorinya batas bawah.
 */
export function describeMeasuredRain(rain: MeasuredRain): MeasuredRainDescription {
	if (rain.status === 'raining' && rain.peak) {
		const { peak } = rain;
		const station = rain.stationCount > 1 ? ` · ${peak.station}` : '';
		const value = `${formatMetric(peak.total, 1)} mm/jam`;
		const intensity = rainIntensity(peak.total);
		const from = formatTimeWIB(peak.start);
		const until = peak.inProgress
			? 'sekarang'
			: formatTimeWIB(new Date(Date.parse(peak.start) + HOUR_MS));
		const period = `${from}–${until}`;

		const detail = `${intensity} · ${period}${station}`;

		return {
			text: `${value} · ${detail}`,
			parts: { value, detail },
			spoken: peak.inProgress
				? `Hujan terukur ${value}, ${intensity.toLowerCase()}, sejak pukul ${from}`
				: `Hujan terukur ${value}, ${intensity.toLowerCase()}, pukul ${period}`,
			tone: 'rain'
		};
	}

	if (rain.status === 'dry') {
		return {
			text: rain.latestTime ? `Tidak hujan · ${formatTimeWIB(rain.latestTime)}` : 'Tidak hujan',
			spoken: 'Tidak hujan',
			tone: 'dry'
		};
	}

	// Penakar yang diam tidak boleh terbaca "tidak hujan": bisa saja sedang hujan
	// deras dan justru penakarnya yang mati.
	return {
		text: rain.latestTime
			? `Tidak diperbarui sejak ${formatDayMonthTimeWIB(rain.latestTime)}`
			: 'Belum ada pembacaan',
		spoken: 'Data penakar hujan tidak diperbarui',
		tone: 'stale'
	};
}
