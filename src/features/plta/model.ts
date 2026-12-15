export interface PaginatedResult<TItem> {
	items: TItem[];
	total: number;
	page: number;
	limit: number;
	pages: number;
}

export interface ListParams {
	page: number;
	limit: number;
	search?: string;
}

export interface RiverBasin {
	id: string;
	code: string;
	name: string;
	description: string | null;
}

export interface Plant {
	id: string;
	code: string;
	name: string;
	riverBasinId: string;
	latitude: number | null;
	longitude: number | null;
	capacityMw: number | null;
	description: string | null;
	isActive: boolean;
	bebanToOutflowNum: number;
	bebanToOutflowDen: number;
	/**
	 * Posisi di SEMUA daftar dan unduhan PLTA (1 = teratas; urutan daftar
	 * client). `null` = belum diberi posisi: server menaruhnya sesudah yang
	 * berurutan, menurut kode. Server sudah mengurutkan; FE tidak mengurutkan
	 * ulang (Swagger 12 Nov 2026).
	 */
	order: number | null;
	constants: Record<string, unknown>;
}

/** Isian Wilayah Sungai baru (`POST /wilayah-sungai`). `code` unik, maks. 32 karakter. */
export interface RiverBasinInput {
	code: string;
	name: string;
	description: string | null;
}

/** Kode Wilayah Sungai tidak bisa diubah setelah dibuat. */
export type RiverBasinChanges = Partial<Pick<RiverBasinInput, 'name' | 'description'>>;

/**
 * Isian PLTA (`POST /plta`). `constants` sengaja tidak ada: server menimpanya
 * UTUH, jadi form identitas tidak pernah mengirimnya — konstanta diatur
 * terpisah setelah daftar kuncinya dipastikan.
 */
export interface PlantInput {
	code: string;
	name: string;
	riverBasinId: string;
	latitude: number | null;
	longitude: number | null;
	capacityMw: number | null;
	description: string | null;
	isActive: boolean;
	bebanToOutflowNum: number;
	bebanToOutflowDen: number;
	/** `null` = tanpa posisi (PLTA baru tampil paling akhir). */
	order: number | null;
}

/** Hanya bidang yang berubah; kode PLTA tidak bisa diubah setelah dibuat. */
export type PlantChanges = Partial<Omit<PlantInput, 'code'>>;

/** Cara inflow dihitung bila PLTA tidak punya sensor inflow aktif. */
export type InflowFormula = 'water_balance_full' | 'delta_only';
/** Inflow yang dipakai estimasi waktu limpas. */
export type InflowProjectionSource = 'water_balance' | 'measured' | 'debit_sungai_hulu';

export interface SwcUnitRow {
	unit: number;
	swc: number;
}

export interface DmnUnitRow {
	unit: number;
	dmn_mw: number;
}

/**
 * Konstanta PLTA yang bisa diubah lewat `PATCH /plta/{id}/constants` (Swagger
 * 10 Des 2026, skema `KonstantaUbah`). Kuncinya sengaja memakai nama server,
 * sama dengan `Plant.constants`: ini kamus konstanta backend, bukan bidang
 * form. `swc_units`/`dmn_units` = daftar UTUH kunci itu.
 */
export interface PlantConstants {
	tma_limpas: number;
	tma_mol: number;
	tma_tailrace: number;
	tma_hilir_maks: number;
	swc: number;
	unit_capacity_mw: number;
	n_units: number;
	inflow_formula: InflowFormula;
	inflow_projection_source: InflowProjectionSource;
	swc_units: SwcUnitRow[];
	dmn_units: DmnUnitRow[];
}

export type PlantConstantKey = keyof PlantConstants;

/**
 * Hanya kunci yang dikirim yang berubah; `null` MENGHAPUS kuncinya. Kunci di
 * luar daftar ini ditolak server `422`.
 */
export type PlantConstantChanges = {
	[K in PlantConstantKey]?: PlantConstants[K] | null;
};

export type PlantTagProtocol = 'opcua' | 'modbus' | 'sql' | 'rest' | 'upload' | 'derived';

export interface PlantTag {
	id: string;
	pltaId: string;
	parameter: string;
	station: string;
	protocol: PlantTagProtocol;
	address: string;
	httpHeaders: Record<string, string>;
	valuePath: string | null;
	timestampPath: string | null;
	scale: number;
	offset: number;
	unit: string;
	enabled: boolean;
	/** Nama tampilan tag; `null` bila belum diberi. */
	label: string | null;
	/** Batas bawah kelayakan pembacaan; `null` = tanpa batas di sisi itu. */
	minValid: number | null;
	maxValid: number | null;
	panel: TagPanel | null;
	/** Rumus kustom (tag `derived` beralamat `rumus`); `null` untuk tag lain. */
	formula: TagFormula | null;
}

/**
 * Rentang pembacaan yang dianggap sah. Server menerimanya sebagai satu
 * kesatuan: mengirim satu sisi saja tetap menimpa sisi lain menjadi `null`.
 */
export interface TagBounds {
	minValid: number | null;
	maxValid: number | null;
}

/** Satu parameter dari `GET /parameter`: nama tampilan resmi dan satuannya. */
export interface ParameterInfo {
	key: string;
	label: string;
	unit: string | null;
	/** `telemetri` · `prakiraan` · `konstanta` · `rencana` · `rumus`. */
	group: string;
}

/**
 * Protokol yang boleh didaftarkan admin. Sejak Swagger 9 Nov 2026 termasuk
 * `derived` (formulasi, dihitung server tiap jam): debit unit dari SWC
 * (`computed:swc`) dan rumus kustom (`rumus`).
 */
export type TagInputProtocol = PlantTagProtocol;

/** Cara variabel rumus membaca deret (`GET /tags/rumus/kamus` › `ambil`). */
export type TagFormulaTake = 'terbaru' | 'rata_jam' | 'harian';

/** Sumber nilai satu variabel rumus: deret PLTA yang sama, atau konstanta efektif PLTA. */
export type TagFormulaVariable =
	| {
			kind: 'series';
			parameter: string;
			/** `''` = tanpa station. */
			station: string;
			take: TagFormulaTake;
			/** Pengganti bila deret kosong; `null` = rumus tak dihitung jam itu. */
			fallback: number | null;
	  }
	| { kind: 'constant'; constant: string };

/** Rumus kustom (`DefinisiRumus`): ekspresi + variabel yang dipakainya. */
export interface TagFormula {
	expression: string;
	variables: Record<string, TagFormulaVariable>;
}

/** Bahan pembangun rumus dari `GET /tags/rumus/kamus`; statis per rilis server. */
export interface FormulaDictionary {
	functions: { name: string; description: string }[];
	operators: string[];
	takeModes: { name: string; description: string }[];
	/** Kunci konstanta angka PLTA, mis. `swc`, `tma_limpas`. */
	constants: string[];
	/** Batas server, mis. jumlah variabel dan panjang ekspresi. */
	limits: Record<string, number>;
	/** Regex kode rumus (= `station` tag). */
	codePattern: string;
	/** Regex nama variabel. */
	variablePattern: string;
	example: TagFormula;
}

/** Hasil `POST /tags/rumus/uji`: rumus dihitung dengan data SAAT INI, tanpa menyimpan. */
export interface FormulaTestResult {
	/** `null` bila ada masalah. */
	value: number | null;
	/** Jam acuan (awal jam berjalan, WIB). */
	time: string;
	variables: {
		name: string;
		value: number | null;
		time: string | null;
		source: 'deret' | 'bawaan' | 'konstanta' | 'kosong';
	}[];
	/** Kosong = siap disimpan. */
	problems: string[];
}

/**
 * Sumber yang diuji lewat `POST /tags/uji` tanpa menyimpan apa pun (Swagger
 * 15 Des 2026, dokumen integrasi §12.2). Hanya REST dan OPC UA; aturannya
 * sama dengan `POST /tags`.
 */
export interface TagSourceTestInput {
	protocol: 'rest' | 'opcua';
	address: string;
	httpHeaders: Record<string, string> | null;
	valuePath: string | null;
	timestampPath: string | null;
	/** Khusus REST: sub-path pembeda tiap elemen respons list, untuk mencari `valuePath`. */
	listKey: string | null;
	scale: number;
	offset: number;
	minValid: number | null;
	maxValid: number | null;
}

export type TagSourceQuality = 'good' | 'impossible' | 'uncertain' | 'bad';

/**
 * Hasil `POST /tags/uji` dan `POST /tags/{id}/uji` (`HasilUjiTag`). Kegagalan
 * DI SUMBER (HTTP 4xx/5xx, `value_path` meleset, node tak dikenal) tetap
 * respons sukses dengan `isSuccess: false`.
 */
export interface TagSourceTestResult {
	/** `true` = nilai terbaca dan akan tersimpan sebagai bacaan (cek juga `quality`). */
	isSuccess: boolean;
	protocol: 'rest' | 'opcua';
	rawValue: number | null;
	/** Nilai yang AKAN tersimpan: mentah × skala + offset. */
	value: number | null;
	quality: TagSourceQuality | null;
	sourceTime: string | null;
	durationMs: number;
	/** Vonis siap tampil, ditampilkan apa adanya. */
	message: string;
	details: {
		httpStatus: number | null;
		/** REST: isi respons, maks. 2.000 karakter. */
		excerpt: string | null;
		/** REST + `listKey`: satu baris per elemen respons list. */
		list: string[] | null;
		/** OPC UA: StatusCode, mis. `Good`, `BadNodeIdUnknown`, `Timeout`. */
		status: string | null;
		valueType: string | null;
	};
}

/** Panel Hidrologi Harian tempat parameter ini tampil; `null` = tidak di panel. */
export type TagPanel = 'hulu' | 'dam' | 'hilir';

/**
 * Isian tag baru (`POST /tags`, khusus admin): sumber data untuk satu
 * kombinasi (PLTA, parameter, station). Bidang REST hanya berlaku untuk
 * protokol `rest` — server menolaknya di protokol lain.
 */
export interface TagInput {
	pltaId: string;
	parameter: string;
	station: string;
	label: string | null;
	protocol: TagInputProtocol;
	address: string;
	httpHeaders: Record<string, string> | null;
	valuePath: string | null;
	timestampPath: string | null;
	scale: number;
	offset: number;
	unit: string | null;
	minValid: number | null;
	maxValid: number | null;
	enabled: boolean;
	panel: TagPanel | null;
	/** Hanya untuk tag `derived` beralamat `rumus`; `null` untuk tag lain. */
	formula: TagFormula | null;
}

/**
 * Perubahan tag (`PATCH /tags/{id}`, Swagger 10 Des 2026): hanya bidang yang
 * dikirim. Identitas (PLTA, parameter, station) tidak bisa diubah — riwayat
 * bacaan berkunci identitas itu.
 */
export type TagChanges = Partial<Omit<TagInput, 'pltaId' | 'parameter' | 'station'>>;

/** Satu protokol dari `GET /protocol`: aturan isian dan status kliennya di server. */
export interface ProtocolInfo {
	key: PlantTagProtocol;
	label: string;
	description: string;
	addressFormat: string;
	addressExamples: string[];
	/** Kapan tag baru/diubah mulai terbaca. */
	effective: string;
	/** `false` = klien protokol ini tidak menyala di server: tag boleh didaftarkan tapi tak terbaca. */
	active: boolean;
	/** REST saja: nama `${NAMA}` yang boleh dipakai di header. */
	envPlaceholders: string[];
}

export interface PlantTagListParams extends ListParams {
	protocol?: PlantTagProtocol;
	enabled?: boolean;
}

/**
 * Skema debit unit turbin (Swagger 15 Des 2026): `debit_terukur` = debit dari
 * meter realtime, SWC dihitung darinya; `swc_konstan` = SWC tetap, debit =
 * beban × SWC ÷ 3,6.
 */
export type FlowScheme = 'debit_terukur' | 'swc_konstan';

/** Protokol meter debit yang boleh dipakai `debit_terukur`. */
export type FlowMeterProtocol = 'opcua' | 'modbus' | 'sql' | 'rest';

export interface FlowSchemeUnit {
	unit: number;
	/** Station deret debit unit, `T<n>`. */
	station: string;
	/** `null` = unit belum punya sumber debit (tag tak ada/nonaktif, atau diisi operator). */
	scheme: FlowScheme | null;
	/** Meter yang sedang dibaca (`debit_terukur`). */
	source: { protocol: string; address: string } | null;
	/** SWC acuan [m³/kWh]: `swc_units[n]`, cadangan `swc` PLTA. */
	referenceSwc: number | null;
	referenceSwcOrigin: 'swc_units' | 'swc' | null;
	/** `null` = tak ada tag beban per unit; `active: false` = debit/SWC unit tak terhitung. */
	load: { station: string; active: boolean } | null;
	/** Bacaan sah terakhir dalam 7 hari; `null` = meter mati / belum pernah terisi. */
	lastFlow: { time: string; value: number } | null;
	/**
	 * Alamat meter yang disimpan saat unit dialihkan ke `swc_konstan`.
	 * `active: true` = kembali ke `debit_terukur` tanpa alamat memakainya lagi.
	 */
	meterBackup: { protocol: string; address: string; active: boolean } | null;
	note: string;
}

export interface PlantFlowSchemes {
	pltaId: string;
	units: FlowSchemeUnit[];
	/** Hanya sesudah `PUT`, mis. tag beban unit tak aktif. */
	warnings: string[];
}

/** Alamat meter untuk peralihan ke `debit_terukur` (aturan sama dengan `POST /tags`). */
export interface FlowMeterSource {
	protocol: FlowMeterProtocol;
	address: string;
	scale?: number;
	offset?: number;
	valuePath?: string | null;
	timestampPath?: string | null;
}

export interface FlowSchemeChange {
	scheme: FlowScheme;
	/** Hanya untuk `debit_terukur`; boleh dihilangkan bila meter lama masih sah. */
	source?: FlowMeterSource;
}

/** Nomor unit → skema tujuan. Parsial: unit yang tak disebut tidak berubah. */
export type FlowSchemeChanges = Record<number, FlowSchemeChange>;
