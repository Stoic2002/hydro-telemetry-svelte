import { createQuery } from '@tanstack/svelte-query';
import { alignTrendRange, trendsRepository } from '$features/trends';
import {
	RAIN_GAUGE_STALE_MINUTES,
	rainGauges,
	rainHourFromPoint,
	summarizeMeasuredRain,
	type MeasuredRain
} from '../rainfall';
import type { PLTALatestMonitoring } from '../model';
import { sensorProblems } from '../sensor-health';
import { monitoringRepository } from './repository';

const MONITORING_STALE_TIME = 15_000;
/** Penakar mengirim tiap jam, sesekali lebih cepat saat hujan. */
const MEASURED_RAIN_REFRESH_MS = 5 * 60 * 1_000;

export const monitoringQueryKeys = {
	all: ['monitoring'] as const,
	latest: () => [...monitoringQueryKeys.all, 'latest'] as const,
	pltaLatest: (pltaId: string) => [...monitoringQueryKeys.latest(), 'plta', pltaId] as const,
	riverBasinLatest: (wsId: string) =>
		[...monitoringQueryKeys.latest(), 'river-basin', wsId] as const,
	measuredRain: (wsIds: string[]) => [...monitoringQueryKeys.all, 'measured-rain', wsIds] as const,
	// Bukan di bawah `latest`: aliran realtime menulis ke `pltaLatest`, dan
	// status sehat-tidaknya sensor sengaja dibaca terpisah (lihat query-nya).
	sensorHealth: (pltaId: string) => [...monitoringQueryKeys.all, 'sensor-health', pltaId] as const
};

/** Status sensor jarang berubah; satu kali per menit cukup dan murah. */
const SENSOR_HEALTH_REFRESH_MS = 60_000;

/**
 * Sensor yang dinyatakan tidak sehat (`bad`/`uncertain`) atau bernilai mustahil.
 *
 * Query tersendiri, bukan `createPLTALatestQuery`: Hidrologi Harian sengaja
 * tidak memuat snapshot ke `pltaLatest` karena snapshot itu akan menimpa nilai
 * panel harian. Status `bad` juga bertahan tanpa pesan realtime baru, jadi
 * tidak bisa hanya ditunggu dari aliran realtime — sensor yang sudah rusak
 * sebelum halaman dibuka tidak akan pernah terlihat.
 */
export function createPLTASensorHealthQuery(pltaId: () => string) {
	return createQuery(() => {
		const id = pltaId();

		return {
			queryKey: monitoringQueryKeys.sensorHealth(id),
			queryFn: ({ signal }: { signal: AbortSignal }) =>
				monitoringRepository.getLatestByPLTA(id, { signal }),
			select: (snapshot: PLTALatestMonitoring) => sensorProblems(snapshot.parameters),
			enabled: Boolean(id),
			staleTime: SENSOR_HEALTH_REFRESH_MS,
			refetchInterval: SENSOR_HEALTH_REFRESH_MS,
			refetchOnWindowFocus: false
		};
	});
}

export function createPLTALatestQuery(pltaId: () => string, enabled: () => boolean = () => true) {
	return createQuery(() => {
		const id = pltaId();

		return {
			queryKey: monitoringQueryKeys.pltaLatest(id),
			queryFn: ({ signal }: { signal: AbortSignal }) =>
				monitoringRepository.getLatestByPLTA(id, { signal }),
			enabled: enabled() && Boolean(id),
			staleTime: MONITORING_STALE_TIME,
			refetchOnWindowFocus: false
		};
	});
}

export function createRiverBasinLatestQuery(
	wsId: () => string,
	enabled: () => boolean = () => true
) {
	return createQuery(() => {
		const id = wsId();

		return {
			queryKey: monitoringQueryKeys.riverBasinLatest(id),
			queryFn: ({ signal }: { signal: AbortSignal }) =>
				monitoringRepository.getLatestByRiverBasin(id, { signal }),
			enabled: enabled() && Boolean(id),
			staleTime: MONITORING_STALE_TIME,
			refetchOnWindowFocus: false
		};
	});
}

async function fetchMeasuredRain(wsIds: string[], signal: AbortSignal): Promise<MeasuredRain[]> {
	const now = Date.now();
	const snapshots = (
		await Promise.all(
			wsIds.map((wsId) => monitoringRepository.getLatestByRiverBasin(wsId, { signal }))
		)
	).flat();
	// Total per jam sepanjang ambang basi, bukan hanya dua jam yang ditimbang:
	// jam-jam berdata di sini ikut membuktikan penakar masih mengirim.
	const window = alignTrendRange(new Date(now), RAIN_GAUGE_STALE_MINUTES * 60_000, '1h');

	const summaries = await Promise.all(
		snapshots.map(async (snapshot) => {
			const gauges = rainGauges(snapshot.parameters);
			if (gauges.length === 0) return null;

			// Per stasiun, bukan agregat: tanpa `station`, /trends merata-ratakan
			// seluruh stasiun dan hujan lebat di satu stasiun tenggelam oleh tiga
			// stasiun lain yang kering. Station kosong dikirim apa adanya — `''`
			// berarti stasiun tanpa nama, bukan "semua stasiun".
			const stations = await Promise.all(
				gauges.map(async (gauge) => {
					const series = await trendsRepository.getSeries(
						{
							pltaId: snapshot.pltaId,
							parameter: 'rainfall',
							...window,
							// `1h` = TOTAL hujan per jam (mm/jam), bukan nilai mentah ARR
							// yang berupa akumulasi sejak awal jam.
							resolution: '1h',
							station: gauge.station,
							aggregation: 'avg'
						},
						{ signal }
					);

					return {
						station: gauge.station,
						latestTime: gauge.time,
						hours: series.points.map(({ time, value }) => rainHourFromPoint(time, value))
					};
				})
			);

			return summarizeMeasuredRain(snapshot.pltaId, stations, now);
		})
	);

	return summaries.filter((summary): summary is MeasuredRain => summary !== null);
}

/**
 * Hujan terukur untuk seluruh PLTA dalam Wilayah Sungai yang diberikan. PLTA
 * tanpa penakar hujan tidak ikut dalam hasilnya.
 */
export function createMeasuredRainQuery(
	wsIds: () => string[],
	enabled: () => boolean = () => true
) {
	return createQuery(() => {
		const ids = [...new Set(wsIds())].sort();

		return {
			queryKey: monitoringQueryKeys.measuredRain(ids),
			queryFn: ({ signal }: { signal: AbortSignal }) => fetchMeasuredRain(ids, signal),
			enabled: enabled() && ids.length > 0,
			staleTime: MEASURED_RAIN_REFRESH_MS,
			refetchInterval: MEASURED_RAIN_REFRESH_MS,
			refetchOnWindowFocus: false
		};
	});
}
