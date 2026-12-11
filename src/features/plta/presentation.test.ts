import { describe, expect, it } from 'vitest';
import { getPlantDisplayName } from './presentation';

/**
 * Review klien 13 Nov 2026: nomenklatur seragam, nama unitnya saja. "PB"
 * bagian dari nama (daftar client 16 Nov 2026), jadi tidak dipangkas.
 */
describe('getPlantDisplayName', () => {
	it.each([
		['PLTA Garung', 'Garung'],
		['PLTM Siteki', 'Siteki'],
		['PLTMH Plumbungan', 'Plumbungan'],
		['PB Soedirman', 'PB Soedirman'],
		['PLTA PB Soedirman (Mrica)', 'PB Soedirman (Mrica)'],
		['pltm  Sita Tapen', 'Sita Tapen'],
		['Wadaslintang', 'Wadaslintang']
	])('%s → %s', (name, expected) => {
		expect(getPlantDisplayName({ code: 'X', name })).toBe(expected);
	});

	it('tidak memangkas kata yang kebetulan diawali huruf yang sama', () => {
		expect(getPlantDisplayName({ code: 'X', name: 'Pbrangan' })).toBe('Pbrangan');
		expect(getPlantDisplayName({ code: 'X', name: 'Plumbon' })).toBe('Plumbon');
	});

	it('jatuh ke kode bila nama kosong', () => {
		expect(getPlantDisplayName({ code: 'PBS', name: '  ' })).toBe('PBS');
	});
});
