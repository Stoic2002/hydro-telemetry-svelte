import { describe, expect, it } from 'vitest';
import type { PlantTag, TagFormula } from './model';
import {
	emptyTagForm,
	parseHttpHeaders,
	parseTagEdit,
	parseTagForm,
	parseTagSourceTest,
	tagFormFromTag,
	tagParameterOptions,
	TAG_PROTOCOL_OPTIONS,
	type TagFormValues
} from './tag-form';

const PLTA_ID = '11111111-1111-4111-8111-111111111111';

function form(patch: Partial<ReturnType<typeof emptyTagForm>> = {}) {
	return { ...emptyTagForm(), parameter: 'plan_outflow_hjv', ...patch };
}

describe('form tag baru', () => {
	it('bawaan: input manual beralamat upload, skala 1, offset 0, aktif', () => {
		expect(parseTagForm(PLTA_ID, form({ station: ' G1 ', unit: 'm3/s' }))).toStrictEqual({
			ok: true,
			input: {
				pltaId: PLTA_ID,
				parameter: 'plan_outflow_hjv',
				station: 'G1',
				label: null,
				protocol: 'upload',
				address: 'upload',
				httpHeaders: null,
				valuePath: null,
				timestampPath: null,
				scale: 1,
				offset: 0,
				unit: 'm3/s',
				minValid: null,
				maxValid: null,
				enabled: true,
				panel: null,
				formula: null
			}
		});
	});

	it('menawarkan protokol formulasi sejak Swagger 9 Nov 2026', () => {
		expect(TAG_PROTOCOL_OPTIONS.map((option) => option.value)).toContain('derived');
	});

	it('mewajibkan parameter', () => {
		const empty = parseTagForm(PLTA_ID, form({ parameter: '' }));

		expect(empty.ok ? null : empty.errors.parameter).toBe('Pilih parameter.');
	});

	it.each([
		['opcua', 'TMA', 'Node ID diawali ns=.'],
		['modbus', 'abc', 'Isi nomor register, atau unit:register.'],
		['sql', 'DELETE FROM x', 'Query harus diawali SELECT.'],
		['sql', 'SELECT 1; SELECT 2', 'Query tidak boleh memuat titik koma.'],
		['rest', 'ftp://x', 'URL diawali http:// atau https://.']
	] as const)('menolak alamat %s yang salah: %s', (protocol, address, message) => {
		const parsed = parseTagForm(PLTA_ID, form({ protocol, address }));

		expect(parsed.ok ? null : parsed.errors.address).toBe(message);
	});

	it.each([
		['opcua', 'ns=2;s=Channel1.TMA'],
		['modbus', '1:40001'],
		['sql', 'select nilai from sensor where id = 3'],
		['rest', 'https://api.example.com/tma']
	] as const)('menerima alamat %s yang sah', (protocol, address) => {
		expect(parseTagForm(PLTA_ID, form({ protocol, address })).ok).toBe(true);
	});

	it('bidang REST hanya ikut untuk protokol REST', () => {
		const rest = parseTagForm(
			PLTA_ID,
			form({
				protocol: 'rest',
				address: 'https://x',
				httpHeaders: 'Authorization: Bearer ${TOKEN}\n',
				valuePath: 'data.tma'
			})
		);
		const opc = parseTagForm(
			PLTA_ID,
			form({ protocol: 'opcua', address: 'ns=2;s=X', valuePath: 'data.tma', httpHeaders: 'A: b' })
		);

		expect(rest.ok && rest.input).toMatchObject({
			httpHeaders: { Authorization: 'Bearer ${TOKEN}' },
			valuePath: 'data.tma'
		});
		expect(opc.ok && opc.input).toMatchObject({ httpHeaders: null, valuePath: null });
	});

	it('menolak skala nol dan batas yang terbalik', () => {
		const parsed = parseTagForm(PLTA_ID, form({ scale: 0, minValid: 10, maxValid: 5 }));

		expect(parsed.ok ? null : Object.keys(parsed.errors).sort()).toEqual(['maxValid', 'scale']);
	});
});

describe('parseHttpHeaders', () => {
	it('satu header per baris dan baris kosong dilewati', () => {
		expect(parseHttpHeaders('A: 1\n\nB:2:3')).toEqual({ A: '1', B: '2:3' });
	});

	it('menolak baris tanpa titik dua', () => {
		expect(parseHttpHeaders('Authorization Bearer x')).toBeNull();
	});
});

describe('pilihan parameter', () => {
	const catalog = [
		{ key: 'plan_outflow_hjv', label: 'Rencana Debit HJV', unit: 'm3/s', group: 'rencana' },
		{ key: 'rumus', label: 'Rumus Kustom', unit: null, group: 'rumus' }
	];

	it('memakai nama resmi dengan kuncinya, tanpa rumus kustom', () => {
		expect(tagParameterOptions(catalog)).toEqual([
			{ value: 'plan_outflow_hjv', label: 'Rencana Debit HJV · plan_outflow_hjv' }
		]);
	});

	it('jatuh ke kunci bila katalog belum tersedia, tetap tanpa rumus', () => {
		const options = tagParameterOptions(undefined);

		expect(options.map((option) => option.value)).toContain('water_level');
		expect(options.map((option) => option.value)).not.toContain('rumus');
		expect(options.find((option) => option.value === 'water_level')?.label).toBe('water_level');
	});
});

describe('formulasi debit unit dari SWC', () => {
	const swc = (patch: Partial<ReturnType<typeof emptyTagForm>> = {}) =>
		form({ protocol: 'derived', derivedKind: 'swc', parameter: '', station: 'T1', ...patch });

	it('mengunci parameter, alamat, skala, dan offset sesuai Swagger', () => {
		const result = parseTagForm(PLTA_ID, swc({ scale: 5, offset: 2, address: 'apa saja' }));

		expect(result.ok && result.input).toMatchObject({
			parameter: 'total_outflow',
			station: 'T1',
			protocol: 'derived',
			address: 'computed:swc',
			scale: 1,
			offset: 0,
			httpHeaders: null,
			formula: null
		});
	});

	it('mewajibkan unit turbin T<n>', () => {
		expect(parseTagForm(PLTA_ID, swc({ station: '' }))).toMatchObject({
			ok: false,
			errors: { station: 'Isi unit turbin, mis. T1.' }
		});
		expect(parseTagForm(PLTA_ID, swc({ station: 'unit 1' }))).toMatchObject({
			ok: false,
			errors: { station: 'Unit turbin ditulis T1, T2, …' }
		});
	});
});

describe('formulasi rumus kustom', () => {
	const FORMULA = {
		expression: 'a * 2',
		variables: {
			a: {
				kind: 'series' as const,
				parameter: 'beban',
				station: '',
				take: 'terbaru' as const,
				fallback: null
			}
		}
	};
	const rumus = (patch: Partial<ReturnType<typeof emptyTagForm>> = {}) =>
		form({
			protocol: 'derived',
			derivedKind: 'rumus',
			parameter: '',
			station: 'efisiensi',
			...patch
		});

	it('parameter rumus, alamat rumus, kode dibesarkan, rumus ikut terkirim', () => {
		const result = parseTagForm(PLTA_ID, rumus(), { formula: FORMULA });

		expect(result.ok && result.input).toMatchObject({
			parameter: 'rumus',
			station: 'EFISIENSI',
			protocol: 'derived',
			address: 'rumus',
			scale: 1,
			offset: 0,
			formula: FORMULA
		});
	});

	it('menahan kode kosong atau tak sesuai pola, dan rumus yang belum lengkap', () => {
		expect(parseTagForm(PLTA_ID, rumus({ station: '' }), { formula: FORMULA })).toMatchObject({
			ok: false,
			errors: { station: 'Isi kode rumus, mis. EFISIENSI_TOTAL.' }
		});
		expect(
			parseTagForm(PLTA_ID, rumus({ station: '1 efisiensi' }), { formula: FORMULA })
		).toMatchObject({
			ok: false,
			errors: { station: 'Huruf besar, angka, dan garis bawah; diawali huruf.' }
		});
		expect(parseTagForm(PLTA_ID, rumus())).toMatchObject({
			ok: false,
			errors: { formula: 'Lengkapi rumus.' }
		});
	});
});

describe('form Ubah parameter (PATCH /tags, Swagger 10 Des 2026)', () => {
	const REST_TAG: PlantTag = {
		id: 'tag-1',
		pltaId: PLTA_ID,
		parameter: 'water_level',
		station: 'AWLR-MERAWU',
		protocol: 'rest',
		address: 'https://contoh.example/api/awlr',
		httpHeaders: { Authorization: 'Bearer ${DATATIRTA_TOKEN}' },
		valuePath: 'data.tma',
		timestampPath: null,
		scale: 1,
		offset: 0,
		unit: 'm',
		enabled: true,
		label: 'Sungai Merawu',
		minValid: null,
		maxValid: null,
		panel: null,
		formula: null
	};

	function edit(tag: PlantTag, patch: Partial<TagFormValues>, options = {}) {
		const initial = tagFormFromTag(tag);
		return parseTagEdit(tag, initial, { ...initial, ...patch }, options);
	}

	it('tanpa perubahan = tidak ada yang dikirim, dan identitas tidak pernah dikirim', () => {
		expect(edit(REST_TAG, {})).toStrictEqual({ ok: true, input: {} });
		expect(edit(REST_TAG, { station: 'LAIN', parameter: 'inflow' })).toStrictEqual({
			ok: true,
			input: {}
		});
	});

	it('hanya bidang yang berubah', () => {
		expect(edit(REST_TAG, { label: 'Merawu', enabled: false, panel: 'hulu' })).toStrictEqual({
			ok: true,
			input: { label: 'Merawu', enabled: false, panel: 'hulu' }
		});
	});

	it('pindah dari REST mengirim bidang REST null', () => {
		expect(
			edit(REST_TAG, {
				protocol: 'sql',
				address: 'SELECT debit FROM kks_sensor_tide WHERE id_sensor_tide = 2'
			})
		).toStrictEqual({
			ok: true,
			input: {
				protocol: 'sql',
				address: 'SELECT debit FROM kks_sensor_tide WHERE id_sensor_tide = 2',
				httpHeaders: null,
				valuePath: null,
				timestampPath: null
			}
		});
	});

	it('galat bidang yang tidak disentuh tidak menahan Simpan', () => {
		const oldTag = { ...REST_TAG, protocol: 'opcua' as const, address: 'PLTA001.inflow' };
		expect(edit(oldTag, { enabled: false })).toStrictEqual({
			ok: true,
			input: { enabled: false }
		});
		const touched = edit(oldTag, { address: 'masih salah' });
		expect(!touched.ok && touched.errors.address).toBe('Node ID diawali ns=.');
	});

	it('rumus dikirim hanya bila berubah, tanpa peduli urutan variabel', () => {
		const formula: TagFormula = {
			expression: 'a + b',
			variables: {
				a: { kind: 'constant', constant: 'swc' },
				b: { kind: 'series', parameter: 'inflow', station: '', take: 'terbaru', fallback: null }
			}
		};
		const rumus: PlantTag = {
			...REST_TAG,
			protocol: 'derived',
			parameter: 'rumus',
			station: 'EFISIENSI',
			address: 'rumus',
			httpHeaders: {},
			valuePath: null,
			formula
		};
		const reordered: TagFormula = {
			expression: 'a + b',
			variables: { b: formula.variables.b, a: formula.variables.a }
		};
		expect(edit(rumus, {}, { formula: reordered })).toStrictEqual({ ok: true, input: {} });

		const next = { ...formula, expression: 'a * b' };
		expect(edit(rumus, {}, { formula: next })).toStrictEqual({
			ok: true,
			input: { formula: next }
		});
	});
});

describe('parameter kustom (Swagger 15 Des 2026)', () => {
	const custom = (patch: Partial<TagFormValues> = {}) =>
		form({ parameter: 'kustom', label: 'Debit Irigasi Kanan', ...patch });

	it('KODE kosong dikirim kosong supaya diturunkan server dari nama', () => {
		const result = parseTagForm(PLTA_ID, custom());
		expect(result.ok && result.input).toMatchObject({
			parameter: 'kustom',
			station: '',
			label: 'Debit Irigasi Kanan'
		});
	});

	it('mewajibkan nama, dan KODE dibesarkan lalu dicek polanya', () => {
		const noName = parseTagForm(PLTA_ID, custom({ label: '  ' }));
		expect(noName.ok ? null : noName.errors.label).toBe('Isi nama parameter baru.');

		const lower = parseTagForm(PLTA_ID, custom({ station: 'debit_kanan' }));
		expect(lower.ok && lower.input.station).toBe('DEBIT_KANAN');

		for (const station of ['1DEBIT', 'DEBIT-KANAN', 'A'.repeat(33)]) {
			const result = parseTagForm(PLTA_ID, custom({ station }));
			expect(result.ok).toBe(false);
		}
	});

	it('nama parameter kustom tidak bisa dikosongkan saat Ubah', () => {
		const tag: PlantTag = {
			id: 'tag-k',
			pltaId: PLTA_ID,
			parameter: 'kustom',
			station: 'DEBIT_IRIGASI_KANAN',
			protocol: 'upload',
			address: 'upload',
			httpHeaders: {},
			valuePath: null,
			timestampPath: null,
			scale: 1,
			offset: 0,
			unit: 'm3/s',
			enabled: true,
			label: 'Debit Irigasi Kanan',
			minValid: null,
			maxValid: null,
			panel: 'dam',
			formula: null
		};
		const initial = tagFormFromTag(tag);
		const cleared = parseTagEdit(tag, initial, { ...initial, label: '' });
		expect(cleared.ok ? null : cleared.errors.label).toBe('Isi nama parameter baru.');

		const renamed = parseTagEdit(tag, initial, { ...initial, label: 'Debit Kanan' });
		expect(renamed).toStrictEqual({ ok: true, input: { label: 'Debit Kanan' } });
	});
});

describe('uji sumber dari isian form', () => {
	it('hanya REST dan OPC UA, tanpa perlu parameter', () => {
		const upload = parseTagSourceTest(form());
		expect(upload.ok).toBe(false);

		const opc = parseTagSourceTest(
			form({ parameter: '', protocol: 'opcua', address: 'ns=2;s=Ch1.TMA', valuePath: 'x' }),
			'data.nama'
		);
		expect(opc).toStrictEqual({
			ok: true,
			input: {
				protocol: 'opcua',
				address: 'ns=2;s=Ch1.TMA',
				httpHeaders: null,
				valuePath: null,
				timestampPath: null,
				listKey: null,
				scale: 1,
				offset: 0,
				minValid: null,
				maxValid: null
			}
		});
	});

	it('menahan hanya galat bidang sumber', () => {
		const result = parseTagSourceTest(
			form({ parameter: '', protocol: 'rest', address: 'ftp://x', scale: 0 }),
			'a'.repeat(129)
		);
		expect(result.ok ? null : Object.keys(result.errors).sort()).toEqual([
			'address',
			'listKey',
			'scale'
		]);
	});
});
