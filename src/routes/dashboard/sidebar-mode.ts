/**
 * Mode sidebar di layar `lg` ke atas. Di layar kecil sidebar selalu laci yang
 * dibuka lewat tombol menu, jadi mode ini tidak berlaku di sana.
 *
 * - `expanded`: lebar 240 px, ikon + nama menu.
 * - `collapsed`: rail ikon 72 px.
 * - `hidden`: tidak tampil sama sekali; konten selebar layar.
 *
 * Tombolnya dua (16 Des 2026): ikon panel di kiri logo = lebar ⇄ rail, dan
 * Sembunyikan menu (ikon «) di dasar sidebar. Saat tersembunyi, pemunculnya
 * berada di titik layar yang sama dengan ikon panel. Versi sebelumnya (commit
 * 3925147) menaruh tombol sembunyi di dasar menu dan pemunculnya di pojok kiri
 * bawah — dua tempat berjauhan, dinilai janggal.
 */
export type SidebarMode = 'expanded' | 'collapsed' | 'hidden';
export type VisibleSidebarMode = Exclude<SidebarMode, 'hidden'>;

/** Kunci `localStorage`. Pilihan mode berlaku per browser, bukan per akun. */
export const SIDEBAR_MODE_STORAGE_KEY = 'tele.sidebar.mode';

const SIDEBAR_MODES: readonly SidebarMode[] = ['expanded', 'collapsed', 'hidden'];

function isSidebarMode(value: unknown): value is SidebarMode {
	return typeof value === 'string' && (SIDEBAR_MODES as readonly string[]).includes(value);
}

/** Mode tersimpan; `expanded` bila belum ada, rusak, atau storage tidak tersedia. */
export function readSidebarMode(storage: Pick<Storage, 'getItem'> | undefined): SidebarMode {
	try {
		const value = storage?.getItem(SIDEBAR_MODE_STORAGE_KEY);
		return isSidebarMode(value) ? value : 'expanded';
	} catch {
		return 'expanded';
	}
}

/** Menyimpan mode; galat storage (mode privat, kuota) diabaikan. */
export function writeSidebarMode(
	storage: Pick<Storage, 'setItem'> | undefined,
	mode: SidebarMode
): void {
	try {
		storage?.setItem(SIDEBAR_MODE_STORAGE_KEY, mode);
	} catch {
		// Mode tetap berlaku sampai halaman dimuat ulang.
	}
}

/**
 * Ctrl+B (⌘+B di Mac) menyembunyikan/memunculkan sidebar — pintasan yang
 * sama dengan banyak editor. Tidak berlaku dengan Shift/Alt (⌘⇧B = bilah
 * bookmark Chrome) dan tidak saat mengetik di isian.
 */
export function isSidebarShortcut(
	event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey' | 'target'>
): boolean {
	if (event.key.toLowerCase() !== 'b') return false;
	if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return false;
	const target = event.target as HTMLElement | null;
	if (target && typeof target.closest === 'function') {
		if (target.closest('input, textarea, select, [contenteditable="true"]')) return false;
	}
	return true;
}

/** Mode berikutnya untuk pintasan: tersembunyi ⇄ mode tampil terakhir. */
export function toggleHidden(mode: SidebarMode, lastVisible: VisibleSidebarMode): SidebarMode {
	return mode === 'hidden' ? lastVisible : 'hidden';
}
