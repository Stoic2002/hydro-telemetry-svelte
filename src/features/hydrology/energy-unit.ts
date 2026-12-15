/**
 * Satuan cadangan seluruh nilai energi hidrologi bulanan (target, prognosa,
 * realisasi, dan akumulasinya). Sejak Swagger 10 Des 2026 server mengirim
 * satuannya sendiri (`satuan`: bidang → satuan) dan meminta FE memakainya;
 * konstanta ini hanya dipakai bila server tidak menyebutnya. Dulu layar
 * menulis "MWh" (review klien 13 Nov 2026). Hanya label: angkanya tidak
 * dikonversi.
 */
export const ENERGY_UNIT = 'GWh';

/**
 * Satuan cadangan ketiga angka inflow bulanan (rata-rata debit masuk waduk
 * bulan itu, Swagger 15 Des 2026). Server menyebutnya di `satuan` (`m3/s`).
 */
export const INFLOW_UNIT = 'm³/s';

/** Teks tampilan dua kesimpulan pencapaian. */
export interface AchievementStatusLabels {
	achieved: string;
	notAchieved: string;
}

export const DEFAULT_STATUS_LABELS: AchievementStatusLabels = {
	achieved: 'Tercapai',
	notAchieved: 'Tidak tercapai'
};

/** Bidang energi yang satuannya mewakili keenam angka energi. */
const ENERGY_UNIT_FIELD = 'target_produksi_energi_listrik';

function cleanText(value: string | undefined): string | null {
	const text = value?.trim();
	return text ? text : null;
}

/**
 * `satuan` dari server, atau {@link ENERGY_UNIT} bila tidak dikirim. Bentuknya
 * peta bidang → satuan (respons bulanan) atau satu teks (blok overview).
 */
export function resolveEnergyUnit(units: Record<string, string> | string | undefined): string {
	const unit = typeof units === 'string' ? units : units?.[ENERGY_UNIT_FIELD];
	return cleanText(unit) ?? ENERGY_UNIT;
}

/** `satuan.target_inflow` dari server dengan pangkat yang layak tampil (`m3/s` → `m³/s`). */
export function resolveInflowUnit(units: Record<string, string> | undefined): string {
	const unit = cleanText(units?.target_inflow);
	return unit ? unit.replace(/m3\b/, 'm³') : INFLOW_UNIT;
}

/**
 * `label_status` dari server (nilai status → teks). Tanda seru di ujung
 * dibuang: Swagger 10 Des 2026 menyebut teks layar tanpa "!" karena ikonnya
 * digambar FE, dan teks Excel ("Tidak tercapai!") tidak boleh terbawa ke
 * badge yang sudah bertanda seru.
 */
export function resolveStatusLabels(
	labels: Record<string, string> | undefined
): AchievementStatusLabels {
	const pick = (key: string, fallback: string) =>
		cleanText(labels?.[key]?.replace(/!+\s*$/, '')) ?? fallback;

	return {
		achieved: pick('tercapai', DEFAULT_STATUS_LABELS.achieved),
		notAchieved: pick('tidak_tercapai', DEFAULT_STATUS_LABELS.notAchieved)
	};
}
