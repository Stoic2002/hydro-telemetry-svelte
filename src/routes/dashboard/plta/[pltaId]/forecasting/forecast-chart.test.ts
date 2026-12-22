import { describe, expect, it } from 'vitest';
import { buildForecastChartData } from './forecast-chart';

const forecast = (hour: string, value: number | null) => ({
	time: `2026-12-22T${hour}:00+07:00`,
	value,
	valueP10: null,
	valueP90: null
});

describe('buildForecastChartData', () => {
	it('titik aktual di luar jam bulat tidak masuk garis prediksi', () => {
		const data = buildForecastChartData(
			[
				{ time: '2026-12-22T08:00:00+07:00', value: 90 },
				{ time: '2026-12-22T08:55:12+07:00', value: 92 }
			],
			[forecast('09:00', 97), forecast('08:00', 95)]
		);

		// Garis prediksi 08:00 → 09:00 tanpa lubang di 08:55.
		expect(data.forecast.map((datum) => datum.forecast)).toEqual([95, 97]);
		expect(data.actual.map((datum) => datum.actual)).toEqual([90, 92]);
		expect(data.merged).toHaveLength(3);
		expect(data.merged[0]).toMatchObject({ actual: 90, forecast: 95 });
	});

	it('jam prediksi yang kosong tetap memutus garis', () => {
		const data = buildForecastChartData(
			[],
			[forecast('08:00', 95), forecast('09:00', null), forecast('10:00', 96)]
		);
		expect(data.forecast.map((datum) => datum.forecast)).toEqual([95, undefined, 96]);
	});
});
