import { describe, expect, it } from 'vitest';
import {
	FORECAST_STALE_AFTER_HOURS,
	forecastFeasibility,
	formatForecastModelName,
	isBaselineForecastModel,
	isForecastStale
} from './presentation';

const accuracy = { skill: -62.6, sampleCount: 120, windowDays: 30, isPresentable: false };

describe('kelayakan prediksi', () => {
	it('server menilai tidak layak → Belum layak (merah), bukan "Layak dengan catatan"', () => {
		expect(forecastFeasibility(accuracy)).toEqual({ label: 'Belum layak', tone: 'red' });
	});

	it('layak → hijau; tanpa data akurasi → Belum dinilai', () => {
		expect(forecastFeasibility({ ...accuracy, isPresentable: true })).toEqual({
			label: 'Layak',
			tone: 'green'
		});
		expect(forecastFeasibility(null)).toEqual({ label: 'Belum dinilai', tone: 'slate' });
	});
});

describe('nama model', () => {
	it('membuang UUID dari nama teknis', () => {
		expect(formatForecastModelName('plta-727c0a7e-2186-4c40-a995-62c7e4024ed5-inflow-h24')).toBe(
			'Model inflow · 24 jam ke depan'
		);
		expect(
			formatForecastModelName('plta-727c0a7e-2186-4c40-a995-62c7e4024ed5-water_level-h168-v3')
		).toBe('Model TMA · 168 jam ke depan · v3');
	});

	it('prediksi tanpa model memakai nama ramah, bukan nama metodenya', () => {
		expect(formatForecastModelName('seasonal_naive')).toBe('Tanpa model (pola musiman)');
		expect(formatForecastModelName('fallback')).toBe('Tanpa model (fallback)');
		expect(isBaselineForecastModel('seasonal_naive')).toBe(true);
		expect(isBaselineForecastModel('plta-727c0a7e-2186-4c40-a995-62c7e4024ed5-inflow-h24')).toBe(
			false
		);
	});

	it('nama yang tidak dikenali ditampilkan apa adanya', () => {
		expect(formatForecastModelName('lightgbm-eksperimen')).toBe('lightgbm-eksperimen');
		expect(formatForecastModelName('')).toBe('');
	});
});

describe('prediksi usang', () => {
	const generatedAt = '2026-12-12T00:30:00+07:00';
	const hours = (count: number) => Date.parse(generatedAt) + count * 60 * 60 * 1000;

	it('run hari ini dan run yang baru lewat 24 jam belum usang', () => {
		expect(isForecastStale(generatedAt, hours(1))).toBe(false);
		expect(isForecastStale(generatedAt, hours(24.5))).toBe(false);
		expect(isForecastStale(generatedAt, hours(FORECAST_STALE_AFTER_HOURS))).toBe(false);
	});

	it('lewat batas = usang (run harian berikutnya gagal)', () => {
		expect(isForecastStale(generatedAt, hours(FORECAST_STALE_AFTER_HOURS + 0.1))).toBe(true);
		expect(isForecastStale(generatedAt, hours(72))).toBe(true);
	});

	it('tanpa waktu pembuatan tidak dinilai', () => {
		expect(isForecastStale(null, hours(72))).toBe(false);
		expect(isForecastStale('bukan tanggal', hours(72))).toBe(false);
	});
});
