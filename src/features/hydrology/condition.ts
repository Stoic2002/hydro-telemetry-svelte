/**
 * Lima kelas kondisi hidrologi `GET /hydrology/monthly/kondisi`, urut dari
 * terkering ke terbasah. Server menerimanya tanpa memedulikan huruf besar,
 * jadi "NORMAL KERING" dan "normal kering" sama.
 */
export type HydrologyConditionTone =
	'kering' | 'normal-kering' | 'normal' | 'normal-basah' | 'basah';

const TONES: Record<string, HydrologyConditionTone> = {
	kering: 'kering',
	'normal kering': 'normal-kering',
	normal: 'normal',
	'normal basah': 'normal-basah',
	basah: 'basah'
};

/**
 * Nada warna kondisi hidrologi untuk bingkainya (review klien 13 Nov 2026).
 * Isian bebas lama di luar kelima kelas = `null`, dan tetap tampil polos.
 */
export function hydrologyConditionTone(
	value: string | null | undefined
): HydrologyConditionTone | null {
	if (!value) return null;
	return TONES[value.trim().replace(/\s+/g, ' ').toLowerCase()] ?? null;
}
