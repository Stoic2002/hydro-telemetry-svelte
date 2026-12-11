import type { Plant } from './model';

/**
 * Awalan jenis pembangkit di depan nama unit. Klien meminta nomenklatur seragam
 * tanpa PLTA/PLTM — nama unitnya saja (review 13 Nov 2026). Backend sudah
 * mengganti ke-18 nama tersimpan (prod 6 Des 2026), jadi pemangkasan ini kini
 * hanya berlaku untuk nama yang ditulis admin dengan awalan.
 *
 * "PB" **tidak** dipangkas: "PB Soedirman" adalah nama yang ditulis client di
 * daftarnya (16 Nov 2026), dan begitu pula di laporan Excel server (catatan
 * backend 9 Des 2026). Dulu layar menulis "Soedirman" sementara Excel menulis
 * "PB Soedirman".
 */
const PLANT_TYPE_PREFIX = /^(?:PLTA|PLTM|PLTMH)\.?\s+/i;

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
