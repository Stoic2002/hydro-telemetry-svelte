import { describe, expect, it } from 'vitest';
import {
	overriddenConstants,
	constantsFormFromPlant,
	hasConstantChanges,
	newUnitRow,
	parsePlantConstantsForm,
	type PlantConstantsFormValues
} from './constants-form';

/** Konstanta Ketenger di staging 10 Des 2026: satu-satunya PLTA dengan SWC & DMN per unit. */
const KETENGER = {
	tma_limpas: 131,
	tma_mol: 128.3,
	swc: 1.75,
	unit_capacity_mw: 3.5,
	n_units: 4,
	inflow_formula: 'delta_only',
	dmn_units: [
		{ unit: 1, dmn_mw: 3.5 },
		{ unit: 2, dmn_mw: 2.5 }
	],
	swc_units: [
		{ unit: 2, swc: 1.65 },
		{ unit: 1, swc: 1.85 }
	]
};

function edit(
	patch: Partial<PlantConstantsFormValues>,
	constants: Record<string, unknown> = KETENGER
) {
	const initial = constantsFormFromPlant(constants);
	return parsePlantConstantsForm({ ...initial, ...patch }, initial);
}

describe('isian awal dari konstanta server', () => {
	it('membaca angka, pilihan, dan daftar per unit', () => {
		const form = constantsFormFromPlant(KETENGER);
		expect(form.tma_limpas).toBe(131);
		expect(form.tma_tailrace).toBeNull();
		// `inflow_formula` usang sejak 14 Des 2026: tidak lagi menjadi isian form.
		expect(form).not.toHaveProperty('inflow_formula');
		expect(form.inflow_projection_source).toBe('');
		expect(form.swc_units.map((row) => [row.unit, row.value])).toEqual([
			[2, 1.65],
			[1, 1.85]
		]);
	});

	it('nilai yang bentuknya asing dibaca kosong, bukan menolak form', () => {
		const form = constantsFormFromPlant({ swc: '4', inflow_formula: 'lain', swc_units: 'x' });
		expect(form.swc).toBeNull();
		expect(form.swc_units).toEqual([]);
	});
});

describe('kunci yang dikirim', () => {
	it('tanpa perubahan = tidak ada yang dikirim', () => {
		const result = edit({});
		expect(result).toEqual({ ok: true, input: {} });
		expect(result.ok && hasConstantChanges(result.input)).toBe(false);
	});

	it('hanya kunci yang diubah; dikosongkan = null (dihapus server)', () => {
		expect(edit({ swc: 1.8, tma_mol: null })).toEqual({
			ok: true,
			input: { swc: 1.8, tma_mol: null }
		});
	});

	it('pilihan kembali ke bawaan = null', () => {
		expect(edit({ inflow_projection_source: 'debit_sungai_hulu' })).toEqual({
			ok: true,
			input: { inflow_projection_source: 'debit_sungai_hulu' }
		});
		expect(
			edit({ inflow_projection_source: '' }, { ...KETENGER, inflow_projection_source: 'measured' })
		).toEqual({ ok: true, input: { inflow_projection_source: null } });
	});

	it('daftar per unit dikirim UTUH dan terurut nomor unit', () => {
		const initial = constantsFormFromPlant(KETENGER);
		const swc_units = [...initial.swc_units, { ...newUnitRow(3), value: 45.09 }];
		expect(parsePlantConstantsForm({ ...initial, swc_units }, initial)).toEqual({
			ok: true,
			input: {
				swc_units: [
					{ unit: 1, swc: 1.85 },
					{ unit: 2, swc: 1.65 },
					{ unit: 3, swc: 45.09 }
				]
			}
		});
	});

	it('urutan baris berbeda atau baris kosong tambahan bukan perubahan', () => {
		const initial = constantsFormFromPlant(KETENGER);
		const swc_units = [...initial.swc_units].reverse().concat(newUnitRow());
		expect(parsePlantConstantsForm({ ...initial, swc_units }, initial)).toEqual({
			ok: true,
			input: {}
		});
	});

	it('daftar yang dikosongkan seluruhnya = null', () => {
		expect(edit({ dmn_units: [] })).toEqual({ ok: true, input: { dmn_units: null } });
	});
});

describe('validasi mengikuti server', () => {
	it('SWC dan kapasitas harus > 0, jumlah unit bulat 1–99', () => {
		const result = edit({ swc: 0, unit_capacity_mw: -1, n_units: 2.5 });
		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.errors.swc).toBe('Harus lebih dari 0.');
			expect(result.errors.unit_capacity_mw).toBe('Harus lebih dari 0.');
			expect(result.errors.n_units).toBe('Bilangan bulat 1–99.');
		}
	});

	it('nomor unit ganda dan nilai kosong ditolak', () => {
		const initial = constantsFormFromPlant(KETENGER);
		const twin = edit({ dmn_units: [...initial.dmn_units, { ...newUnitRow(2), value: 1 }] });
		expect(!twin.ok && twin.errors.dmn_units).toBe('Unit 2 tercantum dua kali.');

		const empty = edit({ dmn_units: [...initial.dmn_units, newUnitRow(3)] });
		expect(!empty.ok && empty.errors.dmn_units).toBe('DMN unit 3 wajib diisi.');
	});

	it('hanya kunci yang diubah yang divalidasi', () => {
		// Data lama yang tak lolos aturan (SWC 0) tidak mengunci perubahan kunci lain.
		expect(edit({ tma_limpas: 132 }, { ...KETENGER, swc: 0 })).toEqual({
			ok: true,
			input: { tma_limpas: 132 }
		});
	});
});

describe('nilai berlaku (ditimpa Input data)', () => {
	it('hanya kunci angka yang berbeda dari nilai dasar', () => {
		expect(
			overriddenConstants(
				{ tma_limpas: 231.1, swc: 4.3, inflow_formula: 'water_balance' },
				{ tma_limpas: 231.5, swc: 4.3, tma_mol: 205, inflow_formula: 'lain', dmn_units: [] }
			)
		).toStrictEqual({ tma_limpas: 231.5, tma_mol: 205 });
	});

	it('tanpa data panel harian = tidak ada yang ditandai', () => {
		expect(overriddenConstants({ swc: 4.3 }, null)).toStrictEqual({});
	});
});
