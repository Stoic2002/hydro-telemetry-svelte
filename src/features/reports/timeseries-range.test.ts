import { describe, expect, it } from 'vitest';
import {
	monthDateRange,
	parameterReportPeriod,
	parameterReportType,
	shiftIsoDate,
	timeseriesRangeDays,
	timeseriesRangeError
} from './timeseries-range';

describe('laporan per parameter, rentang tanggal bebas (Swagger 15 Des 2026)', () => {
	it('mengirim tanggal WIB tanpa zona, hari terakhir sampai 23:59:59', () => {
		expect(parameterReportPeriod('2026-12-10', '2026-12-15')).toEqual({
			periodStart: '2026-12-10T00:00:00',
			periodEnd: '2026-12-15T23:59:59'
		});
		// Satu hari tetap sah: akhir sesudah awal.
		expect(parameterReportPeriod('2026-08-07', '2026-08-07').periodEnd).toBe('2026-08-07T23:59:59');
	});

	it('label jenis hanya untuk riwayat', () => {
		expect(parameterReportType('2026-08-07', '2026-08-07')).toBe('daily');
		expect(parameterReportType('2026-11-30', '2026-12-02')).toBe('monthly');
		expect(parameterReportType('2026-01-01', '2026-12-31')).toBe('yearly');
	});

	it('tanggal pertama dan terakhir bulan, termasuk Februari kabisat', () => {
		expect(monthDateRange(2026, 12)).toEqual({ start: '2026-12-01', end: '2026-12-31' });
		expect(monthDateRange(2028, 2)).toEqual({ start: '2028-02-01', end: '2028-02-29' });
	});

	it('menolak akhir sebelum awal dan rentang di atas batas', () => {
		expect(timeseriesRangeError('2026-12-15', '2026-12-10', 366)).toBe(
			'Tanggal akhir tidak boleh sebelum tanggal awal.'
		);
		expect(timeseriesRangeError('2025-01-01', '2026-12-31', 366)).toBe(
			'Rentang maksimal 366 hari.'
		);
		expect(timeseriesRangeError('2026-12-10', '2026-12-15', 366)).toBeNull();
	});
});

describe('rentang Excel time-series', () => {
	it('menghitung hari secara inklusif', () => {
		expect(timeseriesRangeDays('2026-10-01', '2026-10-01')).toBe(1);
		expect(timeseriesRangeDays('2026-10-01', '2026-10-07')).toBe(7);
	});

	it('menerima tepat 62 hari dan menolak 63', () => {
		expect(timeseriesRangeError('2026-08-01', '2026-10-01')).toBeNull();
		expect(timeseriesRangeError('2026-08-01', '2026-10-02')).toBe('Rentang maksimal 62 hari.');
	});

	it('menolak rentang terbalik dan tanggal kosong', () => {
		expect(timeseriesRangeError('2026-10-07', '2026-10-01')).toMatch(/sebelum tanggal awal/);
		expect(timeseriesRangeError('', '2026-10-01')).toBe('Isi tanggal awal dan akhir.');
	});

	it('menggeser tanggal melintasi batas bulan', () => {
		expect(shiftIsoDate('2026-10-03', -6)).toBe('2026-09-27');
	});
});
