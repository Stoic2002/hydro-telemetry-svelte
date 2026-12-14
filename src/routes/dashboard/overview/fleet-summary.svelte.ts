import { goto } from '$app/navigation';
import { page } from '$app/state';
import { createMonthlyHydrologyOverviewQuery } from '$features/hydrology';
import {
	ALL_MONTHS,
	FLEET_PERIOD_KEYS,
	fleetSummaryPeriod,
	fleetSummarySearch,
	formatReportMonthKey,
	hasReportRange,
	isAverageAchieved,
	missingPlantCount,
	overviewPeriodLabel,
	previousReportMonth,
	reportPeriodLabel,
	reportRangeError
} from '../hydrology-report';

export type FleetPeriodKey = (typeof FLEET_PERIOD_KEYS)[number];

/**
 * Status ringkasan seluruh PLTA di Overview, dipakai dua komponen: pemilih
 * periode di kepala halaman dan kartu ringkasan di dasar peta. Periodenya
 * tinggal di URL (`?tahun=&bulan=&tahun_akhir=&bulan_akhir=`), dan kedua
 * pemanggil membuat query yang sama — TanStack menyatukannya menjadi satu
 * permintaan — sehingga keduanya tidak mungkin berselisih.
 *
 * Tanpa parameter periode, bawaannya Januari s.d. bulan berjalan
 * (`fleetSummaryPeriod`, 14 Des 2026).
 */
export function createFleetSummary(registeredPlantCount: () => number | null) {
	const period = $derived(fleetSummaryPeriod(page.url.searchParams));
	const year = $derived(period.year);
	const month = $derived(period.month);
	const endYear = $derived(period.endYear);
	const endMonth = $derived(period.endMonth);
	const periodLabel = $derived(reportPeriodLabel(year, month, endYear, endMonth));
	/** Rentang yang pasti ditolak server tidak dikirim. */
	const rangeError = $derived(reportRangeError(period));

	const query = createMonthlyHydrologyOverviewQuery(
		() => period,
		() => rangeError === null
	);
	const overview = $derived(query.data);

	/**
	 * Status pencapaian dari rata-rata antar-PLTA (`prosentase_rata2`), angka
	 * yang dipakai tabel ringkasan sejak 14 Des 2026.
	 */
	const monthlyAchieved = $derived({
		prediction: isAverageAchieved(overview?.monthly.averagePercent.value ?? null),
		actual: isAverageAchieved(overview?.monthly.actual.averagePercent.value ?? null)
	});
	const accumulatedAchieved = $derived({
		prediction: isAverageAchieved(overview?.accumulated.averagePercent.value ?? null),
		actual: isAverageAchieved(overview?.accumulated.actual.averagePercent.value ?? null)
	});
	/**
	 * Bulan yang diwakili baris akumulasi. Blok itu memakai SATU bulan — yang
	 * terakhir berdata dalam rentang — karena akumulasi tiap bulan sudah
	 * Januari s.d. bulan itu. Untuk rentang Jan–Sep angkanya posisi s.d.
	 * September, bukan gabungan sembilan bulan.
	 */
	const accumulatedThrough = $derived(
		formatReportMonthKey(overview?.accumulated.periodEnd ?? null) ?? periodLabel
	);
	/** Periode baris energi bulanan: total seluruh bulan berdata dalam rentang. */
	const monthlyPeriod = $derived(
		overviewPeriodLabel(
			overview?.monthly.periodStart ?? null,
			overview?.monthly.periodEnd ?? null
		) ?? periodLabel
	);
	const plantsWithoutData = $derived(
		overview ? missingPlantCount(overview, registeredPlantCount()) : 0
	);
	/** Laporan Excel periode yang sama, di tab Laporan Hidrologi. */
	const reportHref = $derived(
		`/dashboard/laporan?tab=hidrologi&tahun=${year}&bulan=${month ?? ALL_MONTHS}${
			endYear !== undefined ? `&tahun_akhir=${endYear}` : ''
		}${endMonth !== undefined ? `&bulan_akhir=${endMonth}` : ''}`
	);

	/** Hanya untuk satu bulan tanpa rentang: tombol cepat ke bulan sebelumnya saat kosong. */
	const previousMonth = $derived(
		month !== undefined && !hasReportRange(period) ? previousReportMonth(year, month) : null
	);

	/**
	 * Beberapa parameter diubah dalam SATU navigasi. Dua `goto` berturut-turut
	 * sama-sama membaca URL lama, sehingga yang kedua mengembalikan perubahan
	 * yang pertama.
	 */
	function setPeriods(changes: Partial<Record<FleetPeriodKey, string>>) {
		void goto(fleetSummarySearch(page.url.searchParams, changes), {
			replaceState: true,
			keepFocus: true,
			noScroll: true
		});
	}

	return {
		get year() {
			return year;
		},
		get month() {
			return month;
		},
		get endYear() {
			return endYear;
		},
		get endMonth() {
			return endMonth;
		},
		get period() {
			return period;
		},
		get periodLabel() {
			return periodLabel;
		},
		get rangeError() {
			return rangeError;
		},
		get query() {
			return query;
		},
		get overview() {
			return overview;
		},
		get monthlyAchieved() {
			return monthlyAchieved;
		},
		get accumulatedAchieved() {
			return accumulatedAchieved;
		},
		get accumulatedThrough() {
			return accumulatedThrough;
		},
		get monthlyPeriod() {
			return monthlyPeriod;
		},
		get plantsWithoutData() {
			return plantsWithoutData;
		},
		get reportHref() {
			return reportHref;
		},
		get previousMonth() {
			return previousMonth;
		},
		setPeriods
	};
}
