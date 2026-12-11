import { rainIntensity, type MeasuredRain } from '$features/monitoring';
import { formatDayMonthTimeWIB, formatTimeWIB } from '$shared/lib/date';
import { formatMetric } from '$shared/utils/number';

/** Warna cincin penanda PLTA yang penakarnya mencatat hujan (`chart-series-2`). */
export const MEASURED_RAIN_COLOR = '#2563eb';

export interface MeasuredRainDescription {
	/** Ringkas untuk daftar dan tooltip, mis. "0,2 mm · 10:00". */
	text: string;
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

		return {
			text: `${value} · ${intensity} · ${period}${station}`,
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
