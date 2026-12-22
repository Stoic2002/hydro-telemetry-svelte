import { describe, expect, it } from 'vitest';
import type { DashboardMetric, MonthlyHydrology } from '$features/hydrology';
import type { MonitoringParameterLatest, SensorProblem } from '$features/monitoring';
import {
	buildMonthlyComparison,
	currentWibDate,
	dashboardMetricRows,
	describeSensorProblem,
	summarizeSensorProblems,
	selectCompactRows,
	formatReadingAge,
	freshnessThresholdsFor,
	HOURLY_SENSOR_FRESHNESS_MINUTES,
	METRIC_FRESHNESS_MINUTES,
	latestMonitoringParameter,
	realtimeOverride,
	filterMetricRows,
	markRecalculating,
	parseDailyRowFilter,
	parseDailyZoneFilter,
	metricFreshness,
	staleMetricRows,
	resolveMetricUploadTargets,
	scheduleSegments,
	type MetricRow
} from './presentation';

const measuredMetric: DashboardMetric = {
	label: 'Tinggi muka air',
	value: 223.1,
	unit: 'mdpl',
	time: '2026-08-10T08:00:00Z',
	source: 'measured',
	stations: null,
	input: null,
	hidden: false,
	order: null
};

const monthlyRecord: MonthlyHydrology = {
	id: 'monthly-1',
	pltaId: 'plta-1',
	year: 2026,
	month: 8,
	hydrologyPrediction: 'Normal',
	hydrologyTarget: 'Normal Basah',
	hydrologyActual: null,
	images: {
		prediksi_sifat_hujan: null,
		prediksi_curah_hujan: null,
		realisasi_sifat_hujan: null,
		realisasi_curah_hujan: null
	},
	predictedProductionMwh: 1200.5,
	targetProductionMwh: 1300,
	actualProductionMwh: 1180,
	predictedAccumulatedMwh: 7600.5,
	targetAccumulatedMwh: 7800,
	actualAccumulatedMwh: 6400,
	monthlyAchievement: { percentage: 92.35, status: 'not-achieved' },
	accumulatedAchievement: { percentage: 97.44, status: 'not-achieved' },
	actualMonthlyAchievement: { percentage: 90.77, status: 'not-achieved' },
	actualAccumulatedAchievement: { percentage: null, status: null },
	statusLabels: { achieved: 'Tercapai', notAchieved: 'Tidak tercapai' },
	energyUnit: 'GWh',
	predictedInflow: 85.2,
	targetInflow: 90,
	actualInflow: null,
	inflowAchievement: { percentage: 94.67, status: 'not-achieved' },
	actualInflowAchievement: { percentage: null, status: null },
	inflowUnit: 'm³/s'
};

function monitoringReading(
	station: string,
	time: string,
	value: number | null
): MonitoringParameterLatest {
	return {
		parameter: 'water_level',
		station,
		time,
		value,
		quality: 'good'
	};
}

describe('telemetering presentation', () => {
	it('prioritizes requested metrics and applies realtime overrides', () => {
		const rows = dashboardMetricRows(
			{
				inflow: { ...measuredMetric, label: 'Inflow', value: 120 },
				tma_waduk: measuredMetric
			},
			false,
			{},
			{ tma_waduk: { value: 224.25, source: 'Realtime' } },
			['tma_waduk', 'inflow']
		);

		expect(rows.map((row) => row.label)).toEqual(['Tinggi muka air', 'Inflow']);
		expect(rows[0]).toMatchObject({
			value: '224,25',
			source: 'Realtime',
			sourceType: 'api',
			hasData: true
		});
	});

	it('selects the newest valid reading from the preferred station', () => {
		const readings = [
			monitoringReading('Hulu', '2026-08-10T08:00:00Z', 100),
			monitoringReading('Tailrace Utama', '2026-08-10T07:00:00Z', 90),
			monitoringReading('Tailrace Utama', '2026-08-10T09:00:00Z', 92),
			monitoringReading('Tailrace Utama', '2026-08-10T10:00:00Z', null)
		];

		expect(latestMonitoringParameter(readings, 'water_level', ['tailrace'])?.value).toBe(92);
	});

	describe('total debit turbin dari aliran realtime', () => {
		// Pesan nyata staging Soedirman, 22 Des 2026 08.55 WIB.
		const flow = (station: string, value: number, quality: string, second = 9) => ({
			parameter: 'total_outflow' as const,
			station,
			value,
			quality,
			time: `2026-12-22T01:55:0${second}+00:00`
		});
		const units = [
			flow('T1', 55.9, 'good', 8),
			flow('T2', 46.58, 'good', 8),
			flow('X_PB01_AGC', 53.68, 'impossible'),
			flow('X_PB02_ACC', 960, 'impossible'),
			flow('X_PB03_ACC', 1655, 'impossible')
		];
		const total: DashboardMetric = {
			...measuredMetric,
			label: 'Debit Turbin (total plant)',
			value: 95.32,
			unit: 'm3/s',
			time: '2026-12-22T08:00:00+07:00',
			source: 'derived'
		};

		it('sensor per unit tidak pernah tampil sebagai total', () => {
			expect(latestMonitoringParameter(units, 'total_outflow', 'plant')).toBeUndefined();
		});

		it('deret total yang lebih baru dipakai, tetap sebagai Formulasi', () => {
			const reading = latestMonitoringParameter(
				[...units, flow('', 102.48, 'derived')],
				'total_outflow',
				'plant'
			);
			const [row] = dashboardMetricRows(
				{ debit_turbin_total: total },
				false,
				{},
				{ debit_turbin_total: realtimeOverride(reading, total) },
				[],
				Date.parse('2026-12-22T12:00:00+07:00')
			);
			expect(row).toMatchObject({ value: '102,48', source: 'Formulasi', sourceType: 'formula' });
			expect(row.freshness).toBeUndefined();
		});
	});

	it.each(['bad', 'uncertain', 'impossible', 'Impossible'])(
		'pembacaan bermutu %s tidak menimpa panel walau membawa angka',
		(quality) => {
			const readings = [
				monitoringReading('', '2026-08-10T08:00:00Z', 223.2),
				{ ...monitoringReading('', '2026-08-10T09:00:00Z', 999), quality }
			];
			expect(latestMonitoringParameter(readings, 'water_level', 'plant')?.value).toBe(223.2);
		}
	);

	it('TMA waduk hanya dari station kosong, bukan AWLR sungai', () => {
		const readings = [
			monitoringReading('', '2026-08-10T08:00:00Z', 230.78),
			monitoringReading('AWLR-SERAYU', '2026-08-10T09:00:00Z', 0.61)
		];
		expect(latestMonitoringParameter(readings, 'water_level', 'plant')?.value).toBe(230.78);
	});

	it('pembacaan realtime yang tidak lebih baru dari panel tidak menimpanya', () => {
		const override = (time: string) =>
			realtimeOverride(monitoringReading('', time, 230), measuredMetric);

		expect(override('2026-08-10T07:59:00Z')).toBeUndefined();
		// Waktu yang sama walau ditulis di zona berbeda.
		expect(override('2026-08-10T15:00:00+07:00')).toBeUndefined();
		expect(override('2026-08-10T08:01:00Z')).toMatchObject({ value: 230, source: 'Realtime' });
	});

	it('konstanta tanpa waktu kalah dari pembacaan sensor', () => {
		const constant: DashboardMetric = { ...measuredMetric, time: null, source: 'constant' };
		const reading = monitoringReading('TAILRACE', '2026-08-10T08:00:00Z', 141.2);
		expect(realtimeOverride(reading, constant)).toMatchObject({ value: 141.2, sourceType: 'api' });
		expect(realtimeOverride(reading, undefined)).toBeUndefined();
	});

	it('memasangkan target, prediksi, dan realisasi dalam satu baris per parameter', () => {
		const { rows } = buildMonthlyComparison(monthlyRecord, 'Agustus');

		expect(rows.map((row) => row.label)).toEqual([
			'Kondisi hidrologi',
			'Inflow Agustus',
			'Energi Agustus',
			'Energi akumulasi s.d. Agustus'
		]);

		const [hydrology, inflow, production, cumulative] = rows;
		expect(hydrology.cells.target).toMatchObject({ value: 'Normal Basah', sourceType: 'api' });
		expect(hydrology.cells.prediction).toMatchObject({ value: 'Normal', sourceType: 'api' });
		expect(hydrology.cells.actual).toMatchObject({ value: 'N/A', sourceType: 'unavailable' });

		expect(production.unit).toBe('GWh');
		expect(hydrology.kind).toBe('condition');
		expect(production.kind).toBeUndefined();
		expect(production.cells.target).toMatchObject({ value: '1.300', sourceType: 'input' });
		expect(production.cells.prediction).toMatchObject({ value: '1.200,5', sourceType: 'api' });
		expect(production.cells.actual).toMatchObject({ value: '1.180', sourceType: 'api' });

		expect(cumulative.cells.target).toMatchObject({ value: '7.800' });
		expect(cumulative.cells.prediction).toMatchObject({ value: '7.600,5' });
		expect(cumulative.cells.actual).toMatchObject({ value: '6.400' });

		// Inflow (Swagger 15 Des 2026): m³/s, tanpa akumulasi, dengan status sendiri.
		expect(inflow.unit).toBe('m³/s');
		expect(inflow.cells.target).toMatchObject({ value: '90', sourceType: 'input' });
		expect(inflow.cells.prediction).toMatchObject({ value: '85,2' });
		expect(inflow.cells.actual).toMatchObject({ value: 'N/A', sourceType: 'unavailable' });
		expect(inflow.achievement?.prediction).toEqual({
			value: '94,7',
			status: 'not-achieved',
			isAvailable: true
		});
	});

	it('memasangkan persentase dan status dari server ke baris pasangannya', () => {
		const [hydrology, , production, cumulative] = buildMonthlyComparison(
			monthlyRecord,
			'Agustus'
		).rows;

		expect(hydrology.achievement).toBeUndefined();
		// Server yang belum mengirim realisasi ÷ target (prod): kolomnya absen → "—".
		expect(production.achievement?.prediction).toEqual({
			value: '92,4',
			status: 'not-achieved',
			isAvailable: true
		});
		expect(cumulative.achievement?.prediction).toEqual({
			value: '97,4',
			status: 'not-achieved',
			isAvailable: true
		});
	});

	it('mengisi kolom Realisasi dengan realisasi ÷ target beserta status server', () => {
		const [, , production, cumulative] = buildMonthlyComparison(monthlyRecord, 'Agustus').rows;

		expect(production.achievement?.actual).toEqual({
			value: '90,8',
			status: 'not-achieved',
			isAvailable: true
		});
		// Dikirim tetapi kosong (realisasi belum diisi) = N/A, bukan tanda hubung.
		expect(cumulative.achievement?.actual).toEqual({
			value: 'N/A',
			status: null,
			isAvailable: false
		});
	});

	it('memakai status server, bukan menghitung ulang dari persentase yang dibulatkan', () => {
		const [, , production] = buildMonthlyComparison(
			{
				...monthlyRecord,
				monthlyAchievement: { percentage: 100, status: 'not-achieved' }
			},
			'Agustus'
		).rows;

		expect(production.achievement?.prediction).toMatchObject({
			value: '100',
			status: 'not-achieved'
		});
	});

	it('menandai sel yang seharusnya ada tetapi belum terisi sebagai tidak tersedia', () => {
		const { rows } = buildMonthlyComparison(undefined, 'Agustus');

		expect(rows[2].cells.target).toMatchObject({ value: 'N/A', sourceType: 'unavailable' });
		expect(rows[3].cells.actual).toMatchObject({ value: 'N/A', sourceType: 'unavailable' });
		expect(rows[2].achievement?.prediction).toMatchObject({
			value: 'N/A',
			status: null,
			isAvailable: false
		});
	});

	it('calculates the calendar date in WIB deterministically', () => {
		expect(currentWibDate(new Date('2026-08-09T18:00:00Z'))).toBe('2026-08-10');
	});
});

describe('urutan metrik panel harian', () => {
	const metric = (order: number | null) => ({ ...measuredMetric, order });

	it('mengikuti urutan dari server, bukan urutan bawaan layar', () => {
		const rows = dashboardMetricRows(
			{ target_tma: metric(2), tma_waduk: metric(0), inflow: metric(1) },
			false,
			{},
			{},
			['target_tma', 'tma_waduk', 'inflow']
		);

		expect(rows.map((row) => row.key)).toEqual(['tma_waduk', 'inflow', 'target_tma']);
	});

	it('memakai urutan bawaan layar bila server belum mengirim urutan', () => {
		const rows = dashboardMetricRows(
			{ inflow: metric(null), tma_waduk: metric(null), target_tma: metric(null) },
			false,
			{},
			{},
			['target_tma', 'tma_waduk']
		);

		expect(rows.map((row) => row.key)).toEqual(['target_tma', 'tma_waduk', 'inflow']);
	});

	it('tidak mencampur dua sumber urutan dalam satu panel', () => {
		const rows = dashboardMetricRows(
			{ inflow: metric(0), tma_waduk: metric(null), target_tma: metric(1) },
			false,
			{},
			{},
			['target_tma', 'tma_waduk', 'inflow']
		);

		expect(rows.map((row) => row.key)).toEqual(['target_tma', 'tma_waduk', 'inflow']);
	});

	it('menghitung urutan setelah metrik tersembunyi dibuang', () => {
		const rows = dashboardMetricRows(
			{
				tma_waduk: metric(1),
				ph_hulu: { ...metric(null), hidden: true },
				inflow: metric(0)
			},
			false
		);

		expect(rows.map((row) => row.key)).toEqual(['inflow', 'tma_waduk']);
	});
});

describe('metrik yang disembunyikan operator', () => {
	it('tidak dirender walau server tetap mengirimnya', () => {
		const rows = dashboardMetricRows(
			{
				tma_waduk: measuredMetric,
				ph_hulu: { ...measuredMetric, label: 'pH Hulu', hidden: true }
			},
			false
		);

		expect(rows.map((row) => row.key)).toEqual(['tma_waduk']);
	});

	it('tidak ikut ringkasan sensor basi', () => {
		const stale = { ...measuredMetric, time: '2026-08-10T00:00:00Z' };
		const now = Date.parse('2026-08-10T08:00:00Z');
		const rows = dashboardMetricRows(
			{ tma_waduk: stale, ph_hulu: { ...stale, hidden: true } },
			false,
			{},
			{},
			[],
			now
		);

		expect(staleMetricRows([{ title: 'Hulu', rows }]).map((row) => row.key)).toEqual(['tma_waduk']);
	});
});

describe('sub-parameter per stasiun', () => {
	const rainfall: DashboardMetric = {
		label: 'Curah hujan',
		value: 12.4,
		unit: 'mm',
		time: '2026-08-10T08:00:00Z',
		source: 'measured',
		stations: [
			{ station: 'SKW', label: 'Pos Sokawera', value: 15.2, time: null, input: null },
			{ station: 'WND', label: 'Pos Wanadadi', value: 9.6, time: null, input: null }
		],
		input: null,
		hidden: false,
		order: null
	};

	it('memunculkan tiap stasiun sebagai sub-baris dengan satuan induknya', () => {
		const [row] = dashboardMetricRows({ rainfall }, false);

		expect(row.value).toBe('12,4');
		expect(row.subRows).toEqual([
			{ label: 'Pos Sokawera', value: '15,2', unit: 'mm' },
			{ label: 'Pos Wanadadi', value: '9,6', unit: 'mm' }
		]);
	});

	it('tidak membuat sub-baris untuk parameter berstasiun tunggal', () => {
		const [row] = dashboardMetricRows(
			{ rainfall: { ...rainfall, stations: [rainfall.stations![0]] } },
			false
		);

		expect(row.subRows).toBeUndefined();
	});

	it('tetap merinci stasiun walau nilai induknya belum tersedia', () => {
		const [row] = dashboardMetricRows({ rainfall: { ...rainfall, value: null } }, false);

		expect(row.value).toBe('N/A');
		// Tidak ada lagi penanda "Belum tersedia": baris kosong memakai penanda sumbernya.
		expect(row.sourceType).toBe('api');
		expect(row.subRows).toHaveLength(2);
	});
});

describe('klasifikasi sumber panel harian (empat penanda)', () => {
	it.each([
		['measured', 'api', 'Realtime'],
		['derived', 'formula', 'Formulasi'],
		['plan', 'input', 'Input'],
		['constant', 'constant-input', 'Konstanta (input)']
	] as const)('%s → %s', (source, sourceType, label) => {
		const [row] = dashboardMetricRows({ metrik: { ...measuredMetric, source } }, false);

		expect(row).toMatchObject({ sourceType, source: label });
	});

	it('nilai realtime tetap mengalahkan penanda konstanta', () => {
		// TMA tailrace berupa konstanta di respons harian, tetapi bila sensornya
		// mengirim angka, yang dibaca operator adalah angka sensor itu.
		const [row] = dashboardMetricRows(
			{ tma_tailrace: { ...measuredMetric, source: 'constant' } },
			false,
			{},
			{ tma_tailrace: { value: 134.9, source: 'Realtime' } }
		);

		expect(row.sourceType).toBe('api');
	});

	it('panel kosong tidak menghasilkan baris N/A tanpa nama', () => {
		expect(dashboardMetricRows({}, false)).toEqual([]);
		expect(dashboardMetricRows(undefined, true)).toHaveLength(1);
	});
});

describe('tujuan isian hanya dari `input` server', () => {
	function metric(
		label: string,
		input: DashboardMetric['input'],
		source: DashboardMetric['source'] = 'plan'
	): DashboardMetric {
		return {
			label,
			value: null,
			unit: 'm³/s',
			time: null,
			source,
			stations: null,
			input,
			hidden: false,
			order: null
		};
	}

	it('memakai parameter dan station dari server beserta label metriknya', () => {
		const targets = resolveMetricUploadTargets([
			{
				debit_irigasi_kanan: metric(
					'Debit Irigasi Kanan',
					{ parameter: 'outflow_irigasi', station: 'KANAN' },
					'measured'
				)
			}
		]);

		expect(targets.debit_irigasi_kanan).toEqual({
			label: 'Debit Irigasi Kanan',
			parameter: 'outflow_irigasi',
			unit: 'm³/s',
			stations: [{ station: 'KANAN', label: 'KANAN' }]
		});
	});

	/**
	 * Backend: Target TMA sengaja `input: null` (diubah lewat RTOW) dan Pintu Air
	 * ber-`source` `plan` tanpa tag. Tombol tidak boleh diturunkan dari `source`.
	 */
	it('tidak memunculkan tombol dari `source` bila `input` null', () => {
		const targets = resolveMetricUploadTargets([
			{
				target_tma: metric('Target TMA', null, 'plan'),
				rencana_debit_pintu_air: metric('Rencana Debit Pintu Air', null, 'plan'),
				batas_tma_mol: metric('Batas TMA MOL', null, 'constant')
			}
		]);

		expect(targets).toEqual({});
	});

	it('menyusun pilihan station dari `input` tiap stasiun (pintu spillway)', () => {
		const spillway: DashboardMetric = {
			...metric('Debit Spillway', null, 'measured'),
			stations: [
				{
					station: 'G1',
					label: 'Pintu 1',
					value: 0,
					time: null,
					input: { parameter: 'outflow_spillway', station: 'G1' }
				},
				{
					station: 'G2',
					label: 'Pintu 2',
					value: 0,
					time: null,
					input: { parameter: 'outflow_spillway', station: 'G2' }
				},
				{ station: 'SENSOR', label: 'Sensor', value: 0, time: null, input: null }
			]
		};

		const targets = resolveMetricUploadTargets([{ debit_spillway: spillway }]);

		expect(targets.debit_spillway?.parameter).toBe('outflow_spillway');
		expect(targets.debit_spillway?.stations).toEqual([
			{ station: 'G1', label: 'Pintu 1' },
			{ station: 'G2', label: 'Pintu 2' }
		]);
	});

	it('station kosong ditampilkan sebagai Default', () => {
		const targets = resolveMetricUploadTargets([
			{
				rencana_debit_turbin_total: metric('Rencana Total', {
					parameter: 'plan_outflow_turbine',
					station: ''
				})
			}
		]);

		expect(targets.rencana_debit_turbin_total?.stations).toEqual([
			{ station: '', label: 'Default' }
		]);
	});
});

describe('umur pembacaan sensor', () => {
	// measuredMetric diukur 2026-08-10T08:00:00Z.
	const at = (minutesAfter: number) => Date.parse('2026-08-10T08:00:00Z') + minutesAfter * 60_000;

	it('tidak memberi penanda selama pembacaan masih segar', () => {
		expect(metricFreshness('2026-08-10T08:00:00Z', at(14))).toBeUndefined();
	});

	it('menandai kuning setelah 30 menit dan merah setelah 60 menit', () => {
		expect(metricFreshness('2026-08-10T08:00:00Z', at(29))).toBeUndefined();
		expect(metricFreshness('2026-08-10T08:00:00Z', at(30))?.level).toBe('aging');
		expect(metricFreshness('2026-08-10T08:00:00Z', at(59))?.level).toBe('aging');
		expect(metricFreshness('2026-08-10T08:00:00Z', at(60))?.level).toBe('stale');
	});

	it('memberi sensor per jam kelonggaran satu pembacaan terlewat', () => {
		// Curah hujan dikirim tiap 60 menit: 70 menit berarti baru terlambat sedikit.
		const rain = (minutes: number) =>
			dashboardMetricRows(
				{ curah_hujan_bendungan: measuredMetric },
				false,
				{},
				{},
				[],
				at(minutes)
			)[0].freshness?.level;

		expect(rain(70)).toBeUndefined();
		expect(rain(90)).toBe('aging');
		expect(rain(180)).toBe('stale');
	});

	it('memperlakukan setiap stasiun curah hujan sebagai sensor per jam', () => {
		expect(freshnessThresholdsFor('curah_hujan')).toBe(HOURLY_SENSOR_FRESHNESS_MINUTES);
		expect(freshnessThresholdsFor('curah_hujan_bendungan')).toBe(HOURLY_SENSOR_FRESHNESS_MINUTES);
		expect(freshnessThresholdsFor('elevasi_sedimen')).toBe(HOURLY_SENSOR_FRESHNESS_MINUTES);
		expect(freshnessThresholdsFor('tma_waduk')).toBe(METRIC_FRESHNESS_MINUTES);
	});

	it('tidak menyebut basi tanpa waktu yang valid, atau bila waktunya di masa depan', () => {
		expect(metricFreshness(null, at(600))).toBeUndefined();
		expect(metricFreshness('bukan tanggal', at(600))).toBeUndefined();
		expect(metricFreshness('2026-08-10T09:00:00Z', at(0))).toBeUndefined();
	});

	it('menulis umur dalam satuan yang paling mudah dibaca', () => {
		expect(formatReadingAge(32.9)).toBe('32 mnt lalu');
		expect(formatReadingAge(6 * 60 + 10)).toBe('6 jam lalu');
		expect(formatReadingAge(2 * 24 * 60 + 5)).toBe('2 hari lalu');
	});

	it('hanya menandai pembacaan sensor, bukan formula, rencana, atau konstanta', () => {
		const rows = dashboardMetricRows(
			{
				tma: measuredMetric,
				formula: { ...measuredMetric, label: 'Formula', source: 'derived' },
				rencana: { ...measuredMetric, label: 'Rencana', source: 'plan' },
				konstanta: { ...measuredMetric, label: 'Konstanta', source: 'constant' }
			},
			false,
			{},
			{},
			[],
			at(120)
		);

		expect(rows.map((row) => [row.key, row.freshness?.level])).toEqual([
			['tma', 'stale'],
			['formula', undefined],
			['rencana', undefined],
			['konstanta', undefined]
		]);
	});

	it('tidak menandai realisasi yang di PLTA ini diisi manual', () => {
		// Baris dengan tombol isian = diisi operator sekali sehari, bukan sensor.
		const [row] = dashboardMetricRows(
			{ debit_spillway: measuredMetric },
			false,
			{
				debit_spillway: {
					label: 'Debit spillway',
					parameter: 'outflow_spillway',
					unit: 'm³/s',
					stations: [{ station: '', label: 'Default' }]
				}
			},
			{},
			[],
			at(120)
		);

		expect(row.freshness).toBeUndefined();
	});

	it('memakai waktu nilai realtime bila nilai harian ditimpa', () => {
		// Nilai harian sudah basi, tetapi realtime baru masuk 5 menit lalu.
		const [row] = dashboardMetricRows(
			{ tma_waduk: measuredMetric },
			false,
			{},
			{ tma_waduk: { value: 224, source: 'Realtime', time: new Date(at(115)).toISOString() } },
			[],
			at(120)
		);

		expect(row.value).toBe('224');
		expect(row.freshness).toBeUndefined();
	});

	it('tidak menghitung umur bila halaman tidak memberi jam', () => {
		const [row] = dashboardMetricRows({ tma: measuredMetric }, false);

		expect(row.freshness).toBeUndefined();
	});
});

describe('ringkasan sensor basi', () => {
	const row = (
		key: string,
		level: 'aging' | 'stale' | undefined,
		measuredAt = '2026-08-10T08:00:00Z'
	) => ({
		key,
		label: key,
		value: '1',
		source: 'Realtime',
		sourceType: 'api' as const,
		freshness: level ? { level, ageLabel: '-', measuredAt } : undefined
	});

	it('hanya memuat yang merah, yang paling lama diam lebih dulu', () => {
		const rows = staleMetricRows([
			{ title: 'Hulu', rows: [row('a', 'stale', '2026-08-10T06:00:00Z'), row('b', 'aging')] },
			{ title: 'Hilir', rows: [row('c', undefined), row('d', 'stale', '2026-08-10T02:00:00Z')] }
		]);

		expect(rows.map((item) => item.key)).toEqual(['d', 'a']);
	});
});

describe('nilai yang dihitung ulang saat penyebut DMN diganti', () => {
	const rows = [
		{ key: 'tma_waduk', label: 'TMA Waduk', value: '1', source: 'Realtime', sourceType: 'api' },
		{
			key: 'service_hour_full_load',
			label: 'Service Hour Full Load',
			value: '2',
			source: 'Formulasi',
			sourceType: 'formula'
		},
		{
			key: 'dmn_beban_penuh',
			label: 'DMN Beban Penuh',
			value: '3',
			source: 'Formulasi',
			sourceType: 'formula'
		}
	] satisfies MetricRow[];

	it('hanya menandai SHFL dan DMN beban penuh', () => {
		const marked = markRecalculating(rows, true);

		expect(marked.filter((row) => row.isRecalculating).map((row) => row.key)).toEqual([
			'service_hour_full_load',
			'dmn_beban_penuh'
		]);
	});

	it('tidak mengubah apa pun bila tidak sedang menghitung ulang', () => {
		expect(markRecalculating(rows, false)).toBe(rows);
	});
});

describe('mode tampilan Hidrologi Harian', () => {
	const base = { source: 'Realtime', sourceType: 'api', hasData: true } as const;
	const rows = [
		{ ...base, key: 'tma_waduk', label: 'TMA Waduk', value: '231' },
		{
			...base,
			key: 'inflow',
			label: 'Inflow',
			value: '12',
			freshness: { level: 'stale', ageLabel: '2 jam lalu', measuredAt: '2026-10-13T00:00:00Z' }
		},
		{ ...base, key: 'ph_hulu', label: 'pH', value: 'N/A', hasData: false },
		{ ...base, key: 'volume_waduk', label: 'Volume', value: '9', sourceType: 'formula' },
		{
			...base,
			key: 'batas_tma_mol',
			label: 'Batas MOL',
			value: '200',
			sourceType: 'constant-input'
		},
		{ ...base, key: 'rencana_debit_ddc', label: 'Rencana DDC', value: '1', sourceType: 'input' }
	] satisfies MetricRow[];
	const keys = (filtered: MetricRow[]) => filtered.map((row) => row.key);

	it('Semua tidak menyaring apa pun', () => {
		expect(filterMetricRows(rows, 'semua')).toBe(rows);
	});

	it('Perlu perhatian: sensor basi, nilai kosong, dan formula yang menunggu', () => {
		expect(keys(filterMetricRows(rows, 'perhatian', new Set(['volume_waduk'])))).toEqual([
			'inflow',
			'ph_hulu',
			'volume_waduk'
		]);
	});

	it('Isian manual: baris Input dan Konstanta (input)', () => {
		expect(keys(filterMetricRows(rows, 'manual'))).toEqual(['batas_tma_mol', 'rencana_debit_ddc']);
	});

	it('Ringkas: hanya metrik kunci', () => {
		expect(keys(filterMetricRows(rows, 'ringkas'))).toEqual(['tma_waduk', 'inflow']);
	});

	it('baris memuat selalu dipertahankan', () => {
		const loading = {
			label: 'Memuat parameter…',
			value: 'Memuat…',
			source: 'Memuat',
			sourceType: 'api'
		} as const;
		expect(filterMetricRows([loading], 'ringkas')).toEqual([loading]);
	});

	it('nilai URL yang tidak dikenal jatuh ke Semua', () => {
		expect(parseDailyZoneFilter('hulu')).toBe('hulu');
		expect(parseDailyZoneFilter('atap')).toBe('semua');
		expect(parseDailyRowFilter(null)).toBe('semua');
	});
});

describe('describeSensorProblem', () => {
	const labels: Record<string, string> = { beban: 'Beban', ph: 'pH' };
	const labelOf = (key: string) => labels[key];

	it('menyebut komunikasi terputus beserta sejak kapan', () => {
		expect(
			describeSensorProblem(
				{
					parameter: 'beban',
					station: 'U1',
					kind: 'communication',
					since: '2026-11-06T10:32:28+07:00',
					value: null
				},
				labelOf
			)
		).toEqual({
			key: 'beban|U1|communication',
			name: 'Beban · U1',
			detail: 'komunikasi terputus sejak 06 Nov 10:32'
		});
	});

	it('menampilkan angka mustahilnya', () => {
		expect(
			describeSensorProblem(
				{
					parameter: 'ph',
					station: 'CLANGAP',
					kind: 'impossible',
					since: '2026-11-03T21:57:15+07:00',
					value: 0
				},
				labelOf
			).detail
		).toBe('nilai tidak wajar (0) sejak 03 Nov 21:57');
	});

	it('memakai kunci parameter selama katalog nama belum termuat', () => {
		expect(
			describeSensorProblem(
				{
					parameter: 'total_outflow',
					station: '',
					kind: 'communication',
					since: null,
					value: null
				},
				() => undefined
			)
		).toMatchObject({ name: 'total_outflow', detail: 'komunikasi terputus' });
	});
});

/** Temuan QA T6: "Edit data" membawa nilai yang tampil supaya form terisi. */
describe('nilai tersimpan untuk Edit data', () => {
	const target = {
		label: 'Target TMA',
		parameter: 'plan_water_level' as const,
		unit: 'mdpl',
		stations: [{ station: '', label: 'Default' }]
	};
	const metric: DashboardMetric = {
		...measuredMetric,
		value: 229.5,
		time: '2026-11-06T00:00:00+07:00',
		source: 'plan'
	};

	it('menyertakan nilai dan waktunya untuk metrik satu station', () => {
		const [row] = dashboardMetricRows({ target_tma: metric }, false, { target_tma: target });

		expect(row.uploadTarget?.current).toEqual({
			value: 229.5,
			time: '2026-11-06T00:00:00+07:00'
		});
	});

	it('tidak menyertakan agregat metrik multi-stasiun', () => {
		const [row] = dashboardMetricRows({ debit_spillway: metric }, false, {
			debit_spillway: {
				...target,
				stations: [
					{ station: 'G1', label: 'G1' },
					{ station: 'G2', label: 'G2' }
				]
			}
		});

		expect(row.uploadTarget?.current).toBeUndefined();
	});

	it('tidak menyertakan apa pun saat nilainya kosong', () => {
		const [row] = dashboardMetricRows({ target_tma: { ...metric, value: null } }, false, {
			target_tma: target
		});

		expect(row.uploadTarget?.current).toBeUndefined();
	});
});

describe('summarizeSensorProblems', () => {
	const labels: Record<string, string> = { total_outflow: 'Debit Turbin', beban: 'Beban' };
	const labelOf = (key: string) => labels[key];
	const problem = (parameter: SensorProblem['parameter'], station: string): SensorProblem => ({
		parameter,
		station,
		kind: 'impossible',
		since: null,
		value: 0
	});

	it('menggabung parameter yang berulang dan mempertahankan urutan kemunculan', () => {
		expect(
			summarizeSensorProblems(
				[
					problem('beban', 'U1'),
					problem('total_outflow', 'X_PB01_AGC'),
					problem('total_outflow', 'X_PB02_AGC'),
					problem('water_level', 'T3')
				],
				labelOf
			)
		).toBe('Beban, Debit Turbin (2), water_level');
	});
});

describe('selectCompactRows', () => {
	const row = (
		label: string,
		sourceType: MetricRow['sourceType'],
		hasData: boolean
	): MetricRow => ({
		label,
		value: hasData ? '1' : 'N/A',
		source: '',
		sourceType,
		hasData
	});

	it('isian rencana yang kosong mengalah ke baris lain', () => {
		const rows = [
			row('Rencana 1', 'input', false),
			row('Rencana 2', 'input', false),
			row('TMA', 'api', true),
			row('Rencana 3', 'input', true),
			row('Head', 'formula', false)
		];
		const selected = selectCompactRows(rows, 3);
		expect(rows.filter((item) => selected.has(item)).map((item) => item.label)).toEqual([
			'TMA',
			'Rencana 3',
			'Head'
		]);
	});

	it('isian kosong tetap mengisi sisa tempat bila baris lain tidak cukup', () => {
		const rows = [row('Rencana 1', 'input', false), row('TMA', 'api', true)];
		expect(selectCompactRows(rows, 5).size).toBe(2);
	});
});

describe('jadwal rencana debit turbin per unit', () => {
	const slot = (hour: number, minute: number, value: number | null) => ({
		time: `2026-12-13T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00+07:00`,
		value
	});
	// 48 slot: kosong sampai 06:30, 20 m³/s sejak 07:00, 35 m³/s sejak 12:00.
	const slots = Array.from({ length: 48 }, (_, index) => {
		const hour = Math.floor(index / 2);
		const minute = (index % 2) * 30;
		return slot(hour, minute, hour < 7 ? null : hour < 12 ? 20 : 35);
	});

	it('meringkas slot bernilai sama menjadi rentang dan menandai yang berlaku', () => {
		expect(scheduleSegments(slots, '2026-12-13T07:30:00+07:00', 'm3/s')).toEqual([
			{ label: '00:00–07:00', value: 'Belum ada rencana', unit: undefined, isCurrent: false },
			{ label: '07:00–12:00', value: '20', unit: 'm³/s', isCurrent: true },
			{ label: '12:00–24:00', value: '35', unit: 'm³/s', isCurrent: false }
		]);
	});

	it('tanpa satu pun slot terisi, jadwal tidak ditawarkan', () => {
		const empty = slots.map((item) => ({ ...item, value: null }));
		expect(scheduleSegments(empty, null, 'm3/s')).toBeUndefined();
		expect(scheduleSegments(undefined, null, 'm3/s')).toBeUndefined();
	});

	it('baris rencana unit membawa jadwalnya, juga saat slot berlaku masih kosong', () => {
		const [row] = dashboardMetricRows(
			{
				rencana_debit_turbin_unit_1: {
					...measuredMetric,
					source: 'plan',
					value: null,
					unit: 'm3/s',
					time: '2026-12-13T05:00:00+07:00',
					schedule: slots
				}
			},
			false
		);

		expect(row.value).toBe('N/A');
		expect(row.schedule?.map((segment) => segment.label)).toEqual([
			'00:00–07:00',
			'07:00–12:00',
			'12:00–24:00'
		]);
		expect(row.schedule?.[0].isCurrent).toBe(true);
	});
});
