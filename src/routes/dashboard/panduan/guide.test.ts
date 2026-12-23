import { describe, expect, it, vi } from 'vitest';

// Barrel `features/auth` ikut memuat store sesi yang butuh `window`; yang dipakai
// panduan hanya aturan role, jadi aturan aslinya saja yang diteruskan.
vi.mock('$features/auth', async () => await import('../../../features/auth/permissions'));

const {
	GUIDE_CHAPTERS,
	filterGuideByAccess,
	findGuideTask,
	guideTaskPath,
	guideTaskSlug,
	featuredGuideTasks,
	illustratedGuideTasks,
	parseEmphasis,
	searchGuide
} = await import('./guide');

type Role = 'Super Admin' | 'Operator PLTA' | 'Viewer';

function userWithRole(role: Role) {
	return { id: 'u', name: 'Uji', username: 'uji', email: 'uji@contoh.id', role } as never;
}

function chapterIds(role: Role) {
	return filterGuideByAccess(GUIDE_CHAPTERS, userWithRole(role)).map((chapter) => chapter.id);
}

function blockTitles(role: Role) {
	return filterGuideByAccess(GUIDE_CHAPTERS, userWithRole(role)).flatMap((chapter) =>
		chapter.blocks.map((block) => block.title)
	);
}

describe('panduan per role', () => {
	it('tidak menjelaskan menu yang tidak bisa dibuka Viewer', () => {
		const ids = chapterIds('Viewer');

		expect(ids).not.toContain('upload');
		expect(ids).not.toContain('katalog');
		expect(ids).not.toContain('user-management');
		expect(ids).toContain('tren');
	});

	it('menyembunyikan langkah input data dari Viewer tanpa membuang babnya', () => {
		expect(chapterIds('Viewer')).toContain('telemetering');
		expect(blockTitles('Viewer')).not.toContain('Mengisi data harian');
		expect(blockTitles('Operator PLTA')).toContain('Mengisi data harian');
	});

	it('memberi Operator Upload dan Katalog, tapi bukan User Management', () => {
		const ids = chapterIds('Operator PLTA');

		expect(ids).toContain('upload');
		expect(ids).toContain('katalog');
		expect(ids).not.toContain('user-management');
	});

	it('merangkum tugas Operator, dan tidak menampilkannya ke Viewer', () => {
		for (const title of [
			'Yang bisa dilakukan Operator PLTA',
			'Baris berpenanda Input tidak punya tombol Input data'
		]) {
			expect(blockTitles('Operator PLTA')).toContain(title);
			expect(blockTitles('Viewer')).not.toContain(title);
		}
		expect(blockTitles('Operator PLTA')).not.toContain('Mengatur daftar tren');
	});

	it('menampilkan seluruh bab untuk Super Admin', () => {
		expect(chapterIds('Super Admin')).toEqual(GUIDE_CHAPTERS.map((chapter) => chapter.id));
	});
});

describe('pencarian panduan', () => {
	it('mengembalikan semua bab bila kata kunci kosong', () => {
		expect(searchGuide(GUIDE_CHAPTERS, '   ')).toBe(GUIDE_CHAPTERS);
	});

	it('menampilkan bab utuh bila judulnya cocok', () => {
		// Bab lain (Telemetering) juga menyebut laporan dan parameter di langkahnya,
		// jadi yang diperiksa bab Laporan-nya, bukan hasil pertama.
		const chapter = searchGuide(GUIDE_CHAPTERS, 'laporan parameter').find(
			(item) => item.id === 'laporan'
		);
		const original = GUIDE_CHAPTERS.find((item) => item.id === 'laporan');

		expect(chapter).toBeDefined();
		expect(chapter?.blocks).toHaveLength(original?.blocks.length ?? -1);
	});

	it('mencocokkan setiap kata tanpa memedulikan urutan dan penanda tebal', () => {
		const titles = searchGuide(GUIDE_CHAPTERS, 'eva upload').flatMap((chapter) =>
			chapter.blocks.map((block) => block.title)
		);

		expect(titles).toContain('Mengunggah kurva EVA');
	});

	it('tidak mengembalikan apa pun untuk kata yang tidak ada', () => {
		expect(searchGuide(GUIDE_CHAPTERS, 'xyzzy')).toEqual([]);
	});
});

describe('penanda tebal', () => {
	it('memecah teks menjadi potongan biasa dan tebal', () => {
		expect(parseEmphasis('Tekan **Simpan Data** lalu tunggu.')).toEqual([
			{ text: 'Tekan ', strong: false },
			{ text: 'Simpan Data', strong: true },
			{ text: ' lalu tunggu.', strong: false }
		]);
	});

	it('menjaga posisi tebal saat teks diawali penanda', () => {
		expect(parseEmphasis('**Viewer** — melihat')).toEqual([
			{ text: 'Viewer', strong: true },
			{ text: ' — melihat', strong: false }
		]);
	});
});

describe('isi panduan', () => {
	it('tidak punya penanda tebal yang tidak ditutup', () => {
		const texts = GUIDE_CHAPTERS.flatMap((chapter) =>
			chapter.blocks.flatMap((block) => [...(block.steps ?? []), ...(block.notes ?? [])])
		);

		for (const text of texts) {
			expect(text.split('**').length % 2, text).toBe(1);
		}
	});

	it('memberi gambar pada setiap tugas yang punya langkah', () => {
		// Langkah tanpa gambar terlihat sama tetapi tidak bisa diklik (laporan user 23 Des 2026).
		const withoutPicture = GUIDE_CHAPTERS.flatMap((chapter) =>
			chapter.blocks.filter((block) => block.steps && !block.screen).map((block) => block.title)
		);
		expect(withoutPicture).toEqual([]);
	});

	it('tidak punya judul bagian ganda dalam satu bab', () => {
		for (const chapter of GUIDE_CHAPTERS) {
			const titles = chapter.blocks.map((block) => block.title);
			expect(new Set(titles).size, chapter.id).toBe(titles.length);
		}
	});
});

describe('halaman tugas', () => {
	it('memberi setiap bagian alamat yang bisa dibuka kembali', () => {
		for (const chapter of GUIDE_CHAPTERS) {
			const slugs = chapter.blocks.map((block) => guideTaskSlug(block.title));
			expect(new Set(slugs).size, chapter.id).toBe(slugs.length);

			for (const block of chapter.blocks) {
				const [, , , chapterId, slug] = guideTaskPath(chapter.id, block.title).split('/');
				expect(findGuideTask(GUIDE_CHAPTERS, chapterId, slug)?.block).toBe(block);
			}
		}
	});

	it('tidak membuka tugas yang bukan untuk peran itu, atau alamat yang salah', () => {
		const forViewer = filterGuideByAccess(GUIDE_CHAPTERS, userWithRole('Viewer'));

		expect(findGuideTask(forViewer, 'laporan', 'membuat-laporan')).toBeNull();
		expect(findGuideTask(forViewer, 'laporan', 'mengunduh-laporan')).not.toBeNull();
		expect(findGuideTask(GUIDE_CHAPTERS, 'laporan', 'xyzzy')).toBeNull();
		expect(findGuideTask(GUIDE_CHAPTERS, undefined, undefined)).toBeNull();
	});

	it('menawarkan tugas bergambar sesuai peran', () => {
		const titles = (role: Role, pick = illustratedGuideTasks) =>
			pick(filterGuideByAccess(GUIDE_CHAPTERS, userWithRole(role))).map(({ block }) => block.title);

		expect(titles('Viewer')).toContain('Membaca ringkasan seluruh PLTA');
		expect(titles('Viewer')).not.toContain('Mengisi data harian');
		expect(titles('Operator PLTA')).toContain('Mengatur batas valid tag');
		expect(titles('Operator PLTA')).not.toContain('Mengatur daftar tren');
		expect(titles('Super Admin')).toContain('Mengatur daftar tren');
		// Kartu di puncak halaman hanya sebagian; sisanya cukup di daftar.
		expect(titles('Operator PLTA', featuredGuideTasks)).toHaveLength(6);
	});
});
