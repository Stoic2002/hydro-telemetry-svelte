import { redirectToDefaultPLTA } from '$core/guards';

/**
 * Tautan menu Telemetering sebelum katalog PLTA selesai dimuat
 * (`getUnscopedDashboardPath`). Tanpa rute ini, klik di jeda ±1 detik pertama
 * mendarat di "Halaman tidak ditemukan" (10 Des 2026).
 */
export const load = ({ url }) => redirectToDefaultPLTA('telemetering/bulanan', url.search, url);
