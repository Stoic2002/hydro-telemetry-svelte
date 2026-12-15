import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../../api/http';
import { httpPltaRepository } from './http-plta-repository';

vi.mock('../../../api/http', async (importOriginal) => ({
	...(await importOriginal<typeof import('../../../api/http')>()),
	apiRequest: vi.fn()
}));

const apiRequestMock = vi.mocked(apiRequest);

const TAG_ID = '33333333-3333-4333-8333-333333333333';
const PLTA_ID = '11111111-1111-4111-8111-111111111111';

function tag(patch: Record<string, unknown> = {}) {
	return {
		id: TAG_ID,
		plta_id: PLTA_ID,
		parameter: 'water_level',
		station: '',
		protocol: 'opcua',
		address: 'ns=2;s=TMA',
		http_headers: null,
		value_path: null,
		timestamp_path: null,
		scale: 1,
		offset: 0,
		unit: 'mdpl',
		enabled: true,
		...patch
	};
}

beforeEach(() => {
	apiRequestMock.mockReset();
});

describe('tag: label dan batas valid', () => {
	it('memetakan `label`, `min_valid`, dan `max_valid`', async () => {
		apiRequestMock.mockResolvedValue({
			items: [tag({ label: 'TMA Waduk', min_valid: 220.5, max_valid: 231 })],
			total: 1,
			page: 1,
			limit: 20,
			pages: 1
		});

		const page = await httpPltaRepository.listTags(PLTA_ID, { page: 1, limit: 20 });

		expect(page.items[0]).toMatchObject({ label: 'TMA Waduk', minValid: 220.5, maxValid: 231 });
	});

	it('menganggap tag lama tanpa field itu sebagai tanpa batas', async () => {
		apiRequestMock.mockResolvedValue({ items: [tag()], total: 1, page: 1, limit: 20, pages: 1 });

		const page = await httpPltaRepository.listTags(PLTA_ID, { page: 1, limit: 20 });

		expect(page.items[0]).toMatchObject({ label: null, minValid: null, maxValid: null });
	});
});

describe('updateTagBounds', () => {
	it('mengirim kedua sisi, termasuk yang null', async () => {
		apiRequestMock.mockResolvedValue(tag({ min_valid: 0, max_valid: null }));

		await httpPltaRepository.updateTagBounds(TAG_ID, { minValid: 0, maxValid: null });

		const [endpoint, options] = apiRequestMock.mock.calls[0];
		expect(endpoint).toBe(`/api/v1/tags/${TAG_ID}/bounds`);
		expect(options?.method).toBe('PATCH');
		// `toStrictEqual`: kunci `max_valid` harus ada dengan nilai null, bukan
		// hilang — server menghapus sisi yang tidak dikirim.
		expect(options?.json).toStrictEqual({ min_valid: 0, max_valid: null });
	});

	it('mengirim dua null untuk mencabut pembatasan', async () => {
		apiRequestMock.mockResolvedValue(tag());

		const updated = await httpPltaRepository.updateTagBounds(TAG_ID, {
			minValid: null,
			maxValid: null
		});

		expect(apiRequestMock.mock.calls[0][1]?.json).toStrictEqual({
			min_valid: null,
			max_valid: null
		});
		expect(updated).toMatchObject({ minValid: null, maxValid: null });
	});

	it('memetakan tag hasil pembaruan', async () => {
		apiRequestMock.mockResolvedValue(tag({ min_valid: 1, max_valid: 9 }));

		const updated = await httpPltaRepository.updateTagBounds(TAG_ID, { minValid: 1, maxValid: 9 });

		expect(updated).toMatchObject({ id: TAG_ID, pltaId: PLTA_ID, minValid: 1, maxValid: 9 });
	});
});

const WS_ID = '22222222-2222-4222-8222-222222222222';

function plant(patch: Record<string, unknown> = {}) {
	return {
		id: PLTA_ID,
		code: 'PBS',
		name: 'Soedirman',
		ws_id: WS_ID,
		latitude: -7.39,
		longitude: 109.68,
		capacity_mw: 184.5,
		description: null,
		is_active: true,
		beban_to_outflow_num: 204,
		beban_to_outflow_den: 180,
		constants: { tma_limpas: 231.5 },
		...patch
	};
}

describe('urutan PLTA (Swagger 12 Nov 2026)', () => {
	it('membaca urutan; backend lama tanpa bidang itu = null', async () => {
		apiRequestMock.mockResolvedValueOnce(plant({ urutan: 3 }));
		await expect(
			httpPltaRepository.createPlant({
				code: 'PBS',
				name: 'Soedirman',
				riverBasinId: WS_ID,
				latitude: null,
				longitude: null,
				capacityMw: null,
				description: null,
				isActive: true,
				bebanToOutflowNum: 204,
				bebanToOutflowDen: 180,
				order: 3
			})
		).resolves.toMatchObject({ order: 3 });

		apiRequestMock.mockResolvedValueOnce(plant());
		await expect(
			httpPltaRepository.updatePlant(PLTA_ID, { isActive: true })
		).resolves.toMatchObject({
			order: null
		});
	});
});

describe('PLTA dan Wilayah Sungai: tambah dan ubah', () => {
	it('tambah PLTA mengirim nama bidang API dan tidak pernah mengirim constants', async () => {
		apiRequestMock.mockResolvedValue(plant());

		await httpPltaRepository.createPlant({
			code: 'PBS',
			name: 'Soedirman',
			riverBasinId: WS_ID,
			latitude: null,
			longitude: null,
			capacityMw: 184.5,
			description: null,
			isActive: true,
			bebanToOutflowNum: 204,
			bebanToOutflowDen: 180,
			order: 2
		});

		const [endpoint, options] = apiRequestMock.mock.calls[0];
		expect(endpoint).toBe('/api/v1/plta');
		expect(options?.method).toBe('POST');
		expect(options?.json).toStrictEqual({
			code: 'PBS',
			name: 'Soedirman',
			ws_id: WS_ID,
			latitude: null,
			longitude: null,
			capacity_mw: 184.5,
			description: null,
			is_active: true,
			beban_to_outflow_num: 204,
			beban_to_outflow_den: 180,
			urutan: 2
		});
	});

	it('ubah PLTA hanya mengirim bidang yang berubah, termasuk null untuk mengosongkan', async () => {
		apiRequestMock.mockResolvedValue(plant({ latitude: null, longitude: null }));

		const updated = await httpPltaRepository.updatePlant(PLTA_ID, {
			latitude: null,
			longitude: null,
			isActive: false
		});

		const [endpoint, options] = apiRequestMock.mock.calls[0];
		expect(endpoint).toBe(`/api/v1/plta/${PLTA_ID}`);
		expect(options?.method).toBe('PATCH');
		// Tanpa `constants`: server menimpanya utuh bila dikirim.
		expect(options?.json).toStrictEqual({ latitude: null, longitude: null, is_active: false });
		expect(updated.constants).toEqual({ tma_limpas: 231.5 });
	});

	it('tambah dan ubah Wilayah Sungai', async () => {
		const riverBasin = { id: WS_ID, code: 'WS-SERAYU', name: 'Serayu', description: null };
		apiRequestMock.mockResolvedValue(riverBasin);

		await httpPltaRepository.createRiverBasin({
			code: 'WS-SERAYU',
			name: 'Serayu',
			description: null
		});
		await httpPltaRepository.updateRiverBasin(WS_ID, { name: 'Serayu Bogowonto' });

		expect(apiRequestMock.mock.calls[0][0]).toBe('/api/v1/wilayah-sungai');
		expect(apiRequestMock.mock.calls[0][1]?.json).toStrictEqual({
			code: 'WS-SERAYU',
			name: 'Serayu',
			description: null
		});
		expect(apiRequestMock.mock.calls[1][0]).toBe(`/api/v1/wilayah-sungai/${WS_ID}`);
		expect(apiRequestMock.mock.calls[1][1]).toMatchObject({
			method: 'PATCH',
			json: { name: 'Serayu Bogowonto' }
		});
	});
});

describe('tag baru', () => {
	const input = {
		pltaId: PLTA_ID,
		parameter: 'plan_outflow_hjv',
		station: '',
		label: null,
		protocol: 'upload' as const,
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
		panel: 'dam' as const,
		formula: null
	};

	it('tidak mengirim bidang REST untuk protokol lain', async () => {
		apiRequestMock.mockResolvedValue(tag({ protocol: 'upload', address: 'upload' }));

		await httpPltaRepository.createTag(input);

		const [endpoint, options] = apiRequestMock.mock.calls[0];
		expect(endpoint).toBe('/api/v1/tags');
		expect(options?.method).toBe('POST');
		expect(options?.json).toStrictEqual({
			plta_id: PLTA_ID,
			parameter: 'plan_outflow_hjv',
			station: '',
			label: null,
			protocol: 'upload',
			address: 'upload',
			scale: 1,
			offset: 0,
			unit: 'm3/s',
			min_valid: null,
			max_valid: null,
			enabled: true,
			panel: 'dam'
		});
	});

	it('mengirim bidang REST untuk protokol REST', async () => {
		apiRequestMock.mockResolvedValue(tag({ protocol: 'rest', address: 'https://x' }));

		await httpPltaRepository.createTag({
			...input,
			protocol: 'rest',
			address: 'https://x',
			httpHeaders: { Authorization: 'Bearer ${TOKEN}' },
			valuePath: 'data.tma'
		});

		expect(apiRequestMock.mock.calls[0][1]?.json).toMatchObject({
			http_headers: { Authorization: 'Bearer ${TOKEN}' },
			value_path: 'data.tma',
			timestamp_path: null
		});
	});
});

describe('tag formulasi', () => {
	it('SWC: tanpa rumus dan tanpa bidang REST', async () => {
		apiRequestMock.mockResolvedValue(tag({ protocol: 'derived', address: 'computed:swc' }));

		await httpPltaRepository.createTag({
			pltaId: PLTA_ID,
			parameter: 'total_outflow',
			station: 'T1',
			label: null,
			protocol: 'derived',
			address: 'computed:swc',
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
		});

		const body = apiRequestMock.mock.calls[0][1]?.json as Record<string, unknown>;
		expect(body).toMatchObject({ protocol: 'derived', address: 'computed:swc', station: 'T1' });
		expect(body).not.toHaveProperty('rumus');
		expect(body).not.toHaveProperty('http_headers');
	});
});

describe('rumus kustom', () => {
	const FORMULA = {
		expression: 'jika(b > 1, a / b * 3.6, 0)',
		variables: {
			a: {
				kind: 'series' as const,
				parameter: 'beban',
				station: 'T1',
				take: 'rata_jam' as const,
				fallback: 0
			},
			b: { kind: 'constant' as const, constant: 'swc' }
		}
	};
	const API_FORMULA = {
		ekspresi: 'jika(b > 1, a / b * 3.6, 0)',
		variabel: {
			a: { parameter: 'beban', station: 'T1', ambil: 'rata_jam', bawaan: 0 },
			b: { konstanta: 'swc' }
		}
	};

	it('mengirim rumus bersama tag derived beralamat rumus', async () => {
		apiRequestMock.mockResolvedValue(tag({ protocol: 'derived', address: 'rumus' }));

		await httpPltaRepository.createTag({
			pltaId: PLTA_ID,
			parameter: 'rumus',
			station: 'EFISIENSI',
			label: 'Efisiensi',
			protocol: 'derived',
			address: 'rumus',
			httpHeaders: null,
			valuePath: null,
			timestampPath: null,
			scale: 1,
			offset: 0,
			unit: '%',
			minValid: null,
			maxValid: null,
			enabled: true,
			panel: 'dam',
			formula: FORMULA
		});

		expect(apiRequestMock.mock.calls[0][1]?.json).toMatchObject({
			parameter: 'rumus',
			station: 'EFISIENSI',
			address: 'rumus',
			rumus: API_FORMULA
		});
	});

	it('menguji rumus tanpa menyimpan dan memetakan hasilnya', async () => {
		apiRequestMock.mockResolvedValue({
			nilai: 12.5,
			waktu: '2026-11-09T14:00:00+07:00',
			variabel: [
				{ nama: 'a', nilai: 40, waktu: '2026-11-09T13:58:00+07:00', sumber: 'deret' },
				{ nama: 'b', nilai: 3.2, waktu: null, sumber: 'konstanta' }
			],
			masalah: []
		});

		const result = await httpPltaRepository.testFormula(PLTA_ID, FORMULA);

		const [endpoint, options] = apiRequestMock.mock.calls[0];
		expect(endpoint).toBe('/api/v1/tags/rumus/uji');
		expect(options?.method).toBe('POST');
		// Rumus baru: `station` null (tidak ada rumus lama yang bisa dirujuk melingkar).
		expect(options?.json).toEqual({ plta_id: PLTA_ID, station: null, rumus: API_FORMULA });
		expect(result).toEqual({
			value: 12.5,
			time: '2026-11-09T14:00:00+07:00',
			variables: [
				{ name: 'a', value: 40, time: '2026-11-09T13:58:00+07:00', source: 'deret' },
				{ name: 'b', value: 3.2, time: null, source: 'konstanta' }
			],
			problems: []
		});
	});

	it('memetakan kamus, termasuk contohnya', async () => {
		apiRequestMock.mockResolvedValue({
			fungsi: [{ nama: 'jika', keterangan: 'jika(syarat, ya, tidak)' }],
			operator: ['+', '-'],
			ambil: [{ nama: 'terbaru', keterangan: 'nilai terakhir ≤ 3 jam' }],
			konstanta: ['swc', 'tma_limpas'],
			batas: { variabel: 20 },
			pola_kode: '^[A-Z][A-Z0-9_]*$',
			pola_variabel: '^[a-z][a-z0-9_]*$',
			contoh: API_FORMULA
		});

		const dictionary = await httpPltaRepository.getFormulaDictionary();

		expect(apiRequestMock.mock.calls[0][0]).toBe('/api/v1/tags/rumus/kamus');
		expect(dictionary).toMatchObject({
			functions: [{ name: 'jika', description: 'jika(syarat, ya, tidak)' }],
			takeModes: [{ name: 'terbaru', description: 'nilai terakhir ≤ 3 jam' }],
			constants: ['swc', 'tma_limpas'],
			limits: { variabel: 20 },
			example: FORMULA
		});
	});
});

describe('katalog parameter', () => {
	it('memetakan nama, satuan, dan kelompok', async () => {
		apiRequestMock.mockResolvedValue([
			{ key: 'water_level', label: 'TMA', satuan: 'mdpl', kelompok: 'telemetri' },
			{ key: 'ph', label: 'pH', satuan: null, kelompok: 'telemetri' }
		]);

		const items = await httpPltaRepository.listParameters();

		expect(apiRequestMock.mock.calls[0][0]).toBe('/api/v1/parameter');
		expect(items[0]).toEqual({
			key: 'water_level',
			label: 'TMA',
			unit: 'mdpl',
			group: 'telemetri'
		});
		expect(items[1].unit).toBeNull();
	});
});

describe('hapus Wilayah Sungai', () => {
	beforeEach(() => {
		apiRequestMock.mockReset();
	});

	it('mengirim DELETE ke Wilayah Sungai yang dimaksud', async () => {
		apiRequestMock.mockResolvedValue(undefined);

		await httpPltaRepository.deleteRiverBasin('ws/1');

		expect(apiRequestMock).toHaveBeenCalledWith('/api/v1/wilayah-sungai/ws%2F1', {
			method: 'DELETE'
		});
	});
});

describe('konstanta PLTA (Swagger 10 Des 2026)', () => {
	it('mengirim hanya kunci yang berubah ke PATCH /constants', async () => {
		apiRequestMock.mockResolvedValueOnce(plant({ constants: { tma_limpas: 231.1, swc: 4.3 } }));

		const result = await httpPltaRepository.updatePlantConstants(PLTA_ID, {
			swc: 4.3,
			tma_hilir_maks: null
		});

		const [endpoint, options] = apiRequestMock.mock.calls[0];
		expect(endpoint).toBe(`/api/v1/plta/${PLTA_ID}/constants`);
		expect(options?.method).toBe('PATCH');
		expect(options?.json).toStrictEqual({ swc: 4.3, tma_hilir_maks: null });
		expect(result.constants).toStrictEqual({ tma_limpas: 231.1, swc: 4.3 });
	});
});

describe('ubah dan hapus tag (Swagger 10 Des 2026)', () => {
	it('PATCH hanya membawa bidang yang dikirim, dengan nama Swagger', async () => {
		apiRequestMock.mockResolvedValueOnce(
			tag({ protocol: 'sql', address: 'SELECT 1', panel: 'hulu' })
		);

		const result = await httpPltaRepository.updateTag(TAG_ID, {
			protocol: 'sql',
			address: 'SELECT 1',
			httpHeaders: null,
			minValid: null
		});

		const [endpoint, options] = apiRequestMock.mock.calls[0];
		expect(endpoint).toBe(`/api/v1/tags/${TAG_ID}`);
		expect(options?.method).toBe('PATCH');
		expect(options?.json).toStrictEqual({
			protocol: 'sql',
			address: 'SELECT 1',
			http_headers: null,
			min_valid: null
		});
		expect(result).toMatchObject({ protocol: 'sql', panel: 'hulu', formula: null });
	});

	it('memetakan rumus tag kustom', async () => {
		apiRequestMock.mockResolvedValue({
			items: [
				tag({
					protocol: 'derived',
					parameter: 'rumus',
					address: 'rumus',
					rumus: { ekspresi: 'a * 2', variabel: { a: { konstanta: 'swc' } } }
				})
			],
			total: 1,
			page: 1,
			limit: 20,
			pages: 1
		});

		const page = await httpPltaRepository.listTags(PLTA_ID, { page: 1, limit: 20 });

		expect(page.items[0].formula).toStrictEqual({
			expression: 'a * 2',
			variables: { a: { kind: 'constant', constant: 'swc' } }
		});
	});

	it('DELETE ke tag yang dimaksud', async () => {
		apiRequestMock.mockResolvedValue(undefined);

		await httpPltaRepository.deleteTag(TAG_ID);

		expect(apiRequestMock).toHaveBeenCalledWith(`/api/v1/tags/${TAG_ID}`, { method: 'DELETE' });
	});

	it('memetakan katalog protokol', async () => {
		apiRequestMock.mockResolvedValue([
			{
				key: 'modbus',
				label: 'Modbus TCP',
				deskripsi: 'Dibaca tiap siklus poll.',
				format_address: '<register>',
				contoh_address: ['100'],
				bidang_khusus: [],
				cara_masuk: 'poll',
				berlaku: 'siklus poll berikutnya',
				aktif: false,
				placeholder_env: []
			}
		]);

		const [protocol] = await httpPltaRepository.listProtocols();

		expect(protocol).toMatchObject({ key: 'modbus', active: false, addressExamples: ['100'] });
	});
});

describe('skema debit unit (Swagger 15 Des 2026)', () => {
	const SCHEMES = {
		plta_id: PLTA_ID,
		unit: [
			{
				unit: 3,
				station: 'T3',
				skema: 'swc_konstan',
				sumber: null,
				swc_acuan: 4.1,
				swc_asal: 'swc_units',
				beban: { station: 'PB03', aktif: true },
				debit_terakhir: null,
				cadangan_meter: { protocol: 'opcua', address: 'ns=2;s=PB03.FLOW', aktif: true },
				keterangan: 'Debit = beban × SWC ÷ 3,6.'
			}
		]
	};

	it('memetakan skema per unit', async () => {
		apiRequestMock.mockResolvedValue(SCHEMES);

		const result = await httpPltaRepository.getFlowSchemes(PLTA_ID);

		expect(apiRequestMock.mock.calls[0][0]).toBe(`/api/v1/plta/${PLTA_ID}/skema-debit`);
		expect(result).toEqual({
			pltaId: PLTA_ID,
			units: [
				{
					unit: 3,
					station: 'T3',
					scheme: 'swc_konstan',
					source: null,
					referenceSwc: 4.1,
					referenceSwcOrigin: 'swc_units',
					load: { station: 'PB03', active: true },
					lastFlow: null,
					meterBackup: { protocol: 'opcua', address: 'ns=2;s=PB03.FLOW', active: true },
					note: 'Debit = beban × SWC ÷ 3,6.'
				}
			],
			warnings: []
		});
	});

	it('PUT mengirim skema per nomor unit; sumber hanya untuk debit terukur, bidang REST hanya untuk rest', async () => {
		apiRequestMock.mockResolvedValue({ ...SCHEMES, peringatan: ['Tag beban unit 2 nonaktif.'] });

		const result = await httpPltaRepository.updateFlowSchemes(PLTA_ID, {
			1: { scheme: 'swc_konstan' },
			2: {
				scheme: 'debit_terukur',
				source: { protocol: 'opcua', address: 'ns=2;s=T2', scale: 1, offset: 0 }
			},
			3: { scheme: 'debit_terukur' }
		});

		const [endpoint, options] = apiRequestMock.mock.calls[0];
		expect(endpoint).toBe(`/api/v1/plta/${PLTA_ID}/skema-debit`);
		expect(options?.method).toBe('PUT');
		expect(options?.json).toStrictEqual({
			unit: {
				1: { skema: 'swc_konstan' },
				2: {
					skema: 'debit_terukur',
					sumber: { protocol: 'opcua', address: 'ns=2;s=T2', scale: 1, offset: 0 }
				},
				3: { skema: 'debit_terukur' }
			}
		});
		expect(result.warnings).toEqual(['Tag beban unit 2 nonaktif.']);
	});
});

describe('uji sumber REST / OPC UA (Swagger 15 Des 2026)', () => {
	const RESULT = {
		berhasil: true,
		protokol: 'rest',
		nilai_mentah: 12.5,
		nilai: 26,
		mutu: 'good',
		waktu_sumber: '2026-12-15T14:00:00+07:00',
		durasi_ms: 180,
		pesan: 'OK — nilai terbaca: 26 (mentah 12.5, sesudah scale/offset)',
		rincian: { http_status: 200, cuplikan: '{"data":{"tma":12.5}}', daftar: null }
	};

	it('isian form: bidang REST dan list_key hanya untuk REST', async () => {
		apiRequestMock.mockResolvedValue(RESULT);

		const result = await httpPltaRepository.testTagSource({
			protocol: 'rest',
			address: 'https://contoh.example/api',
			httpHeaders: null,
			valuePath: 'data.tma',
			timestampPath: null,
			listKey: 'data.nama_station',
			scale: 2,
			offset: 1,
			minValid: null,
			maxValid: null
		});

		const [endpoint, options] = apiRequestMock.mock.calls[0];
		expect(endpoint).toBe('/api/v1/tags/uji');
		expect(options?.json).toEqual({
			protocol: 'rest',
			address: 'https://contoh.example/api',
			scale: 2,
			offset: 1,
			min_valid: null,
			max_valid: null,
			http_headers: null,
			value_path: 'data.tma',
			timestamp_path: null,
			list_key: 'data.nama_station'
		});
		expect(result).toMatchObject({
			isSuccess: true,
			value: 26,
			rawValue: 12.5,
			quality: 'good',
			details: { httpStatus: 200, excerpt: '{"data":{"tma":12.5}}', list: null, status: null }
		});
	});

	it('tag tersimpan: tanpa badan, dan rincian OPC terpetakan', async () => {
		apiRequestMock.mockResolvedValue({
			...RESULT,
			berhasil: false,
			protokol: 'opcua',
			nilai_mentah: null,
			nilai: null,
			mutu: null,
			pesan: 'Node tidak dikenal',
			rincian: { status: 'BadNodeIdUnknown', tipe_nilai: null, lewat: 'sesi_subscriber' }
		});

		const result = await httpPltaRepository.testSavedTag('tag-9');

		const [endpoint, options] = apiRequestMock.mock.calls[0];
		expect(endpoint).toBe('/api/v1/tags/tag-9/uji');
		expect(options?.json).toBeUndefined();
		expect(result.isSuccess).toBe(false);
		expect(result.details).toEqual({
			httpStatus: null,
			excerpt: null,
			list: null,
			status: 'BadNodeIdUnknown',
			valueType: null
		});
	});
});
