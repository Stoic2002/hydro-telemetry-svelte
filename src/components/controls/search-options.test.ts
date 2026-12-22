import { describe, expect, it } from 'vitest';
import { searchOptions } from './search-options';

const options = [
	{ value: 'target_tma', label: 'Target TMA' },
	{ value: 'turbidity_hulu', label: 'Kekeruhan Air Hulu' },
	{ value: 'turbidity_hilir', label: 'Metrik A', detail: 'Kekeruhan Air Hilir, SWC Unit 1' }
];
const found = (query: string) => searchOptions(options, query).map((option) => option.value);

describe('searchOptions', () => {
	it('menemukan grup lewat nama metrik di dalamnya', () => {
		expect(found('kekeruhan')).toEqual(['turbidity_hulu', 'turbidity_hilir']);
		expect(found('metrik a')).toEqual(['turbidity_hilir']);
	});

	it('mengabaikan urutan kata, huruf besar, dan spasi berlebih', () => {
		expect(found('  HILIR  keruh ')).toEqual(['turbidity_hilir']);
	});

	it('kosong = semua pilihan, tak cocok = kosong', () => {
		expect(found(' ')).toHaveLength(3);
		expect(found('zzz')).toEqual([]);
	});
});
