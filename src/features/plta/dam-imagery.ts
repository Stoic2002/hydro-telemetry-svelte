import type { Plant } from './model';
import { plantMatchesIdentity } from './presentation';
import garungImage from './dam/garung.avif';
import gunungWugulImage from './dam/gunung-wugul.avif';
import jelokImage from './dam/jelok.avif';
import kedungomboImage from './dam/kedungombo.avif';
import ketengerImage from './dam/ketenger.avif';
import klambuImage from './dam/klambu.avif';
import lamburImage from './dam/lambur.avif';
import pejengkolanImage from './dam/pejengkolan.avif';
import plumbunganImage from './dam/plumbungan.avif';
import semporImage from './dam/sempor.avif';
import sidorejoImage from './dam/sidorejo.avif';
import sitekiImage from './dam/siteki.avif';
import soedirmanImage from './dam/soedirman.avif';
import tapenImage from './dam/tapen.avif';
import timoImage from './dam/timo.avif';
import tulisImage from './dam/tulis.avif';
import wadaslintangImage from './dam/wadaslintang.avif';
import wonogiriImage from './dam/wonogiri.avif';

export type HydrologyZone = 'upstream' | 'dam' | 'downstream';

export const HYDROLOGY_ZONES: HydrologyZone[] = ['upstream', 'dam', 'downstream'];

export interface HydrologyZonePresentation {
	order: number;
	title: string;
	badgeClassName: string;
	/** Isian kartu saat zona itu sedang disorot — bukan warna tetap. */
	highlightSurfaceClassName: string;
	/** Cincin sorot mengikuti warna zonanya sendiri, bukan cyan untuk semua. */
	highlightRingClassName: string;
	/** Warna dasar penanda dan arsiran zona di atas foto bendungan. */
	accentColor: string;
	/** Warna teks di atas `accentColor`, dipakai label penanda pada citra. */
	accentTextColor: string;
}

/**
 * Warna zona hanya muncul saat zona itu jadi tujuan sorot. Sebelumnya kolom
 * Bendungan berlatar amber permanen sementara cincin sorotnya selalu cyan,
 * sehingga warna tidak pernah menunjuk ke zona yang sedang dibaca — kartu
 * Bendungan terlihat seperti sedang berstatus peringatan padahal tidak.
 */
export const HYDROLOGY_ZONE_PRESENTATION: Record<HydrologyZone, HydrologyZonePresentation> = {
	upstream: {
		order: 1,
		title: 'Hulu',
		badgeClassName: 'bg-cyan-100 text-cyan-700',
		highlightSurfaceClassName: 'bg-cyan-50/70',
		highlightRingClassName: 'ring-cyan-400',
		accentColor: '#22d3ee',
		accentTextColor: '#083344'
	},
	dam: {
		order: 2,
		title: 'Bendungan',
		badgeClassName: 'bg-amber-100 text-amber-800',
		highlightSurfaceClassName: 'bg-amber-50/70',
		highlightRingClassName: 'ring-amber-400',
		accentColor: '#f59e0b',
		/* Putih di atas amber hanya 2,1 : 1; tinta gelap seperti dua zona lain. */
		accentTextColor: '#451a03'
	},
	downstream: {
		order: 3,
		title: 'Hilir',
		badgeClassName: 'bg-emerald-100 text-emerald-700',
		highlightSurfaceClassName: 'bg-emerald-50/70',
		highlightRingClassName: 'ring-emerald-400',
		accentColor: '#34d399',
		accentTextColor: '#022c22'
	}
};

export interface DamImageryAnchor {
	/** Posisi horizontal pada foto, 0-100 dari tepi kiri. */
	xPercent: number;
	/** Posisi vertikal pada foto, 0-100 dari tepi atas. */
	yPercent: number;
	/**
	 * Bentuk arsiran zona. Opsional — tanpa ini dipakai elips generik.
	 */
	field?: DamImageryField;
}

/**
 * Arsiran zona punya dua bentuk.
 *
 * `ellipse` adalah pendekatan kasar: cukup untuk menandai "kira-kira di sini",
 * dan itu yang dipakai selama bentuk aslinya belum ditelusuri.
 *
 * `outline` adalah batas sesungguhnya — garis pantai waduk, kaki tanggul, tepi
 * alur keluaran — dan itulah yang membuat arsiran terbaca sebagai wilayah, bukan
 * sebagai noda di atas citra. Titiknya persen terhadap bingkai, sama seperti
 * anchor, jadi ikut benar bila bingkainya berubah.
 */
export type DamImageryField =
	| {
			kind: 'ellipse';
			/** Setengah-lebar elips, persen dari lebar citra. */
			widthPercent: number;
			/** Setengah-tinggi elips, persen dari tinggi citra. */
			heightPercent: number;
			/** Rotasi elips dalam derajat, searah jarum jam. */
			angle: number;
	  }
	| { kind: 'outline'; points: readonly (readonly [number, number])[] };

export interface DamImagery {
	damName: string;
	location: string;
	frame: DamImageryFrame;
	anchors: Record<HydrologyZone, DamImageryAnchor>;
	imageUrl: string;
	mapUrl: string;
	alt: string;
}

interface DamImageryDefinition extends DamImagery {
	identities: string[];
}

/**
 * Bingkai gambar dalam satuan SVG. Rasionya milik masing-masing bendungan,
 * bukan konstanta global: memutar citra untuk meluruskan arah aliran mengubah
 * rasio bingkainya, dan citra bendungan lain tidak boleh ikut terpotong karena
 * itu. `<figure>` mengambil `aspect-ratio`-nya dari sini, jadi keduanya
 * dijamin tidak pernah lepas sinkron.
 */
export interface DamImageryFrame {
	width: number;
	height: number;
}

export const DEFAULT_DAM_FRAME: DamImageryFrame = { width: 1600, height: 1000 };

/**
 * Anchor persen → koordinat viewBox. 0% berarti tepi kiri/atas, 100% tepi
 * kanan/bawah, 50% titik tengah.
 *
 * Dulu di sini ada proyeksi lat/long terhadap bbox citra satelit beserta cabang
 * rotasi 180°. Keduanya hilang bersama citra satelitnya: foto disiapkan sudah
 * dalam orientasi yang benar, jadi posisi penanda cukup ditulis sebagai persen
 * di atas fotonya.
 */
export function projectDamAnchor(
	anchor: DamImageryAnchor,
	frame: DamImageryFrame
): { x: number; y: number } {
	return {
		x: (anchor.xPercent / 100) * frame.width,
		y: (anchor.yPercent / 100) * frame.height
	};
}

export interface DamViewBox {
	x: number;
	y: number;
	width: number;
	height: number;
}

/**
 * Bagian citra yang digambar di wadah berukuran `containerWidth` × `containerHeight`.
 *
 * Wadahnya punya tinggi minimum, jadi di layar sempit bentuknya lebih tegak
 * daripada citranya. Dulu SVG cukup memakai `slice` yang memotong sama rata di
 * kiri-kanan: di ponsel 375 px penanda Hulu dan Hilir Soedirman jatuh di luar
 * bingkai dan hanya Bendungan yang terlihat. Sekarang potongannya digeser ke
 * tengah ketiga penanda, dan bila itu pun belum cukup, citra diperkecil sampai
 * semuanya masuk dengan jarak `paddingPx` dari tepi — sisanya latar gelap.
 * Selama ketiganya sudah masuk, hasilnya sama dengan `slice` biasa.
 */
export function fitDamViewBox(
	frame: DamImageryFrame,
	points: readonly { x: number; y: number }[],
	containerWidth: number,
	containerHeight: number,
	paddingPx = 28
): DamViewBox {
	const full = { x: 0, y: 0, width: frame.width, height: frame.height };
	if (containerWidth <= 0 || containerHeight <= 0 || points.length === 0) return full;

	const aspect = containerWidth / containerHeight;
	let width = aspect < frame.width / frame.height ? frame.height * aspect : frame.width;
	let height = width / aspect;

	const xs = points.map((point) => point.x);
	const ys = points.map((point) => point.y);
	const minX = Math.min(...xs);
	const maxX = Math.max(...xs);
	const minY = Math.min(...ys);
	const maxY = Math.max(...ys);

	// Padding dalam piksel layar; dalam satuan citra ia ikut membesar saat citra
	// diperkecil, jadi lebar yang dibutuhkan = rentang ÷ (1 − 2·padding/lebar).
	const freeX = 1 - (2 * paddingPx) / containerWidth;
	const freeY = 1 - (2 * paddingPx) / containerHeight;
	const neededWidth = freeX > 0 ? (maxX - minX) / freeX : frame.width;
	const neededHeight = freeY > 0 ? (maxY - minY) / freeY : frame.height;

	if (neededWidth > width) {
		width = neededWidth;
		height = width / aspect;
	}
	if (neededHeight > height) {
		height = neededHeight;
		width = height * aspect;
	}

	// Potongan tengah dipertahankan bila penandanya sudah masuk, supaya tampilan
	// desktop tidak bergeser; baru bila ada yang keluar, potongan dipusatkan ke
	// penanda.
	const place = (low: number, high: number, pad: number, size: number, limit: number) => {
		const centered = (limit - size) / 2;
		if (low - pad >= centered && high + pad <= centered + size) return centered;
		const start =
			size >= limit ? centered : Math.min(Math.max((low + high) / 2 - size / 2, 0), limit - size);
		// Penanda yang nyaris di tepi citra (Garung) baru masuk bila potongannya
		// sedikit melewati tepi itu; sisanya tampil sebagai latar gelap.
		return Math.max(Math.min(start, low - pad), high + pad - size);
	};
	const unitsPerPx = width / containerWidth;

	return {
		x: place(minX, maxX, paddingPx * unitsPerPx, width, frame.width),
		y: place(minY, maxY, paddingPx * unitsPerPx, height, frame.height),
		width,
		height
	};
}

/**
 * Batas tinggi wadah citra, dalam piksel layar. `min` 260 → 380 px (2 Des
 * 2026): 260 px dinilai tim terlalu pendek untuk membaca citranya. 13 Des 2026
 * keduanya dinaikkan 40 px lagi (min 420, maks 480 → 520) atas permintaan tim.
 * Wadah ini juga dibatasi `max-h-[520px]` di `DamHydrologyMap`; ubah bersama.
 */
export const DAM_FIGURE_HEIGHT = { min: 420, max: 520, narrowMin: 220 } as const;

/**
 * Tinggi wadah citra (px) untuk lebar wadah tertentu: **serendah mungkin tanpa
 * memunculkan bilah gelap di kiri-kanan**, paling rendah `min`.
 *
 * Dulu wadah selalu setinggi rasio citranya (maks. 480 px kala itu). Di laptop
 * 1366×768 citra Soedirman memakan ±440 px dan angka pertama panel baru
 * terlihat setelah menggulir (tinjauan UI 14 Nov 2026). Memendekkan wadah
 * begitu saja tidak bisa: `fitDamViewBox` memperkecil citra supaya ketiga
 * penanda tetap masuk, dan untuk bendungan yang penandanya tersebar tegak
 * (Garung, Timo, Wonogiri, …) itu menyisakan bilah gelap sampai separuh
 * lebar. Karena itu tingginya dihitung per bendungan dari sebaran tegak
 * penandanya: Soedirman, Kedungombo, Tulis, Sidorejo, Klambu, Wadaslintang,
 * dan Pejengkolan memakai tinggi minimum (420 px sejak 13 Des 2026, dulu 380),
 * sedangkan yang tersebar tegak tetap setinggi semula.
 *
 * Bilah tidak muncul selama tinggi citra yang dibutuhkan penanda, diskalakan ke
 * lebar wadah, masih muat: `sebaranY × lebar ÷ lebarBingkai + 2 × padding`.
 * Hasilnya tidak pernah melebihi rasio asli citra, jadi di layar sempit
 * perilakunya sama dengan sebelumnya. `null` sebelum lebar wadah terukur.
 */
export function fitDamFigureHeight(
	frame: DamImageryFrame,
	points: readonly { x: number; y: number }[],
	containerWidth: number,
	paddingPx = 28
): number | null {
	if (containerWidth <= 0 || points.length === 0) return null;

	const ys = points.map((point) => point.y);
	const spread = Math.max(...ys) - Math.min(...ys);
	const needed = Math.ceil((spread * containerWidth) / frame.width + 2 * paddingPx);
	const natural = (containerWidth * frame.height) / frame.width;

	const target = Math.min(Math.max(needed, DAM_FIGURE_HEIGHT.min), DAM_FIGURE_HEIGHT.max);
	return Math.round(Math.max(DAM_FIGURE_HEIGHT.narrowMin, Math.min(target, natural)));
}

/**
 * Bentuk arsiran bawaan, dipakai bila anchor tidak menyebutkannya sendiri.
 *
 * Bendungan dibuat paling kecil karena bangunannya memang satu titik,
 * sedangkan hulu (genangan waduk) dan hilir (alur sungai) mencakup area yang
 * jauh lebih luas.
 */
const DEFAULT_ZONE_FIELD: Record<HydrologyZone, DamImageryField> = {
	upstream: { kind: 'ellipse', widthPercent: 18.75, heightPercent: 22.5, angle: 0 },
	dam: { kind: 'ellipse', widthPercent: 10.9, heightPercent: 14, angle: 0 },
	downstream: { kind: 'ellipse', widthPercent: 16.6, heightPercent: 20.5, angle: 0 }
};

export type DamZoneShape =
	| { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number; angle: number }
	| { kind: 'polygon'; points: string };

/** Bentuk arsiran satu zona dalam satuan viewBox, siap dipakai `<ellipse>`. */
export function resolveDamZoneField(
	zone: HydrologyZone,
	anchor: DamImageryAnchor,
	frame: DamImageryFrame
): DamZoneShape {
	const field = anchor.field ?? DEFAULT_ZONE_FIELD[zone];

	if (field.kind === 'outline') {
		return {
			kind: 'polygon',
			points: field.points
				.map(([x, y]) => `${(x / 100) * frame.width},${(y / 100) * frame.height}`)
				.join(' ')
		};
	}

	const { x, y } = projectDamAnchor(anchor, frame);

	return {
		kind: 'ellipse',
		cx: x,
		cy: y,
		rx: (field.widthPercent / 100) * frame.width,
		ry: (field.heightPercent / 100) * frame.height,
		angle: field.angle
	};
}

function satelliteMapUrl(latitude: number, longitude: number): string {
	const params = new URLSearchParams({
		api: '1',
		map_action: 'map',
		center: `${latitude},${longitude}`,
		zoom: '16',
		basemap: 'satellite'
	});

	return `https://www.google.com/maps/@?${params.toString()}`;
}

/**
 * Gambar diimpor dari `./dam/` (bukan `static/`), jadi Vite memberi nama ber-hash
 * dan berkasnya ikut aturan cache `immutable` satu tahun di `/_app/immutable/`.
 * Dari `static/` server mengirimnya `no-store` tanpa ETag, dan browser mengunduh
 * ulang citra yang sama setiap kali halaman dibuka (18 Des 2026). Mengganti isi
 * berkas otomatis mengganti hash-nya, jadi tidak ada citra basi. Sebelumnya setiap kali halaman dibuka browser menembak
 * server ArcGIS di luar jaringan dan menunggu JPG 1600x1000 di-render di sana —
 * lambat lewat LAN dan tunnel, dan gagal total begitu internet putus.
 *
 * Isinya tetap citra Esri World Imagery, hanya diambil sekali lalu disimpan.
 * Kredit sumbernya sengaja TIDAK ditampilkan — keputusan tim, kotak keterangan
 * di atas citra dinilai mengganggu. Kalau citra ini nanti diganti foto milik
 * PLN sendiri, persoalannya selesai dengan sendirinya.
 *
 * Orientasi tiap berkas ditentukan saat menyimpan, bukan di kode. Kalau sebuah
 * berkas diputar, seluruh anchor-nya harus ikut dibalik (`100 - nilai` pada
 * kedua sumbu) — tidak ada lagi field `rotation` yang mengurusnya.
 */
const DAM_IMAGERY: DamImageryDefinition[] = [
	{
		identities: ['soedirman', 'mrica', 'pbs'],
		damName: 'Bendungan Panglima Besar Soedirman (Mrica)',
		location: 'Banjarnegara, Jawa Tengah',
		// Berkas Soedirman disimpan terputar 225° dari orientasi utara-di-atas lalu
		// dipotong 2.4:1, supaya aliran terbaca mendatar kiri ke kanan sejajar
		// urutan kartu Hulu → Bendungan → Hilir. Harganya tinggal 26% luas citra
		// semula: memutar bingkai persegi panjang menyisakan sudut kosong yang
		// harus dibuang. Rasio bingkainya karena itu berbeda dari Wonogiri.
		//
		// Batas waduk ditelusuri dari warna air pada citranya. Tepi bendungan dan
		// kolam hilir ditelusuri ulang tangan 22 Des 2026: hasil klasifikasi warna
		// dulu mengikuti bebatuan gelap dan menyeberang ke jalan serta lereng.
		// Hulu dan Bendungan berbagi titik yang sama di garis air.
		frame: { width: 1600, height: 667 },
		anchors: {
			upstream: {
				xPercent: 9.05,
				yPercent: 36.74,
				field: {
					kind: 'outline',
					points: [
						[25.05, -68.31],
						[31.84, -51.99],
						[29.3, -43.15],
						[37.22, -25.48],
						[38.92, -28.2],
						[42.32, -18.68],
						[42.89, -15.96],
						[41.47, -11.2],
						[44, 0],
						[45.6, 9],
						[47.2, 22],
						[48.4, 32],
						[50, 42.5],
						[52, 54],
						[54.2, 67],
						[56.2, 77],
						[58.1, 87],
						[60.3, 98],
						[61.5, 104],
						[66.95, 128.86],
						[62.99, 137.02],
						[59.87, 130.9],
						[56.19, 139.74],
						[57.32, 143.82],
						[55.34, 148.58],
						[54.21, 147.22],
						[52.51, 151.3],
						[50.81, 149.94],
						[48.55, 155.38],
						[47.7, 154.7],
						[44.58, 166.26],
						[36.94, 177.82],
						[33.83, 173.06],
						[31.84, 175.1],
						[28.16, 166.26],
						[29.58, 162.86],
						[32.41, 168.3],
						[33.54, 166.94],
						[34.96, 168.98],
						[36.66, 163.54],
						[34.39, 158.1],
						[31.84, 153.34],
						[29.3, 158.1],
						[27.88, 154.7],
						[24.48, 157.42],
						[-36.67, 10.56],
						[-1.57, -73.75],
						[-1.57, -68.31],
						[-3.55, -63.55],
						[-3.26, -54.71],
						[-1.57, -50.63],
						[1.83, -45.19],
						[3.81, -49.95],
						[6.65, -48.59],
						[9.48, -55.39],
						[11.46, -51.99],
						[12.59, -53.35],
						[18.82, -34.32],
						[19.95, -34.32],
						[24.77, -45.87],
						[23.92, -50.63],
						[25.05, -54.71],
						[22.78, -60.15]
					]
				}
			},
			dam: {
				xPercent: 57.79,
				yPercent: 56.21,
				field: {
					kind: 'outline',
					points: [
						[44, 0],
						[45.6, 9],
						[47.2, 22],
						[48.4, 32],
						[50, 42.5],
						[52, 54],
						[54.2, 67],
						[56.2, 77],
						[58.1, 87],
						[60.3, 98],
						[61.5, 104],
						[70.4, 104],
						[69.2, 98],
						[68.2, 90],
						[67.4, 83],
						[66.4, 76.5],
						[65.7, 71.5],
						[64.6, 66],
						[62.9, 61.5],
						[62.3, 58],
						[64, 55.5],
						[66.4, 52],
						[68, 48],
						[67.4, 42],
						[66.4, 37.8],
						[64, 35.8],
						[61.8, 33.5],
						[59.8, 28.5],
						[58.4, 23.2],
						[56, 18],
						[53.9, 11],
						[52.4, 6],
						[50.3, 0]
					]
				}
			},
			downstream: {
				xPercent: 92,
				yPercent: 58.6,
				field: {
					kind: 'outline',
					points: [
						[85, 17.5],
						[85.8, 22],
						[86.1, 27],
						[86.3, 34],
						[86.8, 39.5],
						[87.8, 43.5],
						[88.7, 47],
						[90.4, 51],
						[91.8, 54.3],
						[93.4, 57.3],
						[95.4, 60],
						[96.8, 63],
						[98.4, 66.6],
						[100, 70.5],
						[103, 77],
						[103, 82],
						[100, 76.5],
						[97.8, 72],
						[95.2, 68],
						[92.4, 64],
						[89.5, 61],
						[87.6, 58],
						[85.4, 55],
						[83.2, 52.6],
						[80.4, 50.6],
						[78, 49.5],
						[76.3, 48.2],
						[74.8, 45.6],
						[73.4, 43.2],
						[73.2, 39.6],
						[75.8, 39.4],
						[77.2, 37.5],
						[77.2, 34.3],
						[79.6, 34.2],
						[81.5, 33.4],
						[81.5, 30],
						[80.6, 27.4],
						[82.6, 22.4]
					]
				}
			}
		},
		imageUrl: soedirmanImage,
		mapUrl: satelliteMapUrl(-7.392557, 109.605829),
		alt: 'Citra satelit Bendungan Panglima Besar Soedirman atau Waduk Mrica di Banjarnegara'
	},
	{
		identities: ['wonogiri', 'gajahmungkur', 'wng'],
		damName: 'Bendungan Wonogiri (Gajah Mungkur)',
		location: 'Wonogiri, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 45.0,
				yPercent: 22.0,
				field: {
					kind: 'outline',
					points: [
						[32.92, -1],
						[71, -1],
						[71.3, 2],
						[71.8, 4.3],
						[72.7, 6.2],
						[74.2, 6.9],
						[75.5, 8.3],
						[77, 9],
						[79, 10.2],
						[80, 12],
						[80, 14],
						[79.6, 16],
						[80, 17.6],
						[79, 18.5],
						[79.3, 20.5],
						[80.2, 22.5],
						[80.5, 25],
						[80, 26.4],
						[78, 26.8],
						[77, 25.5],
						[76.3, 23],
						[75.5, 21],
						[72.5, 21.2],
						[70, 21.7],
						[69.5, 20],
						[68, 18.4],
						[66, 18.6],
						[64.3, 21],
						[64, 24],
						[60.5, 24.3],
						[58.5, 26],
						[57.5, 29],
						[57, 33],
						[56.6, 37],
						[55.9, 43],
						[55.5, 43.8],
						[54.3, 43.8],
						[54, 42],
						[52, 42],
						[50.7, 45],
						[47, 49.2],
						[44, 52.6],
						[40, 56.5],
						[37, 59.8],
						[33.5, 63.6],
						[31, 65.7],
						[29.8, 64],
						[29.9, 61.5],
						[31.3, 55],
						[33, 47],
						[34.8, 38],
						[36.1, 32.5],
						[38.1, 29.6],
						[39.9, 27.8],
						[40.6, 24.8],
						[38.5, 19.6],
						[36.9, 16.4],
						[36.7, 12],
						[35.9, 8],
						[34.7, 6],
						[33.8, 7.6]
					]
				}
			},
			dam: {
				xPercent: 49.7,
				yPercent: 49.1,
				field: {
					kind: 'outline',
					points: [
						[29.5, 68.2],
						[31, 65.7],
						[33.5, 63.6],
						[37, 59.8],
						[40, 56.5],
						[44, 52.6],
						[47, 49.2],
						[50.7, 45],
						[52, 42],
						[54, 42],
						[54.3, 43.8],
						[55.5, 43.8],
						[56.4, 45.6],
						[55.6, 50],
						[54, 50],
						[53.7, 46.6],
						[51, 50.5],
						[47, 53.5],
						[42, 57.5],
						[36, 63],
						[31.5, 69.5]
					]
				}
			},
			downstream: {
				xPercent: 51.0,
				yPercent: 80.0,
				field: {
					kind: 'outline',
					points: [
						[49, 56.2],
						[50, 56.3],
						[50, 64.1],
						[51.2, 63.7],
						[51.2, 57],
						[52, 57],
						[52.3, 58.7],
						[54, 59.8],
						[53.7, 64],
						[53.3, 69],
						[52.9, 73],
						[52.5, 78],
						[52, 82],
						[52.8, 85.5],
						[53.8, 88.5],
						[55, 91.5],
						[56.3, 95],
						[57.3, 98],
						[58.2, 101],
						[54.6, 101],
						[53, 96],
						[51.8, 92],
						[50.8, 88],
						[50, 84.5],
						[50.2, 80],
						[50.3, 75],
						[50.3, 71.5],
						[50.4, 68.5],
						[49.6, 66],
						[48.9, 63],
						[48.3, 60.5],
						[48.4, 57.8]
					]
				}
			}
		},
		imageUrl: wonogiriImage,
		mapUrl: satelliteMapUrl(-7.8381, 110.9266),
		alt: 'Citra satelit Bendungan Wonogiri atau Waduk Gajah Mungkur di Wonogiri'
	},
	// Tiga bendungan berikut diambil dengan cara yang sama seperti Wonogiri:
	// utara di atas, 1600x1000, titik tengah dari garis bendungan dan gedung PLTA
	// di OpenStreetMap. Lebar liputannya disebut di tiap entri karena berbeda.
	{
		// Lebar ±2,6 km: tanggulnya sendiri melengkung lebih dari 1,5 km, dan
		// alur keluaran berbelok dulu sebelum masuk Kali Serang di timur laut.
		identities: ['kedungombo', 'kdo'],
		damName: 'Bendungan Kedung Ombo',
		location: 'Grobogan, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 18.0,
				yPercent: 55.0,
				field: {
					kind: 'outline',
					points: [
						[-1, -1],
						[6, -1],
						[9, 4],
						[12, 9],
						[17, 13],
						[21, 19],
						[22, 24],
						[24.5, 30],
						[26, 36],
						[28.5, 41],
						[29, 44],
						[29, 50],
						[29.6, 56],
						[31, 62],
						[33, 67.5],
						[36, 73.6],
						[40, 79],
						[44, 83.4],
						[48, 88],
						[52, 92.2],
						[56, 96.8],
						[59.2, 101],
						[-1, 101]
					]
				}
			},
			dam: {
				xPercent: 33.75,
				yPercent: 62.0,
				field: {
					kind: 'outline',
					points: [
						[29, 43],
						[29, 44],
						[29, 50],
						[29.6, 56],
						[31, 62],
						[33, 67.5],
						[36, 73.6],
						[40, 79],
						[44, 83.4],
						[48, 88],
						[52, 92.2],
						[56, 96.8],
						[59.2, 101],
						[64, 101],
						[60, 93],
						[54, 85],
						[47, 76],
						[41, 68],
						[37.5, 61],
						[35, 53],
						[33, 45],
						[31, 41]
					]
				}
			},
			downstream: {
				xPercent: 77.5,
				yPercent: 33.0,
				field: {
					kind: 'outline',
					points: [
						[38.2, 54.3],
						[40, 51.8],
						[43, 49],
						[46, 46.5],
						[49, 44.8],
						[52, 44],
						[55, 43.7],
						[56.6, 45],
						[57.3, 48],
						[58.1, 52],
						[58.7, 57],
						[59.2, 62],
						[59.6, 67],
						[60.6, 70.5],
						[62, 74.3],
						[63.2, 76.2],
						[66, 76.6],
						[68, 75.8],
						[69.4, 72.5],
						[69.9, 68],
						[70.4, 64],
						[71, 61],
						[71.7, 58.5],
						[72, 55.5],
						[72.2, 53],
						[72.8, 50],
						[73.3, 47],
						[73.8, 43.8],
						[74.3, 39.8],
						[75, 36],
						[76.4, 31.5],
						[78.2, 25.6],
						[80, 20.3],
						[82, 14.8],
						[84, 12.2],
						[86.3, 10.6],
						[86.3, 9],
						[84.4, 8],
						[85.8, 5.2],
						[88, 2.3],
						[91, 3.9],
						[94, 6.7],
						[96.6, 10],
						[99, 13.5],
						[102, 18],
						[102, 20],
						[98.6, 15.5],
						[96.8, 14.7],
						[95, 16],
						[94.2, 14.3],
						[94, 12],
						[92, 10],
						[90, 9.3],
						[88.6, 10.2],
						[87, 14],
						[85.2, 18],
						[83.3, 23.3],
						[81.3, 27],
						[80, 31],
						[79.5, 34.5],
						[78.8, 38],
						[77, 40.3],
						[76.3, 43],
						[76.1, 45.5],
						[75.3, 48.5],
						[74.2, 51.3],
						[73.6, 54],
						[73.6, 58],
						[73, 60.5],
						[72.2, 62.8],
						[71.7, 67],
						[71.1, 71],
						[69.7, 74.6],
						[68, 77.6],
						[66, 79.2],
						[63, 78.8],
						[61, 79.3],
						[59.4, 80.5],
						[58.7, 79.4],
						[60.3, 77.4],
						[61.2, 76],
						[59.8, 73],
						[58.4, 69.5],
						[57.9, 65],
						[57.2, 60],
						[56.7, 55],
						[56, 49],
						[55.2, 46.6],
						[53, 46],
						[49, 46.4],
						[46, 48.4],
						[43.6, 51.2],
						[41.8, 54],
						[40.8, 56.6],
						[38.6, 56.4]
					]
				}
			}
		},
		imageUrl: kedungomboImage,
		mapUrl: satelliteMapUrl(-7.2586, 110.8398),
		alt: 'Citra satelit Bendungan Kedung Ombo beserta waduk dan Kali Serang di hilirnya'
	},
	{
		// Lebar ±2 km. Waduk di kanan atas, sungai hilir mengalir ke selatan dari
		// kaki bendungan di sisi barat.
		identities: ['wadaslintang', 'wdl'],
		damName: 'Bendungan Wadaslintang',
		location: 'Wonosobo–Kebumen, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 72,
				yPercent: 30,
				field: {
					kind: 'outline',
					points: [
						[34.92, -1],
						[90.74, -1],
						[90.61, 0.8],
						[88.99, 0.8],
						[88.49, 1.8],
						[89.61, 18.04],
						[90.36, 19.04],
						[91.74, 19.24],
						[95.37, 18.44],
						[95.24, 21.84],
						[95.87, 22.24],
						[96.25, 24.45],
						[98.75, 27.05],
						[99, 29.46],
						[101, 29.46],
						[101, 37.47],
						[98.62, 37.47],
						[98.37, 39.08],
						[98.37, 41.48],
						[99.12, 43.09],
						[99.12, 47.49],
						[97.62, 50.9],
						[95.12, 51.1],
						[94.99, 53.91],
						[97.75, 54.71],
						[101, 54.31],
						[101, 55.71],
						[95.12, 56.91],
						[90.11, 59.32],
						[84.98, 64.13],
						[80.35, 66.33],
						[74.84, 63.93],
						[66.08, 58.32],
						[65.21, 59.12],
						[64.58, 55.71],
						[61.08, 47.7],
						[56.7, 38.28],
						[51.69, 29.26],
						[47.06, 22.85],
						[44.56, 20.84],
						[40.18, 20.84]
					]
				}
			},
			dam: {
				xPercent: 54.4,
				yPercent: 40,
				field: {
					kind: 'outline',
					points: [
						[40, 21],
						[44.5, 21],
						[47, 23],
						[52, 30],
						[57, 39],
						[61, 48],
						[64.5, 56],
						[65.5, 62],
						[63, 63.5],
						[58, 61],
						[52, 59],
						[46, 57],
						[43, 56],
						[41, 52],
						[40, 48],
						[40.5, 35]
					]
				}
			},
			downstream: {
				xPercent: 34.6,
				yPercent: 72,
				field: {
					kind: 'outline',
					points: [
						[42, 56],
						[39, 60],
						[36, 65],
						[33.5, 72],
						[31.5, 80],
						[30.8, 90],
						[30.5, 101],
						[32.8, 101],
						[33.2, 90],
						[34, 80],
						[36, 72],
						[38.8, 65],
						[41.8, 60],
						[44, 57.5]
					]
				}
			}
		},
		imageUrl: wadaslintangImage,
		mapUrl: satelliteMapUrl(-7.6081, 109.7812),
		alt: 'Citra satelit Bendungan Wadaslintang beserta waduk di hulunya'
	},
	{
		// Lebar ±2 km. Waduk di atas, saluran keluaran lurus ke tenggara.
		identities: ['sempor', 'smp'],
		damName: 'Bendungan Sempor',
		location: 'Kebumen, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 52,
				yPercent: 20,
				field: {
					kind: 'outline',
					points: [
						[15.64, -1],
						[71.46, -1],
						[72.09, 2.4],
						[75.59, 1.8],
						[75.72, -1],
						[79.22, -1],
						[79.47, 2.61],
						[80.48, 2.81],
						[81.23, 5.81],
						[81.23, 8.42],
						[81.98, 8.62],
						[81.98, 10.22],
						[78.47, 9.82],
						[75.22, 11.22],
						[74.34, 10.82],
						[73.97, 9.02],
						[70.84, 9.02],
						[70.71, 11.42],
						[72.34, 13.23],
						[73.34, 17.84],
						[76.72, 17.64],
						[78.1, 20.64],
						[78.85, 20.84],
						[76.35, 30.66],
						[74.84, 31.46],
						[72.22, 31.06],
						[68.34, 33.67],
						[64.08, 32.87],
						[61.58, 35.47],
						[59.07, 36.27],
						[59.07, 38.28],
						[60.58, 38.68],
						[60.58, 39.88],
						[56.57, 39.88],
						[53.69, 37.68],
						[47.56, 38.28],
						[41.05, 32.46],
						[32.17, 29.66],
						[30.04, 26.85],
						[27.53, 26.05],
						[23.28, 17.03],
						[21.03, 16.23],
						[20.28, 14.43],
						[19.27, 14.23],
						[18.27, 11.42],
						[17.27, 10.82],
						[16.4, 7.01],
						[16.65, 2.61]
					]
				}
			},
			dam: {
				xPercent: 38.75,
				yPercent: 37,
				field: {
					kind: 'outline',
					points: [
						[29, 28.5],
						[33, 30],
						[38, 32],
						[42, 34],
						[46, 37],
						[49.5, 40],
						[50, 42],
						[48, 45],
						[44, 46.5],
						[39, 45],
						[35, 41],
						[32, 36],
						[29.5, 32]
					]
				}
			},
			downstream: {
				xPercent: 63,
				yPercent: 85,
				field: {
					kind: 'outline',
					points: [
						[46.5, 47],
						[47.5, 51],
						[50.5, 57],
						[52.5, 65],
						[54.5, 72],
						[57.5, 78],
						[61.5, 85],
						[65.5, 93],
						[68.5, 101],
						[71.5, 101],
						[68.5, 93],
						[64.5, 85],
						[60.5, 78],
						[57.5, 72],
						[55.5, 65],
						[53.5, 57],
						[50, 50],
						[48.5, 46]
					]
				}
			}
		},
		imageUrl: semporImage,
		mapUrl: satelliteMapUrl(-7.567, 109.486),
		alt: 'Citra satelit Bendungan Sempor beserta waduk dan saluran keluarannya'
	},
	// Tiga PLTA berikut berada di bendung, bukan bendungan waduk: "hulu" adalah
	// genangan di belakang mercu bendung, "hilir" sungai di bawahnya.
	{
		// Lebar ±1,6 km. Bendung di Kali Serang ±6 km hilir Kedung Ombo, Desa
		// Ngleses, Juwangi. Tidak tercatat di OpenStreetMap; posisinya dikenali dari
		// citra (genangan, mercu, intake saluran irigasi ke utara) dan alamat PLTA
		// Sidorejo. Genangan di barat daya, sungai berlanjut ke timur.
		identities: ['sidorejo', 'sdj'],
		damName: 'Bendung Sidorejo',
		location: 'Boyolali, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 35,
				yPercent: 70,
				field: {
					kind: 'outline',
					points: [
						[50, 48],
						[47, 47.5],
						[44, 48],
						[40, 50],
						[35, 53],
						[30, 58],
						[27, 63],
						[25.5, 70],
						[26, 78],
						[26.5, 88],
						[27, 101],
						[34, 101],
						[34, 92],
						[35, 84],
						[36.5, 76],
						[39, 70],
						[42, 65.5],
						[46, 62],
						[50, 60],
						[50.3, 57.5]
					]
				}
			},
			dam: {
				xPercent: 51.6,
				yPercent: 51,
				field: {
					kind: 'outline',
					points: [
						[46.5, 44],
						[52.5, 44],
						[53, 48],
						[52.5, 57.5],
						[50.3, 57.5],
						[50, 50],
						[47, 48]
					]
				}
			},
			downstream: {
				xPercent: 62,
				yPercent: 53,
				field: {
					kind: 'outline',
					points: [
						[52.94, 46.29],
						[53.44, 46.49],
						[53.44, 48.5],
						[54.07, 49.5],
						[55.94, 49.5],
						[56.2, 47.09],
						[57.45, 47.09],
						[58.57, 48.7],
						[61.2, 49.7],
						[64.08, 52.3],
						[67.33, 56.71],
						[68.21, 56.71],
						[69.21, 58.52],
						[72.97, 60.52],
						[73.59, 61.92],
						[75.34, 63.33],
						[75.72, 64.93],
						[78.72, 65.53],
						[80.6, 72.95],
						[81.48, 74.35],
						[83.1, 73.55],
						[83.1, 75.95],
						[83.98, 77.35],
						[84.98, 77.35],
						[85.61, 79.16],
						[84.73, 79.36],
						[82.6, 77.76],
						[79.47, 72.55],
						[78.72, 70.14],
						[76.97, 69.14],
						[75.09, 66.53],
						[74.84, 65.33],
						[73.47, 64.53],
						[72.34, 62.73],
						[68.71, 60.32],
						[67.21, 60.72],
						[67.21, 58.72],
						[63.45, 54.31],
						[58.57, 53.71],
						[55.94, 55.71],
						[55.94, 54.91],
						[57.07, 53.91],
						[57.07, 52.71],
						[55.32, 51.5],
						[53.07, 51.5]
					]
				}
			}
		},
		imageUrl: sidorejoImage,
		mapUrl: satelliteMapUrl(-7.2143, 110.8462),
		alt: 'Citra satelit Bendung Sidorejo di Kali Serang beserta genangan di hulunya'
	},
	{
		// Lebar ±1,8 km. Kali Serang datang dari tenggara, bendung melepas ke barat,
		// dan dua saluran irigasi besar bercabang di kiri citra.
		identities: ['klambu', 'klb'],
		damName: 'Bendung Klambu',
		location: 'Grobogan, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 60,
				yPercent: 45,
				field: {
					kind: 'outline',
					points: [
						[49.5, 40],
						[60, 40.5],
						[64.5, 41.5],
						[66.5, 44],
						[67.5, 48],
						[68, 55],
						[68, 62],
						[67.5, 70],
						[67, 80],
						[67, 90],
						[68, 101],
						[63, 101],
						[62.5, 90],
						[62.5, 80],
						[63, 70],
						[63.5, 62],
						[63.5, 55],
						[62, 51],
						[56, 50.5],
						[50, 51]
					]
				}
			},
			dam: {
				xPercent: 47,
				yPercent: 45,
				field: {
					kind: 'outline',
					points: [
						[44.5, 39.5],
						[49.5, 39.5],
						[50, 45],
						[49.5, 51],
						[44.5, 51]
					]
				}
			},
			downstream: {
				xPercent: 18.3,
				yPercent: 44,
				field: {
					kind: 'outline',
					points: [
						[-1, 39.5],
						[20, 40.5],
						[44.5, 40],
						[44.5, 50],
						[35, 50],
						[25, 49.5],
						[18, 48],
						[12, 47.5],
						[5, 48],
						[-1, 48.5]
					]
				}
			}
		},
		imageUrl: klambuImage,
		mapUrl: satelliteMapUrl(-7.0185, 110.8035),
		alt: 'Citra satelit Bendung Klambu di Kali Serang beserta saluran irigasinya'
	},
	{
		// Lebar ±1,8 km. Genangan berkelok di utara, sungai berlanjut ke selatan.
		identities: ['pejengkolan', 'pjkl'],
		damName: 'Bendung Pejengkolan',
		location: 'Kebumen, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 45,
				yPercent: 42,
				field: {
					kind: 'outline',
					points: [
						[55.57, -1],
						[61.33, -1],
						[61.33, 1.4],
						[62.33, 3.01],
						[62.33, 6.81],
						[61.45, 12.63],
						[60.08, 17.03],
						[59.32, 17.03],
						[56.95, 19.84],
						[49.81, 21.84],
						[48.94, 22.85],
						[45.43, 23.25],
						[43.3, 24.85],
						[43.3, 26.85],
						[43.93, 27.66],
						[44.93, 32.67],
						[46.31, 36.27],
						[46.31, 39.08],
						[47.06, 40.08],
						[47.06, 41.68],
						[48.56, 42.08],
						[48.56, 43.29],
						[49.44, 43.89],
						[49.44, 45.89],
						[50.19, 47.29],
						[49.56, 54.71],
						[43.68, 55.31],
						[42.18, 52.1],
						[42.3, 49.1],
						[39.8, 42.28],
						[39.67, 37.68],
						[38.55, 33.07],
						[36.67, 31.46],
						[35.17, 28.86],
						[34.92, 24.65],
						[36.17, 22.24],
						[36.05, 16.83],
						[38.17, 15.83],
						[38.55, 14.63],
						[43.93, 14.23],
						[46.43, 11.82],
						[48.69, 11.62],
						[51.44, 9.02],
						[52.19, 6.21],
						[53.44, 6.21],
						[55.07, 4.41]
					]
				}
			},
			dam: {
				xPercent: 48.5,
				yPercent: 57.5,
				field: {
					kind: 'outline',
					points: [
						[41.5, 55.5],
						[54, 54.5],
						[55, 57],
						[54.5, 60.5],
						[42, 60.5]
					]
				}
			},
			downstream: {
				xPercent: 47.5,
				yPercent: 80,
				field: {
					kind: 'outline',
					points: [
						[43.5, 60.5],
						[51, 60.5],
						[50.5, 64],
						[49.8, 68],
						[49.2, 75],
						[48.8, 82],
						[47.8, 90],
						[47.2, 101],
						[45, 101],
						[45.6, 90],
						[46.4, 82],
						[46.8, 75],
						[46.5, 68],
						[45, 64]
					]
				}
			}
		},
		imageUrl: pejengkolanImage,
		mapUrl: satelliteMapUrl(-7.6591, 109.7718),
		alt: 'Citra satelit Bendung Pejengkolan beserta genangan di hulunya'
	},
	// PLTA berikut memakai saluran atau terowongan panjang: sumber air dan gedung
	// pembangkitnya berjarak beberapa kilometer, jadi bingkainya jauh lebih lebar
	// (2,4–6,6 km) dan "hilir" adalah gedung PLTA, bukan sungai di kaki bendung.
	// Posisi anchor dihitung dari koordinat, bukan diukur dari gambar.
	{
		// Lebar ±5,4 km. Air Telaga Menjer turun lewat pipa pesat ke gedung PLTA
		// ±2,3 km di selatan telaga.
		identities: ['garung', 'grg'],
		damName: 'Telaga Menjer',
		location: 'Wonosobo, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 54.1,
				yPercent: 15.4,
				field: {
					kind: 'outline',
					points: [
						[47.68, -1],
						[48.44, -1],
						[48.56, 1],
						[49.56, 1],
						[49.69, -1],
						[61.58, -1],
						[62.08, 5.01],
						[61.33, 5.41],
						[61.33, 8.02],
						[62.7, 9.22],
						[62.7, 12.63],
						[61.83, 13.63],
						[61.45, 17.43],
						[60.45, 18.44],
						[60.45, 20.84],
						[59.07, 24.05],
						[56.95, 26.25],
						[55.69, 26.45],
						[54.82, 25.25],
						[53.82, 25.25],
						[53.19, 23.65],
						[51.56, 23.65],
						[50.69, 22.04],
						[49.94, 22.04],
						[48.81, 15.23],
						[47.93, 14.03],
						[47.93, 10.42],
						[46.93, 10.22],
						[46.43, 7.41],
						[46.56, 4.21]
					]
				}
			},
			dam: {
				xPercent: 57,
				yPercent: 28.2,
				field: {
					kind: 'outline',
					points: [
						[54.5, 26.8],
						[57.5, 26.2],
						[59, 27.2],
						[58.5, 29.5],
						[56, 29.8],
						[54.5, 28.5]
					]
				}
			},
			downstream: {
				xPercent: 46.3,
				yPercent: 90.6,
				field: {
					kind: 'outline',
					points: [
						[44.3, 86.5],
						[47.5, 86.8],
						[48, 89],
						[47.3, 91.5],
						[46.5, 94],
						[46, 97],
						[45.8, 101],
						[44, 101],
						[44.2, 97],
						[44.5, 94],
						[44, 91],
						[43.8, 88.5]
					]
				}
			}
		},
		imageUrl: garungImage,
		mapUrl: satelliteMapUrl(-7.2734, 109.9269),
		alt: 'Citra satelit Telaga Menjer dan gedung PLTA Garung di selatannya'
	},
	{
		// Lebar ±4,2 km. Air Rawa Pening keluar lewat Bendung Tuntang (kiri bawah)
		// dan mengalir ±3 km ke gedung PLTA Jelok (kanan atas).
		identities: ['jelok', 'jlo'],
		damName: 'Bendung Tuntang',
		location: 'Kabupaten Semarang, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 16.5,
				yPercent: 82,
				field: {
					kind: 'outline',
					points: [
						[8.7, 92],
						[9.9, 90],
						[13.8, 85],
						[16.3, 80],
						[18.3, 75],
						[20.2, 71],
						[21.3, 71],
						[20.2, 75],
						[18.6, 80],
						[16, 85],
						[13.3, 90],
						[10.2, 92]
					]
				}
			},
			dam: {
				xPercent: 21.4,
				yPercent: 70.4,
				field: {
					kind: 'outline',
					points: [
						[19.8, 68.8],
						[22.5, 68.3],
						[23, 70.5],
						[22, 72],
						[20, 71.8]
					]
				}
			},
			downstream: {
				xPercent: 85,
				yPercent: 18.6,
				field: {
					kind: 'outline',
					points: [
						[82.5, 15.5],
						[86.5, 14.5],
						[88.5, 16],
						[89, 21],
						[89, 25.5],
						[86, 26],
						[84.5, 21],
						[82.5, 19.5]
					]
				}
			}
		},
		imageUrl: jelokImage,
		mapUrl: satelliteMapUrl(-7.2563, 110.4571),
		alt: 'Citra satelit Bendung Tuntang di keluaran Rawa Pening dan gedung PLTA Jelok'
	},
	{
		// Lebar ±6,6 km. Air buangan PLTA Jelok ditampung Kolam Tando lalu dialirkan
		// lewat terowongan ±4 km ke gedung PLTA Timo di utara.
		identities: ['timo', 'tmo'],
		damName: 'Kolam Tando Timo',
		location: 'Kabupaten Semarang, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 34.6,
				yPercent: 87.5,
				field: {
					kind: 'outline',
					points: [
						[32.8, 85],
						[36, 84.8],
						[36.3, 87],
						[37.5, 89],
						[37.8, 92.2],
						[35, 92.5],
						[34, 89],
						[32.8, 88]
					]
				}
			},
			dam: {
				xPercent: 49.7,
				yPercent: 78.4,
				field: {
					kind: 'outline',
					points: [
						[48.4, 77.5],
						[49.3, 76.8],
						[50.5, 76.8],
						[51.2, 77.3],
						[51.3, 79],
						[50.6, 80],
						[48.8, 80.1],
						[48.2, 79]
					]
				}
			},
			downstream: {
				xPercent: 68.4,
				yPercent: 11.8,
				field: {
					kind: 'outline',
					points: [
						[67, 10.2],
						[69.5, 10],
						[70, 12],
						[69.3, 14.3],
						[67.2, 14.5],
						[66.8, 12.5]
					]
				}
			}
		},
		imageUrl: timoImage,
		mapUrl: satelliteMapUrl(-7.2409, 110.4903),
		alt: 'Citra satelit PLTA Jelok, Kolam Tando, dan gedung PLTA Timo'
	},
	{
		// Lebar ±3,4 km. Bendung di Kali Banjaran, gedung PLTA ±1 km di selatannya.
		identities: ['ketenger', 'ktg'],
		damName: 'Bendung Ketenger',
		location: 'Banyumas, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 46.9,
				yPercent: 12.3,
				field: {
					kind: 'outline',
					points: [
						[44.3, -1],
						[46, -1],
						[47, 5],
						[47.6, 10],
						[48.3, 15],
						[47.6, 20],
						[48.8, 25],
						[49.2, 28],
						[48, 28],
						[47.5, 25],
						[46.3, 20],
						[46.8, 15],
						[46.2, 10],
						[45.5, 5]
					]
				}
			},
			dam: {
				xPercent: 49.5,
				yPercent: 31.3,
				field: {
					kind: 'outline',
					points: [
						[47.8, 27.5],
						[49.5, 27],
						[50.5, 30.5],
						[51.8, 32],
						[51.5, 34],
						[49.5, 34.5],
						[48.2, 32],
						[47.6, 30]
					]
				}
			},
			downstream: {
				xPercent: 54.9,
				yPercent: 76.2,
				field: {
					kind: 'outline',
					points: [
						[53.3, 72.3],
						[55.6, 72.3],
						[55.8, 75.5],
						[56, 80],
						[56.3, 85],
						[56.8, 88.5],
						[55.3, 88.5],
						[54.5, 85],
						[54.2, 80.5],
						[53, 79],
						[52.8, 76]
					]
				}
			}
		},
		imageUrl: ketengerImage,
		mapUrl: satelliteMapUrl(-7.3249, 109.2184),
		alt: 'Citra satelit bendung Kali Banjaran dan gedung PLTA Ketenger'
	},
	{
		// Lebar ±2,4 km. Bendung di Kali Tulis hilir Pagentan; tercatat di
		// OpenStreetMap tanpa nama. Gedung PLTA-nya di ujung terowongan dan belum
		// ditemukan koordinatnya, jadi hilir di sini sungai di bawah bendung.
		identities: ['tulis', 'tls'],
		damName: 'Bendung Tulis',
		location: 'Banjarnegara, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 53,
				yPercent: 45,
				field: {
					kind: 'outline',
					points: [
						[48.5, 42.5],
						[50, 40.5],
						[53, 40.5],
						[56.5, 40.8],
						[59, 40.2],
						[61, 40.3],
						[63, 42.5],
						[66, 44.5],
						[70, 45.5],
						[74, 45],
						[77, 43.5],
						[80, 43.5],
						[82.5, 42.5],
						[84.5, 38.5],
						[88, 37],
						[92, 34],
						[95, 28],
						[98, 22],
						[101, 17],
						[101, 21.5],
						[98.5, 26],
						[96, 31],
						[93, 36.5],
						[89, 39.5],
						[85.5, 41],
						[83.5, 44.5],
						[80, 46],
						[76, 46.5],
						[72, 48],
						[68, 47.5],
						[64.5, 46.8],
						[61, 45],
						[58, 46],
						[55, 47.5],
						[52.5, 48.3],
						[48.2, 48.8],
						[47.5, 46]
					]
				}
			},
			dam: {
				xPercent: 50.2,
				yPercent: 50.5,
				field: {
					kind: 'outline',
					points: [
						[48.2, 48.8],
						[52.5, 48.3],
						[52.3, 51.5],
						[50.5, 54.5],
						[48.8, 54],
						[48.3, 51]
					]
				}
			},
			downstream: {
				xPercent: 41,
				yPercent: 72,
				field: {
					kind: 'outline',
					points: [
						[48.8, 54],
						[50.5, 54.5],
						[48.5, 57.5],
						[46.5, 60.5],
						[44, 63.5],
						[42.5, 67],
						[41.8, 71],
						[40.5, 75],
						[38.5, 79],
						[37.5, 83],
						[38, 86],
						[37.3, 90],
						[35.5, 94],
						[34, 98],
						[33, 101],
						[31.5, 101],
						[32.8, 96],
						[34.8, 92],
						[36, 88],
						[35.8, 84],
						[36.5, 80],
						[38.5, 76],
						[39.8, 72],
						[40.5, 67],
						[42.5, 63],
						[45, 60],
						[47, 57]
					]
				}
			}
		},
		imageUrl: tulisImage,
		mapUrl: satelliteMapUrl(-7.3256, 109.7979),
		alt: 'Citra satelit bendung Kali Tulis di Pagentan beserta genangan di hulunya'
	},
	{
		// Lebar ±1,2 km, berpusat di koordinat PLTA dari backend (13 Des 2026).
		// Titiknya di teluk barat Waduk Mrica di balik tanggul melengkung; saluran
		// berair di barat laut dianggap hilir. Hubungannya dengan saluran Siteki dan
		// Plumbungan belum terlihat jelas di citra. Gedung PLTM belum ditemukan;
		// letak intake belum dikonfirmasi tim. Waduk dan teluk ditelusuri otomatis,
		// saluran digambar manual (lebar ±18 m).
		identities: ['tapen', 'tpn'],
		damName: 'Intake Saluran Waduk Mrica (Tapen)',
		location: 'Banjarnegara, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 82,
				yPercent: 59.2,
				field: {
					kind: 'outline',
					points: [
						[99.9, 6.4],
						[99.9, 75.0],
						[98.5, 74.6],
						[98.1, 78.0],
						[97.1, 78.2],
						[97.2, 81.0],
						[98.6, 80.4],
						[99.0, 81.8],
						[99.9, 81.6],
						[99.9, 88.4],
						[96.1, 87.6],
						[94.5, 84.8],
						[91.8, 84.8],
						[91.8, 87.0],
						[90.4, 88.0],
						[88.6, 87.6],
						[88.5, 88.4],
						[87.5, 88.4],
						[87.2, 89.8],
						[84.4, 90.4],
						[82.9, 93.0],
						[80.6, 94.2],
						[80.8, 95.8],
						[81.8, 95.2],
						[84.6, 96.0],
						[83.4, 99.8],
						[71.6, 99.8],
						[64.6, 99.8],
						[65.4, 98.8],
						[65.5, 94.0],
						[64.0, 91.6],
						[64.2, 91.0],
						[65.4, 91.2],
						[66.6, 89.4],
						[67.1, 81.0],
						[64.5, 54.8],
						[62.7, 49.0],
						[60.5, 45.6],
						[61.9, 43.6],
						[63.9, 44.4],
						[65.2, 43.2],
						[67.9, 45.6],
						[73.0, 45.0],
						[74.8, 42.2],
						[74.4, 40.6],
						[75.6, 38.6],
						[75.8, 34.6],
						[77.0, 32.6],
						[76.8, 29.4],
						[77.5, 29.4],
						[83.6, 20.0],
						[84.9, 20.0],
						[87.0, 22.6],
						[88.6, 22.6],
						[90.8, 21.4],
						[91.2, 19.6],
						[93.2, 19.4],
						[96.6, 14.2],
						[96.1, 8.6],
						[97.1, 9.8],
						[98.1, 9.8]
					]
				}
			},
			dam: {
				xPercent: 50,
				yPercent: 52,
				field: {
					kind: 'outline',
					points: [
						[55.5, 38.0],
						[58.9, 43.0],
						[59.2, 44.6],
						[57.5, 44.4],
						[56.4, 45.2],
						[55.8, 46.6],
						[55.0, 47.2],
						[54.4, 47.0],
						[52.8, 48.6],
						[49.1, 55.0],
						[48.6, 57.0],
						[47.4, 59.0],
						[47.0, 61.6],
						[45.8, 61.8],
						[43.1, 61.8],
						[44.1, 56.8],
						[46.9, 50.0],
						[46.9, 48.6],
						[48.0, 47.2],
						[48.2, 47.6],
						[48.9, 47.4],
						[48.5, 45.8],
						[49.1, 45.2],
						[49.1, 44.4],
						[50.6, 44.0],
						[52.8, 42.0],
						[53.9, 40.4],
						[54.0, 39.4]
					]
				}
			},
			downstream: {
				xPercent: 15,
				yPercent: 53.4,
				field: {
					kind: 'outline',
					points: [
						[0.1, 63.4],
						[5.2, 61.7],
						[10.3, 58.5],
						[15.3, 54.5],
						[20.4, 50.4],
						[23.0, 47.4],
						[25.6, 42.1],
						[28.0, 37.5],
						[30.4, 34.8],
						[35.3, 30.9],
						[40.3, 27.3],
						[43.3, 25.5],
						[46.2, 23.9],
						[45.8, 21.7],
						[42.7, 23.3],
						[39.7, 25.1],
						[34.7, 28.7],
						[29.6, 32.8],
						[27.0, 35.7],
						[24.4, 40.7],
						[22.0, 45.8],
						[19.6, 48.4],
						[14.7, 52.3],
						[9.7, 56.3],
						[4.8, 59.5],
						[0, 61.0]
					]
				}
			}
		},
		imageUrl: tapenImage,
		mapUrl: satelliteMapUrl(-7.38764, 109.60142),
		alt: 'Citra satelit teluk barat Waduk Mrica dan saluran irigasi di Tapen'
	},
	{
		// Lebar ±1,2 km, berpusat di koordinat PLTA dari backend (13 Des 2026).
		// Saluran irigasi (±20 m, air keruh, diapit kolam ikan) datang dari timur dan
		// berbelok ke selatan di titik PLTM, ±670 m di hulu Plumbungan. Batas
		// digambar manual dari garis tengah saluran. Belum dikonfirmasi tim.
		identities: ['siteki', 'stk'],
		damName: 'Saluran Irigasi Siteki',
		location: 'Banjarnegara, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 72,
				yPercent: 44.3,
				field: {
					kind: 'outline',
					points: [
						[100.0, 79.5],
						[99.1, 75.6],
						[98.6, 72.7],
						[98.3, 69.7],
						[97.6, 66.4],
						[96.5, 63.3],
						[95.0, 60.5],
						[92.8, 58.3],
						[90.2, 57.0],
						[87.3, 55.8],
						[85.6, 54.0],
						[84.2, 51.3],
						[83.2, 48.2],
						[81.5, 45.4],
						[79.2, 44.0],
						[77.1, 43.5],
						[72.1, 43.0],
						[67.1, 42.3],
						[62.1, 41.5],
						[58.0, 41.3],
						[55.3, 42.1],
						[55.7, 44.7],
						[58.0, 43.9],
						[61.9, 44.1],
						[66.9, 44.9],
						[71.9, 45.6],
						[76.9, 46.1],
						[78.8, 46.6],
						[80.5, 47.6],
						[81.8, 49.8],
						[82.8, 52.7],
						[84.4, 56.0],
						[86.7, 58.2],
						[89.8, 59.6],
						[92.2, 60.7],
						[94.0, 62.5],
						[95.1, 64.7],
						[96.0, 67.6],
						[96.7, 70.3],
						[97.0, 73.3],
						[97.5, 76.4],
						[98.4, 80.5]
					]
				}
			},
			dam: {
				xPercent: 50,
				yPercent: 48.5,
				field: {
					kind: 'outline',
					points: [
						[45.5, 45],
						[54, 44],
						[56, 45.5],
						[52, 50.5],
						[48.5, 52.5],
						[45.5, 51.2]
					]
				}
			},
			downstream: {
				xPercent: 50.5,
				yPercent: 70,
				field: {
					kind: 'outline',
					points: [
						[47.6, 52.3],
						[48.1, 55.2],
						[48.8, 62.2],
						[49.8, 70.2],
						[50.8, 78.2],
						[51.3, 85.1],
						[51.3, 92.1],
						[51.8, 100],
						[53.2, 99.8],
						[52.7, 91.9],
						[52.7, 84.9],
						[52.2, 77.8],
						[51.2, 69.8],
						[50.2, 61.8],
						[49.5, 54.8],
						[48.8, 51.7]
					]
				}
			}
		},
		imageUrl: sitekiImage,
		mapUrl: satelliteMapUrl(-7.40536, 109.568),
		alt: 'Citra satelit saluran irigasi dari Waduk Mrica di Siteki'
	},
	{
		// Lebar ±1,2 km, berpusat di koordinat PLTA dari backend (13 Des 2026).
		// Saluran yang sama dengan Siteki (±670 m di hulunya, utara) dan berlanjut
		// ke barat daya. Zona bendungan = kolam pelebaran saluran + bangunan beratap
		// putih di sebelah baratnya. Batas digambar manual. Belum dikonfirmasi tim.
		identities: ['plumbungan', 'plb'],
		damName: 'Saluran Irigasi Plumbungan',
		location: 'Banjarnegara, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 62,
				yPercent: 25,
				field: {
					kind: 'outline',
					points: [
						[53.7, 0.2],
						[54.2, 5.3],
						[55.2, 10.6],
						[57.3, 15.7],
						[59.3, 20.7],
						[61.3, 25.8],
						[63.5, 30.5],
						[63.7, 33.7],
						[62.4, 37.1],
						[60.0, 39.9],
						[58.1, 41.9],
						[58.9, 44.1],
						[61.0, 42.1],
						[63.6, 38.9],
						[65.3, 34.3],
						[65.1, 29.5],
						[62.7, 24.2],
						[60.7, 19.3],
						[58.7, 14.3],
						[56.8, 9.4],
						[55.8, 4.7],
						[55.3, 0]
					]
				}
			},
			dam: {
				xPercent: 51,
				yPercent: 49.5,
				field: {
					kind: 'outline',
					points: [
						[47.5, 47.5],
						[51, 47],
						[54, 44.5],
						[57, 42.5],
						[60, 43.5],
						[59, 47.5],
						[55, 49],
						[51.5, 52],
						[48, 53]
					]
				}
			},
			downstream: {
				xPercent: 40.5,
				yPercent: 67,
				field: {
					kind: 'outline',
					points: [
						[47.2, 51.3],
						[44.6, 52.8],
						[42.4, 55.0],
						[41.0, 58.5],
						[40.4, 62.7],
						[39.7, 66.7],
						[39.2, 70.7],
						[38.7, 74.8],
						[38.2, 81.9],
						[37.8, 89.9],
						[37.7, 99.9],
						[39.3, 99.9],
						[39.4, 90.1],
						[39.8, 82.1],
						[40.3, 75.2],
						[40.8, 71.3],
						[41.3, 67.3],
						[42.0, 63.3],
						[42.6, 59.5],
						[43.6, 57.0],
						[45.4, 55.2],
						[47.8, 53.7]
					]
				}
			}
		},
		imageUrl: plumbunganImage,
		mapUrl: satelliteMapUrl(-7.41137, 109.56768),
		alt: 'Citra satelit saluran irigasi dari Waduk Mrica di Plumbungan'
	},
	{
		// Lebar ±1,2 km, berpusat di koordinat PLTA dari backend (13 Des 2026).
		// Dua alur bertemu di titik PLTM. Arah aliran dari ketinggian SRTM: sungai
		// dari barat (±663 mdpl) turun ke alur berbatu di tenggara (±578 lalu 489 mdpl).
		// Garis lurus di sepanjang jalan ke tenggara tampak seperti saluran pembawa
		// lalu pipa pesat yang berakhir dekat sungai di ±(86%, 84%) — kemungkinan
		// gedung PLTM, belum dipastikan. Batas digambar manual. Belum dikonfirmasi tim.
		identities: ['gunungwugul', 'wugul', 'gwg'],
		damName: 'Bendung Gunung Wugul',
		location: 'Banjarnegara, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 24,
				yPercent: 72.4,
				field: {
					kind: 'outline',
					points: [
						[-1, 58.6],
						[2, 59.4],
						[5, 60.8],
						[9, 63],
						[12.5, 65.4],
						[16, 68.3],
						[18.5, 70.8],
						[21, 70.9],
						[24, 69.7],
						[27, 69.4],
						[29, 67.2],
						[31, 65.9],
						[35, 65.4],
						[36.8, 63.2],
						[38, 60.4],
						[40, 58.6],
						[40.8, 55.4],
						[41.6, 52],
						[42.2, 49.2],
						[43.6, 47.4],
						[45.4, 46.3],
						[46.6, 47],
						[46.5, 52.6],
						[45, 52.4],
						[43.9, 53.2],
						[43.2, 56],
						[42.4, 58.8],
						[41, 61],
						[39.8, 62.8],
						[38.6, 65.6],
						[36.6, 67.6],
						[34, 69.2],
						[30.5, 69.6],
						[27.8, 71.6],
						[26.6, 75],
						[24, 75.3],
						[20, 74.6],
						[17, 72.6],
						[14, 70],
						[11, 67],
						[8, 65],
						[4, 62.8],
						[-1, 61]
					]
				}
			},
			dam: {
				xPercent: 47.9,
				yPercent: 50.8,
				field: {
					kind: 'outline',
					points: [
						[46.6, 47],
						[48, 47.6],
						[49.2, 51.2],
						[49.6, 54.2],
						[51.9, 57],
						[52, 58.4],
						[48.6, 56.8],
						[46.5, 54.4]
					]
				}
			},
			downstream: {
				xPercent: 82.4,
				yPercent: 69.5,
				field: {
					kind: 'outline',
					points: [
						[49.2, 51.2],
						[51, 53.5],
						[53, 55],
						[56, 56],
						[60, 55.8],
						[64, 55.2],
						[67, 55.2],
						[69, 56],
						[70.7, 57.2],
						[71.4, 59.6],
						[74, 60.6],
						[77.8, 60.6],
						[78.8, 62.5],
						[80, 65],
						[82, 66.8],
						[83.6, 69.4],
						[84.8, 72.5],
						[86, 75.5],
						[88, 78.5],
						[90, 81.7],
						[92.3, 84.2],
						[95, 84.9],
						[98, 84.6],
						[101, 84.8],
						[101, 88.3],
						[97, 88],
						[93.5, 87.8],
						[91, 86],
						[88.6, 83.8],
						[86.5, 80.5],
						[84.5, 77],
						[82.5, 73.5],
						[80.8, 70.5],
						[79.2, 67],
						[77.5, 64],
						[74, 63.4],
						[71.5, 62],
						[69.5, 60.5],
						[66.5, 59.8],
						[64, 58.5],
						[60, 57.8],
						[56, 57.8],
						[53.5, 57.6],
						[51.9, 57],
						[49.6, 54.2]
					]
				}
			}
		},
		imageUrl: gunungWugulImage,
		mapUrl: satelliteMapUrl(-7.31167, 109.7125),
		alt: 'Citra satelit bendung di Sijeruk dekat Gunung Wugul'
	},
	{
		// Lebar ±1,2 km, berpusat di koordinat PLTA dari backend (13 Des 2026).
		// Bendung melintang sungai; genangannya di selatan. Sungai mengalir ke utara
		// (SRTM ±297 → 221 → 189 mdpl), jadi hilir = alur di utara bendung. Saluran di
		// tepi timur yang mengarah ke utara kemungkinan saluran pembawa; gedung PLTM
		// belum ditemukan. Batas digambar manual. Belum dikonfirmasi tim.
		identities: ['lambur', 'lmb'],
		damName: 'Bendung Lambur',
		location: 'Pekalongan, Jawa Tengah',
		frame: DEFAULT_DAM_FRAME,
		anchors: {
			upstream: {
				xPercent: 47.0,
				yPercent: 57.0,
				field: {
					kind: 'outline',
					points: [
						[47.4, 50.4],
						[49.8, 51.8],
						[50, 54],
						[49.4, 56],
						[48.4, 57.8],
						[48, 61],
						[48, 66],
						[48, 70],
						[48.8, 73],
						[50, 76.5],
						[48.2, 77],
						[46.8, 73.4],
						[46, 69],
						[45.3, 65],
						[44.9, 60.5],
						[45.6, 57],
						[45.7, 54],
						[46.1, 52.2]
					]
				}
			},
			dam: {
				xPercent: 50.0,
				yPercent: 49.2,
				field: {
					kind: 'outline',
					points: [
						[47.4, 50.2],
						[48.3, 47.9],
						[51, 49.7],
						[52.7, 48.2],
						[53.6, 49],
						[51.4, 53.3],
						[50, 54.2],
						[49.8, 51.8]
					]
				}
			},
			downstream: {
				xPercent: 53.2,
				yPercent: 34.0,
				field: {
					kind: 'outline',
					points: [
						[48.4, 47.9],
						[49, 46.4],
						[50.2, 44.4],
						[51.8, 43],
						[52.3, 40],
						[52.4, 37],
						[52.1, 34],
						[51.1, 31],
						[49.8, 28.4],
						[48.5, 26],
						[47.3, 23.8],
						[45.5, 22.3],
						[43.5, 20],
						[41.5, 17.8],
						[39.5, 16.3],
						[37, 15.2],
						[34, 14.3],
						[32, 13.4],
						[29.5, 11.8],
						[27.6, 9.6],
						[26, 6],
						[24.4, 1],
						[24, -1],
						[27, -1],
						[27.4, 3],
						[28.6, 6.4],
						[29.8, 9],
						[31.6, 10.6],
						[34, 11.6],
						[37, 12.5],
						[39.5, 13.7],
						[41.8, 15],
						[43.7, 16.8],
						[45.7, 19],
						[47.7, 21.4],
						[49.4, 24],
						[51.2, 27],
						[52.6, 30],
						[53.7, 33],
						[54.2, 36.4],
						[54, 40],
						[53.4, 43.5],
						[52.8, 46.3],
						[51, 49.6]
					]
				}
			}
		},
		imageUrl: lamburImage,
		mapUrl: satelliteMapUrl(-7.12672, 109.5147),
		alt: 'Citra satelit bendung Lambur beserta genangan di hulunya'
	}
];

export function getDamImagery(plant: Pick<Plant, 'code' | 'name'>): DamImagery | null {
	const match = DAM_IMAGERY.find(({ identities }) =>
		identities.some((identity) => plantMatchesIdentity(plant, identity))
	);

	if (!match) return null;

	return {
		damName: match.damName,
		location: match.location,
		frame: match.frame,
		anchors: match.anchors,
		imageUrl: match.imageUrl,
		mapUrl: match.mapUrl,
		alt: match.alt
	};
}
