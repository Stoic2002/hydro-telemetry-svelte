import { describe, expect, it } from 'vitest';
import type { PlantTrendDataItem, PlantTrendList, TrendPoint } from '$features/trends';
import {
	axisMapping,
	buildTrendChart,
	selectTrendChart,
	stepCornerTimes,
	trendChartOptions,
	tooltipSeriesName,
	trendReferenceKeys,
	type TrendSeriesView,
	valueAt,
	withTrendReferences
} from './plant-trend';

function point(time: string, value: number): TrendPoint {
	return { time, value, quality: 'good', pureQuality: true };
}

function item(
	id: string,
	overrides: Partial<PlantTrendDataItem> = {},
	points: TrendPoint[] = [point('2026-10-13T00:00:00Z', 1)]
): PlantTrendDataItem {
	return {
		id,
		key: id,
		order: 0,
		group: null,
		label: id,
		isLabelCustom: false,
		unit: 'm',
		panel: 'hulu',
		source: 'measured',
		effectiveResolution: '1h',
		hasData: points.length > 0,
		series: [{ name: id, station: null, stations: [], points, isTruncated: false }],
		...overrides
	};
}

function chartOf(...items: PlantTrendDataItem[]) {
	return buildTrendChart(
		{ title: 'Uji', group: 'G', itemIds: items.map((entry) => entry.id) },
		new Map(items.map((entry) => [entry.id, entry]))
	);
}

describe('model grafik daftar tren', () => {
	it('menaruh satuan kedua di sumbu kanan', () => {
		const chart = chartOf(item('tma', { unit: 'mdpl' }), item('inflow', { unit: 'm3/s' }));

		expect(chart.leftUnit).toBe('mdpl');
		expect(chart.rightUnit).toBe('m3/s');
		expect(chart.series.map((view) => view.axis)).toEqual(['left', 'right']);
		expect(chart.rightDomain).not.toBeNull();
	});

	it('satu satuan: tanpa sumbu kanan', () => {
		const chart = chartOf(item('a'), item('b'));

		expect(chart.rightUnit).toBeNull();
		expect(chart.series.every((view) => view.axis === 'left')).toBe(true);
	});

	it('menamai deret per stasiun dengan nama item dan stasiunnya', () => {
		const chart = chartOf(
			item('debit_sungai_hulu', {
				label: 'Debit Sungai Hulu',
				series: [
					{ name: 'AWLR 1', station: 'A1', stations: [], points: [], isTruncated: false },
					{ name: 'AWLR 2', station: 'A2', stations: [], points: [], isTruncated: false }
				]
			})
		);

		expect(chart.series.map((view) => view.name)).toEqual([
			'Debit Sungai Hulu · AWLR 1',
			'Debit Sungai Hulu · AWLR 2'
		]);
	});

	it('curah hujan tunggal digambar sebagai batang dari nol', () => {
		const chart = chartOf(
			item('curah_hujan', { unit: 'mm' }, [
				point('2026-10-13T00:00:00Z', 5),
				point('2026-10-13T01:00:00Z', 8)
			])
		);

		expect(chart.isBarChart).toBe(true);
		expect(chart.leftDomain[0]).toBe(0);
	});

	it('mencatat item tanpa data, bukan menganggapnya nol', () => {
		const chart = chartOf(item('a'), item('target_tma', { label: 'Target TMA' }, []));

		expect(chart.emptyItems).toEqual(['Target TMA']);
		expect(chart.hasData).toBe(true);
	});

	it('rencana harian menjadi garis tangga sampai 24.00 WIB', () => {
		// 00.00 WIB 12 dan 13 Okt.
		const corners = stepCornerTimes([
			point('2026-10-11T17:00:00Z', 10),
			point('2026-10-12T17:00:00Z', 12)
		]).map((time) => new Date(time).toISOString());

		expect(corners).toEqual([
			'2026-10-11T17:00:00.000Z',
			'2026-10-12T16:59:59.999Z',
			'2026-10-12T17:00:00.000Z',
			'2026-10-13T16:59:59.999Z'
		]);
	});

	it('sudut akhir hari tidak melewati data terakhir deret lain', () => {
		const corners = stepCornerTimes(
			[point('2026-10-11T17:00:00Z', 10)],
			Date.parse('2026-10-12T05:00:00Z')
		);

		expect(corners.map((time) => new Date(time).toISOString())).toEqual([
			'2026-10-11T17:00:00.000Z',
			'2026-10-12T05:00:00.000Z'
		]);
	});

	it('rencana tidak berlanjut ke tanggal berikutnya', () => {
		const chart = chartOf(
			item('rencana', { source: 'plan' }, [point('2026-10-12T01:00:00Z', 10)]),
			item('tma', {}, [
				point('2026-10-12T05:00:00Z', 1),
				point('2026-10-12T18:00:00Z', 2),
				point('2026-10-12T20:00:00Z', 3)
			])
		);
		const [plan] = chart.series;
		const valueOn = (iso: string) =>
			chart.data.find((datum) => datum.iso === new Date(iso).toISOString())?.values[plan.id];

		// 12.00 WIB 12 Okt: rencana berlaku; 01.00 dan 03.00 WIB 13 Okt: belum ada rencana.
		expect(valueOn('2026-10-12T05:00:00Z')).toBe(10);
		expect(valueOn('2026-10-12T18:00:00Z')).toBeUndefined();
		expect(valueOn('2026-10-12T20:00:00Z')).toBeUndefined();
		expect(valueAt(plan, Date.parse('2026-10-12T18:00:00Z'))).toBeUndefined();
	});

	it('garis tangga terisi di waktu milik deret lain', () => {
		const chart = chartOf(
			item('rencana', { source: 'plan' }, [point('2026-10-11T17:00:00Z', 10)]),
			item('tma', {}, [point('2026-10-12T02:00:00Z', 1), point('2026-10-12T03:00:00Z', 2)])
		);
		const [plan] = chart.series;

		expect(
			chart.data.filter((datum) => datum.values[plan.id] === 10).map((datum) => datum.iso)
		).toEqual(['2026-10-11T17:00:00.000Z', '2026-10-12T02:00:00.000Z', '2026-10-12T03:00:00.000Z']);
	});

	it('tooltip garis tangga memakai nilai terakhir yang berlaku', () => {
		const [view] = chartOf(
			item('rencana', { source: 'plan' }, [
				point('2026-10-12T00:00:00Z', 10),
				point('2026-10-13T00:00:00Z', 12)
			])
		).series;

		expect(valueAt(view, Date.parse('2026-10-12T15:00:00Z'))).toBe(10);
		expect(valueAt(view, Date.parse('2026-10-11T15:00:00Z'))).toBeUndefined();
	});

	it('memetakan sumbu kanan ke ruang sumbu kiri dan kembali', () => {
		const mapping = axisMapping([200, 240], [0, 100]);

		expect(mapping.toLeft(50)).toBe(220);
		expect(mapping.toRight(220)).toBe(50);
	});
});

describe('pemilih grafik daftar tren', () => {
	const list: PlantTrendList = {
		pltaId: 'plta',
		isConfigured: true,
		items: [
			item('i-tma', { key: 'tma_waduk', group: 'TMA' }),
			item('i-target', { key: 'target_tma', group: 'TMA' }),
			item('i-inflow', { key: 'inflow' })
		],
		charts: [
			{ title: 'TMA', group: 'TMA', itemIds: ['i-tma', 'i-target'] },
			{ title: 'Inflow', group: null, itemIds: ['i-inflow'] },
			{ title: 'Yatim', group: null, itemIds: ['tak-dikenal'] }
		]
	};
	const options = trendChartOptions(list);

	it('satu pilihan per grafik admin, bernilai kunci item pertamanya', () => {
		expect(options.map(({ value, label }) => ({ value, label }))).toEqual([
			{ value: 'tma_waduk', label: 'TMA' },
			{ value: 'inflow', label: 'Inflow' }
		]);
	});

	it('grafik bergrup menyebut metrik di dalamnya; metrik tunggal tidak diulang', () => {
		const grouped: PlantTrendList = {
			...list,
			items: [
				item('i-keruh', { key: 'turbidity_hilir', label: 'Kekeruhan Air Hilir' }),
				item('i-ph', { key: 'ph_hilir', label: 'Tingkat Keasaman Air Hilir' }),
				item('i-head', { key: 'head', label: 'Head' })
			],
			charts: [
				{ title: 'Metrik A', group: 'Metrik A', itemIds: ['i-keruh', 'i-ph'] },
				{ title: 'Head', group: null, itemIds: ['i-head'] }
			]
		};

		expect(trendChartOptions(grouped).map(({ label, detail }) => ({ label, detail }))).toEqual([
			{ label: 'Metrik A', detail: 'Kekeruhan Air Hilir, Tingkat Keasaman Air Hilir' },
			{ label: 'Head', detail: undefined }
		]);
	});

	it('memilih grafik lewat kunci item mana pun di dalamnya', () => {
		expect(selectTrendChart(list, options, 'target_tma')?.label).toBe('TMA');
		expect(selectTrendChart(list, options, 'inflow')?.label).toBe('Inflow');
	});

	it('jatuh ke grafik pertama bila kunci kosong atau tidak dikenal', () => {
		expect(selectTrendChart(list, options, null)?.label).toBe('TMA');
		expect(selectTrendChart(list, options, 'debit_spillway')?.label).toBe('TMA');
	});

	it('tanpa kunci, melewati grafik yang tidak memuat data sensor', () => {
		const planFirst: PlantTrendList = {
			...list,
			items: [item('i-target', { key: 'target_tma', source: 'plan' }), ...list.items.slice(0, 1)],
			charts: [
				{ title: 'Target TMA', group: null, itemIds: ['i-target'] },
				{ title: 'TMA Waduk', group: null, itemIds: ['i-tma'] }
			]
		};
		const planOptions = trendChartOptions(planFirst);

		expect(selectTrendChart(planFirst, planOptions, null)?.label).toBe('TMA Waduk');
		// Kunci yang dikenal tetap dihormati, walau grafiknya hanya rencana.
		expect(selectTrendChart(planFirst, planOptions, 'target_tma')?.label).toBe('Target TMA');
	});

	it('jatuh ke grafik pertama bila tidak ada grafik bersensor', () => {
		const noSensor: PlantTrendList = {
			...list,
			items: list.items.map((entry) => ({ ...entry, source: 'plan' }))
		};
		expect(selectTrendChart(noSensor, trendChartOptions(noSensor), null)?.label).toBe('TMA');
	});
});

describe('garis batas TMA', () => {
	const tma = item('i-tma', { key: 'tma_waduk', unit: 'mdpl' }, [
		point('2026-10-13T00:00:00Z', 230.1),
		point('2026-10-14T00:00:00Z', 230.4)
	]);
	const limits: Record<string, { label: string; value: number | null; unit: string | null }> = {
		batas_tma_limpas: { label: 'Batas TMA Limpas', value: 230.6, unit: 'mdpl' },
		batas_tma_mol: { label: 'Batas TMA MOL', value: 225.7, unit: 'mdpl' }
	};
	const lookup = (key: string) => limits[key] ?? null;

	it('hanya meminta batas untuk metrik yang punya batas', () => {
		expect(trendReferenceKeys(['tma_waduk', 'inflow'])).toEqual([
			'batas_tma_limpas',
			'batas_tma_mol'
		]);
		expect(trendReferenceKeys(['inflow'])).toEqual([]);
	});

	it('menggambar batas yang dekat dan memperluas sumbu untuknya', () => {
		const { chart, references } = withTrendReferences(chartOf(tma), lookup);
		const limpas = references.find((reference) => reference.key === 'batas_tma_limpas');

		expect(limpas?.isOnChart).toBe(true);
		expect(chart.leftDomain[1]).toBeGreaterThan(230.6);
		expect(limpas?.distanceFromLatest).toBeCloseTo(0.2);
	});

	it('batas yang jauh hanya tertulis, tanpa meratakan sumbu', () => {
		const base = chartOf(tma);
		const { chart, references } = withTrendReferences(base, lookup);
		const mol = references.find((reference) => reference.key === 'batas_tma_mol');

		expect(mol?.isOnChart).toBe(false);
		expect(mol?.distanceFromLatest).toBeCloseTo(-4.7);
		expect(chart.leftDomain[0]).toBe(base.leftDomain[0]);
	});

	it('TMA yang datar sepanjang 24 jam tidak menyeret MOL ke grafik (T13)', () => {
		const flat = item('i-tma', { key: 'tma_waduk', unit: 'mdpl' }, [
			point('2026-11-04T00:00:00Z', 230.5),
			point('2026-11-04T01:00:00Z', 230.5),
			point('2026-11-04T02:00:00Z', 230.5)
		]);
		const { chart, references } = withTrendReferences(chartOf(flat), lookup);
		const mol = references.find((reference) => reference.key === 'batas_tma_mol');

		expect(mol?.isOnChart).toBe(false);
		expect(chart.leftDomain[0]).toBeGreaterThan(230);
	});

	it('melewati batas kosong atau bersatuan lain', () => {
		const { references } = withTrendReferences(chartOf(tma), (key) =>
			key === 'batas_tma_limpas'
				? { label: 'Limpas', value: null, unit: 'mdpl' }
				: { label: 'MOL', value: 225.7, unit: 'm' }
		);
		expect(references).toEqual([]);
	});
});

/** Permintaan tim 14 Des 2026: "Saat Ini" hanya benar di titik terbaru. */
describe('nama deret di tooltip', () => {
	function series(name: string): TrendSeriesView {
		return {
			id: 'a:0',
			itemKey: 'tma_waduk',
			name,
			unit: 'mdpl',
			color: '#000',
			axis: 'left',
			isStep: false,
			isRainfall: false,
			points: [point('2026-12-13T00:00:00+07:00', 1), point('2026-12-14T00:00:00+07:00', 2)],
			stats: null,
			isTruncated: false
		};
	}
	const past = Date.parse('2026-12-13T00:00:00+07:00');
	const latest = Date.parse('2026-12-14T00:00:00+07:00');

	it('membuang akhiran waktu kini di titik lampau', () => {
		expect(tooltipSeriesName(series('TMA Waduk Saat Ini'), past)).toBe('TMA Waduk');
		expect(tooltipSeriesName(series('Debit Hari Ini'), past)).toBe('Debit');
		expect(tooltipSeriesName(series('Energi bulan ini'), past)).toBe('Energi');
	});

	it('mempertahankan nama lengkap di titik terbaru', () => {
		expect(tooltipSeriesName(series('TMA Waduk Saat Ini'), latest)).toBe('TMA Waduk Saat Ini');
	});

	it('nama tanpa akhiran tidak berubah', () => {
		expect(tooltipSeriesName(series('TMA Waduk'), past)).toBe('TMA Waduk');
		expect(tooltipSeriesName(series('Saat Ini'), past)).toBe('Saat Ini');
	});
});
