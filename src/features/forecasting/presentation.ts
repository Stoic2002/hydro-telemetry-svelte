import type { BadgeTone } from '$components/controls/Badge.svelte';
import type { ForecastAccuracySummary } from './model';

/**
 * Status kelayakan dari `akurasi.layak_disajikan` server. Dulu `false` ditulis
 * "Layak dengan catatan" — production mengirim `false` dengan skill −62,6
 * (lebih buruk dari tebakan "sama dengan kemarin"), dan badge itu terbaca
 * layak (temuan QA T27, disetujui 12 Nov 2026).
 */
export function forecastFeasibility(accuracy: ForecastAccuracySummary | null | undefined): {
	label: string;
	tone: BadgeTone;
} {
	if (!accuracy) return { label: 'Belum dinilai', tone: 'slate' };
	return accuracy.isPresentable
		? { label: 'Layak', tone: 'green' }
		: { label: 'Belum layak', tone: 'red' };
}

const PARAMETER_NAMES: Record<string, string> = {
	inflow: 'inflow',
	water_level: 'TMA'
};

/**
 * Prediksi tanpa model terlatih. Server menamainya dengan nama metodenya
 * (`seasonal_naive` = mengulang pola hari-hari sebelumnya), dan dulu nama itu
 * tampil mentah di kepala grafik Forecasting.
 */
const BASELINE_MODEL_NAMES: Record<string, string> = {
	seasonal_naive: 'Tanpa model (pola musiman)',
	fallback: 'Tanpa model (fallback)'
};

/** Prediksi berasal dari metode cadangan, bukan model terlatih. */
export function isBaselineForecastModel(name: string | null | undefined): boolean {
	return Boolean(name && BASELINE_MODEL_NAMES[name.toLowerCase()]);
}

/**
 * Nama model untuk dibaca operator. Server memberi nama teknis
 * `plta-<uuid>-<parameter>-h<jam>[-<versi>]`; UUID-nya tidak berarti apa-apa
 * bagi operator. Nama metode tanpa model diterjemahkan; nama lain yang tidak
 * dikenali ditampilkan apa adanya.
 */
export function formatForecastModelName(name: string | null | undefined): string {
	if (!name) return '';
	const baseline = BASELINE_MODEL_NAMES[name.toLowerCase()];
	if (baseline) return baseline;
	const match = /^plta-[0-9a-f-]{36}-([a-z_]+)-h(\d+)(?:-(.+))?$/i.exec(name);
	if (!match) return name;
	const [, parameter, hours, version] = match;
	const label = PARAMETER_NAMES[parameter] ?? parameter.replaceAll('_', ' ');
	return `Model ${label} · ${hours} jam ke depan${version ? ` · ${version}` : ''}`;
}

/**
 * Batas umur prediksi sebelum dianggap usang. Run harian berjalan 00.30 WIB,
 * jadi prediksi yang sehat paling tua ±24 jam; 2 jam tenggang supaya run yang
 * sedang berjalan tidak langsung terbaca usang. Server menyajikan run SAH
 * terakhir — bila run harian gagal (mis. masukan TMA terputus), yang tersaji
 * run hari-hari sebelumnya (catatan backend 13 Des 2026: "> ~1 hari").
 */
export const FORECAST_STALE_AFTER_HOURS = 26;

/** `true` bila prediksi dibuat lebih dari `FORECAST_STALE_AFTER_HOURS` sebelum `now`. */
export function isForecastStale(generatedAt: string | null | undefined, now: number): boolean {
	if (!generatedAt) return false;
	const generated = Date.parse(generatedAt);
	if (!Number.isFinite(generated)) return false;
	return now - generated > FORECAST_STALE_AFTER_HOURS * 60 * 60 * 1000;
}
