import { UPLOAD_PATH, getUnscopedDashboardPath } from '$features/plta';
import type { GuideBlock, GuideChapter, GuideChapterId } from './guide';

/**
 * Tautan ke menu yang dibahas. Rute tanpa `pltaId` dialihkan sendiri ke PLTA
 * bawaan, jadi Panduan tidak perlu memuat katalog PLTA.
 */
const CHAPTER_LINKS: Partial<Record<GuideChapterId, string>> = {
	overview: getUnscopedDashboardPath('overview'),
	telemetering: getUnscopedDashboardPath('telemetering'),
	forecasting: getUnscopedDashboardPath('forecasting'),
	tren: getUnscopedDashboardPath('trends'),
	laporan: getUnscopedDashboardPath('laporan'),
	upload: UPLOAD_PATH,
	katalog: '/dashboard/catalog',
	'user-management': getUnscopedDashboardPath('user-management'),
	profil: getUnscopedDashboardPath('account')
};

/** Tombol "Buka …" di halaman tugas; `null` bila tugasnya tidak terikat satu halaman. */
export function guideDestination(
	chapter: GuideChapter,
	block: GuideBlock
): { href: string; label: string } | null {
	if (block.opens === 'harian') {
		return { href: '/dashboard/telemetering/harian', label: 'Hidrologi Harian' };
	}
	const href = CHAPTER_LINKS[chapter.id];
	return href ? { href, label: chapter.title } : null;
}
