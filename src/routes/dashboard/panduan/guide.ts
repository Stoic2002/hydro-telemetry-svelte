import { canAccessDataTools, canManageUsers, type User } from '$features/auth';

/**
 * Isi Panduan Penggunaan.
 *
 * Ditulis sebagai data, bukan markup, supaya penyaringan per role dan pencarian
 * bisa diuji tanpa merender halaman. Nama tombol, menu, dan label ditulis
 * **persis seperti di layar** — kalau label di sebuah halaman berubah, kalimat
 * yang menyebutnya di sini ikut diubah.
 *
 * Penekanan ditulis `**seperti ini**` dan dirender sebagai huruf tebal. Tidak ada
 * markup lain yang dikenali; isi tidak pernah dirender sebagai HTML.
 */

/**
 * Siapa yang boleh membaca sebuah bab atau bagian. Mengikuti aturan yang sama
 * dengan menu dan guard rute, jadi Viewer tidak dijelaskan cara memakai layar
 * yang tidak bisa ia buka.
 */
export type GuideAccess = 'all' | 'dataTools' | 'userManagement';

/**
 * Contoh tampilan yang dirender dari komponen asli di samping sebuah bagian.
 * Pemetaan id ke komponennya ada di `GuideExample.svelte`.
 */
export type GuideExampleId =
	| 'roles'
	| 'source-markers'
	| 'forecast-accuracy'
	| 'upload-tabs'
	| 'excel-rejected'
	| 'user-status';

/**
 * Gambar layar bernomor untuk sebuah tugas (23 Des 2026). Pemetaan id ke
 * gambarnya ada di `GuideScreen.svelte`. Nomor di gambar = nomor langkahnya,
 * jadi tiap langkah wajib punya satu sasaran di sana (dijaga uji).
 */
export type GuideScreenId =
	| 'trend-chart'
	| 'report-create'
	| 'report-download'
	| 'daily-input'
	| 'monthly-input'
	| 'monthly-excel'
	| 'daily-excel'
	| 'elevation-curve'
	| 'rain-image'
	| 'hourly-excel'
	| 'hydrology-report'
	| 'plant-switch'
	| 'sign-out'
	| 'profile-edit'
	| 'profile-password'
	| 'profile-sessions'
	| 'map-open'
	| 'map-clouds'
	| 'fleet-summary'
	| 'monthly-read'
	| 'panel-arrange'
	| 'panel-rename'
	| 'dmn-units'
	| 'daily-delete'
	| 'forecast'
	| 'trend-list'
	| 'curve-publish'
	| 'catalog-browse'
	| 'tag-bounds'
	| 'tag-add'
	| 'tag-edit'
	| 'plant-add'
	| 'plant-constants'
	| 'flow-scheme'
	| 'user-create';

/** Halaman yang dibuka tombol "Buka …" bila berbeda dari menu babnya. */
export type GuideDestination = 'harian';

/** Istilah yang disorot di penampang PLTA (`PlantCrossSection.svelte`). */
export type GuideTermId =
	| 'inflow'
	| 'spill-level'
	| 'reservoir-level'
	| 'effective-volume'
	| 'minimum-level'
	| 'turbine-flow'
	| 'tailrace-level'
	| 'head';

export interface GuideTerm {
	id: GuideTermId;
	/** Sama persis dengan tulisannya di gambar. */
	name: string;
	meaning: string;
}

export interface GuideBlock {
	/** Ditulis sebagai tugas ("Membuat laporan"), karena menjadi isi daftar Panduan. */
	title: string;
	example?: GuideExampleId;
	screen?: GuideScreenId;
	/** Istilah yang dijelaskan di atas penampang PLTA, menggantikan langkah. */
	terms?: GuideTerm[];
	opens?: GuideDestination;
	/** Langkah berurutan. Pada tugas bergambar cukup satu kalimat; rinciannya di `notes`. */
	steps?: string[];
	/** Catatan tanpa urutan. */
	notes?: string[];
	access?: GuideAccess;
}

export type GuideChapterId =
	| 'memulai'
	| 'overview'
	| 'telemetering'
	| 'forecasting'
	| 'tren'
	| 'laporan'
	| 'upload'
	| 'katalog'
	| 'user-management'
	| 'profil'
	| 'faq';

export interface GuideChapter {
	id: GuideChapterId;
	title: string;
	summary: string;
	access?: GuideAccess;
	blocks: GuideBlock[];
}

export const GUIDE_CHAPTERS: GuideChapter[] = [
	{
		id: 'memulai',
		title: 'Memulai',
		summary: 'Berpindah menu, memilih PLTA, peran pengguna, dan keluar dari aplikasi.',
		blocks: [
			{
				title: 'Berpindah menu',
				notes: [
					'Seluruh menu ada di sidebar kiri. Menu yang tampil menyesuaikan peran akun Anda.',
					'Tombol panel di kiri logo, di pojok kiri atas sidebar, menciutkan sidebar menjadi deretan ikon. Tekan lagi untuk memperluasnya. Saat ciut, arahkan kursor ke ikon untuk melihat nama menunya.',
					'**Sembunyikan menu** di dasar sidebar, di atas nama akun, menyembunyikan sidebar sepenuhnya sehingga halaman selebar layar. Tombol panel di pojok kiri atas menampilkannya kembali. Pintasannya **Ctrl+B** (**⌘B** di Mac), dan pilihan ini diingat browser.',
					'Di layar kecil, sidebar tersembunyi. Buka dengan tombol menu di kiri atas.'
				]
			},
			{
				title: 'Memilih PLTA',
				screen: 'plant-switch',
				steps: [
					'Buka halaman yang datanya per PLTA, misalnya **Telemetering**.',
					'Pilih PLTA dari kotak di kanan atas halaman.'
				],
				notes: [
					'Filter yang sedang dipakai, seperti periode grafik, tetap dipertahankan saat berpindah PLTA.',
					'**Overview** dan **Forecasting** tidak punya pemilih PLTA: Overview menampilkan seluruh Jawa Tengah, sedangkan Forecasting khusus PB Soedirman.'
				]
			},
			{
				title: 'Peran pengguna',
				example: 'roles',
				notes: [
					'**Viewer** — melihat Overview, Telemetering, Forecasting, Tren & Grafik, dan Laporan.',
					'**Operator PLTA** — seperti Viewer, ditambah Upload, input data harian dan bulanan, serta Katalog Data.',
					'**Super Admin** — seluruh menu, termasuk User Management.'
				]
			},
			{
				title: 'Yang bisa dilakukan Operator PLTA',
				access: 'dataTools',
				notes: [
					'**Mengisi data** — per parameter lewat **Input data** di Hidrologi Harian, per PLTA lewat **Input data** di Hidrologi Bulanan, atau seluruh PLTA sekaligus lewat menu **Upload**.',
					'**Memperbaiki data** — mengisi ulang nilainya, menghapus isian lewat tab **Hapus Data**, menghapus gambar hujan, dan mengatur kurva EVA.',
					'**Mengatur panel harian** — menyembunyikan dan mengurutkan parameter lewat ikon pengatur di judul Hulu, Bendungan, atau Hilir.',
					'**Membuat laporan** lewat **Buat Laporan**, dan mengatur batas valid tag lewat **Atur batas** di Katalog Data.',
					'Yang hanya bisa dilakukan **Super Admin**: mengganti nama parameter, mengatur daftar tren, mengubah PLTA dan Wilayah Sungai, menambah atau mengubah parameter di Katalog Data, dan mengelola pengguna. Tombolnya tidak tampil untuk Operator PLTA; minta administrator bila perlu.'
				]
			},
			{
				title: 'Keluar',
				screen: 'sign-out',
				steps: [
					'Klik nama Anda di pojok kiri bawah sidebar.',
					'Pilih **Keluar**.',
					'Tekan **Ya, Keluar**.'
				],
				notes: [
					'Keluar dari satu tab juga mengakhiri sesi di tab lain pada browser yang sama.',
					'Keluar mencabut sesi di server, jadi sesi itu tidak bisa dipakai lagi walau tokennya sempat tersalin. Perangkat lain tidak ikut keluar — untuk itu pakai **Keluar dari semua perangkat** di **Profil Saya**.'
				]
			}
		]
	},
	{
		id: 'overview',
		title: 'Overview',
		summary:
			'Peta sebaran PLTA di Jawa Tengah, citra awan hujan terkini, dan ringkasan hidrologi seluruh PLTA.',
		blocks: [
			{
				title: 'Membaca peta',
				notes: [
					'Titik berwarna cyan adalah PLTA aktif; titik abu-abu adalah PLTA yang tidak aktif. Pencapaian tiap PLTA dibaca di kartu **Ringkasan hidrologi seluruh PLTA** di bawah peta.',
					'Garis biru adalah aliran sungai — semakin tebal, semakin besar sungainya.',
					'Arahkan kursor ke sebuah titik untuk melihat ringkasan PLTA tersebut.',
					'Penunjuk **U** di pojok kiri bawah menandai arah utara; utara selalu di atas peta.'
				]
			},
			{
				title: 'Membuka data PLTA dari peta',
				screen: 'map-open',
				steps: ['Klik titik PLTA di peta.', '**Hidrologi Bulanan** PLTA itu terbuka.']
			},
			{
				title: 'Melihat awan hujan',
				screen: 'map-clouds',
				steps: [
					'Geser sakelar **Awan Hujan** untuk menampilkan atau menyembunyikan awannya.',
					'Baca waktu citranya di **Citra terakhir**.'
				],
				notes: [
					'Sakelarnya ada di samping kanan peta, atau di bawah peta pada layar sempit.',
					'Warna menunjukkan perkiraan intensitas dari suhu puncak awan: biru ringan–sedang, jingga lebat, ungu sangat lebat. Ini perkiraan dari citra satelit Himawari-9, bukan hujan terukur — untuk curah hujan sebenarnya, lihat sensor di halaman Telemetering.',
					'Citra diperbarui otomatis setiap 10 menit dan biasanya tertinggal sekitar 30–40 menit dari waktu sekarang. Bila tertulis **Tidak tersedia**, layanan citra sedang tidak dapat dijangkau; peta lainnya tetap bisa dipakai.'
				]
			},
			{
				title: 'Membaca hujan terukur',
				notes: [
					'Berbeda dari citra awan yang hanya perkiraan, **Hujan terukur** berasal dari penakar hujan milik PLTA sendiri.',
					'PLTA yang penakarnya mencatat hujan pada jam ini atau jam sebelumnya diberi cincin biru dan tanda tetes pada penandanya. Makin lebat hujannya, makin besar dan pekat cincinnya: di bawah 5, 5–10, dan 10 mm/jam ke atas. Arahkan kursor ke penanda untuk melihat nilainya.',
					'Daftar **Hujan terukur** di kolom kanan peta memuat setiap PLTA yang punya penakar hujan, termasuk yang belum tampil di peta karena koordinatnya belum diisi.',
					'Bila tertulis **Tidak diperbarui sejak …**, penakarnya tidak mengirim data lebih dari 3 jam. Itu **bukan** berarti tidak hujan.',
					'Nilai yang ditampilkan adalah total hujan satu jam (mm/jam) beserta kategori intensitas BMKG: **Sangat ringan** (< 1), **Ringan** (1–5), **Sedang** (5–10), **Lebat** (10–20), dan **Sangat lebat** (> 20 mm/jam). Dari jam ini dan jam sebelumnya, yang ditampilkan adalah yang lebih besar.',
					'Jam yang masih berjalan ditulis sampai **sekarang**, misalnya 11:00–sekarang. Totalnya masih bisa bertambah sampai jam itu selesai.'
				]
			},
			{
				title: 'Membaca ringkasan seluruh PLTA',
				screen: 'fleet-summary',
				steps: [
					'Pilih periodenya di **Dari** dan **Sampai**.',
					'Tekan **Unduh laporan Excel** bila perlu berkasnya.',
					'Baca **Energi**: total seluruh bulan dalam periode itu.',
					'Baca **Energi akumulasi**: Januari s.d. bulan terakhir yang berdata.',
					'Lihat grafik **Energi seluruh PLTA** di bawahnya.'
				],
				notes: [
					'Kartunya ada di bawah peta Overview. Bawaannya Januari sampai bulan berjalan.',
					'Pilih **Sepanjang tahun** di **Dari** untuk setahun penuh. Kosongkan **Sampai** (—) untuk satu bulan saja; tanda silang di sebelahnya menghapus rentang. Bila satu bulan yang dipilih belum ada datanya, tekan **Lihat** bulan sebelumnya di kartu.',
					'Kolomnya **Target**, **Prediksi**, dan **Realisasi** dalam GWh, seperti Hidrologi Bulanan. Di bawah tiap baris energi ada **Prosentase agregat terhadap target** dan **Prosentase rata-rata PLTA terhadap target**.',
					'Grafik energi memakai tahun yang sama: batang = energi tiap bulan, garis = akumulasi Januari s.d. bulan itu.',
					'**Prosentase agregat** adalah total energi seluruh PLTA dibagi total targetnya, jadi PLTA besar berbobot lebih besar. Di kolom **Realisasi**, penyebutnya hanya target PLTA yang realisasinya sudah diisi.',
					'**Prosentase rata-rata PLTA** adalah rata-rata persentase pencapaian tiap PLTA: setiap PLTA, besar maupun kecil, berbobot sama. Pada kedua baris, badge **Tercapai** berarti angkanya 100% atau lebih.',
					'**Status per PLTA** menghitung PLTA yang tercapai dan tidak tercapai pada akumulasi, untuk prediksi dan realisasi. Jumlah yang tidak tercapai ditulis tebal.',
					'Nama PLTA-nya tertulis di bawah tabel, dikelompokkan **Tidak tercapai**, **Tercapai**, dan **Belum dinilai**, beserta persentasenya. Klik nama PLTA untuk membuka Hidrologi Bulanan PLTA itu pada bulan yang dinilai.',
					'Data yang prediksi atau targetnya belum diisi tidak dihitung sebagai "tidak tercapai" dan tidak ikut angka gabungan.',
					'Grafik energi menjumlahkan PLTA yang sudah mengisi data tahun itu; berapa PLTA yang mengisi tertulis di kanan judul grafik, dan hitungan yang belum lengkap berwarna jingga. Bila belum semua PLTA mengisi, angkanya lebih kecil dari kenyataan.',
					'Rentang maksimal 60 bulan, dan akhirnya tidak boleh sebelum awal. Bila tidak memenuhi, kartu ringkasan menampilkan "Rentang periode tidak valid" dan tidak meminta data ke server.',
					'**Cakupan** di kanan judul kartu menyebut berapa PLTA yang terangkum; keterangan jingga "belum punya data" berarti ringkasan belum mencakup seluruh PLTA.'
				]
			}
		]
	},
	{
		id: 'telemetering',
		title: 'Telemetering',
		summary: 'Kondisi hidrologi bulanan dan harian per PLTA.',
		blocks: [
			{
				title: 'Mengenal istilah TMA, MOL, dan Head',
				opens: 'harian',
				terms: [
					{
						id: 'inflow',
						name: 'Inflow',
						meaning: 'Air yang masuk ke waduk tiap detik (m³/s). Dihitung, bukan diukur sensor.'
					},
					{
						id: 'spill-level',
						name: 'Batas TMA Limpas',
						meaning: 'Di atas tinggi ini, air waduk mulai melimpah.'
					},
					{
						id: 'reservoir-level',
						name: 'TMA Waduk',
						meaning: 'Tinggi muka air waduk, dalam meter di atas permukaan laut (mdpl).'
					},
					{
						id: 'effective-volume',
						name: 'Volume efektif',
						meaning: 'Air di antara batas MOL dan TMA Waduk, yang bisa dipakai pembangkit.'
					},
					{
						id: 'minimum-level',
						name: 'Batas TMA MOL',
						meaning: 'Muka air terendah untuk beroperasi (minimum operating level).'
					},
					{
						id: 'turbine-flow',
						name: 'Debit Turbin',
						meaning: 'Air yang mengalir lewat turbin tiap detik (m³/s).'
					},
					{
						id: 'tailrace-level',
						name: 'TMA Tailrace',
						meaning: 'Tinggi muka air di saluran keluar turbin.'
					},
					{
						id: 'head',
						name: 'Head',
						meaning: 'Selisih TMA Waduk dan TMA Tailrace. Makin besar, makin banyak energinya.'
					}
				]
			},
			{
				title: 'Membaca Hidrologi Bulanan',
				screen: 'monthly-read',
				steps: [
					'Pilih bulan dan tahun di kanan atas.',
					'Baca **Kondisi hidrologi**, dari **Kering** sampai **Basah**.',
					'Baca **Inflow**: rata-rata debit masuk waduk bulan itu.',
					'Baca **Energi**, dalam GWh.',
					'Lihat **Prosentase pencapaian terhadap target** dan kesimpulannya.',
					'Lihat **Gambar Hujan** dari BMKG.'
				],
				notes: [
					'Halamannya ada di menu **Telemetering › Hidrologi Bulanan**.',
					'Tiap parameter punya kolom **Target**, **Prediksi**, dan **Realisasi**. **N/A** berarti nilainya seharusnya ada tetapi belum diisi.',
					'Warna kondisi hidrologi: merah **Kering**, jingga **Normal Kering**, hijau **Normal**, biru muda **Normal Basah**, dan biru **Basah**.',
					'Pada baris energi, kolom **Prediksi** adalah **prognosa ketersediaan energi primer**, sedangkan target dan realisasi adalah produksi energi listrik. Di bawahnya ada **Energi akumulasi** sejak Januari. Inflow tidak punya akumulasi.',
					'Prosentase di kolom **Prediksi** adalah prediksi dibagi target, dan di kolom **Realisasi** realisasi dibagi target. Badge-nya **Tercapai** atau **Tidak tercapai**; tanpa badge berarti nilainya belum diisi.',
					'Gambar hujan terdiri dari **Curah Hujan** dan **Sifat Hujan**: baris **Prediksi** di atas, **Realisasi** di bawahnya. Klik gambar untuk memperbesar.',
					'Bulan dan tahun yang dipilih tetap terbawa saat Anda berpindah PLTA lewat pemilih PLTA.',
					'Tekan **Buka laporan** di sebelah judul **Ringkasan** untuk membuka menu **Laporan** tab **Laporan Hidrologi** yang sudah terisi PLTA dan bulan ini. Di sana rentang dan cakupan PLTA masih bisa diubah sebelum menekan **Unduh Excel**.',
					'Grafik **Energi** di bawah tabel memuat tahun yang dipilih: **batang** **Target**, **Prediksi**, dan **Realisasi** adalah energi tiap bulan (sumbu kiri), dan **garis** berwarna sama adalah akumulasinya sejak Januari (sumbu kanan). Arahkan kursor ke satu bulan untuk melihat keenam angkanya. Bulan yang belum diisi tidak diberi batang dan memutus garis — bukan bernilai nol.'
				]
			},
			{
				title: 'Mengisi ringkasan bulanan',
				screen: 'monthly-input',
				access: 'dataTools',
				steps: [
					'Tekan **Input data** di bagian **Ringkasan**.',
					'Pilih **Kondisi hidrologi**: target, prediksi, dan realisasi.',
					'Isi inflow (m³/s) dan energi (GWh).',
					'Tekan **Simpan Data**.'
				],
				notes: [
					'Yang diisi adalah bulan dan tahun yang dipilih di kanan atas. Tombolnya bernama **Edit data** bila periode itu sudah terisi.',
					'Kondisi hidrologi dipilih dari **Kering**, **Normal Kering**, **Normal**, **Normal Basah**, dan **Basah**. Energi diisi dua kali: bulan ini, dan akumulasi Januari s.d. bulan ini.',
					'Angka inflow dan energi yang dikosongkan tidak menimpa data yang sudah tersimpan. Kondisi hidrologi yang diubah ke **Belum diisi** dikosongkan.',
					'Prosentase pencapaian terhadap target beserta kesimpulan **Tercapai** / **Tidak tercapai** dihitung otomatis oleh server.',
					'Untuk mengisi seluruh PLTA sekaligus, gunakan menu **Upload** tab **Excel Bulanan**.'
				]
			},
			{
				title: 'Membaca Hidrologi Harian',
				opens: 'harian',
				example: 'source-markers',
				notes: [
					'Menampilkan kondisi **hari ini** untuk tiga zona: hulu, bendungan, dan hilir.',
					'Legenda penanda sumber ada di bawah citra bendungan, tepat di atas kartu Hulu, Bendungan, dan Hilir. Penanda **Realtime aktif** berarti koneksi ke server terbuka. Seluruh angka panel diperbarui otomatis paling lama tiap satu menit, tanpa memuat ulang halaman. Bila tertulis **Realtime belum aktif**, aplikasi terus mencoba menyambung sendiri; tekan **Hubungkan ulang** bila tombol itu muncul dan Anda tidak ingin menunggu.',
					'Penanda di depan setiap nilai menunjukkan asalnya: **Realtime** (sensor; di legenda tertulis **Realtime aktif**), **Formulasi** (dihitung), **Input** (diisi manual), atau **Konstanta (input)** (konstanta yang diisi operator). Baris yang belum berisi nilai menampilkan N/A dengan penanda sumbernya.',
					'Untuk mempersempit tampilan, tekan **Mode** di kanan atas, di sebelah pemilih PLTA. Pilih **Zona** (Hulu, Bendungan, atau Hilir) dan **Baris** (Perlu perhatian atau Ringkas; akun yang boleh mengisi data juga punya Isian manual). Mode yang aktif tertulis di tombol itu menggantikan kata Mode; **Tampilkan semua** mengembalikannya.',
					'Rencana debit turbin per unit menampilkan rencana yang berlaku saat ini. Tekan **Jadwal** di barisnya untuk melihat rencana sehari penuh per rentang jam; rentang yang sedang berlaku ditandai **berlaku**.'
				]
			},
			{
				title: 'Menyembunyikan dan mengurutkan parameter',
				screen: 'panel-arrange',
				opens: 'harian',
				access: 'dataTools',
				steps: [
					'Tekan ikon pengatur di sebelah judul panel.',
					'Matikan sakelar parameter yang ingin disembunyikan.',
					'Seret barisnya untuk mengubah urutan.',
					'Tekan **Simpan**.'
				],
				notes: [
					'Panel **Hulu**, **Bendungan**, dan **Hilir** diatur sendiri-sendiri.',
					'Di tablet atau HP, seret lewat pegangan titik-titik di kiri baris. Dengan keyboard: fokuskan pegangannya, lalu tekan panah atas atau bawah.',
					'Pengaturan berlaku untuk **PLTA yang sedang dibuka** dan terlihat oleh semua pengguna PLTA itu. PLTA lain tidak terpengaruh.',
					'Parameter yang disembunyikan tidak dihapus: datanya tetap tersimpan dan bisa ditampilkan kembali kapan saja.',
					'Parameter hanya bisa diurutkan di dalam panelnya sendiri (Hulu, Bendungan dan pelepasan, Hilir), tidak bisa dipindah ke panel lain.',
					'**Urutan bawaan** muncul pada panel yang pernah diurutkan; tekan lalu **Simpan** untuk mengembalikan urutan aslinya.'
				]
			},
			{
				title: 'Mengganti nama parameter',
				screen: 'panel-rename',
				opens: 'harian',
				access: 'userManagement',
				steps: [
					'Tekan ikon pengatur di sebelah judul panel.',
					'Ubah nama parameter langsung di kotaknya.',
					'Untuk kembali ke nama bawaan, tekan ikon putar balik.',
					'Tekan **Simpan**.'
				],
				notes: [
					'Nama berlaku untuk PLTA yang sedang dibuka. Mengosongkan kotaknya juga mengembalikan nama bawaan.',
					'Bila satu nama ditolak — kosong, terlalu panjang, atau sama dengan nama lain — tidak ada nama yang tersimpan.'
				]
			},
			{
				title: 'Mengenali sensor yang berhenti mengirim',
				opens: 'harian',
				notes: [
					'**Realtime aktif** tidak menjamin setiap sensor masih mengirim. Nilai sensor yang lama tidak diperbarui diberi badge umur di sebelah angkanya, misalnya **32 mnt lalu**.',
					'Badge kuning: pembacaan terlambat. Badge merah: sensor kemungkinan berhenti mengirim, dan angkanya diredupkan — itu pembacaan terakhir, bukan kondisi saat ini.',
					'Kebanyakan sensor mengirim tiap beberapa menit: kuning setelah 30 menit, merah setelah 1 jam. Curah hujan dan elevasi sedimen mengirim sekali per jam: kuning setelah 1,5 jam, merah setelah 3 jam.',
					'Bila ada badge merah, di atas halaman muncul ringkasan **sensor tidak diperbarui**. Klik nama parameternya untuk melompat ke barisnya.',
					'Ringkasan itu bisa ditutup dengan tanda silang di kanannya; badge merah di barisnya tetap tampil. Ringkasan muncul lagi bila daftar sensor yang berhenti berubah — misalnya ada sensor lain yang ikut berhenti — atau saat halaman dibuka di tab baru.',
					'Arahkan kursor ke badge untuk melihat waktu ukur persisnya.',
					'Nilai formula, rencana, konstanta, dan data yang diisi manual tidak diberi badge umur — nilainya memang hanya berubah sekali sehari.'
				]
			},
			{
				title: 'Mengatur unit beban penuh',
				screen: 'dmn-units',
				opens: 'harian',
				steps: [
					'Cari **Pilih Beban Unit untuk Perkiraan Service Hour** di kartu **Hulu**.',
					'Klik unit untuk menyalakan atau mematikannya.',
					'Untuk nilai lain, buka **DMN manual**, isi MW-nya, lalu tekan **Terapkan**.'
				],
				notes: [
					'Letaknya tepat di atas baris **Service Hour Full Load**, dan ikut berpindah bila baris itu diurutkan ulang. Bila baris itu disembunyikan atau terlipat, bagian ini ada di bawah judul **Hulu**.',
					'Nilai DMN di kanan menyesuaikan unit yang menyala.',
					'Pengaturan ini memengaruhi DMN Beban Penuh, Service Hour Full Load, dan nilai "thd target".'
				]
			},
			{
				title: 'Mengisi data harian',
				screen: 'daily-input',
				opens: 'harian',
				access: 'dataTools',
				steps: [
					'Tekan **Input data** pada baris parameter yang ingin diisi.',
					'Pilih **Input Manual** untuk mengetik nilainya.',
					'Isi **Tanggal**, **Jam**, dan **Nilai**.',
					'Tekan **Simpan Data**.'
				],
				notes: [
					'Tombolnya bernama **Edit data** bila nilainya sudah ada. Tekan **Tambah titik data** untuk mengisi beberapa jam sekaligus, atau pilih **Upload Excel** untuk mengunggah satu berkas.',
					'Jam yang diisi dianggap WIB. Mengisi ulang tanggal dan jam yang sama akan memperbarui nilai lama.',
					'**Target TMA** diisi per tanggal: cukup **Tanggal** dan **Nilai**, tanpa jam. Untuk satu bulan sekaligus, unduh template di tab **Upload Excel**.',
					'Untuk konstanta (penanda **Konstanta (input)**, mis. TMA Limpas atau SWC), cukup isi **Nilai** lalu tekan **Simpan Data** — tanpa tanggal, dan tanpa tab Upload Excel maupun Hapus Data. Nilai baru menggantikan yang lama.',
					'Berkas Excel hanya untuk satu parameter, dengan kolom **datetime + value** atau **tanggal + jam + value**.',
					'Di tab **Upload Excel**, pilih **Isi template** dan **Tanggal**, lalu tekan **Unduh Template** untuk mendapat berkas parameter itu. Nilai yang sudah tersimpan ikut terisi, jadi tinggal dikoreksi.',
					'Rencana debit (mis. rencana debit turbin per unit) berlaku sampai isian berikutnya pada tanggal yang sama, jadi cukup isi jam ketika rencananya berubah — boleh di menit 30, mis. 07.30. Untuk rencana turbin, template bawaannya **Satu hari, per setengah jam (48 baris)**.'
				]
			},
			{
				title: 'Menghapus data yang salah unggah',
				screen: 'daily-delete',
				opens: 'harian',
				access: 'dataTools',
				steps: [
					'Tekan **Edit data** pada baris parameternya.',
					'Pilih tab **Hapus Data**.',
					'Isi **Dari** dan **Sampai**.',
					'Tekan **Hapus Data**.',
					'Tekan **Ya, Hapus**.'
				],
				notes: [
					'Tombolnya bernama **Input data** bila nilai hari ini belum ada. Rentang bawaannya satu hari penuh.',
					'Nilai yang salah cukup diisi ulang pada jam yang sama. Hapus data dipakai bila jam, parameter, atau station-nya yang keliru.',
					'Hanya data isian manual dan unggahan yang terhapus; data sensor tidak tersentuh. Waktu awal dan akhir ikut terhapus, maksimal 366 hari.',
					'Penghapusan tidak bisa dibatalkan dan tercatat di riwayat unggah.'
				]
			}
		]
	},
	{
		id: 'forecasting',
		title: 'Forecasting',
		summary: 'Prediksi inflow dan TMA waduk PB Soedirman.',
		blocks: [
			{
				title: 'Melihat prediksi',
				screen: 'forecast',
				steps: [
					'Pilih parameter: **Inflow** atau **TMA Waduk**.',
					'Pilih horizon: **24 Jam** atau **7 Hari**.',
					'Baca garis **Prediksi P50** dan pitanya di grafik.'
				]
			},
			{
				title: 'Membaca grafik',
				notes: [
					'Garis **Aktual** adalah pembacaan lapangan; garis **Prediksi P50** adalah nilai prediksi yang paling mungkin.',
					'Pita di sekitar garis prediksi adalah rentang **P10–P90**: nilai sebenarnya kemungkinan besar berada di dalam pita ini.',
					'Arahkan kursor ke grafik untuk melihat nilai pada jam tertentu.',
					'Waktu pembuatan prediksi tertulis di kanan atas grafik. Badge **Usang** berarti prediksi terbaru dibuat lebih dari sehari lalu — prediksi harian sesudahnya belum berhasil, misalnya karena data TMA terputus.'
				]
			},
			{
				title: 'Menilai kelayakan prediksi',
				example: 'forecast-accuracy',
				notes: [
					'Bagian **Kelayakan Prediksi** menunjukkan seberapa dapat diandalkan model saat ini.',
					'Bila muncul peringatan **Akurasi model belum layak jadi acuan tunggal**, gunakan prediksi bersama data aktual dan pertimbangan operator.'
				]
			},
			{
				title: 'Membaca akurasi prediksi',
				notes: [
					'Bagian **Akurasi prediksi yang tersaji** di dasar halaman membandingkan prediksi yang sudah jatuh tempo dalam 30 hari terakhir dengan realisasinya — angka yang benar-benar dilihat operator, bukan angka saat model dilatih.',
					'**Galat rata-rata (MAE)** dan **RMSE** dalam satuan parameternya; **Akurasi** = 100 dikurangi galat relatif. Saat inflow mendekati nol, bacalah MAE, karena persentasenya bisa menyesatkan.',
					'Tabel per versi model menunjukkan apakah mutu turun setelah model baru dipakai. Baris **Tanpa model (fallback)** adalah prediksi yang dibuat tanpa model ML.'
				]
			}
		]
	},
	{
		id: 'tren',
		title: 'Tren & Grafik',
		summary: 'Grafik riwayat metrik PLTA dalam 24 jam, 7 hari, atau 30 hari terakhir.',
		blocks: [
			{
				title: 'Menampilkan grafik',
				screen: 'trend-chart',
				steps: [
					'Pilih PLTA di kanan atas halaman **Tren & Grafik**.',
					'Pilih grafiknya dari kotak pilihan di atas grafik.',
					'Pilih periode: **24 jam**, **7 hari**, atau **30 hari**.',
					'Arahkan kursor ke grafik untuk membaca nilainya.'
				],
				notes: [
					'Untuk 30 hari, pilih juga **Per hari** atau **Per jam**; 24 jam dan 7 hari selalu per jam.',
					'Ketik di **Cari grafik atau metrik** untuk menemukan grafik lebih cepat. Metrik yang satu grup digambar dalam satu grafik dan namanya tertulis di bawah nama grupnya; satuan kedua memakai sumbu kanan. Tanpa pilihan, yang terbuka adalah grafik pertama yang berisi data sensor.',
					'Bila daftar tren PLTA itu belum diatur admin, kotak pilihannya berisi daftar parameter.',
					'Kepala grafik menampilkan **Nilai terkini**, perubahannya sejak awal periode, dan waktu pembacaannya. Di bawah grafik tertulis **Rata-rata**, **Minimum**, dan **Maksimum**; grafik berisi beberapa garis memakai tabel per garis.',
					'Grafik TMA Waduk dan TMA Tailrace menyebut **batas** (Limpas, MOL, maks. hilir) beserta jaraknya ke nilai terkini. Batas yang dekat digambar sebagai garis putus-putus oranye.',
					'Sumbu TMA paling sempit 0,2 m, jadi gerak beberapa sentimeter tetap tampak kecil.',
					'Grafik 24 jam dan 7 hari menyegarkan diri tiap 5 menit; jam pembaruan terakhir ada di sebelah tombol **Unduh**.',
					'Garis rencana (mis. target atau rencana debit) digambar bertangga: nilainya berlaku sampai perubahan berikutnya pada tanggal yang sama, dan berhenti pukul 24.00. Jam sebelum isian pertama sebuah tanggal belum punya rencana, jadi garisnya terputus di sana.',
					'Tekan **Unduh**, lalu pilih **Excel (.xlsx)** atau **CSV (.csv)** untuk mengambil data **seluruh daftar tren** pada periode itu, bukan hanya grafik yang sedang tampil.'
				]
			},
			{
				title: 'Mengatur daftar tren',
				screen: 'trend-list',
				access: 'userManagement',
				steps: [
					'Tekan **Atur daftar tren**.',
					'Pilih metrik di **Tambah metrik**, lalu tekan **Tambah**.',
					'Isi **Grup** yang sama untuk menggambar beberapa metrik dalam satu grafik.',
					'Tekan **Simpan daftar**.'
				],
				notes: [
					'Seret barisnya untuk mengubah urutan, atau tekan × lalu **Buang** untuk membuangnya.',
					'Satu grup paling banyak berisi dua satuan berbeda.',
					'Isi **Nama khusus** bila nama di grafik perlu berbeda dari nama panel harian.',
					'Daftar berlaku per PLTA untuk semua pengguna. Bila ada satu isian yang ditolak, tidak ada yang tersimpan.'
				]
			},
			{
				title: 'Membaca grafik',
				notes: [
					'Baris di atas grafik berisi **Rata-rata**, **Minimum**, **Maksimum**, dan **Perubahan periode**.',
					'Garis putus-putus yang lurus mendatar adalah nilai rata-rata periode.',
					'Curah hujan digambar sebagai batang dan dijumlahkan; parameter lain dirata-rata.',
					'Nilai yang jauh di luar batas wajar tidak ikut digambar, dan jumlahnya disebutkan di atas grafik.',
					'Di bawah grafik tertulis sumber seri yang sungguh dibaca server: **tingkat pembangkit**, satu **stasiun**, atau **agregasi** beberapa stasiun beserta daftar stasiunnya.'
				]
			},
			{
				title: 'Membagikan grafik',
				notes: [
					'Grafik, parameter, dan periode tersimpan di alamat halaman. Salin alamat dari browser untuk membagikan grafik yang sama persis.'
				]
			}
		]
	},
	{
		id: 'laporan',
		title: 'Laporan',
		summary: 'Laporan parameter per PLTA dan laporan hidrologi seluruh PLTA, dalam format Excel.',
		blocks: [
			{
				title: 'Membuat laporan',
				screen: 'report-create',
				access: 'dataTools',
				steps: [
					'Pilih PLTA di kanan atas, lalu tekan **Buat Laporan**.',
					'Isi **Dari tanggal** dan **Sampai tanggal**.',
					'Centang parameter yang dibutuhkan. Tanpa centang berarti semua.',
					'Tekan **Buat Laporan** pada panel.'
				],
				notes: [
					'Laporan ini ada di menu **Laporan**, tab **Laporan Parameter**. Tekan **Bulan ini** atau **Bulan lalu** untuk mengisi tanggalnya sekaligus.',
					'Laporan diproses di server dan langsung muncul di daftar.',
					'Rentangnya bebas, maksimal 366 hari; tanggal awal dan akhir ikut dihitung sehari penuh. Tiap bulan menjadi satu sheet per parameter, dan bulan yang hanya tersentuh sebagian memuat tanggal di dalam rentang saja (mis. 10–15 Desember).'
				]
			},
			{
				title: 'Mengunduh Excel per jam',
				screen: 'hourly-excel',
				steps: [
					'Tekan **Excel per jam** di kanan atas daftar laporan.',
					'Isi **Dari** dan **Sampai**.',
					'Tekan **Unduh Excel**.'
				],
				notes: [
					'Tombolnya ada di menu **Laporan**, tab **Laporan Parameter**.',
					'Berkasnya langsung terunduh, tanpa antrean. Bila daftar tren PLTA itu sudah diatur, kolomnya mengikuti daftar tren — isinya sama dengan Tren & Grafik — dan rentang maksimal 366 hari.',
					'Bila daftar tren belum diatur, berkasnya memakai format lama: 13 kolom rata-rata per jam, rentang maksimal 62 hari.'
				]
			},
			{
				title: 'Mengunduh laporan',
				screen: 'report-download',
				steps: [
					'Tunggu sampai status laporan menjadi **Selesai**.',
					'Tekan **Unduh Excel** pada baris laporan itu.'
				],
				notes: [
					'Daftar diperbarui sendiri selama ada laporan yang **Menunggu** atau **Diproses**.',
					'Bila statusnya **Gagal**, laporannya perlu dibuat ulang oleh Operator PLTA atau Super Admin. Bila tetap gagal, hubungi administrator.',
					'Gunakan kotak pencarian untuk menemukan laporan lama.',
					'Kolom **Dibuat** juga menyebut akun yang membuat laporan.'
				]
			},
			{
				title: 'Mengunduh laporan hidrologi seluruh PLTA',
				screen: 'hydrology-report',
				steps: [
					'Buka tab **Laporan Hidrologi**.',
					'Pilih **Bulan** dan **Tahun**.',
					'Pilih **Cakupan PLTA**: seluruhnya atau satu saja.',
					'Tekan **Unduh Excel** pada laporan bulanan atau harian.'
				],
				notes: [
					'Untuk setahun penuh, pilih **Sepanjang tahun** di **Bulan**. Untuk beberapa bulan dalam satu berkas, isi **Sampai**; tanda silang di sebelahnya menghapus rentang.',
					'Laporan ini langsung diunduh, tanpa antrean.',
					'Rentang hanya berlaku untuk laporan **bulanan** (maksimal 60 bulan). Laporan harian memakai bulan awal yang dipilih.',
					'Pilih **Cakupan PLTA** untuk mempersempit laporan ke satu PLTA, dan pilih panel Hulu, Bendungan, atau Hilir untuk laporan harian.'
				]
			}
		]
	},
	{
		id: 'upload',
		title: 'Upload',
		summary: 'Excel bulanan, Excel harian, gambar hujan, dan kurva EVA per PLTA.',
		access: 'dataTools',
		blocks: [
			{
				title: 'Empat jenis unggahan',
				example: 'upload-tabs',
				notes: [
					'**Excel Bulanan**, **Excel Harian**, dan **Gambar Hujan** berlaku untuk **seluruh PLTA** sekaligus.',
					'**Input EVA** berlaku untuk **satu PLTA** yang dipilih di tab itu.',
					'Setiap tab punya riwayat unggahan di bagian bawah.'
				]
			},
			{
				title: 'Mengunggah Excel bulanan',
				example: 'excel-rejected',
				screen: 'monthly-excel',
				steps: [
					'Pilih **Bulan** dan **Tahun**, lalu tekan **Unduh Template**.',
					'Isi templatenya di Excel, satu baris per PLTA.',
					'Tarik berkasnya ke kotak unggah, atau klik kotaknya.',
					'Tekan **Unggah sekarang**.'
				],
				notes: [
					'Template sudah terisi data tersimpan, jadi cukup dikoreksi. Kolom **kode_plta** adalah kuncinya; **nama_plta** hanya rujukan. Kondisi hidrologi dipilih dari daftar di selnya.',
					'Berkas langsung tersimpan — tidak ada tahap pratinjau.',
					'Bila satu baris bermasalah, **seluruh berkas ditolak** dan tabel **Baris bermasalah** menunjukkan barisnya. Perbaiki lalu unggah ulang.',
					'Sel yang dikosongkan tidak menghapus nilai lama. Format harus .xlsx, maksimum 5 MB.'
				]
			},
			{
				title: 'Mengunggah Excel harian',
				screen: 'daily-excel',
				steps: [
					'Isi rentang tanggal dan **Baris per tanggal**, lalu tekan **Unduh Template**.',
					'Isi templatenya di Excel. Biarkan kosong sel yang berlatar gelap.',
					'Tarik berkasnya ke kotak unggah, atau klik kotaknya.',
					'Pilih perlakuan **Sel kosong di berkas**, lalu tekan **Unggah sekarang**.'
				],
				notes: [
					'**Satu baris per tanggal** (bawaan) mencakup maksimal 92 hari; **Per jam (24 baris)** maksimal 31 hari; **Per setengah jam (48 baris, 00.00–23.30)** maksimal 15 hari — pilih ini untuk rencana debit turbin per unit.',
					'Template sudah terisi nilai yang tersimpan, jadi cukup dikoreksi. Sel kosong tidak menghapus nilai lama.',
					'**Dilewati** (bawaan): sel kosong tidak mengubah apa pun. **Isi nilai terakhir**: sel kosong diisi nilai terisi terakhir pada kolom dan PLTA yang sama, diurut waktu — nilai yang diisi itu tersimpan sebagai data, dan jumlahnya tampil di hasil unggahan sebagai **Diisi nilai lama**.',
					'Bila satu sel bermasalah, **seluruh berkas ditolak** dan daftar **Sel bermasalah** menyebut baris dan kolomnya.',
					'Konstanta seperti batas TMA dan SWC tidak ada di template — isi lewat **Input data** di Hidrologi Harian.'
				]
			},
			{
				title: 'Mengunggah gambar hujan',
				screen: 'rain-image',
				steps: [
					'Tekan **Unggah** pada salah satu dari empat gambar.',
					'Pilih **Bulan** dan **Tahun**.',
					'Pilih berkas gambarnya.',
					'Tekan **Unggah Gambar**.'
				],
				notes: [
					'Keempatnya: **Prediksi Curah Hujan**, **Prediksi Sifat Hujan**, **Realisasi Curah Hujan**, dan **Realisasi Sifat Hujan**, di menu **Upload** tab **Gambar Hujan**.',
					'Mengunggah ulang periode dan jenis yang sama akan menggantikan gambar sebelumnya.',
					'Gambar yang salah terunggah dan belum ada penggantinya bisa dihapus lewat **Hapus**: pilih periode, periksa gambarnya, lalu tekan **Hapus Gambar** dan **Ya, Hapus**. Penghapusan berlaku untuk seluruh PLTA dan tidak dapat dibatalkan.',
					'Gambar tampil di **Telemetering › Hidrologi Bulanan** untuk seluruh PLTA.'
				]
			},
			{
				title: 'Mengunggah kurva EVA',
				screen: 'elevation-curve',
				steps: [
					'Pilih **PLTA** dan **Tahun data**.',
					'Tekan **Unduh Template**.',
					'Isi kolom **Elevasi**, **Volume**, dan **Area** di Excel.',
					'Tarik berkasnya ke kotak unggah, atau klik kotaknya.',
					'Setel **Setelah diproses** ke **Publish** bila kurvanya langsung dipakai.',
					'Tekan **Unggah ke Server**.'
				],
				notes: [
					'Template berisi kurva yang sudah tersimpan. Semuanya ada di menu **Upload**, tab **Input EVA**.',
					'Mengganti PLTA setelah memilih berkas akan mengosongkan pilihan berkas, supaya berkas tidak terunggah ke PLTA yang salah.',
					'Kurva yang diunggah dengan sakelar **Draft** tersimpan sebagai **Draft** dan belum dipakai menghitung volume waduk.',
					'Mengunggah ulang tahun yang kurvanya sudah di-publish dengan sakelar **Draft** membuat kurva itu kembali draft, dan volume waduk tidak memakainya sampai di-publish lagi. Panel kanan memperingatkan hal ini sebelum Anda mengunggah.'
				]
			},
			{
				title: 'Mem-publish kurva EVA',
				screen: 'curve-publish',
				steps: [
					'Lihat statusnya: **Siap**, **Draft**, atau **Belum ada**.',
					'Klik nama PLTA untuk membuka kurvanya.',
					'Tekan **Publish** pada kurva draft.',
					'Untuk menarik kurvanya dari perhitungan, tekan **Jadikan draft**.'
				],
				notes: [
					'Tabel **Status kurva seluruh PLTA** ada di menu **Upload**, tab **Input EVA**. **Siap** = kurvanya dipakai perhitungan, **Draft** = sudah diunggah tetapi belum dipakai.',
					'Kurva draft yang salah unggah bisa dihapus dengan ikon tempat sampah.',
					'Tanpa kurva yang **Berlaku**, volume waduk dan turunannya di Hidrologi Harian (volume efektif, ketersediaan energi, Service Hour, inflow) kosong.',
					'Kurva lama tetap berlaku sampai ada kurva published yang lebih baru: kurva 2024 bisa masih **Berlaku** di 2026.',
					'Publish ditolak bila titik kurvanya identik dengan kurva PLTA lain — tanda berkas PLTA lain terunggah ke sini. Peringatannya tampil di baris kurva itu.',
					'Hanya kurva draft yang bisa dihapus, dan penghapusan tidak dapat dibatalkan. Kurva published harus dijadikan draft dulu.'
				]
			}
		]
	},
	{
		id: 'katalog',
		title: 'Katalog Data',
		summary: 'Struktur Wilayah Sungai, PLTA, serta tag dan parameter yang tersedia.',
		access: 'dataTools',
		blocks: [
			{
				title: 'Menjelajah katalog',
				screen: 'catalog-browse',
				steps: [
					'Pilih tab **Wilayah Sungai**, **PLTA**, atau **Tag & Parameter**.',
					'Di **Tag & Parameter**, pilih PLTA-nya.',
					'Saring menurut protokol dan status, atau ketik di kotak pencarian.'
				],
				notes: [
					'**Lihat Parameter** pada baris PLTA langsung membuka daftar parameter PLTA itu.',
					'**Riwayat konfigurasi** di bawah tabel Tag & Parameter mencatat parameter yang ditambah, diubah, atau dihapus.',
					'Satu Wilayah Sungai bisa menaungi beberapa PLTA, tetapi setiap PLTA hanya berada di satu Wilayah Sungai.'
				]
			},
			{
				title: 'Menambah dan mengubah PLTA atau Wilayah Sungai',
				screen: 'plant-add',
				access: 'userManagement',
				steps: [
					'Tekan **Tambah PLTA** di tab **PLTA**.',
					'Isi **Kode**, **Nama**, dan **Wilayah Sungai**.',
					'Isi **Lintang** dan **Bujur** supaya tampil di peta.',
					'Tekan **Tambah**.'
				],
				notes: [
					'Untuk mengubah, tekan ⋯ › **Ubah** pada baris PLTA, atau **Ubah** pada baris Wilayah Sungai, lalu **Simpan**.',
					'Wilayah Sungai ditambah dengan cara yang sama di tab **Wilayah Sungai**, lewat **Tambah Wilayah Sungai**. Buat lebih dulu bila PLTA-nya berada di wilayah baru.',
					'**Lintang** dan **Bujur** diisi berpasangan; tanpa keduanya PLTA tidak tampil di peta Overview.',
					'**Kode** ditulis huruf besar, angka, dan tanda hubung (mis. **PLTA-KTG1**); kode Wilayah Sungai diawali **WS-** (mis. **WS-SERAYU**). Kode tidak bisa diubah setelah dibuat, karena dipakai sebagai kunci di template Excel.',
					'Wilayah Sungai yang belum membawahi PLTA bisa dihapus dengan tombol **Hapus** di barisnya — misalnya untuk membuat ulang yang salah ketik kodenya. PLTA tidak bisa dihapus; untuk menghentikannya, ubah **Status PLTA** menjadi **Nonaktif**.',
					'**Urutan** menentukan posisi PLTA di semua daftar dan unduhan (1 = teratas). Kosongkan untuk menaruhnya paling akhir. Mengubah urutan satu PLTA tidak menggeser PLTA lain, jadi periksa kolom **Urutan** di tabel supaya tidak ada yang sama.',
					'Konstanta PLTA tidak ikut berubah saat PLTA disimpan; aturlah lewat ⋯ › **Konstanta** di barisnya.'
				]
			},
			{
				title: 'Mengatur konstanta PLTA',
				screen: 'plant-constants',
				access: 'userManagement',
				steps: [
					'Di tab **PLTA**, tekan ⋯ pada baris PLTA-nya.',
					'Pilih **Konstanta**.',
					'Ubah nilainya.',
					'Tekan **Simpan**.'
				],
				notes: [
					'Yang bisa diatur: **Batas TMA**, **Unit pembangkit**, **SWC per unit**, **DMN per unit**, dan **Inflow untuk estimasi waktu limpas**. Tekan **Tambah unit** untuk menambah baris per unit.',
					'Hanya bidang yang diubah yang disimpan. Mengosongkan sebuah bidang menghapus konstantanya; mengosongkan seluruh baris SWC atau DMN per unit menghapus daftarnya.',
					'Unit yang tidak tercantum di **SWC per unit** memakai **SWC acuan PLTA**. Bila **DMN per unit** diisi, isian itu menggantikan **Jumlah unit** × **Kapasitas per unit**.',
					'Konstanta yang diisi lewat **Input data** di Hidrologi Harian menimpa nilai di sini pada panel; bidangnya diberi keterangan **Berlaku** dengan nilai yang sedang dipakai. Menyimpan konstanta yang sama dari sini juga langsung menjadi nilai yang berlaku.',
					'Setiap perubahan tercatat di **Riwayat perubahan** di dasar panel, beserta nilai sebelum dan sesudahnya.'
				]
			},
			{
				title: 'Mengatur skema debit unit',
				screen: 'flow-scheme',
				access: 'userManagement',
				steps: [
					'Di tab **PLTA**, tekan ⋯ pada baris PLTA-nya.',
					'Pilih **Skema debit**.',
					'Pilih **Debit terukur** atau **SWC konstan** untuk tiap unit.',
					'Bila diminta, isi **Protokol** dan alamat meternya.',
					'Tekan **Simpan**.'
				],
				notes: [
					'**Debit terukur** memakai debit dari meter realtime; **SWC konstan** menghitungnya: beban × SWC acuan ÷ 3,6.',
					'Alamat meter perlu diisi bila unit beralih ke **Debit terukur** dan alamatnya belum pernah aktif.',
					'Pakai **SWC konstan** untuk unit yang meternya mati atau selalu 0 — **Debit terakhir** yang kosong selama 7 hari menandai meter seperti itu.',
					'**SWC konstan** butuh **SWC acuan**: isi **SWC per unit** atau **SWC acuan PLTA** lewat ⋯ › **Konstanta** lebih dulu.',
					'Perubahan berlaku mulai jam berikutnya; simpan paling lambat 5 menit sebelum pergantian jam. Riwayat yang sudah tercatat tidak dihitung ulang.',
					'Bila satu unit ditolak, tidak ada unit yang diubah; alasannya tertulis per unit.'
				]
			},
			{
				title: 'Menambah parameter',
				screen: 'tag-add',
				access: 'userManagement',
				steps: [
					'Di tab **Tag & Parameter**, pilih PLTA-nya lalu tekan **Tambah parameter**.',
					'Pilih **Parameter**, dan isi **Station** bila sumbernya lebih dari satu.',
					'Pilih **Protokol**, lalu isi alamatnya.',
					'Tekan **Uji sumber** untuk membaca nilainya sekarang.',
					'Tekan **Tambah**.'
				],
				notes: [
					'**Station** membedakan beberapa sumber satu parameter, mis. pintu G1–G4. Kosongkan bila hanya satu.',
					'Untuk parameter yang belum ada di daftar, pilih **Parameter Kustom (nama baru)** paling atas, lalu isi **Nama parameter baru**. **KODE** boleh dikosongkan: dibuat dari namanya (Debit Irigasi Kanan → DEBIT_IRIGASI_KANAN).',
					'Alamatnya: Node ID untuk OPC UA, register untuk Modbus, query SELECT untuk SQL, URL untuk REST, atau biarkan "upload" untuk **Input manual**.',
					'**Uji sumber** hanya ada untuk REST dan OPC UA. Pada REST yang responsnya berupa daftar, isi **Kunci daftar** supaya hasil uji menampilkan isi tiap elemen.',
					'**Satuan**, **Nama tampilan**, skala/offset, dan batas valid boleh diisi bila perlu. **Panel Hidrologi Harian** hanya bisa dipilih untuk Parameter Kustom dan Rumus kustom; parameter lain letaknya sudah ditentukan server.',
					'Untuk nilai yang dihitung server, pilih Protokol **Formulasi (dihitung server)** lalu **Jenis formulasi**: **Debit unit dari SWC** (isi **Unit turbin**, mis. T1) atau **Rumus kustom** (isi **Kode rumus**, **Ekspresi**, dan **Variabel**, lalu tekan **Uji rumus** sebelum **Tambah**).',
					'Debit unit dari SWC harus dipasang di **semua** unit turbin PLTA itu: begitu ada satu unit bertanda, total debit PLTA dihitung dari jumlah unit yang bertanda.',
					'**Deret** tiap variabel dipilih dari parameter aktif PLTA itu, termasuk hasil rumus lain, jadi station tidak perlu diketik. Untuk deret yang tidak ada di daftar, pilih **Lainnya** lalu isi **Parameter** dan **Station** sendiri.',
					'**Uji rumus** menghitung rumus dengan data jam berjalan tanpa menyimpan apa pun. Bila masih ada masalah, rumus belum bisa disimpan. Satu PLTA paling banyak punya 50 rumus.',
					'Formulasi dihitung tiap jam, mulai siklus jam berikutnya setelah disimpan.',
					'Satu PLTA hanya boleh punya satu parameter dengan station yang sama; yang sudah terdaftar ditolak. Begitu juga KODE parameter kustom.',
					'Parameter kustom tampil seperti parameter lain: di panel Hidrologi Harian (bawaannya Bendungan), pilihan **Tambah metrik** di Atur daftar tren, dan laporan. Namanya bisa diubah kapan saja lewat **Ubah**; KODE-nya tidak.',
					'**Uji sumber** tidak menyimpan apa pun. Hasilnya menyebut nilai yang akan tersimpan (sesudah skala dan offset), nilai mentahnya, dan mutunya; pada REST tersedia cuplikan respons untuk mencari **Jalur nilai**. OPC UA bisa butuh sampai ±14 detik untuk node yang belum dipantau.',
					'Satu node OPC UA hanya boleh dipakai satu parameter aktif. Node yang sudah dipakai ditolak, dan pesannya menyebut parameter pemakainya; untuk sekadar melihat nilainya, pakai **Uji sumber**.',
					'OPC UA mulai terbaca paling lambat 5 menit setelah disimpan; SQL, REST, dan Modbus pada putaran baca berikutnya; Input manual langsung bisa diisi.'
				]
			},
			{
				title: 'Mengubah dan menghapus parameter',
				screen: 'tag-edit',
				access: 'userManagement',
				steps: [
					'Tekan ⋯ pada baris parameternya.',
					'Pilih **Ubah** untuk memperbaiki isiannya, lalu tekan **Simpan**.',
					'Pilih **Uji sumber** untuk memeriksa nilainya sekarang.',
					'Pilih **Hapus**, lalu **Ya, Hapus**, untuk membuangnya.'
				],
				notes: [
					'Menunya ada di tab **Tag & Parameter**, sesudah PLTA-nya dipilih. **Uji sumber** hanya ada pada parameter REST dan OPC UA.',
					'Yang bisa diubah: **Protokol**, alamat, **Satuan**, **Nama tampilan**, **Panel Hidrologi Harian** (Parameter Kustom dan Rumus kustom), skala/offset, batas valid, status, dan rumusnya.',
					'**Parameter** dan **Station** tidak bisa diubah. Untuk memindahkannya, tambah parameter baru lalu hapus yang lama.',
					'Menghapus parameter menghentikan pembacaannya, tetapi riwayat bacaannya tetap tersimpan; menambahkannya lagi dengan parameter dan station yang sama melanjutkan riwayat itu. Untuk berhenti sementara, ubah statusnya menjadi Nonaktif.',
					'Parameter yang masih dipakai rumus kustom tidak bisa dihapus; pesan galatnya menyebut kode rumusnya.',
					'Mengubah rumus hanya berlaku untuk perhitungan berikutnya; nilai yang sudah dihitung tidak dihitung ulang.',
					'Bila protokol yang dipilih tidak menyala di server, form memperingatkan bahwa nilainya tidak akan terbaca.',
					'Setiap penambahan, perubahan, dan penghapusan tercatat di **Riwayat konfigurasi** di bawah tabel, beserta nilai sebelum dan sesudahnya.'
				]
			},
			{
				title: 'Mengatur batas valid tag',
				screen: 'tag-bounds',
				steps: [
					'Tekan **Atur batas** pada baris tag-nya.',
					'Isi **Batas bawah** dan **Batas atas**.',
					'Tekan **Simpan**.'
				],
				notes: [
					'Tombolnya ada di menu **Katalog Data**, tab **Tag & Parameter**. Akun Super Admin mengaturnya lewat ⋯ › **Ubah**.',
					'Boleh mengisi satu sisi saja: biarkan kosong bila tidak ada batas di sisi itu.',
					'Pembacaan di luar rentang tetap disimpan apa adanya, tetapi ditandai tidak mungkin dan tidak ikut parameter turunan, agregat, maupun akurasi.',
					'Batas berlaku **ke depan**: pembacaan yang sudah tersimpan tidak dinilai ulang.',
					'Mengosongkan **kedua** batas mencabut pembatasan untuk tag itu. Batas bawah harus lebih kecil dari batas atas.'
				]
			}
		]
	},
	{
		id: 'user-management',
		title: 'User Management',
		summary: 'Menambah, mengubah, menonaktifkan, dan menghapus akun pengguna.',
		access: 'userManagement',
		blocks: [
			{
				title: 'Menambah pengguna',
				screen: 'user-create',
				steps: [
					'Tekan **Tambah User**.',
					'Isi nama, email, username, dan **Password Awal**.',
					'Pilih **Peran** dan **Status akun**.',
					'Tekan **Simpan Pengguna**.'
				],
				notes: [
					'**Password Awal** minimal 8 karakter.',
					'Sampaikan password awal kepada pengguna dan minta ia menggantinya di **Profil Saya**.'
				]
			},
			{
				title: 'Mengelola pengguna',
				example: 'user-status',
				notes: [
					'Tekan sakelar di kolom **Status** untuk mengubah status akun. Menonaktifkan meminta konfirmasi **Ya, nonaktifkan**; pengguna nonaktif tidak bisa masuk.',
					'Aksi tiap pengguna ada di tombol ⋯ pada barisnya. Pilih **Edit pengguna** untuk mengubah nama, email, peran, atau status.',
					'Pilih **Hapus pengguna** lalu konfirmasi untuk menghapus akun.',
					'Pilih **Reset password** untuk pengguna yang lupa password. Isi password baru dua kali; semua sesi pengguna itu ikut berakhir. Sampaikan password lewat jalur aman dan minta ia menggantinya sendiri di **Profil Saya**.',
					'Pilih **Cabut semua sesi** lalu **Ya, cabut sesi** untuk mengeluarkan pengguna dari semua perangkatnya — misalnya bila akunnya dicurigai dipakai orang lain. Akunnya tetap aktif dan bisa masuk kembali.',
					'Akun Anda sendiri tidak bisa dinonaktifkan, dicabut sesinya, atau dihapus dari sini; barisnya hanya punya tombol **Profil Saya**.'
				]
			}
		]
	},
	{
		id: 'profil',
		title: 'Profil Saya',
		summary:
			'Mengubah data diri dan password akun sendiri, serta mengeluarkan sesi di perangkat lain.',
		blocks: [
			{
				title: 'Mengubah profil',
				screen: 'profile-edit',
				steps: [
					'Klik nama Anda di pojok kiri bawah sidebar.',
					'Pilih **Profil Saya**.',
					'Ubah **Nama Lengkap** atau **Email**.',
					'Tekan **Simpan Profil**.'
				]
			},
			{
				title: 'Mengganti password',
				screen: 'profile-password',
				steps: [
					'Klik nama Anda di pojok kiri bawah sidebar.',
					'Pilih **Profil Saya**.',
					'Isi **Password Saat Ini**.',
					'Isi **Password Baru**, lalu ulangi di **Konfirmasi Password Baru**.',
					'Tekan **Ubah Password**.'
				],
				notes: ['Setelah password berubah, Anda keluar dari aplikasi dan perlu masuk kembali.']
			},
			{
				title: 'Keluar dari semua perangkat',
				screen: 'profile-sessions',
				steps: [
					'Klik nama Anda di pojok kiri bawah sidebar.',
					'Pilih **Profil Saya**.',
					'Tekan **Keluar dari semua perangkat**.',
					'Tekan **Ya, keluar dari semua**.'
				],
				notes: [
					'Semua sesi akun Anda dicabut, termasuk di perangkat ini, sehingga semua perangkat harus masuk kembali.',
					'Pakai ini bila Anda curiga akun dipakai di perangkat lain atau lupa keluar di komputer bersama.'
				]
			}
		]
	},
	{
		id: 'faq',
		title: 'Pertanyaan Umum',
		summary: 'Masalah yang paling sering ditemui dan cara mengatasinya.',
		blocks: [
			{
				title: 'Grafik tren bertuliskan "Belum ada titik data pada periode ini"',
				notes: [
					'Belum ada pembacaan untuk parameter itu pada periode yang dipilih. Coba periode yang lebih panjang atau parameter lain.'
				]
			},
			{
				title: 'Halaman menampilkan "belum bisa dimuat"',
				notes: [
					'Sambungan ke server sedang terganggu. Tekan **Coba lagi** di pesan tersebut. Bila berulang, periksa jaringan atau hubungi administrator.'
				]
			},
			{
				title: 'Menu Upload atau Katalog Data tidak terlihat',
				notes: [
					'Kedua menu itu tidak tersedia untuk peran **Viewer**. Minta administrator mengubah peran akun bila Anda perlu mengunggah data.'
				]
			},
			{
				title: 'Baris berpenanda Input tidak punya tombol Input data',
				access: 'dataTools',
				notes: [
					'Tombol hanya muncul pada baris yang bisa diisi manual di PLTA itu. Rencana yang parameternya belum terdaftar, dan nilai yang dihitung dari baris lain, tidak punya tombol.',
					'Bila baris itu memang perlu diisi, minta administrator menambahkan parameternya di **Katalog Data**, tab **Tag & Parameter**.'
				]
			},
			{
				title: 'Unggahan Excel ditolak',
				access: 'dataTools',
				notes: [
					'Periksa daftar **Baris bermasalah** (Excel Bulanan) atau **Sel bermasalah** (Excel Harian) di bawah kotak unggah. Pastikan format berkas .xlsx, ukurannya di bawah 5 MB, dan kolomnya sesuai template terbaru.'
				]
			},
			{
				title: 'Lupa password',
				notes: ['Aplikasi tidak menyediakan reset password mandiri. Hubungi administrator.']
			},
			{
				title: 'Tiba-tiba kembali ke halaman masuk',
				notes: [
					'Sesi Anda berakhir atau Anda keluar dari tab lain. Masuk kembali untuk melanjutkan.'
				]
			}
		]
	}
];

function canRead(access: GuideAccess | undefined, user: User | null): boolean {
	if (access === 'dataTools') return canAccessDataTools(user);
	if (access === 'userManagement') return canManageUsers(user);
	return true;
}

/** Bab dan bagian yang boleh dibaca pengguna ini. Bab tanpa bagian tersisa dibuang. */
export function filterGuideByAccess(chapters: GuideChapter[], user: User | null): GuideChapter[] {
	return chapters.flatMap((chapter) => {
		if (!canRead(chapter.access, user)) return [];

		const blocks = chapter.blocks.filter((block) => canRead(block.access, user));
		return blocks.length > 0 ? [{ ...chapter, blocks }] : [];
	});
}

/** Huruf kecil tanpa penanda tebal, supaya `**Unggah**` cocok dengan pencarian "unggah". */
function normalize(text: string): string {
	return text.replaceAll('**', '').toLocaleLowerCase('id-ID');
}

/**
 * Pencarian panduan. Bab yang judul atau ringkasannya cocok ditampilkan utuh;
 * selain itu hanya bagian yang cocok yang tersisa. Setiap kata harus muncul,
 * tapi urutannya bebas — "upload eva" menemukan bagian Input EVA.
 */
export function searchGuide(chapters: GuideChapter[], query: string): GuideChapter[] {
	const terms = normalize(query).split(/\s+/).filter(Boolean);
	if (terms.length === 0) return chapters;

	const matches = (...texts: string[]) => {
		const haystack = normalize(texts.join(' '));
		return terms.every((term) => haystack.includes(term));
	};

	return chapters.flatMap((chapter) => {
		if (matches(chapter.title, chapter.summary)) return [chapter];

		const blocks = chapter.blocks.filter((block) =>
			matches(
				chapter.title,
				block.title,
				...(block.steps ?? []),
				...(block.notes ?? []),
				...(block.terms ?? []).flatMap((term) => [term.name, term.meaning])
			)
		);
		return blocks.length > 0 ? [{ ...chapter, blocks }] : [];
	});
}

/** Memecah `**tebal**` menjadi potongan teks biasa dan tebal. */
export function parseEmphasis(text: string): { text: string; strong: boolean }[] {
	return text
		.split('**')
		.map((part, index) => ({ text: part, strong: index % 2 === 1 }))
		.filter((part) => part.text.length > 0);
}

export const GUIDE_PATH = '/dashboard/panduan';

/** "Mengisi data harian" → "mengisi-data-harian", potongan alamat halaman tugasnya. */
export function guideTaskSlug(title: string): string {
	return title
		.toLocaleLowerCase('id-ID')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

export function guideTaskPath(chapterId: GuideChapterId, title: string): string {
	return `${GUIDE_PATH}/${chapterId}/${guideTaskSlug(title)}`;
}

export interface GuideTask {
	chapter: GuideChapter;
	block: GuideBlock;
}

/** `null` bila alamatnya salah atau tugasnya tidak ada untuk peran ini. */
export function findGuideTask(
	chapters: GuideChapter[],
	chapterId: string | undefined,
	slug: string | undefined
): GuideTask | null {
	const chapter = chapters.find((item) => item.id === chapterId);
	const block = chapter?.blocks.find((item) => guideTaskSlug(item.title) === slug);
	return chapter && block ? { chapter, block } : null;
}

/** Tugas yang punya gambar: layar bernomor atau penampang PLTA. */
export function illustratedGuideTasks(chapters: GuideChapter[]): GuideTask[] {
	return chapters.flatMap((chapter) =>
		chapter.blocks
			.filter((block) => block.screen ?? block.terms)
			.map((block) => ({ chapter, block }))
	);
}

/** Layar yang tugasnya ditaruh sebagai kartu di puncak Panduan; sisanya cukup di daftar. */
const FEATURED_SCREENS: GuideScreenId[] = [
	'daily-input',
	'monthly-input',
	'monthly-excel',
	'trend-chart',
	'report-download'
];

export function featuredGuideTasks(chapters: GuideChapter[]): GuideTask[] {
	return illustratedGuideTasks(chapters).filter(
		({ block }) => block.terms || (block.screen && FEATURED_SCREENS.includes(block.screen))
	);
}
