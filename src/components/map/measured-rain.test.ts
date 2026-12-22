import { describe, expect, it } from 'vitest';
import type { MeasuredRain } from '$features/monitoring';
import { describeMeasuredRain, rainLevel } from './measured-rain';

const base: MeasuredRain = {
	pltaId: 'plta',
	status: 'dry',
	stationCount: 1,
	peak: null,
	latestTime: '2026-09-25T03:00:00Z'
};

describe('describeMeasuredRain', () => {
	it('menyebut total per jam, kategori BMKG, jam WIB, dan stasiun bila penakarnya beberapa', () => {
		const description = describeMeasuredRain({
			...base,
			status: 'raining',
			stationCount: 4,
			peak: {
				station: 'ARR_ST02',
				total: 0.2,
				start: '2026-09-25T03:00:00Z',
				inProgress: false
			}
		});

		expect(description.tone).toBe('rain');
		expect(description.text).toBe('0,2 mm/jam · Sangat ringan · 10:00–11:00 · ARR_ST02');
	});

	it('tidak mengulang nama stasiun bila penakarnya hanya satu', () => {
		const description = describeMeasuredRain({
			...base,
			status: 'raining',
			peak: { station: 'SIDOREJO', total: 12, start: '2026-09-25T03:00:00Z', inProgress: false }
		});

		expect(description.text).toBe('12,0 mm/jam · Lebat · 10:00–11:00');
	});

	it('menulis jam berjalan sampai "sekarang"', () => {
		const description = describeMeasuredRain({
			...base,
			status: 'raining',
			peak: { station: 'SIDOREJO', total: 6, start: '2026-09-25T04:00:00Z', inProgress: true }
		});

		expect(description.text).toBe('6,0 mm/jam · Sedang · 11:00–sekarang');
		expect(description.spoken).toBe('Hujan terukur 6,0 mm/jam, sedang, sejak pukul 11:00');
	});

	it('menulis tidak hujan beserta jam pembacaan terakhir', () => {
		expect(describeMeasuredRain(base).text).toBe('Tidak hujan · 10:00');
	});

	it('tidak pernah menyebut penakar yang diam sebagai tidak hujan', () => {
		const description = describeMeasuredRain({ ...base, status: 'stale' });

		expect(description.tone).toBe('stale');
		expect(description.text).toBe('Tidak diperbarui sejak 25 Sep 10:00');
		expect(description.text).not.toMatch(/tidak hujan/i);
	});
});

describe('rainLevel', () => {
	it.each([
		[0.2, 'light'],
		[4.9, 'light'],
		[5, 'moderate'],
		[9.9, 'moderate'],
		[10, 'heavy'],
		[60.6, 'heavy']
	])('%s mm/jam = %s', (total, level) => {
		expect(rainLevel(total)).toBe(level);
	});
});
