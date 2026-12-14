import { describe, expect, it } from 'vitest';
import {
	parseTrendPeriod,
	parseTrendResolution,
	trendPeriodConfig,
	trendResolutionOptions
} from './trend-period';

describe('periode tren', () => {
	it('mengenali kunci dan label lama', () => {
		expect(parseTrendPeriod('7-hari')).toBe('7-hari');
		expect(parseTrendPeriod('30 Hari Terakhir')).toBe('30-hari');
		expect(parseTrendPeriod(null)).toBe('24-jam');
		expect(parseTrendPeriod('setahun')).toBe('24-jam');
	});
});

/** Permintaan tim 14 Des 2026. */
describe('resolusi tren', () => {
	it('30 hari bisa per hari atau per jam, bawaannya per hari', () => {
		expect(trendResolutionOptions('30-hari')).toEqual(['1d', '1h']);
		expect(parseTrendResolution('30-hari', null)).toBe('1d');
		expect(parseTrendResolution('30-hari', '1h')).toBe('1h');
	});

	it('24 jam dan 7 hari selalu per jam', () => {
		expect(trendResolutionOptions('24-jam')).toEqual(['1h']);
		expect(parseTrendResolution('7-hari', '1d')).toBe('1h');
		expect(parseTrendResolution('24-jam', '5m')).toBe('1h');
	});

	it('resolusi tak dikenal kembali ke bawaan', () => {
		expect(parseTrendResolution('30-hari', 'raw')).toBe('1d');
	});

	it('rentang 30 hari per jam tetap 30 hari', () => {
		expect(trendPeriodConfig('30-hari', '1h')).toEqual({
			durationMs: 30 * 24 * 60 * 60 * 1_000,
			resolution: '1h'
		});
	});
});
