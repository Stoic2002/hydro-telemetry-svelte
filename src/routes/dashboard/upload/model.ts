import { formatDayMonthYearWIB } from '$shared/lib/date';
import type { DailyTemplateRows } from '$features/hydrology';
import type { Plant, UploadTab } from '$features/plta';
import type { ElevationCurveSummary } from '$features/uploads';

/**
 * Aturan murni halaman Upload.
 *
 * Dipisah dari komponen supaya bisa diuji tanpa merender halaman: ketiganya
 * gagal secara diam-diam kalau salah — tab terbuka di posisi yang keliru, berkas
 * terunggah untuk PLTA yang salah, atau tombol unduh mati padahal rentangnya
 * sah.
 */

/**
 * `hint` = keterangan tambahan tab itu, tampil sebagai (i) di samping kalimat
 * kepala halaman (permintaan tim 9 Nov 2026: penjelasan lewat hover). Dulu
 * paragraf pembuka di atas kotak unggah yang sebagian mengulang `description`.
 */
export const UPLOAD_TABS: {
	value: UploadTab;
	label: string;
	description: string;
	hint?: string;
}[] = [
	{
		value: 'excel',
		label: 'Excel Bulanan',
		description:
			'Unggah satu berkas Excel untuk mengisi ringkasan hidrologi bulanan seluruh PLTA sekaligus'
	},
	{
		value: 'harian',
		label: 'Excel Harian',
		description:
			'Unggah satu berkas Excel untuk mengisi nilai harian manual seluruh PLTA sekaligus',
		hint: 'Untuk rencana dan realisasi yang tidak datang dari sensor.'
	},
	{
		value: 'prakiraan',
		label: 'Gambar Hujan',
		description:
			'Unggah gambar prediksi dan realisasi curah hujan serta sifat hujan bulanan untuk seluruh PLTA',
		hint: 'Mengunggah ulang periode dan jenis yang sama menggantikan gambar sebelumnya. Hapus hanya bila gambar salah terunggah dan penggantinya belum ada.'
	},
	{
		value: 'eva',
		label: 'Input EVA',
		description: 'Unggah data elevasi dan volume waduk untuk memperbarui kurva EVA satu PLTA',
		hint: 'Pilih PLTA-nya di panel kanan sebelum mengunggah. Template wajib berisi kolom Elevasi, Volume, dan Area, dan sudah berisi kurva tersimpan.'
	}
];

const DEFAULT_TAB: UploadTab = 'excel';

/** Tab dari `?tab=`. Nilai tak dikenal jatuh ke tab pertama, bukan halaman kosong. */
export function parseUploadTab(value: string | null): UploadTab {
	return UPLOAD_TABS.some((tab) => tab.value === value) ? (value as UploadTab) : DEFAULT_TAB;
}

export function uploadTabMeta(tab: UploadTab): (typeof UPLOAD_TABS)[number] {
	return UPLOAD_TABS.find((item) => item.value === tab) ?? UPLOAD_TABS[0];
}

/**
 * PLTA untuk tab Input EVA: `?plta=` bila ada di katalog, selain itu PLTA
 * bawaan. Id asing tidak boleh membuat panel kosong — bookmark lama dan salah
 * ketik sama-sama berakhir di PLTA yang benar-benar ada.
 */
export function resolveEvaPlant(plants: Plant[], requestedId: string | null): Plant | undefined {
	const requested = requestedId ? plants.find((plant) => plant.id === requestedId) : undefined;

	return requested ?? plants.find((plant) => plant.isActive) ?? plants[0];
}

/** Batas server untuk satu template harian — pagar salah ketik. */
export const MAX_DAILY_TEMPLATE_RANGE_DAYS = 92;

/**
 * Rentang maksimum menurut baris per tanggal. Server membatasi 744 baris per
 * PLTA: per jam = 31 hari, per setengah jam = 15 hari (Swagger 13 Des 2026).
 */
export const DAILY_TEMPLATE_MAX_DAYS: Record<DailyTemplateRows, number> = {
	daily: MAX_DAILY_TEMPLATE_RANGE_DAYS,
	hourly: 31,
	'half-hourly': 15
};

export const DAILY_TEMPLATE_ROW_OPTIONS: { value: DailyTemplateRows; label: string }[] = [
	{ value: 'daily', label: 'Satu baris per tanggal' },
	{ value: 'hourly', label: 'Per jam (24 baris)' },
	{ value: 'half-hourly', label: 'Per setengah jam (48 baris)' }
];

const DAY_MS = 24 * 60 * 60 * 1_000;

/**
 * Alasan rentang tanggal template harian ditolak, atau `null` bila sah.
 * Diperiksa di klien supaya operator tidak menunggu unduhan yang sudah pasti
 * ditolak server dengan pesan yang sama.
 */
export function dailyTemplateRangeError(
	from: string,
	to: string,
	rows: DailyTemplateRows = 'daily'
): string | null {
	if (!from || !to) return 'Isi tanggal awal dan akhir.';

	const span = (Date.parse(to) - Date.parse(from)) / DAY_MS;
	if (!Number.isFinite(span)) return 'Tanggal tidak valid.';
	if (span < 0) return 'Tanggal akhir tidak boleh sebelum tanggal awal.';
	const maxDays = DAILY_TEMPLATE_MAX_DAYS[rows];
	if (span + 1 > maxDays) {
		return rows === 'daily'
			? `Rentang maksimal ${maxDays} hari.`
			: `Rentang maksimal ${maxDays} hari untuk template ${rows === 'hourly' ? 'per jam' : 'per setengah jam'}.`;
	}

	return null;
}

/** `hidrologi_harian_2026-09-01_sd_2026-09-30.xlsx` — rentangnya terbaca dari nama berkas. */
export function dailyTemplateFilename(
	from: string,
	to: string,
	rows: DailyTemplateRows = 'daily'
): string {
	const range = to === from ? from : `${from}_sd_${to}`;
	const suffix = { daily: '', hourly: '_per-jam', 'half-hourly': '_per-setengah-jam' }[rows];
	return `hidrologi_harian_${range}${suffix}.xlsx`;
}

/** Tanggal-tanggal hasil unggah dirangkum jadi satu rentang untuk dibaca operator. */
export function formatUploadedPeriods(periods: string[]): string {
	const sorted = [...periods].sort();
	const first = sorted.at(0);
	const last = sorted.at(-1);
	if (!first || !last) return '';

	return first === last
		? formatDayMonthYearWIB(first)
		: `${formatDayMonthYearWIB(first)} – ${formatDayMonthYearWIB(last)}`;
}

/**
 * Kurva **published** PLTA ini untuk tahun yang hendak diunggah. Sejak 9 Des
 * 2026 server mengembalikan kurva seperti itu ke **draft** bila diunggah ulang
 * tanpa Publish, sehingga kurvanya berhenti dipakai perhitungan volume sampai
 * di-publish lagi — dulu status lamanya dipertahankan. Panel memakainya untuk
 * memperingatkan operator sebelum menekan Unggah.
 */
export function publishedCurveForYear(
	curves: ElevationCurveSummary[] | undefined,
	pltaId: string,
	year: number
): ElevationCurveSummary | null {
	return (
		curves?.find(
			(curve) => curve.pltaId === pltaId && curve.year === year && curve.status === 'published'
		) ?? null
	);
}
