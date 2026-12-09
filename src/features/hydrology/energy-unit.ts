/**
 * Satuan seluruh nilai energi hidrologi bulanan (target, prognosa, realisasi,
 * dan akumulasinya). Swagger tidak menyebut satuannya; besarnya GWh
 * (Soedirman ±29,5 per bulan), dan lembar client memakai GWh — dulu layar
 * menulis "MWh" (review klien 13 Nov 2026). Hanya label: angkanya tidak
 * dikonversi.
 */
export const ENERGY_UNIT = 'GWh';
