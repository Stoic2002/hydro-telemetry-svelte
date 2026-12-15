import { ApiError, apiRequest, createApiResponseParser } from '../../../api/http';
import type {
	FlowMeterSource,
	FlowSchemeChanges,
	ListParams,
	PaginatedResult,
	Plant,
	PlantChanges,
	PlantFlowSchemes,
	PlantTag,
	RiverBasin,
	RiverBasinChanges,
	FormulaDictionary,
	TagFormula,
	TagChanges,
	TagFormulaVariable,
	TagInput,
	TagSourceTestInput,
	TagSourceTestResult
} from '../model';
import type { PLTARepository } from './plta-repository';
import {
	apiFlowSchemesSchema,
	apiFormulaDictionarySchema,
	apiFormulaTestSchema,
	apiParameterCatalogSchema,
	apiPlantSchema,
	apiPlantTagSchema,
	apiProtocolInfoListSchema,
	apiRiverBasinSchema,
	apiTagTestSchema,
	paginatedPlantTagsSchema,
	paginatedPlantsSchema,
	paginatedRiverBasinsSchema,
	type ApiFlowSchemes,
	type ApiPlant,
	type ApiPlantTag,
	type ApiRiverBasin
} from './schemas';

const parseResponse = createApiResponseParser('Respons server tidak sesuai kontrak data Plants');

function mapRiverBasin(riverBasin: ApiRiverBasin): RiverBasin {
	return {
		id: riverBasin.id,
		code: riverBasin.code,
		name: riverBasin.name,
		description: riverBasin.description
	};
}

function mapPlant(plant: ApiPlant): Plant {
	return {
		id: plant.id,
		code: plant.code,
		name: plant.name,
		riverBasinId: plant.ws_id,
		latitude: plant.latitude,
		longitude: plant.longitude,
		capacityMw: plant.capacity_mw,
		description: plant.description,
		isActive: plant.is_active,
		bebanToOutflowNum: plant.beban_to_outflow_num,
		bebanToOutflowDen: plant.beban_to_outflow_den,
		order: plant.urutan,
		constants: plant.constants
	};
}

function mapPlantTag(tag: ApiPlantTag): PlantTag {
	return {
		id: tag.id,
		pltaId: tag.plta_id,
		parameter: tag.parameter,
		station: tag.station,
		protocol: tag.protocol,
		address: tag.address,
		httpHeaders: tag.http_headers ?? {},
		valuePath: tag.value_path,
		timestampPath: tag.timestamp_path,
		scale: tag.scale,
		offset: tag.offset,
		unit: tag.unit,
		enabled: tag.enabled,
		label: tag.label,
		minValid: tag.min_valid,
		maxValid: tag.max_valid,
		panel: tag.panel,
		formula: tag.rumus ? mapFormulaDefinition(tag.rumus) : null
	};
}

function mapPage<TApiItem, TItem>(
	page: {
		items: TApiItem[];
		total: number;
		page: number;
		limit: number;
		pages: number;
	},
	mapItem: (item: TApiItem) => TItem
): PaginatedResult<TItem> {
	return {
		...page,
		items: page.items.map(mapItem)
	};
}

/** Nama bidang model → nama bidang API untuk badan `POST`/`PATCH` PLTA. */
const PLANT_FIELD: Record<keyof PlantChanges, string> = {
	name: 'name',
	riverBasinId: 'ws_id',
	latitude: 'latitude',
	longitude: 'longitude',
	capacityMw: 'capacity_mw',
	description: 'description',
	isActive: 'is_active',
	bebanToOutflowNum: 'beban_to_outflow_num',
	bebanToOutflowDen: 'beban_to_outflow_den',
	order: 'urutan'
};

/**
 * Hanya bidang yang ADA di `changes` yang dikirim. `null` tetap dikirim karena
 * artinya mengosongkan (mis. koordinat), sedangkan bidang yang tidak disebut
 * dibiarkan server apa adanya — termasuk `constants`.
 */
function plantBody(changes: PlantChanges): Record<string, unknown> {
	const body: Record<string, unknown> = {};
	for (const [key, field] of Object.entries(PLANT_FIELD) as [keyof PlantChanges, string][]) {
		if (key in changes && changes[key] !== undefined) body[field] = changes[key];
	}
	return body;
}

type ApiFormulaVariable =
	| { konstanta: string }
	| {
			parameter: string;
			station: string;
			ambil: 'terbaru' | 'rata_jam' | 'harian';
			bawaan: number | null;
	  };

function mapFormulaVariable(variable: ApiFormulaVariable): TagFormulaVariable {
	return 'konstanta' in variable
		? { kind: 'constant', constant: variable.konstanta }
		: {
				kind: 'series',
				parameter: variable.parameter,
				station: variable.station,
				take: variable.ambil,
				fallback: variable.bawaan
			};
}

function mapFormulaDictionary(
	dictionary: ReturnType<typeof apiFormulaDictionarySchema.parse>
): FormulaDictionary {
	return {
		functions: dictionary.fungsi.map((item) => ({ name: item.nama, description: item.keterangan })),
		operators: dictionary.operator,
		takeModes: dictionary.ambil.map((item) => ({ name: item.nama, description: item.keterangan })),
		constants: dictionary.konstanta,
		limits: dictionary.batas,
		codePattern: dictionary.pola_kode,
		variablePattern: dictionary.pola_variabel,
		example: {
			expression: dictionary.contoh.ekspresi,
			variables: Object.fromEntries(
				Object.entries(dictionary.contoh.variabel).map(([name, variable]) => [
					name,
					mapFormulaVariable(variable)
				])
			)
		}
	};
}

function mapFormulaDefinition(definition: {
	ekspresi: string;
	variabel: Record<string, ApiFormulaVariable>;
}): TagFormula {
	return {
		expression: definition.ekspresi,
		variables: Object.fromEntries(
			Object.entries(definition.variabel).map(([name, variable]) => [
				name,
				mapFormulaVariable(variable)
			])
		)
	};
}

/**
 * Badan `PATCH /tags/{id}`. Hanya bidang yang ada di `changes` yang dikirim;
 * bidang REST ikut dikirim `null` saat tag berpindah dari REST (aturan server),
 * yang sudah diurus `tagChangesFrom`.
 */
function tagChangesBody(changes: TagChanges): Record<string, unknown> {
	const body: Record<string, unknown> = {};
	for (const [key, field] of Object.entries(TAG_CHANGE_FIELD) as [keyof TagChanges, string][]) {
		if (!(key in changes) || changes[key] === undefined) continue;
		const value = changes[key];
		body[field] = key === 'formula' && value ? formulaBody(value as TagFormula) : value;
	}
	return body;
}

const TAG_CHANGE_FIELD: Record<keyof TagChanges, string> = {
	label: 'label',
	protocol: 'protocol',
	address: 'address',
	httpHeaders: 'http_headers',
	valuePath: 'value_path',
	timestampPath: 'timestamp_path',
	scale: 'scale',
	offset: 'offset',
	unit: 'unit',
	minValid: 'min_valid',
	maxValid: 'max_valid',
	enabled: 'enabled',
	panel: 'panel',
	formula: 'rumus'
};

/** `TagFormula` → `DefinisiRumus` Swagger. */
export function formulaBody(formula: TagFormula) {
	return {
		ekspresi: formula.expression,
		variabel: Object.fromEntries(
			Object.entries(formula.variables).map(([name, variable]) => [
				name,
				variable.kind === 'constant'
					? { konstanta: variable.constant }
					: {
							parameter: variable.parameter,
							station: variable.station,
							ambil: variable.take,
							bawaan: variable.fallback
						}
			])
		)
	};
}

/**
 * Badan `POST /tags`. Bidang REST hanya disertakan untuk protokol `rest`:
 * server menolak bidang itu di protokol lain, bahkan bila nilainya `null`.
 * `rumus` hanya untuk tag `derived` beralamat `rumus`.
 */
function tagBody(input: TagInput): Record<string, unknown> {
	return {
		plta_id: input.pltaId,
		parameter: input.parameter,
		station: input.station,
		label: input.label,
		protocol: input.protocol,
		address: input.address,
		scale: input.scale,
		offset: input.offset,
		unit: input.unit,
		min_valid: input.minValid,
		max_valid: input.maxValid,
		enabled: input.enabled,
		panel: input.panel,
		...(input.protocol === 'derived' && input.formula ? { rumus: formulaBody(input.formula) } : {}),
		...(input.protocol === 'rest'
			? {
					http_headers: input.httpHeaders,
					value_path: input.valuePath,
					timestamp_path: input.timestampPath
				}
			: {})
	};
}

function tagTestBody(input: TagSourceTestInput): Record<string, unknown> {
	return {
		protocol: input.protocol,
		address: input.address,
		scale: input.scale,
		offset: input.offset,
		min_valid: input.minValid,
		max_valid: input.maxValid,
		// Bidang REST hanya untuk REST, seperti `POST /tags`.
		...(input.protocol === 'rest'
			? {
					http_headers: input.httpHeaders,
					value_path: input.valuePath,
					timestamp_path: input.timestampPath,
					list_key: input.listKey
				}
			: {})
	};
}

function mapTagTest(payload: unknown, endpoint: string): TagSourceTestResult {
	const result = parseResponse(payload, apiTagTestSchema, endpoint);
	return {
		isSuccess: result.berhasil,
		protocol: result.protokol,
		rawValue: result.nilai_mentah,
		value: result.nilai,
		quality: result.mutu,
		sourceTime: result.waktu_sumber,
		durationMs: result.durasi_ms,
		message: result.pesan,
		details: {
			httpStatus: result.rincian.http_status ?? null,
			excerpt: result.rincian.cuplikan ?? null,
			list: result.rincian.daftar ?? null,
			status: result.rincian.status ?? null,
			valueType: result.rincian.tipe_nilai ?? null
		}
	};
}

function listQuery(params: ListParams) {
	return {
		page: params.page,
		limit: params.limit,
		search: params.search
	};
}

export const httpPltaRepository: PLTARepository = {
	async listParameters() {
		const endpoint = '/api/v1/parameter';
		const payload = await apiRequest<unknown>(endpoint, { method: 'GET' });

		return parseResponse(payload, apiParameterCatalogSchema, endpoint).map((item) => ({
			key: item.key,
			label: item.label,
			unit: item.satuan,
			group: item.kelompok
		}));
	},

	async listRiverBasins(params) {
		const endpoint = '/api/v1/wilayah-sungai';
		const payload = await apiRequest<unknown>(endpoint, {
			method: 'GET',
			cache: 'no-store',
			query: listQuery(params)
		});
		const result = parseResponse(payload, paginatedRiverBasinsSchema, endpoint);

		return mapPage(result, mapRiverBasin);
	},

	async list(params) {
		const endpoint = '/api/v1/plta';
		const payload = await apiRequest<unknown>(endpoint, {
			method: 'GET',
			cache: 'no-store',
			query: listQuery(params)
		});
		const result = parseResponse(payload, paginatedPlantsSchema, endpoint);

		return mapPage(result, mapPlant);
	},

	async getById(pltaId) {
		const endpoint = `/api/v1/plta/${encodeURIComponent(pltaId)}`;

		try {
			const payload = await apiRequest<unknown>(endpoint, {
				method: 'GET',
				cache: 'no-store'
			});

			return mapPlant(parseResponse(payload, apiPlantSchema, endpoint));
		} catch (error) {
			if (ApiError.isApiError(error) && error.status === 404) return null;
			throw error;
		}
	},

	async listTags(pltaId, params) {
		const endpoint = `/api/v1/plta/${encodeURIComponent(pltaId)}/tags`;
		const payload = await apiRequest<unknown>(endpoint, {
			method: 'GET',
			cache: 'no-store',
			query: {
				...listQuery(params),
				protocol: params.protocol,
				enabled: params.enabled
			}
		});
		const result = parseResponse(payload, paginatedPlantTagsSchema, endpoint);

		return mapPage(result, mapPlantTag);
	},

	async updateTagBounds(tagId, bounds) {
		const endpoint = `/api/v1/tags/${encodeURIComponent(tagId)}/bounds`;
		const payload = await apiRequest<unknown>(endpoint, {
			method: 'PATCH',
			// Kedua sisi SELALU dikirim, termasuk `null`: server menganggap badan
			// permintaan sebagai rentang utuh, dan sisi yang tidak dikirim ikut
			// terhapus.
			json: { min_valid: bounds.minValid, max_valid: bounds.maxValid }
		});

		return mapPlantTag(parseResponse(payload, apiPlantTagSchema, endpoint));
	},

	async createRiverBasin(input) {
		const endpoint = '/api/v1/wilayah-sungai';
		const payload = await apiRequest<unknown>(endpoint, {
			method: 'POST',
			json: { code: input.code, name: input.name, description: input.description }
		});

		return mapRiverBasin(parseResponse(payload, apiRiverBasinSchema, endpoint));
	},

	async updateRiverBasin(riverBasinId, changes: RiverBasinChanges) {
		const endpoint = `/api/v1/wilayah-sungai/${encodeURIComponent(riverBasinId)}`;
		const json: Record<string, unknown> = {};
		if (changes.name !== undefined) json.name = changes.name;
		if (changes.description !== undefined) json.description = changes.description;
		const payload = await apiRequest<unknown>(endpoint, { method: 'PATCH', json });

		return mapRiverBasin(parseResponse(payload, apiRiverBasinSchema, endpoint));
	},

	async deleteRiverBasin(riverBasinId) {
		await apiRequest<void>(`/api/v1/wilayah-sungai/${encodeURIComponent(riverBasinId)}`, {
			method: 'DELETE'
		});
	},

	async createPlant(input) {
		const endpoint = '/api/v1/plta';
		const { code, ...rest } = input;
		const payload = await apiRequest<unknown>(endpoint, {
			method: 'POST',
			json: { code, ...plantBody(rest) }
		});

		return mapPlant(parseResponse(payload, apiPlantSchema, endpoint));
	},

	async getFormulaDictionary() {
		const endpoint = '/api/v1/tags/rumus/kamus';
		const payload = await apiRequest<unknown>(endpoint, { method: 'GET' });
		return mapFormulaDictionary(parseResponse(payload, apiFormulaDictionarySchema, endpoint));
	},

	async testFormula(pltaId, formula, code) {
		const endpoint = '/api/v1/tags/rumus/uji';
		const payload = await apiRequest<unknown>(endpoint, {
			method: 'POST',
			json: { plta_id: pltaId, station: code || null, rumus: formulaBody(formula) }
		});
		const result = parseResponse(payload, apiFormulaTestSchema, endpoint);
		return {
			value: result.nilai,
			time: result.waktu,
			variables: result.variabel.map((item) => ({
				name: item.nama,
				value: item.nilai,
				time: item.waktu,
				source: item.sumber
			})),
			problems: result.masalah
		};
	},

	async testTagSource(input) {
		const endpoint = '/api/v1/tags/uji';
		const payload = await apiRequest<unknown>(endpoint, {
			method: 'POST',
			json: tagTestBody(input)
		});
		return mapTagTest(payload, endpoint);
	},

	async testSavedTag(tagId) {
		const endpoint = `/api/v1/tags/${encodeURIComponent(tagId)}/uji`;
		const payload = await apiRequest<unknown>(endpoint, { method: 'POST' });
		return mapTagTest(payload, endpoint);
	},

	async createTag(input) {
		const endpoint = '/api/v1/tags';
		const payload = await apiRequest<unknown>(endpoint, { method: 'POST', json: tagBody(input) });

		return mapPlantTag(parseResponse(payload, apiPlantTagSchema, endpoint));
	},

	async updateTag(tagId, changes) {
		const endpoint = `/api/v1/tags/${encodeURIComponent(tagId)}`;
		const payload = await apiRequest<unknown>(endpoint, {
			method: 'PATCH',
			json: tagChangesBody(changes)
		});

		return mapPlantTag(parseResponse(payload, apiPlantTagSchema, endpoint));
	},

	async deleteTag(tagId) {
		await apiRequest<unknown>(`/api/v1/tags/${encodeURIComponent(tagId)}`, { method: 'DELETE' });
	},

	async listProtocols() {
		const endpoint = '/api/v1/protocol';
		const payload = await apiRequest<unknown>(endpoint, { method: 'GET' });

		return parseResponse(payload, apiProtocolInfoListSchema, endpoint).map((item) => ({
			key: item.key,
			label: item.label,
			description: item.deskripsi,
			addressFormat: item.format_address,
			addressExamples: item.contoh_address,
			effective: item.berlaku,
			active: item.aktif,
			envPlaceholders: item.placeholder_env
		}));
	},

	async updatePlant(pltaId, changes) {
		const endpoint = `/api/v1/plta/${encodeURIComponent(pltaId)}`;
		const payload = await apiRequest<unknown>(endpoint, {
			method: 'PATCH',
			json: plantBody(changes)
		});

		return mapPlant(parseResponse(payload, apiPlantSchema, endpoint));
	},

	async updatePlantConstants(pltaId, changes) {
		const endpoint = `/api/v1/plta/${encodeURIComponent(pltaId)}/constants`;
		const payload = await apiRequest<unknown>(endpoint, {
			method: 'PATCH',
			json: changes
		});

		return mapPlant(parseResponse(payload, apiPlantSchema, endpoint));
	},

	async getFlowSchemes(pltaId) {
		const endpoint = flowSchemesEndpoint(pltaId);
		const payload = await apiRequest<unknown>(endpoint, { method: 'GET', cache: 'no-store' });

		return mapFlowSchemes(parseResponse(payload, apiFlowSchemesSchema, endpoint));
	},

	async updateFlowSchemes(pltaId, changes) {
		const endpoint = flowSchemesEndpoint(pltaId);
		const payload = await apiRequest<unknown>(endpoint, {
			method: 'PUT',
			json: { unit: flowSchemeChangesBody(changes) }
		});

		return mapFlowSchemes(parseResponse(payload, apiFlowSchemesSchema, endpoint));
	}
};

function flowSchemesEndpoint(pltaId: string): string {
	return `/api/v1/plta/${encodeURIComponent(pltaId)}/skema-debit`;
}

function mapFlowSchemes(payload: ApiFlowSchemes): PlantFlowSchemes {
	return {
		pltaId: payload.plta_id,
		units: payload.unit.map((unit) => ({
			unit: unit.unit,
			station: unit.station,
			scheme: unit.skema,
			source: unit.sumber,
			referenceSwc: unit.swc_acuan,
			referenceSwcOrigin: unit.swc_asal,
			load: unit.beban ? { station: unit.beban.station, active: unit.beban.aktif } : null,
			lastFlow: unit.debit_terakhir,
			meterBackup: unit.cadangan_meter
				? {
						protocol: unit.cadangan_meter.protocol,
						address: unit.cadangan_meter.address,
						active: unit.cadangan_meter.aktif
					}
				: null,
			note: unit.keterangan
		})),
		warnings: payload.peringatan
	};
}

/** Bidang REST hanya dikirim untuk `rest`: server menolaknya di protokol lain. */
function meterSourceBody(source: FlowMeterSource): Record<string, unknown> {
	return {
		protocol: source.protocol,
		address: source.address,
		...(source.scale !== undefined ? { scale: source.scale } : {}),
		...(source.offset !== undefined ? { offset: source.offset } : {}),
		...(source.protocol === 'rest'
			? { value_path: source.valuePath ?? null, timestamp_path: source.timestampPath ?? null }
			: {})
	};
}

function flowSchemeChangesBody(changes: FlowSchemeChanges): Record<string, unknown> {
	return Object.fromEntries(
		Object.entries(changes).map(([unit, change]) => [
			unit,
			{
				skema: change.scheme,
				...(change.scheme === 'debit_terukur' && change.source
					? { sumber: meterSourceBody(change.source) }
					: {})
			}
		])
	);
}
