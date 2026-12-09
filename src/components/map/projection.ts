/**
 * Penyesuaian proyeksi peta terhadap kartu yang menempel di dasarnya.
 *
 * Dulu berkas ini juga menggeser pusat peta ke kiri sejauh setengah kolom panel
 * Awan Hujan + Legenda yang melayang di kanan peta. Sejak review klien 13 Nov
 * 2026 kedua panel itu berada di luar peta, jadi pergeserannya dihapus.
 */

export interface OverlayFit {
	/** Pengali skala proyeksi; 1 = ukuran peta tidak berubah. */
	scaleFactor: number;
	/** Geseran vertikal tambahan dalam piksel; negatif = ke atas. */
	offsetY: number;
}

/**
 * Menjaga isi peta (penanda PLTA) tetap di atas kartu yang menempel di dasar
 * peta. Dulu peta hanya digeser setengah tinggi kartu, padahal kartu berisi
 * data setinggi ±230px — Wonogiri dan separuh selatan peta tertutup di layar
 * 1366×850 maupun 1920×1080 (temuan QA T7, 4 Nov 2026).
 *
 * Urutannya: geser naik secukupnya; perkecil hanya bila isinya memang tidak
 * muat di sisa tinggi — peta yang lebih kecil dulu dikeluhkan tim. Skala
 * diperkecil terhadap titik tengah peta (sumbu y Mercator linear terhadap
 * `translate`), jadi `contentTop`/`contentBottom` cukup diukur sekali pada
 * proyeksi dasar.
 */
export function fitAboveOverlay(input: {
	mapHeight: number;
	overlayHeight: number;
	/** y teratas dan terbawah isi pada proyeksi dasar, termasuk ruang label. */
	contentTop: number;
	contentBottom: number;
	padding?: number;
}): OverlayFit {
	const { mapHeight, overlayHeight, contentTop, contentBottom, padding = 12 } = input;
	if (overlayHeight <= 0 || !(contentBottom > contentTop)) return { scaleFactor: 1, offsetY: 0 };

	const bandTop = padding;
	const bandBottom = mapHeight - overlayHeight - padding;
	const available = bandBottom - bandTop;
	if (available <= 0) return { scaleFactor: 1, offsetY: 0 };

	const scaleFactor = Math.min(1, available / (contentBottom - contentTop));
	const middle = mapHeight / 2;
	const top = middle + (contentTop - middle) * scaleFactor;
	const bottom = middle + (contentBottom - middle) * scaleFactor;

	let offsetY = 0;
	if (bottom > bandBottom) offsetY = bandBottom - bottom;
	if (top + offsetY < bandTop) offsetY = bandTop - top;
	return { scaleFactor, offsetY };
}
