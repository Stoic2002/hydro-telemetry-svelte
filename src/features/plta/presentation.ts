import type { Plant } from './model';

/**
 * Awalan jenis pembangkit di depan nama unit. Klien meminta nomenklatur seragam
 * tanpa PLTA/PLTM — nama unitnya saja (review 13 Nov 2026); data server masih
 * bercampur ("PLTM Siteki", "PB Soedirman"). Laporan Excel dibuat server, jadi
 * di sana nama baru seragam bila datanya diganti lewat Katalog Data › Ubah.
 */
const PLANT_TYPE_PREFIX = /^(?:PLTA|PLTM|PLTMH|PB)\.?\s+/i;

export function getPlantDisplayName(plant: Pick<Plant, 'code' | 'name'>): string {
	const name = plant.name.trim().replace(PLANT_TYPE_PREFIX, '');
	return name || plant.code.trim() || 'Tanpa nama';
}

export function plantMatchesIdentity(
	plant: Pick<Plant, 'code' | 'name'>,
	identity: string
): boolean {
	const normalizedIdentity = identity.toLowerCase().replace(/[^a-z0-9]/g, '');
	const normalizedCode = plant.code.toLowerCase().replace(/[^a-z0-9]/g, '');
	const normalizedName = plant.name.toLowerCase().replace(/[^a-z0-9]/g, '');

	return normalizedCode.includes(normalizedIdentity) || normalizedName.includes(normalizedIdentity);
}
