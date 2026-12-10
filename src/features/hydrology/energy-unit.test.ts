import { describe, expect, it } from 'vitest';
import {
	DEFAULT_STATUS_LABELS,
	ENERGY_UNIT,
	resolveEnergyUnit,
	resolveStatusLabels
} from './energy-unit';

describe('resolveStatusLabels', () => {
	it('memakai teks server', () => {
		expect(
			resolveStatusLabels({ tercapai: 'Tercapai', tidak_tercapai: 'Belum memenuhi target' })
		).toEqual({ achieved: 'Tercapai', notAchieved: 'Belum memenuhi target' });
	});

	it('membuang tanda seru di ujung karena ikonnya digambar badge', () => {
		expect(resolveStatusLabels({ tidak_tercapai: 'Tidak tercapai!' }).notAchieved).toBe(
			'Tidak tercapai'
		);
	});

	it('jatuh ke teks FE bila server tidak mengirim atau kosong', () => {
		expect(resolveStatusLabels(undefined)).toEqual(DEFAULT_STATUS_LABELS);
		expect(resolveStatusLabels({ tercapai: '  ' })).toEqual(DEFAULT_STATUS_LABELS);
	});
});

describe('resolveEnergyUnit', () => {
	it('membaca satuan bidang energi dari peta satuan', () => {
		expect(resolveEnergyUnit({ target_produksi_energi_listrik: 'MWh', prosentase_x: '%' })).toBe(
			'MWh'
		);
	});

	it('menerima satuan tunggal blok overview', () => {
		expect(resolveEnergyUnit('GWh')).toBe('GWh');
	});

	it('jatuh ke GWh bila tidak disebut', () => {
		expect(resolveEnergyUnit({})).toBe(ENERGY_UNIT);
		expect(resolveEnergyUnit(undefined)).toBe(ENERGY_UNIT);
	});
});
