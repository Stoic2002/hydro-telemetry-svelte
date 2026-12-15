import type {
	FlowSchemeChanges,
	FormulaDictionary,
	FormulaTestResult,
	ListParams,
	PaginatedResult,
	ParameterInfo,
	Plant,
	PlantChanges,
	PlantConstantChanges,
	PlantFlowSchemes,
	PlantInput,
	PlantTag,
	PlantTagListParams,
	RiverBasin,
	RiverBasinChanges,
	RiverBasinInput,
	ProtocolInfo,
	TagBounds,
	TagChanges,
	TagFormula,
	TagInput,
	TagSourceTestInput,
	TagSourceTestResult
} from '../model';

export interface PLTARepository {
	listParameters(): Promise<ParameterInfo[]>;
	listRiverBasins(params: ListParams): Promise<PaginatedResult<RiverBasin>>;
	list(params: ListParams): Promise<PaginatedResult<Plant>>;
	getById(pltaId: string): Promise<Plant | null>;
	listTags(pltaId: string, params: PlantTagListParams): Promise<PaginatedResult<PlantTag>>;
	/**
	 * Menyetel rentang pembacaan sah satu tag. Berlaku ke depan: pembacaan yang
	 * sudah tersimpan tidak dinilai ulang. `{null, null}` mencabut pembatasan.
	 */
	updateTagBounds(tagId: string, bounds: TagBounds): Promise<PlantTag>;
	/** Khusus admin. `400` bila kode sudah dipakai atau isian ditolak aturan server. */
	createRiverBasin(input: RiverBasinInput): Promise<RiverBasin>;
	updateRiverBasin(riverBasinId: string, changes: RiverBasinChanges): Promise<RiverBasin>;
	/**
	 * Khusus admin, untuk membereskan salah buat atau salah ketik kode (kode
	 * tidak bisa diubah). `409` bila masih membawahi PLTA — server tidak pernah
	 * ikut menghapus PLTA-nya.
	 */
	deleteRiverBasin(riverBasinId: string): Promise<void>;
	/** Khusus admin. `400` bila `riverBasinId` tidak dikenal. */
	createPlant(input: PlantInput): Promise<Plant>;
	/** Hanya bidang yang dikirim yang berubah; `constants` tidak pernah disentuh. */
	updatePlant(pltaId: string, changes: PlantChanges): Promise<Plant>;
	/**
	 * Khusus admin. Hanya kunci yang dikirim yang berubah; `null` menghapusnya.
	 * Respons = PLTA dengan konstanta DASAR (sebelum ditimpa unggahan `const_*`).
	 * `409` bila konstanta yang tertimpa unggahan tidak dapat dicatat, `422`
	 * bila kunci atau nilainya tidak sah.
	 */
	updatePlantConstants(pltaId: string, changes: PlantConstantChanges): Promise<Plant>;
	/** Skema debit tiap unit turbin; semua peran. */
	getFlowSchemes(pltaId: string): Promise<PlantFlowSchemes>;
	/**
	 * Khusus admin, parsial. Satu unit ditolak = tidak ada yang berubah (`400`,
	 * `GalatSkemaDebit`). Berlaku mulai siklus jam berikutnya.
	 */
	updateFlowSchemes(pltaId: string, changes: FlowSchemeChanges): Promise<PlantFlowSchemes>;
	/**
	 * Khusus admin. `409` bila (PLTA, parameter, station) sudah terdaftar,
	 * `400` bila konfigurasinya tak sah (`detail.masalah[]`).
	 */
	createTag(input: TagInput): Promise<PlantTag>;
	/**
	 * Khusus admin. Hanya bidang yang dikirim yang berubah; identitas tag tidak
	 * bisa diubah. `400` membawa `detail.masalah[]` seperti `createTag`.
	 */
	updateTag(tagId: string, changes: TagChanges): Promise<PlantTag>;
	/**
	 * Khusus admin. Menghapus konfigurasinya saja; riwayat bacaan tetap. `409`
	 * bila deretnya masih dibaca rumus kustom (pesannya menyebut kode rumus).
	 */
	deleteTag(tagId: string): Promise<void>;
	/** Katalog protokol beserta aturan isian dan status kliennya di server. */
	listProtocols(): Promise<ProtocolInfo[]>;
	/** Bahan pembangun rumus kustom; statis per rilis server. */
	getFormulaDictionary(): Promise<FormulaDictionary>;
	/**
	 * Khusus admin. Menghitung rumus dengan data saat ini tanpa menyimpan, dengan
	 * aturan yang sama persis dengan `POST /tags`. `code` = kode rumus yang sedang
	 * diubah (rujukan melingkar); kosongkan untuk rumus baru.
	 */
	testFormula(pltaId: string, formula: TagFormula, code?: string): Promise<FormulaTestResult>;
	/**
	 * Khusus admin. Membaca sumber REST / OPC UA dari isian form tanpa menyimpan
	 * (`POST /tags/uji`). OPC dibaca lewat sesi subscriber yang sudah berjalan;
	 * node yang belum dilanggan bisa ±14 detik.
	 */
	testTagSource(input: TagSourceTestInput): Promise<TagSourceTestResult>;
	/** Khusus admin. Uji tag REST / OPC UA tersimpan (`POST /tags/{id}/uji`), nonaktif pun bisa. */
	testSavedTag(tagId: string): Promise<TagSourceTestResult>;
}
