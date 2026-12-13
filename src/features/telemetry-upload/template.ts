import { formatLongCalendarDate } from '../../shared/lib/date';
import type { TelemetryTemplateScope } from './model';

export const TELEMETRY_TEMPLATE_SCOPE_OPTIONS: { value: TelemetryTemplateScope; label: string }[] =
	[
		{ value: 'day-hourly', label: 'Satu hari, per jam (24 baris)' },
		{ value: 'day-half-hourly', label: 'Satu hari, per setengah jam (48 baris)' },
		{ value: 'month-hourly', label: 'Satu bulan, per jam' },
		{ value: 'month-half-hourly', label: 'Satu bulan, per setengah jam' },
		{ value: 'month-daily', label: 'Satu bulan, per hari' }
	];

/** Cakupan yang meliputi satu hari saja; selebihnya satu bulan penuh. */
export function isDayTemplateScope(scope: TelemetryTemplateScope): boolean {
	return scope === 'day-hourly' || scope === 'day-half-hourly';
}

const SCOPE_RESOLUTION: Record<TelemetryTemplateScope, string | undefined> = {
	'day-hourly': undefined,
	'month-hourly': undefined,
	'day-half-hourly': 'setengah_jam',
	'month-half-hourly': 'setengah_jam',
	'month-daily': 'hari'
};

/**
 * Cakupan bawaan form isian. Rencana debit turbin per unit diisi per slot
 * setengah jam sejak 12 Des 2026, jadi templatenya per setengah jam. Rencana
 * lain juga dibaca sebagai jadwal setengah jam (pilihannya tersedia), tetapi
 * bawaannya tetap per jam seperti sebelumnya. Target TMA satu nilai per
 * tanggal.
 */
export function defaultTemplateScope(
	parameter: string,
	isDailyValue: boolean
): TelemetryTemplateScope {
	if (isDailyValue) return 'month-daily';
	return parameter === 'plan_outflow_turbine' ? 'day-half-hourly' : 'day-hourly';
}

export type TelemetryTemplateQuery = Record<string, string | number | undefined>;

/**
 * Query `GET /telemetry/upload-template.xlsx`, atau `null` bila tanggalnya
 * belum terisi — server mensyaratkan `tanggal` untuk harian dan `tahun` +
 * `bulan` untuk bulanan. `resolusi` hanya dikirim bila bukan bawaan (`jam`).
 */
export function telemetryTemplateQuery(
	scope: TelemetryTemplateScope,
	date: string
): TelemetryTemplateQuery | null {
	const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(date);
	if (!match) return null;

	const resolusi = SCOPE_RESOLUTION[scope];
	if (isDayTemplateScope(scope)) return { periode: 'harian', tanggal: date, resolusi };

	return {
		periode: 'bulanan',
		tahun: Number(match[1]),
		bulan: Number(match[2]),
		resolusi
	};
}

/** "Oktober 2026" dari tanggal `YYYY-MM-DD` — untuk keterangan cakupan bulanan. */
export function formatTemplateMonth(date: string): string {
	const formatted = formatLongCalendarDate(`${date.slice(0, 7)}-01`);
	return formatted.replace(/^01 /, '');
}

export function telemetryTemplateFilename(
	parameter: string,
	station: string,
	scope: TelemetryTemplateScope,
	date: string
): string {
	const target = station ? `${parameter}-${station}` : parameter;
	const period = isDayTemplateScope(scope) ? date : date.slice(0, 7);
	const suffix =
		scope === 'month-daily'
			? '-per-hari'
			: SCOPE_RESOLUTION[scope] === 'setengah_jam'
				? '-per-setengah-jam'
				: '';
	return `template-${target}-${period}${suffix}.xlsx`;
}
