import { describe, expect, it } from 'vitest';
import {
	barTimeDomain,
	barTimeInterval,
	chartValueDomain,
	minimumAxisSpan,
	timeAxisFormatter,
	valueAxisTicks
} from './chart';

describe('chartValueDomain', () => {
	it('memberi rentang aman saat tidak ada nilai', () => {
		expect(chartValueDomain([])).toEqual([0, 1]);
		expect(chartValueDomain([Number.NaN, Number.POSITIVE_INFINITY])).toEqual([0, 1]);
	});

	it('tidak memaku dasar sumbu di nol untuk nilai yang jauh di atas nol', () => {
		const [minimum, maximum] = chartValueDomain([45, 52, 62]);

		expect(minimum).toBeGreaterThan(40);
		expect(maximum).toBeGreaterThan(62);
		// Data harus mengisi sebagian besar tinggi grafik, bukan terjepit di atas.
		expect((62 - 45) / (maximum - minimum)).toBeGreaterThan(0.7);
	});

	it('menaruh garis datar di tengah dengan jendela yang proporsional', () => {
		const [minimum, maximum] = chartValueDomain([231.5, 231.5]);

		expect(minimum).toBeLessThan(231.5);
		expect(maximum).toBeGreaterThan(231.5);
		// Jendela tetap kecil relatif terhadap nilainya, dan nilainya di tengah.
		expect(maximum - minimum).toBeLessThan(231.5 * 0.1);
		expect((minimum + maximum) / 2).toBeCloseTo(231.5, 5);
	});

	it('menjaga rentang nyaris datar tetap mengisi tinggi grafik', () => {
		const [minimum, maximum] = chartValueDomain([231.0, 231.6, 232.0]);

		expect((232 - 231) / (maximum - minimum)).toBeGreaterThan(0.7);
	});

	it('tidak menurunkan dasar sumbu di bawah nol untuk data non-negatif', () => {
		expect(chartValueDomain([0, 4, 10])[0]).toBe(0);
	});

	it('mengizinkan dasar negatif kalau datanya memang negatif', () => {
		expect(chartValueDomain([-8, -2])[0]).toBeLessThan(-8);
	});
});

describe('valueAxisTicks', () => {
	it('memberi desimal secukupnya agar tick bertetangga tidak berlabel sama', () => {
		const { ticks, fractionDigits } = valueAxisTicks([223.08, 223.32]);

		expect(fractionDigits).toBe(2);
		const labels = ticks.map((tick) => tick.toFixed(fractionDigits));
		expect(new Set(labels).size).toBe(labels.length);
	});

	it('tanpa desimal bila tick-nya bilangan bulat, berapa pun besarnya', () => {
		expect(valueAxisTicks([0, 900]).fractionDigits).toBe(0);
		expect(valueAxisTicks([4.1, 4.9]).fractionDigits).toBe(1);
	});

	it('aman untuk rentang datar', () => {
		expect(valueAxisTicks([5, 5]).fractionDigits).toBe(0);
	});
});

describe('timeAxisFormatter', () => {
	// 07 Okt 2026 14:00 WIB = 07:00 UTC; tengah malam WIB = 17:00 UTC hari sebelumnya.
	const afternoon = new Date('2026-10-07T07:00:00Z');
	const midnight = new Date('2026-10-06T17:00:00Z');

	it('rentang sehari menampilkan jam, dan tanggal di tick tengah malam', () => {
		const format = timeAxisFormatter(24 * 60 * 60 * 1000);

		expect(format(afternoon)).toBe('14:00');
		expect(format(midnight)).toBe('07 Okt');
	});

	it('rentang beberapa hari menampilkan tanggal dan jam', () => {
		expect(timeAxisFormatter(7 * 24 * 60 * 60 * 1000)(afternoon)).toBe('07 Okt 14:00');
	});

	it('rentang panjang cukup tanggal', () => {
		expect(timeAxisFormatter(30 * 24 * 60 * 60 * 1000)(afternoon)).toBe('07 Okt');
	});
});

describe('rentang sumbu minimum per satuan', () => {
	it('melebarkan TMA yang bergerak beberapa sentimeter menjadi 0,2 m', () => {
		const [low, high] = chartValueDomain([230.32, 230.36], minimumAxisSpan('mdpl'));
		expect(high - low).toBeCloseTo(0.2);
		expect((low + high) / 2).toBeCloseTo(230.34);
	});

	it('TMA yang datar sama sekali juga hanya selebar 0,2 m, bukan 2% dari nilainya', () => {
		const [low, high] = chartValueDomain([223.1, 223.1, 223.1], minimumAxisSpan('mdpl'));
		expect(high - low).toBeCloseTo(0.2);
		expect((low + high) / 2).toBeCloseTo(223.1);
	});

	it('tidak menyempitkan rentang yang sudah lebar', () => {
		const domain = chartValueDomain([229, 231], minimumAxisSpan('mdpl'));
		expect(domain[1] - domain[0]).toBeGreaterThan(2);
	});

	it('satuan lain mengikuti datanya', () => {
		expect(minimumAxisSpan('m3/s')).toBe(0);
		expect(minimumAxisSpan(null)).toBe(0);
		expect(minimumAxisSpan(' MDPL ')).toBe(0.2);
	});
});

describe('barTimeInterval', () => {
	const hour = 60 * 60 * 1_000;
	const at = (iso: string) => new Date(iso);

	it('menggambar batang per jam ke kiri, karena titiknya berlabel akhir jam', () => {
		const interval = barTimeInterval([
			at('2026-11-06T10:00:00+07:00'),
			at('2026-11-06T11:00:00+07:00'),
			at('2026-11-06T13:00:00+07:00')
		]);
		const start = interval.floor(at('2026-11-06T13:00:00+07:00'));

		// Titik 13:00 = hujan 12:00–13:00.
		expect(start.toISOString()).toBe(at('2026-11-06T12:00:00+07:00').toISOString());
		expect(interval.offset(start).getTime() - start.getTime()).toBe(hour);
	});

	it('tidak menyempit oleh titik waktu permintaan, yang digambar sebagai jam berjalan', () => {
		const interval = barTimeInterval([
			at('2026-12-17T09:00:00+07:00'),
			at('2026-12-17T10:00:00+07:00'),
			at('2026-12-17T10:42:15+07:00')
		]);
		const start = interval.floor(at('2026-12-17T10:42:15+07:00'));

		expect(start.toISOString()).toBe(at('2026-12-17T10:00:00+07:00').toISOString());
		expect(interval.offset(start).getTime() - start.getTime()).toBe(hour);
	});

	it('memakai jarak harian untuk data per hari, walau urutannya acak', () => {
		const interval = barTimeInterval([
			at('2026-11-03T00:00:00+07:00'),
			at('2026-11-01T00:00:00+07:00'),
			at('2026-11-02T00:00:00+07:00')
		]);
		const start = at('2026-11-01T00:00:00+07:00');

		// Per hari berlabel awal hari WIB: batangnya ke kanan.
		expect(interval.floor(start).getTime()).toBe(start.getTime());
		expect(interval.offset(start).getTime() - start.getTime()).toBe(24 * hour);
	});

	it('jatuh ke satu jam bila hanya ada satu titik', () => {
		const start = at('2026-11-06T10:00:00+07:00');

		expect(barTimeInterval([start]).offset(start).getTime() - start.getTime()).toBe(hour);
	});
});

describe('barTimeDomain', () => {
	const at = (iso: string) => new Date(iso);

	it('memuat batang per jam pertama yang mengarah ke kiri tanpa jam kosong di kanan', () => {
		const times = [
			at('2026-12-17T08:00:00+07:00'),
			at('2026-12-17T09:00:00+07:00'),
			at('2026-12-17T10:00:00+07:00')
		];
		const domain = barTimeDomain(times, barTimeInterval(times));

		expect(domain?.map((date) => date.toISOString())).toEqual([
			at('2026-12-17T07:00:00+07:00').toISOString(),
			at('2026-12-17T10:00:00+07:00').toISOString()
		]);
	});

	it('memanjang ke kanan untuk batang per hari', () => {
		const times = [at('2026-12-15T00:00:00+07:00'), at('2026-12-16T00:00:00+07:00')];
		const domain = barTimeDomain(times, barTimeInterval(times));

		expect(domain?.map((date) => date.toISOString())).toEqual([
			at('2026-12-15T00:00:00+07:00').toISOString(),
			at('2026-12-17T00:00:00+07:00').toISOString()
		]);
	});
});
