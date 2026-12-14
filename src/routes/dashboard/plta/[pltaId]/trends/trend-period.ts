import type { TrendResolution } from '$features/trends';

/**
 * Periode dan resolusi halaman Tren & Grafik — keduanya di URL
 * (`?period=30-hari&resolusi=1h`) supaya tautan ke grafik tertentu bisa
 * dibagikan.
 *
 * Kunci periode dulu kalimat label (`?period=7+Hari+Terakhir`), yang ikut
 * berubah bila labelnya diubah (temuan QA T16). Tautan lama tetap dikenali
 * lewat `LEGACY_PERIOD`.
 */
export const TREND_PERIODS = ['24-jam', '7-hari', '30-hari'] as const;
export type TrendPeriod = (typeof TREND_PERIODS)[number];

const LEGACY_PERIOD: Record<string, TrendPeriod> = {
	'24 Jam Terakhir': '24-jam',
	'7 Hari Terakhir': '7-hari',
	'30 Hari Terakhir': '30-hari'
};

export const PERIOD_LABEL: Record<TrendPeriod, string> = {
	'24-jam': '24 jam',
	'7-hari': '7 hari',
	'30-hari': '30 hari'
};

export function parseTrendPeriod(value: string | null): TrendPeriod {
	if (!value) return TREND_PERIODS[0];
	if (TREND_PERIODS.some((period) => period === value)) return value as TrendPeriod;
	return LEGACY_PERIOD[value] ?? TREND_PERIODS[0];
}

/**
 * Resolusi yang bisa dipilih per periode (permintaan tim 14 Des 2026): 30
 * hari boleh per hari atau per jam (30 × 24 = 720 titik, jauh di bawah batas
 * server 5.000), 24 jam dan 7 hari cukup per jam. Pilihan pertama = bawaan.
 */
const PERIOD_RESOLUTIONS: Record<TrendPeriod, readonly TrendResolution[]> = {
	'24-jam': ['1h'],
	'7-hari': ['1h'],
	'30-hari': ['1d', '1h']
};

export const RESOLUTION_LABEL: Partial<Record<TrendResolution, string>> = {
	'1d': 'Per hari',
	'1h': 'Per jam'
};

/** Pilihan resolusi periode itu; satu pilihan = tidak perlu pemilih. */
export function trendResolutionOptions(period: TrendPeriod): readonly TrendResolution[] {
	return PERIOD_RESOLUTIONS[period];
}

/** `?resolusi=`; nilai yang tidak ditawarkan periode itu = bawaannya. */
export function parseTrendResolution(period: TrendPeriod, value: string | null): TrendResolution {
	const options = PERIOD_RESOLUTIONS[period];
	return options.find((option) => option === value) ?? options[0];
}

const HOUR_MS = 60 * 60 * 1_000;
const PERIOD_DURATION_MS: Record<TrendPeriod, number> = {
	'24-jam': 24 * HOUR_MS,
	'7-hari': 7 * 24 * HOUR_MS,
	'30-hari': 30 * 24 * HOUR_MS
};

export function trendPeriodConfig(
	period: TrendPeriod,
	resolutionParam: string | null
): { durationMs: number; resolution: TrendResolution } {
	return {
		durationMs: PERIOD_DURATION_MS[period],
		resolution: parseTrendResolution(period, resolutionParam)
	};
}
