import { z } from 'zod';

export const apiForecastSeriesSchema = z.object({
	plta_id: z.string().uuid(),
	parameter: z.enum(['inflow', 'water_level']),
	model_name: z.string(),
	generated_at: z.string().nullable().optional().default(null),
	unit: z.string().nullable().optional().default(null),
	label: z.string().nullable().optional().default(null),
	akurasi: z
		.object({
			skill: z.number().nullable().optional().default(null),
			n: z.number().int().nonnegative().optional().default(0),
			jendela_hari: z.number().int().nonnegative().optional().default(3),
			layak_disajikan: z.boolean().optional().default(true)
		})
		.nullable()
		.optional()
		.default(null),
	points: z.array(
		z.object({
			time: z.string(),
			horizon: z.number().int(),
			// Swagger menyebut `value` wajib angka, tetapi run 1 Okt 2026 00.30 WIB
			// mengirim 24 titik dengan `value: null` semua. Menolaknya membuat seluruh
			// halaman jatuh ke "respons tidak sesuai kontrak" — padahal yang benar
			// "run ini belum berisi prediksi", dan halaman bisa menyampaikannya.
			// Sejak 4 Okt 2026 server tidak menyimpan run ber-NaN dan melewati yang
			// terlanjur tersimpan (catatan backend C1, 9 Des 2026). `null` dibiarkan
			// diterima sebagai pengaman, bukan karena masih terjadi.
			value: z.number().nullable(),
			value_p10: z.number().nullable().optional().default(null),
			value_p90: z.number().nullable().optional().default(null)
		})
	)
});

export type ApiForecastSeries = z.infer<typeof apiForecastSeriesSchema>;

const optionalMetric = z.number().nullable().optional().default(null);

const apiAccuracyMetricsSchema = z.object({
	n: z.number().int().nonnegative().optional().default(0),
	mae: optionalMetric,
	rmse: optionalMetric,
	galat_relatif: optionalMetric,
	akurasi: optionalMetric
});

/**
 * `GET /forecasts/accuracy`, schema `LaporanAkurasi` di Swagger (sejak catatan
 * backend C2, 9 Des 2026; dulu objek bebas). Di Swagger hanya `n` yang wajib;
 * metrik lain boleh hilang atau `null`, dan semuanya `null` bila `n` = 0.
 * `rerata_aktual`, `mae_naif`, dan `skill` juga dikirim tetapi belum dipakai.
 */
export const apiForecastAccuracySchema = apiAccuracyMetricsSchema.extend({
	per_versi: z.record(z.string(), apiAccuracyMetricsSchema).optional().default({})
});

export type ApiForecastAccuracy = z.infer<typeof apiForecastAccuracySchema>;
