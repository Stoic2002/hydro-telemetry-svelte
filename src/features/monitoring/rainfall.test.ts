import { describe, expect, it } from 'vitest';
import {
	rainGauges,
	rainHourFromPoint,
	rainIntensity,
	summarizeMeasuredRain,
	type RainStationWindow
} from './rainfall';

// 11.30 WIB: jam berjalan 11.00 WIB (04:00Z), jam lengkap sebelumnya 10.00 WIB.
const NOW = Date.parse('2026-09-25T04:30:00Z');
const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();
/** Awal jam ke-`n` sebelum jam berjalan; 0 = jam berjalan. */
const hourStart = (n: number) =>
	new Date(Date.parse('2026-09-25T04:00:00Z') - n * 3_600_000).toISOString();

function station(
	name: string,
	latestMinutesAgo: number | null,
	hours: [number, number][] = []
): RainStationWindow {
	return {
		station: name,
		latestTime: latestMinutesAgo === null ? null : minutesAgo(latestMinutesAgo),
		hours: hours.map(([n, total]) => ({ start: hourStart(n), total }))
	};
}

describe('summarizeMeasuredRain', () => {
	it('menyebut tidak hujan bila penakar mengirim 0', () => {
		const rain = summarizeMeasuredRain(
			'plta',
			[
				station('A', 10, [
					[0, 0],
					[1, 0]
				])
			],
			NOW
		);

		expect(rain.status).toBe('dry');
		expect(rain.peak).toBeNull();
	});

	it('mengambil total per jam tertinggi di antara stasiun', () => {
		const rain = summarizeMeasuredRain(
			'plta',
			[station('ARR_ST01', 10, [[1, 1.2]]), station('ARR_ST02', 10, [[1, 3.4]])],
			NOW
		);

		expect(rain.status).toBe('raining');
		expect(rain.peak).toEqual({
			station: 'ARR_ST02',
			start: hourStart(1),
			total: 3.4,
			inProgress: false
		});
	});

	it('menimbang jam berjalan dan menandainya sementara', () => {
		const rain = summarizeMeasuredRain(
			'plta',
			[
				station('A', 5, [
					[1, 0.4],
					[0, 2.1]
				])
			],
			NOW
		);

		expect(rain.peak).toMatchObject({ start: hourStart(0), total: 2.1, inProgress: true });
	});

	it('memilih jam lengkap bila totalnya lebih besar dari jam berjalan', () => {
		const rain = summarizeMeasuredRain(
			'plta',
			[
				station('A', 5, [
					[1, 6],
					[0, 0.5]
				])
			],
			NOW
		);

		expect(rain.peak).toMatchObject({ start: hourStart(1), total: 6, inProgress: false });
	});

	it('mengabaikan hujan yang lebih lama dari dua jam terakhir', () => {
		// Jam ke-2 membuktikan penakar hidup, tetapi hujannya sudah lewat.
		const rain = summarizeMeasuredRain(
			'plta',
			[
				station('A', null, [
					[2, 4],
					[1, 0],
					[0, 0]
				])
			],
			NOW
		);

		expect(rain.status).toBe('dry');
	});

	it('membedakan penakar yang diam dari cuaca kering', () => {
		const rain = summarizeMeasuredRain('plta', [station('A', 4 * 60)], NOW);

		expect(rain.status).toBe('stale');
		expect(rain.latestTime).toBe(minutesAgo(4 * 60));
	});

	it('mengabaikan stasiun yang diam bila stasiun lain masih mengirim', () => {
		const rain = summarizeMeasuredRain(
			'plta',
			[station('A', 5 * 60), station('B', 10, [[0, 0]])],
			NOW
		);

		expect(rain.status).toBe('dry');
		expect(rain.stationCount).toBe(2);
		expect(rain.latestTime).toBe(minutesAgo(10));
	});

	it('menganggap jam berdata di /trends sebagai bukti penakar mengirim', () => {
		const rain = summarizeMeasuredRain('plta', [station('ARR_GI', 2 * 24 * 60, [[1, 0]])], NOW);

		expect(rain.status).toBe('dry');
		expect(rain.latestTime).toBe(hourStart(1));
	});

	it('menganggap penakar tanpa waktu pembacaan sebagai diam', () => {
		expect(summarizeMeasuredRain('plta', [station('A', null)], NOW).status).toBe('stale');
	});
});

describe('rainHourFromPoint (titik 1h berlabel akhir jam, 17 Des 2026)', () => {
	it('titik di pergantian jam menutup jam sebelumnya', () => {
		expect(rainHourFromPoint('2026-12-16T13:00:00+07:00', 5)).toEqual({
			start: '2026-12-16T05:00:00.000Z',
			total: 5
		});
	});

	it('titik pada waktu permintaan adalah jam berjalan', () => {
		expect(rainHourFromPoint('2026-12-17T10:42:15+07:00', 1.2).start).toBe(
			'2026-12-17T03:00:00.000Z'
		);
	});

	it('menandai jam berjalan dari titik waktu permintaan, bukan titik jam terakhir', () => {
		// 11.30 WIB: titik 11:00 = hujan 10:00–11:00 (lengkap), titik 11:30 = jam berjalan.
		const rain = summarizeMeasuredRain(
			'plta-1',
			[
				{
					station: 'ARR_GI',
					latestTime: minutesAgo(5),
					hours: [
						rainHourFromPoint('2026-09-25T04:00:00Z', 6),
						rainHourFromPoint('2026-09-25T04:30:00Z', 2)
					]
				}
			],
			NOW
		);
		expect(rain.peak).toMatchObject({ start: hourStart(1), total: 6, inProgress: false });
	});
});

describe('rainIntensity (BMKG, mm/jam)', () => {
	it.each([
		[0.2, 'Sangat ringan'],
		[1, 'Ringan'],
		[4.9, 'Ringan'],
		[5, 'Sedang'],
		[10, 'Lebat'],
		[20, 'Lebat'],
		[20.1, 'Sangat lebat']
	] as const)('%s mm/jam → %s', (value, expected) => {
		expect(rainIntensity(value)).toBe(expected);
	});
});

describe('rainGauges', () => {
	it('hanya mengambil parameter rainfall, termasuk stasiun tanpa nama', () => {
		const gauges = rainGauges([
			{ parameter: 'rainfall', station: '', time: '2026-09-25T04:00:00Z', value: 0, quality: null },
			{
				parameter: 'rainfall_forecast_bmkg',
				station: '',
				time: '2026-09-25T04:00:00Z',
				value: 5,
				quality: null
			},
			{ parameter: 'water_level', station: 'waduk', time: null, value: 230, quality: null }
		]);

		expect(gauges).toEqual([{ station: '', time: '2026-09-25T04:00:00Z' }]);
	});
});
