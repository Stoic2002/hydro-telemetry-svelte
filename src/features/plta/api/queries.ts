import {
	createMutation,
	createQuery,
	keepPreviousData,
	useQueryClient,
	type QueryClient
} from '@tanstack/svelte-query';
import type {
	FlowSchemeChanges,
	ListParams,
	Plant,
	PlantChanges,
	PlantConstantChanges,
	PlantInput,
	PlantTagListParams,
	RiverBasinChanges,
	RiverBasinInput,
	TagBounds,
	TagChanges,
	TagFormula,
	TagInput,
	TagSourceTestInput
} from '../model';
import { invalidateUploadAudit } from '../../audit/api/queries';
import { hydrologyQueryKeys } from '../../hydrology/api/queries';
import { pltaRepository } from './repository';

/**
 * Berbeda dari versi React yang menerima nilai langsung, factory query di sini
 * menerima *accessor* (`() => T`). svelte-query membaca opsi lewat fungsi supaya
 * perubahan parameter memicu pengambilan ulang; menerima nilai biasa akan
 * membekukan query pada nilai saat komponen pertama dirender.
 */

const CATALOG_PAGE_LIMIT = 200;
const CATALOG_STALE_TIME = 5 * 60 * 1_000;

function normalizeListParams(params: ListParams): ListParams {
	const search = params.search?.trim();
	const page = Number.isFinite(params.page) ? Math.floor(params.page) : 1;
	const limit = Number.isFinite(params.limit) ? Math.floor(params.limit) : 20;

	return {
		page: Math.max(1, page),
		limit: Math.min(200, Math.max(1, limit)),
		search: search ? search.slice(0, 100) : undefined
	};
}

function normalizeTagListParams(params: PlantTagListParams): PlantTagListParams {
	return {
		...normalizeListParams(params),
		protocol: params.protocol,
		enabled: params.enabled
	};
}

async function fetchPlantCatalog(): Promise<Plant[]> {
	const firstPage = await pltaRepository.list({
		page: 1,
		limit: CATALOG_PAGE_LIMIT
	});

	if (firstPage.pages <= 1) return firstPage.items;

	const remainingPages = await Promise.all(
		Array.from({ length: firstPage.pages - 1 }, (_, index) =>
			pltaRepository.list({
				page: index + 2,
				limit: CATALOG_PAGE_LIMIT
			})
		)
	);

	const plantsById = new Map(
		[firstPage, ...remainingPages]
			.flatMap((page) => page.items)
			.map((plant) => [plant.id, plant] as const)
	);

	return [...plantsById.values()];
}

export const pltaQueryKeys = {
	all: ['plta'] as const,
	riverBasins: () => [...pltaQueryKeys.all, 'river-basins'] as const,
	riverBasinList: (params: ListParams) => [...pltaQueryKeys.riverBasins(), 'list', params] as const,
	parameters: () => [...pltaQueryKeys.all, 'parameters'] as const,
	formulaDictionary: () => [...pltaQueryKeys.all, 'formula-dictionary'] as const,
	protocols: () => [...pltaQueryKeys.all, 'protocols'] as const,
	lists: () => [...pltaQueryKeys.all, 'list'] as const,
	list: (params: ListParams) => [...pltaQueryKeys.lists(), params] as const,
	catalog: () => [...pltaQueryKeys.lists(), 'catalog'] as const,
	details: () => [...pltaQueryKeys.all, 'detail'] as const,
	detail: (pltaId: string) => [...pltaQueryKeys.details(), pltaId] as const,
	tags: (pltaId: string, params: PlantTagListParams) =>
		[...pltaQueryKeys.detail(pltaId), 'tags', params] as const,
	flowSchemes: (pltaId: string) => [...pltaQueryKeys.detail(pltaId), 'flow-schemes'] as const
};

export function createRiverBasinsQuery(params: () => ListParams) {
	return createQuery(() => {
		const normalizedParams = normalizeListParams(params());

		return {
			queryKey: pltaQueryKeys.riverBasinList(normalizedParams),
			queryFn: () => pltaRepository.listRiverBasins(normalizedParams),
			placeholderData: keepPreviousData,
			staleTime: CATALOG_STALE_TIME
		};
	});
}

/** Katalog nama dan satuan parameter; berubah hanya saat rilis backend. */
export function createParameterCatalogQuery(enabled: () => boolean = () => true) {
	return createQuery(() => ({
		queryKey: pltaQueryKeys.parameters(),
		queryFn: () => pltaRepository.listParameters(),
		enabled: enabled(),
		staleTime: Infinity
	}));
}

/** Kamus rumus statis per rilis server (Swagger: "aman di-cache"). */
export function createFormulaDictionaryQuery(enabled: () => boolean) {
	return createQuery(() => ({
		queryKey: pltaQueryKeys.formulaDictionary(),
		queryFn: () => pltaRepository.getFormulaDictionary(),
		enabled: enabled(),
		staleTime: Infinity
	}));
}

/** Pratinjau rumus; tidak menulis apa pun, jadi tidak ada cache yang perlu disegarkan. */
export function createTestFormulaMutation() {
	return createMutation(() => ({
		mutationFn: (input: { pltaId: string; formula: TagFormula; code?: string }) =>
			pltaRepository.testFormula(input.pltaId, input.formula, input.code)
	}));
}

/**
 * Uji sumber REST / OPC UA (Swagger 15 Des 2026). Tidak menulis apa pun, jadi
 * tidak ada cache yang perlu disegarkan. `tagId` = uji tag tersimpan.
 */
export function createTestTagSourceMutation() {
	return createMutation(() => ({
		mutationFn: (input: TagSourceTestInput | { tagId: string }) =>
			'tagId' in input
				? pltaRepository.testSavedTag(input.tagId)
				: pltaRepository.testTagSource(input)
	}));
}

export function createPLTAListQuery(params: () => ListParams) {
	return createQuery(() => {
		const normalizedParams = normalizeListParams(params());

		return {
			queryKey: pltaQueryKeys.list(normalizedParams),
			queryFn: () => pltaRepository.list(normalizedParams),
			placeholderData: keepPreviousData,
			staleTime: CATALOG_STALE_TIME
		};
	});
}

export function createPlantCatalogQuery(enabled: () => boolean = () => true) {
	return createQuery(() => ({
		queryKey: pltaQueryKeys.catalog(),
		queryFn: fetchPlantCatalog,
		enabled: enabled(),
		staleTime: CATALOG_STALE_TIME
	}));
}

export function createPLTADetailQuery(pltaId: () => string) {
	return createQuery(() => {
		const id = pltaId();

		return {
			queryKey: pltaQueryKeys.detail(id),
			queryFn: () => pltaRepository.getById(id),
			enabled: Boolean(id),
			staleTime: CATALOG_STALE_TIME
		};
	});
}

export function createPLTATagsQuery(pltaId: () => string, params: () => PlantTagListParams) {
	return createQuery(() => {
		const id = pltaId();
		const normalizedParams = normalizeTagListParams(params());

		return {
			queryKey: pltaQueryKeys.tags(id, normalizedParams),
			queryFn: () => pltaRepository.listTags(id, normalizedParams),
			enabled: Boolean(id),
			placeholderData: keepPreviousData
		};
	});
}

/**
 * Katalog PLTA di luar konteks komponen — dipakai `load` rute untuk menentukan
 * PLTA bawaan pada tautan lama yang belum memuat `pltaId`.
 *
 * Memakai `ensureQueryData`, bukan `fetchQuery`: kalau katalognya sudah ada di
 * cache, redirect terjadi tanpa satu pun request tambahan.
 */
export async function ensurePlantCatalog(queryClient: QueryClient): Promise<Plant[]> {
	return queryClient.ensureQueryData({
		queryKey: pltaQueryKeys.catalog(),
		queryFn: fetchPlantCatalog,
		staleTime: CATALOG_STALE_TIME
	});
}

/** PLTA aktif pertama, atau PLTA pertama bila tidak ada yang aktif. */
export function pickDefaultPlant(plants: Plant[]): Plant | undefined {
	return plants.find((plant) => plant.isActive) ?? plants[0];
}

/**
 * Detail satu PLTA di luar konteks komponen — dipakai `load` rute
 * `/dashboard/plta/[pltaId]` untuk menyelesaikan PLTA aktif sebelum halaman di
 * bawahnya dirender. Halaman jadi tidak perlu lagi menangani kondisi datanya
 * kosong.
 */
export async function ensurePlantDetail(
	queryClient: QueryClient,
	pltaId: string
): Promise<Plant | null> {
	return queryClient.ensureQueryData({
		queryKey: pltaQueryKeys.detail(pltaId),
		queryFn: () => pltaRepository.getById(pltaId),
		staleTime: CATALOG_STALE_TIME
	});
}

/**
 * Perubahan PLTA atau Wilayah Sungai menyegarkan SELURUH cache `plta`: daftar
 * katalog, katalog sidebar dan pemilih PLTA, detail PLTA aktif (nama di kepala
 * halaman), dan daftar Wilayah Sungai — semuanya bisa memuat nama yang baru
 * diubah.
 */
function createPLTAWriteMutation<TVariables, TResult>(
	mutationFn: (variables: TVariables) => Promise<TResult>
) {
	const queryClient = useQueryClient();

	return createMutation(() => ({
		mutationFn,
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: pltaQueryKeys.all });
		}
	}));
}

export function createCreateRiverBasinMutation() {
	return createPLTAWriteMutation((input: RiverBasinInput) =>
		pltaRepository.createRiverBasin(input)
	);
}

export function createUpdateRiverBasinMutation() {
	return createPLTAWriteMutation(
		({ riverBasinId, changes }: { riverBasinId: string; changes: RiverBasinChanges }) =>
			pltaRepository.updateRiverBasin(riverBasinId, changes)
	);
}

export function createDeleteRiverBasinMutation() {
	return createPLTAWriteMutation((riverBasinId: string) =>
		pltaRepository.deleteRiverBasin(riverBasinId)
	);
}

export function createCreatePlantMutation() {
	return createPLTAWriteMutation((input: PlantInput) => pltaRepository.createPlant(input));
}

export function createUpdatePlantMutation() {
	return createPLTAWriteMutation(({ pltaId, changes }: { pltaId: string; changes: PlantChanges }) =>
		pltaRepository.updatePlant(pltaId, changes)
	);
}

/**
 * Konstanta ikut menentukan panel Hidrologi Harian (batas TMA, SHFL, inflow,
 * estimasi limpas) dan tercatat di riwayat audit, jadi keduanya disegarkan
 * bersama cache PLTA.
 */
export function createUpdatePlantConstantsMutation() {
	const queryClient = useQueryClient();

	return createMutation(() => ({
		mutationFn: ({ pltaId, changes }: { pltaId: string; changes: PlantConstantChanges }) =>
			pltaRepository.updatePlantConstants(pltaId, changes),
		onSuccess: async () => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: pltaQueryKeys.all }),
				queryClient.invalidateQueries({ queryKey: hydrologyQueryKeys.all }),
				invalidateUploadAudit(queryClient)
			]);
		}
	}));
}

/** Skema debit tiap unit; dimuat hanya saat sheet-nya terbuka. */
export function createFlowSchemesQuery(pltaId: () => string) {
	return createQuery(() => {
		const id = pltaId();
		return {
			queryKey: pltaQueryKeys.flowSchemes(id),
			queryFn: () => pltaRepository.getFlowSchemes(id),
			enabled: Boolean(id)
		};
	});
}

/**
 * Peralihan skema membuat atau mengaktifkan tag debit unit, mengubah cara hitung
 * debit, SWC, total debit, dan inflow (panel harian), dan tercatat di audit
 * `jenis=tag`. Semuanya disegarkan; skema hasil `PUT` langsung dipasang.
 */
export function createUpdateFlowSchemesMutation() {
	const queryClient = useQueryClient();

	return createMutation(() => ({
		mutationFn: ({ pltaId, changes }: { pltaId: string; changes: FlowSchemeChanges }) =>
			pltaRepository.updateFlowSchemes(pltaId, changes),
		onSuccess: async (schemes) => {
			queryClient.setQueryData(pltaQueryKeys.flowSchemes(schemes.pltaId), schemes);
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: pltaQueryKeys.detail(schemes.pltaId) }),
				queryClient.invalidateQueries({ queryKey: hydrologyQueryKeys.all }),
				invalidateUploadAudit(queryClient)
			]);
		}
	}));
}

/**
 * Tag baru langsung tampil di katalog PLTA itu. Halaman lain (tren, input data
 * harian) membaca daftarnya dari server saat dibuka berikutnya.
 */
export function createCreateTagMutation() {
	const queryClient = useQueryClient();

	return createMutation(() => ({
		mutationFn: (input: TagInput) => pltaRepository.createTag(input),
		onSuccess: async (tag) => {
			await queryClient.invalidateQueries({ queryKey: pltaQueryKeys.detail(tag.pltaId) });
		}
	}));
}

/**
 * Mengubah atau menghapus tag menyegarkan daftar tag PLTA itu dan riwayat
 * audit (`jenis=tag`). Panel harian dan tren membaca daftar tag dari server
 * saat dibuka berikutnya, sama dengan tag baru.
 */
export function createUpdateTagMutation() {
	const queryClient = useQueryClient();

	return createMutation(() => ({
		mutationFn: ({ tagId, changes }: { tagId: string; changes: TagChanges }) =>
			pltaRepository.updateTag(tagId, changes),
		onSuccess: async (tag) => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: pltaQueryKeys.detail(tag.pltaId) }),
				invalidateUploadAudit(queryClient)
			]);
		}
	}));
}

export function createDeleteTagMutation() {
	const queryClient = useQueryClient();

	return createMutation(() => ({
		mutationFn: ({ tagId }: { tagId: string; pltaId: string }) => pltaRepository.deleteTag(tagId),
		onSuccess: async (_result, { pltaId }) => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: pltaQueryKeys.detail(pltaId) }),
				invalidateUploadAudit(queryClient)
			]);
		}
	}));
}

/** Berubah hanya saat rilis atau konfigurasi server berubah. */
export function createProtocolCatalogQuery(enabled: () => boolean) {
	return createQuery(() => ({
		queryKey: pltaQueryKeys.protocols(),
		queryFn: () => pltaRepository.listProtocols(),
		enabled: enabled(),
		staleTime: CATALOG_STALE_TIME
	}));
}

/** Daftar tag PLTA itu diambil ulang agar kolom batas valid langsung menyesuaikan. */
export function createUpdateTagBoundsMutation() {
	const queryClient = useQueryClient();

	return createMutation(() => ({
		mutationFn: ({ tagId, bounds }: { tagId: string; bounds: TagBounds }) =>
			pltaRepository.updateTagBounds(tagId, bounds),
		onSuccess: async (tag) => {
			await queryClient.invalidateQueries({ queryKey: pltaQueryKeys.detail(tag.pltaId) });
		}
	}));
}
