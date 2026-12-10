import type {
	DmnUnitRow,
	InflowFormula,
	InflowProjectionSource,
	PlantConstantChanges,
	SwcUnitRow
} from './model';
import type { FormErrors, ParsedForm } from './plant-form';

/**
 * Form konstanta PLTA (`PATCH /plta/{id}/constants`, Swagger 10 Des 2026).
 *
 * Aturannya mengikuti server: hanya kunci yang dikirim yang berubah, `null`
 * menghapus kuncinya, dan kunci di luar `KonstantaUbah` ditolak. Karena itu
 * form hanya mengirim kunci yang **diubah** — dan hanya kunci itu yang
 * divalidasi, sama dengan `parsePlantEdit`: konstanta lama yang tak lolos aturan
 * tidak boleh mengunci tombol Simpan saat admin mengubah kunci lain.
 */

export type ConstantNumberKey =
	| 'tma_limpas'
	| 'tma_mol'
	| 'tma_tailrace'
	| 'tma_hilir_maks'
	| 'swc'
	| 'unit_capacity_mw'
	| 'n_units';

export type ConstantUnitListKey = 'swc_units' | 'dmn_units';

export interface ConstantNumberField {
	key: ConstantNumberKey;
	label: string;
	unit?: string;
	hint?: string;
	/** `> 0` (server: `exclusiveMinimum: 0`). */
	positive?: boolean;
	/** Bilangan bulat 1–99. */
	integer?: boolean;
}

/** Urutan = urutan tampil di sheet; dikelompokkan oleh `CONSTANT_GROUPS`. */
export const CONSTANT_NUMBER_FIELDS: Record<ConstantNumberKey, ConstantNumberField> = {
	tma_limpas: { key: 'tma_limpas', label: 'TMA batas limpas', unit: 'mdpl' },
	tma_mol: { key: 'tma_mol', label: 'TMA MOL (minimum operasi)', unit: 'mdpl' },
	tma_tailrace: {
		key: 'tma_tailrace',
		label: 'TMA tailrace nominal',
		unit: 'mdpl',
		hint: 'Cadangan bila PLTA tidak punya sensor tailrace.'
	},
	tma_hilir_maks: { key: 'tma_hilir_maks', label: 'Batas maksimal TMA hilir', unit: 'mdpl' },
	swc: {
		key: 'swc',
		label: 'SWC acuan PLTA',
		unit: 'm³/kWh',
		hint: 'Dipakai unit yang tidak tercantum di SWC per unit.',
		positive: true
	},
	n_units: {
		key: 'n_units',
		label: 'Jumlah unit',
		hint: 'Dipakai bila DMN per unit kosong.',
		integer: true
	},
	unit_capacity_mw: {
		key: 'unit_capacity_mw',
		label: 'Kapasitas per unit',
		unit: 'MW',
		hint: 'Seragam untuk semua unit; dipakai bila DMN per unit kosong.',
		positive: true
	}
};

export const CONSTANT_GROUPS: { title: string; keys: ConstantNumberKey[] }[] = [
	{ title: 'Batas TMA', keys: ['tma_limpas', 'tma_mol', 'tma_tailrace', 'tma_hilir_maks'] },
	{ title: 'Unit pembangkit', keys: ['swc', 'n_units', 'unit_capacity_mw'] }
];

export const UNIT_LIST_FIELDS: Record<
	ConstantUnitListKey,
	{ key: ConstantUnitListKey; label: string; valueLabel: string; unit: string; hint: string }
> = {
	swc_units: {
		key: 'swc_units',
		label: 'SWC per unit',
		valueLabel: 'SWC',
		unit: 'm³/kWh',
		hint: 'Unit yang tidak tercantum memakai SWC acuan PLTA.'
	},
	dmn_units: {
		key: 'dmn_units',
		label: 'DMN per unit',
		valueLabel: 'DMN',
		unit: 'MW',
		hint: 'Bila diisi, menggantikan jumlah unit × kapasitas per unit.'
	}
};

export const INFLOW_FORMULA_OPTIONS: { value: InflowFormula | ''; label: string }[] = [
	{ value: '', label: 'Bawaan (neraca air penuh)' },
	{ value: 'water_balance_full', label: 'Neraca air penuh (6 jam)' },
	{ value: 'delta_only', label: 'Hanya perubahan volume (ΔV ÷ 3.600)' }
];

export const INFLOW_PROJECTION_OPTIONS: { value: InflowProjectionSource | ''; label: string }[] = [
	{ value: '', label: 'Bawaan (inflow hasil hitungan)' },
	{ value: 'water_balance', label: 'Inflow hasil hitungan' },
	{ value: 'measured', label: 'Sensor inflow' },
	{ value: 'debit_sungai_hulu', label: 'Debit sungai hulu' }
];

/** Satu baris tabel per unit. `key` hanya untuk `{#each}`, tidak dikirim. */
export interface ConstantUnitRowValues {
	key: number;
	unit: number | null | undefined;
	value: number | null | undefined;
}

export type PlantConstantsFormValues = Record<ConstantNumberKey, number | null | undefined> & {
	inflow_formula: InflowFormula | '';
	inflow_projection_source: InflowProjectionSource | '';
	swc_units: ConstantUnitRowValues[];
	dmn_units: ConstantUnitRowValues[];
};

export type PlantConstantsFormField = Exclude<keyof PlantConstantsFormValues, never>;

const NUMBER_KEYS = Object.keys(CONSTANT_NUMBER_FIELDS) as ConstantNumberKey[];
const UNIT_MAX = 99;

let rowKey = 0;
export function newUnitRow(unit: number | null = null): ConstantUnitRowValues {
	rowKey += 1;
	return { key: rowKey, unit, value: null };
}

function finiteNumber(value: unknown): number | null {
	return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function choice<T extends string>(value: unknown, options: { value: T | '' }[]): T | '' {
	return options.some((option) => option.value === value && value !== '') ? (value as T) : '';
}

/** Baris dari server; entri yang bentuknya tak dikenal dilewati, bukan menolak form. */
function unitRowsFrom(raw: unknown, valueKey: 'swc' | 'dmn_mw'): ConstantUnitRowValues[] {
	if (!Array.isArray(raw)) return [];
	return raw.flatMap((item) => {
		if (typeof item !== 'object' || item === null) return [];
		const unit = finiteNumber(Reflect.get(item, 'unit'));
		const value = finiteNumber(Reflect.get(item, valueKey));
		if (unit === null && value === null) return [];
		return [{ ...newUnitRow(unit), value }];
	});
}

/** Isian awal dari `Plant.constants` — nilai DASAR, sebelum ditimpa unggahan `const_*`. */
export function constantsFormFromPlant(
	constants: Record<string, unknown>
): PlantConstantsFormValues {
	const numbers = Object.fromEntries(
		NUMBER_KEYS.map((key) => [key, finiteNumber(constants[key])])
	) as Record<ConstantNumberKey, number | null>;

	return {
		...numbers,
		inflow_formula: choice(constants.inflow_formula, INFLOW_FORMULA_OPTIONS),
		inflow_projection_source: choice(constants.inflow_projection_source, INFLOW_PROJECTION_OPTIONS),
		swc_units: unitRowsFrom(constants.swc_units, 'swc'),
		dmn_units: unitRowsFrom(constants.dmn_units, 'dmn_mw')
	};
}

function numberError(field: ConstantNumberField, value: number): string | undefined {
	if (field.integer) {
		if (!Number.isInteger(value) || value < 1 || value > UNIT_MAX) {
			return `Bilangan bulat 1–${UNIT_MAX}.`;
		}
	}
	if (field.positive && value <= 0) return 'Harus lebih dari 0.';
	return undefined;
}

/** Baris yang kedua kolomnya kosong diabaikan — sisa "Tambah unit" yang tak diisi. */
function filledRows(rows: ConstantUnitRowValues[]) {
	return rows
		.map((row) => ({ unit: finiteNumber(row.unit), value: finiteNumber(row.value) }))
		.filter((row) => row.unit !== null || row.value !== null);
}

type ParsedRows =
	{ ok: true; rows: { unit: number; value: number }[] } | { ok: false; error: string };

function parseUnitRows(rows: ConstantUnitRowValues[], valueLabel: string): ParsedRows {
	const filled = filledRows(rows);
	const seen = new Set<number>();

	for (const row of filled) {
		if (row.unit === null) return { ok: false, error: 'Nomor unit wajib diisi di setiap baris.' };
		if (!Number.isInteger(row.unit) || row.unit < 1 || row.unit > UNIT_MAX) {
			return { ok: false, error: `Nomor unit harus bilangan bulat 1–${UNIT_MAX}.` };
		}
		if (seen.has(row.unit)) return { ok: false, error: `Unit ${row.unit} tercantum dua kali.` };
		seen.add(row.unit);
		if (row.value === null)
			return { ok: false, error: `${valueLabel} unit ${row.unit} wajib diisi.` };
		if (row.value <= 0)
			return { ok: false, error: `${valueLabel} unit ${row.unit} harus lebih dari 0.` };
	}

	return {
		ok: true,
		rows: [...(filled as { unit: number; value: number }[])].sort((a, b) => a.unit - b.unit)
	};
}

/** Pembanding daftar: urut nomor unit, baris kosong dibuang. */
function rowsSignature(rows: ConstantUnitRowValues[]): string {
	return JSON.stringify(filledRows(rows).sort((a, b) => (a.unit ?? 0) - (b.unit ?? 0)));
}

/**
 * Isian → kunci yang berubah, atau galat per bidang. Bidang yang dikosongkan
 * padahal semula terisi dikirim `null` (kuncinya dihapus server); daftar unit
 * yang dikosongkan seluruhnya juga `null`.
 */
export function parsePlantConstantsForm(
	values: PlantConstantsFormValues,
	initial: PlantConstantsFormValues
): ParsedForm<PlantConstantChanges, PlantConstantsFormField> {
	const errors: FormErrors<PlantConstantsFormField> = {};
	const changes: PlantConstantChanges = {};

	for (const key of NUMBER_KEYS) {
		const next = finiteNumber(values[key]);
		if (next === finiteNumber(initial[key])) continue;
		if (next === null) {
			changes[key] = null;
			continue;
		}
		const error = numberError(CONSTANT_NUMBER_FIELDS[key], next);
		if (error) errors[key] = error;
		else changes[key] = next;
	}

	if (values.inflow_formula !== initial.inflow_formula) {
		changes.inflow_formula = values.inflow_formula || null;
	}
	if (values.inflow_projection_source !== initial.inflow_projection_source) {
		changes.inflow_projection_source = values.inflow_projection_source || null;
	}

	if (rowsSignature(values.swc_units) !== rowsSignature(initial.swc_units)) {
		const parsed = parseUnitRows(values.swc_units, UNIT_LIST_FIELDS.swc_units.valueLabel);
		if (!parsed.ok) errors.swc_units = parsed.error;
		else
			changes.swc_units = parsed.rows.length
				? parsed.rows.map((row): SwcUnitRow => ({ unit: row.unit, swc: row.value }))
				: null;
	}
	if (rowsSignature(values.dmn_units) !== rowsSignature(initial.dmn_units)) {
		const parsed = parseUnitRows(values.dmn_units, UNIT_LIST_FIELDS.dmn_units.valueLabel);
		if (!parsed.ok) errors.dmn_units = parsed.error;
		else
			changes.dmn_units = parsed.rows.length
				? parsed.rows.map((row): DmnUnitRow => ({ unit: row.unit, dmn_mw: row.value }))
				: null;
	}

	return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, input: changes };
}

/** Untuk tombol Simpan: mati selama tidak ada yang berubah. */
export function hasConstantChanges(changes: PlantConstantChanges): boolean {
	return Object.keys(changes).length > 0;
}

const CHOICE_LABELS: Record<string, string> = Object.fromEntries(
	[...INFLOW_FORMULA_OPTIONS, ...INFLOW_PROJECTION_OPTIONS]
		.filter((option) => option.value !== '')
		.map((option) => [option.value, option.label])
);

const KEY_LABELS: Record<string, string> = {
	...Object.fromEntries(NUMBER_KEYS.map((key) => [key, CONSTANT_NUMBER_FIELDS[key].label])),
	swc_units: UNIT_LIST_FIELDS.swc_units.label,
	dmn_units: UNIT_LIST_FIELDS.dmn_units.label,
	inflow_formula: 'Cara hitung inflow',
	inflow_projection_source: 'Inflow untuk estimasi limpas'
};

/** Nama layar sebuah kunci konstanta; `undefined` bila kunci tidak dikenal FE. */
export function constantLabel(key: string): string | undefined {
	return KEY_LABELS[key];
}

/** Nilai konstanta untuk dibaca operator (riwayat perubahan). */
export function formatConstantValue(key: string, value: unknown): string {
	if (value === null || value === undefined) return 'kosong';
	if (Array.isArray(value)) {
		const valueKey = key === 'dmn_units' ? 'dmn_mw' : 'swc';
		const parts = value.flatMap((item) => {
			if (typeof item !== 'object' || item === null) return [];
			const unit = Reflect.get(item, 'unit');
			const amount = Reflect.get(item, valueKey);
			return typeof amount === 'number'
				? [`U${unit} ${amount.toLocaleString('id-ID', { maximumFractionDigits: 4 })}`]
				: [];
		});
		return parts.length ? parts.join(' · ') : 'kosong';
	}
	if (typeof value === 'number') {
		const field = CONSTANT_NUMBER_FIELDS[key as ConstantNumberKey];
		const text = value.toLocaleString('id-ID', { maximumFractionDigits: 4 });
		return field?.unit ? `${text} ${field.unit}` : text;
	}
	if (typeof value === 'string') return CHOICE_LABELS[value] ?? value;
	return JSON.stringify(value);
}

export interface ConstantChangeLine {
	key: string;
	label: string;
	before: string;
	after: string;
}

/**
 * Rincian satu entri audit `jenis=konstanta`: `rincian.sebelum`/`sesudah`
 * hanya memuat kunci yang berubah. Kunci yang tak dikenal FE tetap ditampilkan
 * dengan nama aslinya.
 */
export function constantChangeLines(details: Record<string, unknown> | null): ConstantChangeLine[] {
	const before = details?.sebelum;
	const after = details?.sesudah;
	if (typeof after !== 'object' || after === null) return [];
	const previous = typeof before === 'object' && before !== null ? before : {};

	return Object.keys(after).map((key) => ({
		key,
		label: constantLabel(key) ?? key,
		before: formatConstantValue(key, Reflect.get(previous, key)),
		after: formatConstantValue(key, Reflect.get(after, key))
	}));
}

/**
 * Konstanta angka yang nilai BERLAKU-nya berbeda dari nilai dasar: ditimpa
 * isian `const_*` lewat Input data di Hidrologi Harian. Nilai berlaku dibaca
 * dari `plta.constants` di `GET /dashboard/plta/{id}/daily` (Swagger
 * `PLTARead.constants`). Hanya kunci angka — kunci teks dan daftar unit tidak
 * bisa ditimpa unggahan.
 */
export function overriddenConstants(
	base: Record<string, unknown> | null | undefined,
	effective: Record<string, unknown> | null | undefined
): Partial<Record<ConstantNumberKey, number>> {
	if (!effective) return {};
	const result: Partial<Record<ConstantNumberKey, number>> = {};
	for (const key of NUMBER_KEYS) {
		const value = effective[key];
		if (typeof value !== 'number' || !Number.isFinite(value)) continue;
		if (base?.[key] === value) continue;
		result[key] = value;
	}
	return result;
}
