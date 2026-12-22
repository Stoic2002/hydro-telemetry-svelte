import type { ForecastPoint } from '$features/forecasting';

export interface ForecastChartDatum {
	time: Date;
	iso: string;
	actual?: number;
	forecast?: number;
	p10?: number;
	p90?: number;
}

export interface ForecastChartData {
	/** Gabungan kedua deret per waktu, untuk sumbu dan tooltip. */
	merged: ForecastChartDatum[];
	/** Titik garis aktual saja. */
	actual: ForecastChartDatum[];
	/** Titik garis prediksi saja; jam tanpa nilai tetap ada supaya garisnya terputus di sana. */
	forecast: ForecastChartDatum[];
}

/**
 * Tiap garis hanya membaca titik deretnya sendiri. Deret aktual diakhiri titik
 * pada waktu permintaan (mis. 08:55) yang tidak dikenal deret prediksi; saat
 * kedua garis digambar dari data gabungan, titik itu terbaca sebagai jam
 * kosong dan memutus garis prediksi tepat di "sekarang" (22 Des 2026).
 */
export function buildForecastChartData(
	actualPoints: readonly { time: string; value: number }[],
	forecastPoints: readonly Pick<ForecastPoint, 'time' | 'value' | 'valueP10' | 'valueP90'>[]
): ForecastChartData {
	const byTime: Record<string, ForecastChartDatum> = {};
	const datumAt = (iso: string) => (byTime[iso] ??= { time: new Date(iso), iso });

	const actual = actualPoints.map((point) =>
		Object.assign(datumAt(point.time), { actual: point.value })
	);
	const forecast = forecastPoints.map((point) => {
		const datum = datumAt(point.time);
		if (point.value !== null) datum.forecast = point.value;
		if (point.valueP10 !== null && point.valueP90 !== null) {
			datum.p10 = point.valueP10;
			datum.p90 = point.valueP90;
		}
		return datum;
	});

	const chronological = (items: ForecastChartDatum[]) =>
		[...items].sort((left, right) => left.time.getTime() - right.time.getTime());
	return {
		merged: chronological(Object.values(byTime)),
		actual: chronological(actual),
		forecast: chronological(forecast)
	};
}
