import { describe, expect, it } from 'vitest';
import { hydrologyConditionTone } from './condition';

describe('hydrologyConditionTone', () => {
	it('mengenali kelima kelas tanpa memedulikan huruf dan spasi', () => {
		expect(hydrologyConditionTone('Kering')).toBe('kering');
		expect(hydrologyConditionTone('NORMAL KERING')).toBe('normal-kering');
		expect(hydrologyConditionTone(' normal ')).toBe('normal');
		expect(hydrologyConditionTone('Normal  Basah')).toBe('normal-basah');
		expect(hydrologyConditionTone('basah')).toBe('basah');
	});

	it('mengembalikan null untuk isian kosong atau di luar kelas', () => {
		expect(hydrologyConditionTone(null)).toBeNull();
		expect(hydrologyConditionTone('')).toBeNull();
		expect(hydrologyConditionTone('Agak basah')).toBeNull();
	});
});
