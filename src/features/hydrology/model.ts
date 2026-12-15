import type { AchievementStatusLabels } from './energy-unit';

export type NullableMetric = number | null;

export type DashboardMetricSource = 'measured' | 'derived' | 'plan' | 'constant';

/** Tujuan isian manual sebuah metrik. `null` bila baris itu tidak bisa diisi. */
export interface DashboardMetricInput {
	parameter: string;
	station: string;
}

export interface DashboardStationMetric {
	station: string;
	label: string;
	value: NullableMetric;
	time: string | null;
	/** Tujuan isian stasiun ini sendiri, mis. pintu spillway G1. */
	input: DashboardMetricInput | null;
}

export interface DashboardMetric {
	value: NullableMetric;
	/** Diisi server; `null` berarti baris ini tidak punya jalur isian manual. */
	input: DashboardMetricInput | null;
	unit: string | null;
	label: string;
	time: string | null;
	source: DashboardMetricSource;
	stations: DashboardStationMetric[] | null;
	/** `true` = disembunyikan operator untuk PLTA ini; tidak boleh dirender. */
	hidden: boolean;
	/**
	 * Posisi di panelnya (0 = teratas) menurut pengaturan PLTA ini. `null` bila
	 * server tidak mengirimnya; layar lalu memakai urutan bawaannya sendiri.
	 */
	order: number | null;
	/**
	 * Hanya dibawa metrik penyebut (`dmn_beban_penuh`), bukan seluruh metrik —
	 * karena itu opsional. `unit` bila dihitung dari unit terpilih, `manual`
	 * bila operator mengisi DMN sendiri.
	 */
	mode?: string | null;
	/** Nomor unit yang ikut dihitung saat `mode` = `unit`. */
	units?: number[] | null;
	/**
	 * Jadwal rencana sehari penuh, 48 slot setengah jam (00:00–23:30). Hanya
	 * pada rencana debit turbin per unit; `value` metrik = slot yang berlaku.
	 */
	schedule?: DashboardScheduleSlot[];
}

export interface DashboardScheduleSlot {
	/** Awal slot, ISO-8601 +07:00. */
	time: string;
	/** `null` = belum ada rencana pada slot ini. */
	value: NullableMetric;
}

export type DashboardMetricGroup = Record<string, DashboardMetric>;

export interface DmnUnit {
	unit: number;
	dmnMw: number;
}

/**
 * Penyebut DMN untuk Service Hour Full Load dan metrik "thd target".
 *
 * Keduanya saling meniadakan — `dmnMw` menang di server bila diisi. Operator
 * biasanya cukup memilih unit; `dmnMw` untuk kasus DMN nyata tidak sama dengan
 * penjumlahan unit, mis. derating atau hasil uji kinerja.
 */
export interface DailyHydrologyParams {
	date?: string;
	units?: number[];
	dmnMw?: number;
}

export interface DailyHydrologyPanel {
	daily: DailyHydrology | null;
	/** Dari objek `plta`, tetap ada walau `daily` kosong. */
	dmnUnits: DmnUnit[];
	/**
	 * Konstanta yang BERLAKU (`plta.constants`): nilai dasar `GET /plta` yang
	 * ditimpa unggahan `const_*` ber-`time` terbaru. Dibaca sheet Konstanta.
	 */
	effectiveConstants: Record<string, unknown> | null;
}

export interface DailyHydrology {
	date: string;
	constants: Record<string, unknown> | null;
	upstream: DashboardMetricGroup;
	dam: DashboardMetricGroup;
	downstream: DashboardMetricGroup;
	pendingFormulas: string[];
}

/**
 * Empat gambar peta BMKG per bulan. Prediksi = prakiraan BMKG; realisasi =
 * analisis BMKG sesudah bulannya berjalan.
 */
export type MonthlyHydrologyImageKind =
	| 'prediksi_sifat_hujan'
	| 'prediksi_curah_hujan'
	| 'realisasi_sifat_hujan'
	| 'realisasi_curah_hujan';

/** `null` = server belum bisa menilai (prediksi atau targetnya kosong). */
export type AchievementStatus = 'achieved' | 'not-achieved' | null;

export interface MonthlyAchievement {
	/** Prediksi ÷ target × 100, dihitung server. */
	percentage: NullableMetric;
	status: AchievementStatus;
}

export interface MonthlyHydrology {
	id: string | null;
	pltaId: string;
	year: number;
	month: number;
	hydrologyPrediction: string | null;
	/** Target kondisi hidrologi (Swagger 15 Des 2026). */
	hydrologyTarget: string | null;
	hydrologyActual: string | null;
	/** Path gambar per jenis; terisi bila gambarnya sudah diunggah. */
	images: Record<MonthlyHydrologyImageKind, string | null>;
	/** Energi bulan berjalan: prediksi ketersediaan energi primer, target, realisasi. */
	predictedProductionMwh: NullableMetric;
	targetProductionMwh: NullableMetric;
	actualProductionMwh: NullableMetric;
	/** Akumulasi: prediksi, target, dan realisasi. */
	predictedAccumulatedMwh: NullableMetric;
	targetAccumulatedMwh: NullableMetric;
	actualAccumulatedMwh: NullableMetric;
	/** Pasangan bulan berjalan: prediksi produksi ÷ target produksi. */
	monthlyAchievement: MonthlyAchievement;
	/** Pasangan akumulasi: prediksi akumulasi ÷ target akumulasi. */
	accumulatedAchievement: MonthlyAchievement;
	/**
	 * Pasangan realisasi ÷ target, bulan berjalan dan akumulasi, beserta status
	 * dari server (Swagger 8 Des 2026; dulu hanya persentase). Status `null` =
	 * realisasi atau targetnya belum diisi.
	 */
	actualMonthlyAchievement: MonthlyAchievement;
	actualAccumulatedAchievement: MonthlyAchievement;
	/** Teks kesimpulan dari server (`label_status`), dengan cadangan FE. */
	statusLabels: AchievementStatusLabels;
	/** Satuan angka energi dari server (`satuan`), cadangan `GWh`. */
	energyUnit: string;
	/**
	 * Inflow rata-rata bulan itu (m³/s), diisi manual; tanpa akumulasi dan
	 * hanya per PLTA (Swagger 15 Des 2026).
	 */
	predictedInflow: NullableMetric;
	targetInflow: NullableMetric;
	actualInflow: NullableMetric;
	inflowAchievement: MonthlyAchievement;
	actualInflowAchievement: MonthlyAchievement;
	inflowUnit: string;
}

/**
 * Satu bulan TOTAL seluruh PLTA (`GET /hydrology/monthly/total`). Persentase
 * dan statusnya dihitung server atas PLTA yang dapat dinilai saja, bukan dari
 * kedua total — total realisasi dan target bisa berasal dari PLTA berbeda.
 */
export type MonthlyHydrologyTotalRow = Omit<
	MonthlyHydrology,
	| 'id'
	| 'pltaId'
	| 'hydrologyPrediction'
	| 'hydrologyTarget'
	| 'hydrologyActual'
	| 'predictedInflow'
	| 'targetInflow'
	| 'actualInflow'
	| 'inflowAchievement'
	| 'actualInflowAchievement'
	| 'inflowUnit'
> & {
	/** Jumlah PLTA penyumbang tiap angka energi, per kunci model (`targetProductionMwh`, …). */
	plantCounts: Partial<Record<MonthlyEnergyKey, number>>;
};

export interface MonthlyHydrologyTotal {
	/** PLTA terdaftar — pembanding `plantCounts`. */
	registeredPlantCount: number | null;
	/** Hanya bulan yang pernah diisi di PLTA mana pun, terurut bulan. */
	rows: MonthlyHydrologyTotalRow[];
}

export interface OverviewAverage {
	value: number | null;
	/** Jumlah data yang ikut dihitung — rata-rata atas sedikit data bukan angka gabungan. */
	count: number;
}

/**
 * Satu blok pencapaian overview. Dua persentase sengaja disimpan terpisah:
 * `aggregatePercent` (total prediksi ÷ total target) adalah angka gabungan
 * sesungguhnya, sedangkan `averagePercent` memberi bobot sama pada PLTA 1 MW
 * dan 179 MW.
 */
export interface OverviewAchievement {
	averagePercent: OverviewAverage;
	aggregatePercent: number | null;
	totalPredictedMwh: number;
	totalTargetMwh: number;
	achievedCount: number;
	notAchievedCount: number;
	/** Data yang prediksi/targetnya belum diisi. Bukan "tidak tercapai". */
	unassessedCount: number;
	/** PLTA di balik ketiga hitungan di atas (prediksi vs target). */
	plants: OverviewPlantsByStatus;
	/**
	 * Bulan pertama/terakhir yang dirangkum, `YYYY-MM`; `null` bila server tidak
	 * menyebutnya. Blok akumulasi = satu bulan (yang terakhir berdata), jadi
	 * awal = akhir, walau periode yang diminta sebuah rentang.
	 */
	periodStart: string | null;
	periodEnd: string | null;
	/** Realisasi ÷ target. */
	actual: OverviewActualAchievement;
}

/**
 * Pencapaian realisasi terhadap target seluruh PLTA. Penyebutnya target PLTA
 * yang realisasinya sudah terisi (`totalTargetMwh` di sini), bukan seluruh
 * target — realisasi biasanya baru terisi sebagian PLTA.
 */
export interface OverviewActualAchievement {
	averagePercent: OverviewAverage;
	aggregatePercent: number | null;
	totalActualMwh: number;
	totalTargetMwh: number;
	/** Hitungan status realisasi per baris PLTA, dinilai server. */
	achievedCount: number;
	notAchievedCount: number;
	/** Realisasi atau targetnya belum diisi. Bukan "tidak tercapai". */
	unassessedCount: number;
	/** PLTA di balik ketiga hitungan di atas (realisasi vs target). */
	plants: OverviewPlantsByStatus;
}

/** Satu baris PLTA-bulan di daftar status overview. */
export interface OverviewPlantAchievement {
	pltaId: string;
	code: string;
	/** Nama unit tanpa awalan PLTA/PLTM, dari server. */
	name: string;
	/** `YYYY-MM`. */
	period: string;
	/** `null` = belum dinilai. */
	percent: number | null;
	/** Prediksi atau realisasi yang dinilai (GWh). */
	value: number | null;
	target: number | null;
}

export interface OverviewPlantsByStatus {
	achieved: OverviewPlantAchievement[];
	notAchieved: OverviewPlantAchievement[];
	unassessed: OverviewPlantAchievement[];
}

/** Keenam angka energi bulanan. */
export type MonthlyEnergyKey = OverviewAverageKey;

/** Keenam angka energi yang dirata-ratakan overview. */
export type OverviewAverageKey =
	| 'predictedProductionMwh'
	| 'targetProductionMwh'
	| 'actualProductionMwh'
	| 'predictedAccumulatedMwh'
	| 'targetAccumulatedMwh'
	| 'actualAccumulatedMwh';

/**
 * Ringkasan hidrologi bulanan SELURUH PLTA untuk satu periode, dalam dua blok
 * berbentuk sama: `monthly` (produksi bulan berjalan) dan `accumulated`
 * (akumulasi).
 */
export interface MonthlyHydrologyOverview {
	year: number;
	/** `null` = sepanjang tahun. */
	month: number | null;
	rowCount: number;
	plantCount: number;
	monthly: OverviewAchievement;
	accumulated: OverviewAchievement;
	averages: Record<OverviewAverageKey, OverviewAverage>;
	statusLabels: AchievementStatusLabels;
	energyUnit: string;
}

/**
 * Periode hidrologi bulanan. Aturan rentang mengikuti server: `month` kosong =
 * Januari; `endYear` kosong = `year`; `endMonth` kosong = `month` (satu
 * bulan), atau Desember bila `month` juga kosong. Maksimal 60 bulan.
 */
export interface HydrologyPeriod {
	year: number;
	month?: number;
	endYear?: number;
	endMonth?: number;
}

/** Satu bulan pada grafik akumulasi. Bulan yang belum diisi bernilai `null`, bukan 0. */
export interface MonthlyAccumulationPoint {
	/** `YYYY-MM`. */
	period: string;
	year: number;
	month: number;
	targetMwh: NullableMetric;
	actualMwh: NullableMetric;
	/** Berapa PLTA yang menyumbang tiap seri; 0 atau 1 bila grafiknya satu PLTA. */
	targetPlantCount: number;
	actualPlantCount: number;
	/** Teks server, mis. `s.d. Bulan Maret 2026`; untuk tooltip. */
	throughLabel: string | null;
}

/**
 * Target vs realisasi akumulasi produksi per bulan. Tanpa `pltaId`, nilainya
 * JUMLAH seluruh PLTA — dan `*PlantCount` wajib diperiksa sebelum kedua seri
 * dibandingkan: realisasi yang baru diisi 10 dari 13 PLTA tampak jauh di bawah
 * target 13 PLTA padahal hanya belum lengkap.
 */
export interface MonthlyAccumulationChart {
	pltaId: string | null;
	registeredPlantCount: number;
	points: MonthlyAccumulationPoint[];
}

/** Satu metrik panel harian beserta status sembunyi dan urutannya untuk satu PLTA. */
export interface DailyMetricVisibility {
	key: string;
	panel: DailyReportPanel;
	label: string;
	hidden: boolean;
	/** `true` = posisinya pernah diatur untuk PLTA ini; `false` = posisi bawaan. */
	isCustomOrder: boolean;
	/** Nama bawaan sistem, dipakai lagi bila nama khusus dihapus. */
	defaultLabel: string;
	/** `true` = nama khusus dari admin sedang berlaku. */
	isLabelCustom: boolean;
}

/**
 * Ganti nama, parsial: kunci yang tidak disebut tidak berubah, `null`
 * mengembalikan ke nama bawaan. Dipakai nama metrik harian (per PLTA) dan
 * nama bidang bulanan (seluruh PLTA).
 */
export type LabelChanges = Record<string, string | null>;

/** Satu bidang hidrologi bulanan beserta namanya (`GET /hydrology/monthly/labels`). */
export interface MonthlyFieldLabel {
	key: string;
	/** Nama dasar yang berlaku, tanpa akhiran "s.d. Bulan …". */
	label: string;
	defaultLabel: string;
	isCustom: boolean;
	/** `true` = sistem menambahkan "s.d. Bulan <X>" di belakang nama ini. */
	isAccumulated: boolean;
	updatedBy: string | null;
	updatedAt: string | null;
}

export interface MonthlyFieldLabels {
	customCount: number;
	fields: MonthlyFieldLabel[];
}

/**
 * Perubahan tata letak panel harian, keduanya parsial. `hidden`: kunci yang
 * tidak disebut tidak berubah. `order`: urutan per panel dari atas ke bawah;
 * panel yang tidak disebut tidak berubah, `[]` mengembalikan panel itu ke
 * urutan bawaan server.
 */
export interface DailyLayoutChanges {
	hidden?: Record<string, boolean>;
	order?: Partial<Record<DailyReportPanel, string[]>>;
}

/** Seluruh metrik panel harian satu PLTA, urut seperti tampil di panel. */
export interface DailyVisibility {
	pltaId: string;
	hiddenCount: number;
	metrics: DailyMetricVisibility[];
}

/** Hasil unggah Excel harian seluruh PLTA. */
export interface DailyHydrologyExcelResult {
	processedRows: number;
	/** Jumlah nilai (PLTA × tanggal × parameter) yang tersimpan. */
	writtenPoints: number;
	pltaCodes: string[];
	/** Tanggal-tanggal yang tersentuh, `YYYY-MM-DD`. */
	periods: string[];
	/** Sel kosong yang diisi nilai sebelumnya; nol bila mode `skip`. */
	inheritedPoints: number;
}

/**
 * Perlakuan sel kosong saat unggah Excel harian. `skip` (bawaan server): tidak
 * menimpa apa pun. `carry-forward`: mewarisi nilai terisi terakhir pada kolom
 * dan PLTA yang sama, diurut waktu.
 */
export type DailyEmptyCellMode = 'skip' | 'carry-forward';

/**
 * Baris template harian per (PLTA, tanggal): `daily` satu baris (bawaan),
 * `hourly` 24 baris (jam 0–23), `half-hourly` 48 baris (00.00–23.30, sejak
 * 12 Des 2026 — rencana debit turbin per unit diisi per setengah jam).
 */
export type DailyTemplateRows = 'daily' | 'hourly' | 'half-hourly';

export interface DailyTemplateOptions {
	rows?: DailyTemplateRows;
}

export interface DailyExcelUploadOptions {
	emptyCells?: DailyEmptyCellMode;
}

/** Panel laporan harian. `dam` = BENDUNGAN di layar. */
export type DailyReportPanel = 'hulu' | 'dam' | 'hilir';

/**
 * Cakupan laporan Excel hidrologi. `month` kosong = setahun penuh, `pltaId`
 * kosong = seluruh PLTA.
 */
export interface HydrologyReportScope {
	year: number;
	month?: number;
	pltaId?: string;
}

/** Laporan bulanan mendukung rentang; laporan harian tidak. */
export interface MonthlyReportScope extends HydrologyReportScope {
	endYear?: number;
	endMonth?: number;
}

export interface DailyHydrologyReportScope extends HydrologyReportScope {
	/** Kosong = ketiga panel, masing-masing satu lembar. */
	panel?: DailyReportPanel;
}

export interface UpsertMonthlyHydrologyInput {
	pltaId: string;
	year: number;
	month: number;
	hydrologyPrediction?: string;
	hydrologyTarget?: string;
	hydrologyActual?: string;
	predictedInflow?: number;
	targetInflow?: number;
	actualInflow?: number;
	predictedProductionMwh?: number;
	targetProductionMwh?: number;
	actualProductionMwh?: number;
	predictedAccumulatedMwh?: number;
	targetAccumulatedMwh?: number;
	actualAccumulatedMwh?: number;
}

/**
 * Gambar prakiraan hujan adalah produk regional, bukan pengukuran per
 * pembangkit: peta
 * Agustus 2026 sama saja dilihat dari Mrica, Wonogiri, atau Jelok. Karena itu
 * kuncinya `(tahun, bulan, jenis)` tanpa `pltaId` — satu unggahan berlaku untuk
 * seluruh PLTA, termasuk PLTA yang ditambahkan setelahnya.
 */
export interface UploadMonthlyHydrologyImageInput {
	year: number;
	month: number;
	kind: MonthlyHydrologyImageKind;
	file: File;
}

/** Ringkasan hasil `POST /hydrology/monthly/excel` — dilaporkan setelah tersimpan. */
export interface MonthlyHydrologyExcelResult {
	processedRows: number;
	created: number;
	updated: number;
	pltaCodes: string[];
	periods: string[];
}

/**
 * Satu baris bermasalah dari berkas yang ditolak. Impornya atomik: bila daftar
 * ini terisi, tidak ada satu pun baris yang tersimpan.
 */
export interface MonthlyHydrologyExcelRowError {
	row: number;
	pltaCode: string | null;
	message: string;
}
