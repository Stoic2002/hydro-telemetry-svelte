import type {
	PlantTrendChart,
	PlantTrendDataItem,
	PlantTrendList,
	TrendPoint
} from '$features/trends';
import { chartValueDomain, minimumAxisSpan } from '$shared/utils/chart';

/**
 * Model tampilan grafik Tren & Grafik per PLTA (`GET /trends/plta/{id}/data`).
 *
 * Satu grafik = satu `grafik[]` dari server: item segrup digambar bersama, dan
 * tiap item bisa punya lebih dari satu deret (metrik per stasiun). Fungsi di
 * sini murni sehingga dapat diuji tanpa merender grafik.
 */

export interface TrendChartOption {
	/** Nilai `?grafik=`: kunci metrik item pertama grafik itu, mis. `tma_waduk`. */
	value: string;
	label: string;
	/** Nama metrik di dalamnya; kosong bila sama dengan `label`. */
	detail?: string;
	chart: PlantTrendChart;
}

/**
 * Pilihan grafik untuk pemilih, urut daftar admin. Satu pilihan = satu grafik
 * server, jadi pengelompokan admin tetap berlaku.
 *
 * Grafik tidak punya id sendiri; kunci metrik dipakai karena unik dalam satu
 * daftar dan terbaca di URL. Grafik tanpa item yang dikenal dilewati.
 *
 * Grafik bergrup membawa nama isinya: judulnya hanya nama grup ("Metrik A"),
 * dan klien mengira Kekeruhan Air Hilir tidak ada (17 Des 2026).
 */
export function trendChartOptions(list: PlantTrendList): TrendChartOption[] {
	const itemById = new Map(list.items.map((item) => [item.id, item]));

	return list.charts.flatMap((chart) => {
		const items = chart.itemIds.flatMap((id) => itemById.get(id) ?? []);
		if (items.length === 0) return [];

		const names = items.map((item) => item.label).join(', ');
		const detail = names === chart.title ? undefined : names;
		return [{ value: items[0].key, label: chart.title, detail, chart }];
	});
}

/**
 * Grafik untuk `?grafik=`. Dicari lewat kunci metrik mana pun di grafik —
 * bukan hanya item pertama — supaya tautan lama tetap kena walau admin
 * mengubah urutan di dalam grup.
 *
 * Tanpa kunci (atau kunci tak dikenal), bawaannya grafik pertama yang memuat
 * data sensor (`measured`), baru grafik pertama bila tidak ada. Item `plan`
 * dan `derived` sering kosong — Target TMA, misalnya, menunggu isian manual —
 * dan dulu membuka halaman berarti menatap kotak "Belum ada data" padahal
 * TMA Waduk tepat di bawahnya berdata. Data tiap grafik baru diminta setelah
 * dipilih, jadi sumber item adalah petunjuk terbaik yang sudah tersedia.
 */
export function selectTrendChart(
	list: PlantTrendList,
	options: readonly TrendChartOption[],
	key: string | null
): TrendChartOption | undefined {
	if (key) {
		const itemId = list.items.find((item) => item.key === key)?.id;
		const match = itemId && options.find((option) => option.chart.itemIds.includes(itemId));
		if (match) return match;
	}

	const measuredIds = new Set(
		list.items.filter((item) => item.source === 'measured').map((item) => item.id)
	);
	return (
		options.find((option) => option.chart.itemIds.some((id) => measuredIds.has(id))) ?? options[0]
	);
}

/**
 * Urutan warna deret di satu grafik, bukan urutan token: token 1 (cyan), 2
 * (biru), dan 4 (cyan tua) serumpun, dan memakainya berurutan membuat TMA
 * Waduk dan Inflow sama-sama biru (temuan QA T14, 4 Nov 2026). Deret yang
 * bersebelahan kini selalu berbeda rona: cyan, amber, ungu, hijau, biru, cyan
 * tua. Token-nya sendiri tidak diubah karena dipakai Forecasting dan peta.
 */
export const TREND_SERIES_COLORS = [
	'var(--color-chart-series-1)',
	'var(--color-chart-series-5)',
	'var(--color-chart-series-3)',
	'var(--color-chart-series-6)',
	'var(--color-chart-series-2)',
	'var(--color-chart-series-4)'
];

export type TrendAxis = 'left' | 'right';

export interface TrendSeriesStats {
	latest: TrendPoint;
	average: number;
	minimum: number;
	maximum: number;
}

export interface TrendSeriesView {
	/** Unik dalam satu grafik: `<id item>:<indeks deret>`. */
	id: string;
	/** Kunci metrik item asalnya, mis. `tma_waduk`. */
	itemKey: string;
	name: string;
	unit: string | null;
	color: string;
	/** Satuan kedua dalam grup digambar di sumbu kanan. */
	axis: TrendAxis;
	/** `sumber: plan` = satu nilai per tanggal; digambar sebagai garis tangga. */
	isStep: boolean;
	isRainfall: boolean;
	points: TrendPoint[];
	stats: TrendSeriesStats | null;
	isTruncated: boolean;
}

export interface TrendChartDatum {
	time: Date;
	iso: string;
	/** Nilai asli per id deret; tidak ada kunci = tidak ada titik pada waktu ini. */
	values: Record<string, number>;
}

export interface TrendChartView {
	title: string;
	series: TrendSeriesView[];
	leftUnit: string | null;
	rightUnit: string | null;
	leftDomain: [number, number];
	rightDomain: [number, number] | null;
	/** Hanya satu deret curah hujan: digambar sebagai batang. */
	isBarChart: boolean;
	hasData: boolean;
	/** Item yang belum berdata pada rentang ini — tampil "belum ada data", bukan nol. */
	emptyItems: string[];
	data: TrendChartDatum[];
}

function isRainfallKey(key: string): boolean {
	return key.startsWith('curah_hujan');
}

function seriesStats(points: TrendPoint[]): TrendSeriesStats | null {
	if (points.length === 0) return null;
	const values = points.map((point) => point.value);
	return {
		latest: points[points.length - 1],
		average: values.reduce((total, value) => total + value, 0) / values.length,
		minimum: Math.min(...values),
		maximum: Math.max(...values)
	};
}

const DAY_MS = 24 * 60 * 60 * 1_000;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1_000;

/** Pukul 00.00 WIB pada tanggal WIB yang memuat `time`. */
function wibDayStart(time: number): number {
	return Math.floor((time + WIB_OFFSET_MS) / DAY_MS) * DAY_MS - WIB_OFFSET_MS;
}

/**
 * Nilai rencana yang berlaku pada `time`: titik terakhir yang sudah lewat,
 * **pada tanggal WIB yang sama**. Sejak 12 Des 2026 rencana tidak berlanjut
 * melewati pergantian tanggal — garis suatu tanggal berakhir pukul 24.00, dan
 * jam sebelum titik pertama tanggal berikutnya = belum ada rencana.
 */
export function stepValueAt(points: TrendPoint[], time: number): number | undefined {
	let current: TrendPoint | undefined;
	for (const point of points) {
		if (Date.parse(point.time) > time) break;
		current = point;
	}
	if (!current || Date.parse(current.time) < wibDayStart(time)) return undefined;
	return current.value;
}

/**
 * Waktu sudut garis tangga: tiap titik, sesaat sebelum titik berikutnya pada
 * tanggal yang sama (nilai lama masih berlaku), dan sesaat sebelum 24.00 bila
 * titik itu yang terakhir di tanggalnya. `until` = waktu data terakhir deret
 * lain: tanpa batas itu sudut 24.00 hari ini memanjangkan sumbu waktu grafik
 * 24 jam sampai tengah malam. Nilainya diisi `stepValueAt` di setiap
 * waktu grafik, karena garis diputus di waktu yang tak bernilai — dulu titik
 * rencana harian di antara titik per jam deret lain tampil terputus-putus, dan
 * nilai satu tanggal diteruskan ke tanggal berikutnya.
 */
export function stepCornerTimes(
	points: TrendPoint[],
	until: number = Number.POSITIVE_INFINITY
): number[] {
	return points.flatMap((point, index) => {
		const time = Date.parse(point.time);
		const next = points[index + 1];
		const dayEnd = wibDayStart(time) + DAY_MS;
		const nextTime = next ? Date.parse(next.time) : Number.POSITIVE_INFINITY;
		const corner = Math.min(nextTime - 1, dayEnd - 1, Math.max(until, time));
		return corner > time ? [time, corner] : [time];
	});
}

function axisDomain(
	series: TrendSeriesView[],
	fromZero: boolean,
	unit: string | null
): [number, number] {
	const values = series.flatMap((item) => item.points.map((point) => point.value));
	const domain = chartValueDomain(values, minimumAxisSpan(unit));
	return fromZero ? [Math.min(0, domain[0]), domain[1]] : domain;
}

export function buildTrendChart(
	chart: PlantTrendChart,
	itemsById: ReadonlyMap<string, PlantTrendDataItem>
): TrendChartView {
	const items = chart.itemIds
		.map((id) => itemsById.get(id))
		.filter((item): item is PlantTrendDataItem => item !== undefined);

	// Satuan pertama di sumbu kiri, satuan kedua (server menolak grup > 2 satuan) di kanan.
	const units = [...new Set(items.map((item) => item.unit ?? ''))];
	const leftUnit = units[0] || null;
	const rightUnit = units.length > 1 ? units[1] || null : null;

	let colorIndex = 0;
	const series: TrendSeriesView[] = items.flatMap((item) =>
		item.series.map((deret, index) => {
			const isStep = item.source === 'plan';
			const name =
				item.series.length > 1 ? `${item.label} · ${deret.name || deret.station}` : item.label;
			const view: TrendSeriesView = {
				id: `${item.id}:${index}`,
				itemKey: item.key,
				name,
				unit: item.unit,
				color: TREND_SERIES_COLORS[colorIndex % TREND_SERIES_COLORS.length],
				axis: rightUnit !== null && (item.unit ?? '') === units[1] ? 'right' : 'left',
				isStep,
				isRainfall: isRainfallKey(item.key),
				points: deret.points,
				stats: seriesStats(deret.points),
				isTruncated: deret.isTruncated
			};
			colorIndex += 1;
			return view;
		})
	);

	const isBarChart = series.length === 1 && series[0].isRainfall;

	const byTime = new Map<number, TrendChartDatum>();
	const datumAt = (time: number): TrendChartDatum => {
		const existing = byTime.get(time);
		if (existing) return existing;
		const created = {
			time: new Date(time),
			iso: new Date(time).toISOString(),
			values: {}
		};
		byTime.set(time, created);
		return created;
	};

	const stepUntil = series
		.filter((view) => !view.isStep)
		.flatMap((view) => view.points)
		.reduce<number | undefined>((latest, point) => {
			const time = Date.parse(point.time);
			return latest === undefined || time > latest ? time : latest;
		}, undefined);
	for (const view of series) {
		if (view.isStep) {
			for (const time of stepCornerTimes(view.points, stepUntil)) datumAt(time);
		} else {
			for (const point of view.points)
				datumAt(Date.parse(point.time)).values[view.id] = point.value;
		}
	}
	// Garis tangga diisi di SETIAP waktu grafik, termasuk waktu milik deret lain.
	for (const view of series.filter((item) => item.isStep)) {
		for (const [time, datum] of byTime) {
			const value = stepValueAt(view.points, time);
			if (value !== undefined) datum.values[view.id] = value;
		}
	}

	return {
		title: chart.title,
		series,
		leftUnit,
		rightUnit,
		leftDomain: axisDomain(
			series.filter((view) => view.axis === 'left'),
			isBarChart,
			leftUnit
		),
		rightDomain:
			rightUnit === null
				? null
				: axisDomain(
						series.filter((view) => view.axis === 'right'),
						false,
						rightUnit
					),
		isBarChart,
		hasData: series.some((view) => view.points.length > 0),
		emptyItems: items.filter((item) => !item.hasData).map((item) => item.label),
		data: [...byTime.values()].sort((first, second) => first.time.getTime() - second.time.getTime())
	};
}

/** Dipindah ke `shared/utils/chart.ts` (dipakai juga grafik energi bulanan). */
export { axisMapping } from '$shared/utils/chart';

/**
 * Nilai deret pada waktu `time` untuk tooltip: garis tangga memakai nilai
 * yang berlaku pada tanggal itu, deret lain hanya bila ada titik tepat di
 * waktu itu.
 */
export function valueAt(view: TrendSeriesView, time: number): number | undefined {
	if (!view.isStep) {
		return view.points.find((point) => Date.parse(point.time) === time)?.value;
	}
	return stepValueAt(view.points, time);
}

/**
 * Akhiran nama yang hanya benar untuk titik terbaru. Nama metrik panel
 * harian ("TMA Waduk Saat Ini") ikut menjadi nama deret tren, padahal grafik
 * memuat hari-hari yang sudah lewat (permintaan tim 14 Des 2026).
 */
const PRESENT_SUFFIX = /\s+(saat ini|hari ini|bulan ini|terkini|sekarang)\s*$/i;

/**
 * Nama deret di tooltip pada waktu `time`: akhiran "Saat Ini" / "Hari Ini" /
 * "Bulan Ini" dibuang kecuali di titik terbaru deret itu. Nama yang seluruhnya
 * akhiran dibiarkan apa adanya.
 */
export function tooltipSeriesName(view: TrendSeriesView, time: number): string {
	const latest = view.stats?.latest ?? view.points.at(-1);
	if (latest && time >= Date.parse(latest.time)) return view.name;

	const trimmed = view.name.replace(PRESENT_SUFFIX, '').trim();
	return trimmed || view.name;
}

/**
 * Garis acuan per metrik: batas yang memberi arti pada angka TMA. Nilainya
 * dibaca dari panel Hidrologi Harian hari ini (konstanta PLTA yang diisi
 * operator), bukan dari daftar tren — admin tidak perlu memasukkannya ke
 * grafik supaya ikut tampil.
 */
export const TREND_REFERENCE_KEYS: Readonly<Record<string, readonly string[]>> = {
	tma_waduk: ['batas_tma_limpas', 'batas_tma_mol'],
	tma_tailrace: ['batas_tma_hilir_maks']
};

export interface TrendReferenceSource {
	label: string;
	value: number | null;
	unit: string | null;
}

export interface TrendReference {
	key: string;
	label: string;
	value: number;
	unit: string | null;
	/** Digambar sebagai garis; batas yang jauh hanya tampil di keterangan. */
	isOnChart: boolean;
	/** Batas − nilai terkini deret acuannya; positif = batas di atas. */
	distanceFromLatest: number | null;
}

/** Kunci batas yang perlu dibaca untuk grafik berisi metrik `itemKeys`. */
export function trendReferenceKeys(itemKeys: readonly string[]): string[] {
	return [...new Set(itemKeys.flatMap((key) => TREND_REFERENCE_KEYS[key] ?? []))];
}

/**
 * Menempelkan batas ke grafik. Batas yang dekat dengan datanya — paling jauh
 * selebar rentang data itu sendiri — dimasukkan ke sumbu dan digambar. Batas
 * yang lebih jauh tidak: TMA Soedirman bergerak 0,3 m dalam seminggu sementara
 * MOL 4,5 m di bawahnya, dan memaksanya masuk sumbu akan meratakan garis TMA.
 * Jaraknya ke nilai terkini tetap tertulis di keterangan.
 *
 * Hanya untuk satuan sumbu kiri: deret acuan TMA selalu satuan pertama grafik.
 */
export function withTrendReferences(
	chart: TrendChartView,
	lookup: (key: string) => TrendReferenceSource | null
): { chart: TrendChartView; references: TrendReference[] } {
	if (!chart.hasData) return { chart, references: [] };

	const [low, high] = chart.leftDomain;
	const span = high - low || 1;
	let domain: [number, number] = [low, high];
	const references: TrendReference[] = [];

	const leftSeries = chart.series.filter((view) => view.axis === 'left');
	const itemKeys = [...new Set(leftSeries.map((view) => view.itemKey))];

	itemKeys.forEach((itemKey) => {
		const latest =
			leftSeries.find((view) => view.itemKey === itemKey && view.stats)?.stats?.latest.value ??
			null;
		for (const key of TREND_REFERENCE_KEYS[itemKey] ?? []) {
			const source = lookup(key);
			if (!source || source.value === null || !Number.isFinite(source.value)) continue;
			if (source.unit && chart.leftUnit && source.unit !== chart.leftUnit) continue;

			const isOnChart = source.value >= low - span && source.value <= high + span;
			if (isOnChart) {
				const pad = span * 0.06;
				domain = [Math.min(domain[0], source.value - pad), Math.max(domain[1], source.value + pad)];
			}
			references.push({
				key,
				label: source.label,
				value: source.value,
				unit: source.unit ?? chart.leftUnit,
				isOnChart,
				distanceFromLatest: latest === null ? null : source.value - latest
			});
		}
	});

	return { chart: { ...chart, leftDomain: domain }, references };
}
