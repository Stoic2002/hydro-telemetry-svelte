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
	| 'plant-switcher'
	| 'roles'
	| 'monthly-input-button'
	| 'source-markers'
	| 'dmn-picker'
	| 'metric-row'
	| 'forecast-controls'
	| 'forecast-accuracy'
	| 'trend-period'
	| 'report-create'
	| 'report-status'
	| 'upload-tabs'
	| 'excel-rejected'
	| 'user-status';

export interface GuideBlock {
	title: string;
	example?: GuideExampleId;
	/** Langkah berurutan, dirender sebagai daftar bernomor. */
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
				example: 'plant-switcher',
				steps: [
					'Buka halaman yang datanya per PLTA, misalnya **Telemetering** atau **Tren & Grafik**.',
					'Pilih PLTA dari kotak **Pilih PLTA** di kanan atas halaman.'
				],
				notes: [
					'Filter yang sedang dipakai, seperti periode grafik, tetap dipertahankan saat berpindah PLTA.',
					'**Overview** dan **Forecasting** tidak punya pemilih PLTA: Overview menampilkan seluruh Jawa Tengah, sedangkan Forecasting khusus PLTA Soedirman.'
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
				title: 'Keluar',
				steps: [
					'Klik nama Anda di pojok kiri bawah sidebar untuk membuka menu akun.',
					'Pilih **Keluar**.',
					'Tekan **Ya, Keluar** pada kotak konfirmasi.'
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
				steps: ['Klik titik PLTA pada peta.', 'Halaman **Telemetering** PLTA tersebut terbuka.']
			},
			{
				title: 'Awan hujan',
				steps: [
					'Gunakan sakelar **Awan Hujan** di samping kanan peta (di bawah peta pada layar sempit) untuk menampilkan atau menyembunyikan sebaran awan hujan.',
					'Waktu citra terakhir tertulis di baris **Citra terakhir**.'
				],
				notes: [
					'Warna menunjukkan perkiraan intensitas dari suhu puncak awan: biru ringan–sedang, jingga lebat, ungu sangat lebat. Ini perkiraan dari citra satelit Himawari-9, bukan hujan terukur — untuk curah hujan sebenarnya, lihat sensor di halaman Telemetering.',
					'Citra diperbarui otomatis setiap 10 menit dan biasanya tertinggal sekitar 30–40 menit dari waktu sekarang. Bila tertulis **Tidak tersedia**, layanan citra sedang tidak dapat dijangkau; peta lainnya tetap bisa dipakai.'
				]
			},
			{
				title: 'Hujan terukur',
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
				title: 'Ringkasan hidrologi seluruh PLTA',
				steps: [
					'Kartu **Ringkasan hidrologi seluruh PLTA** ada di bawah peta Overview, disusul grafik **Energi seluruh PLTA**. Bawaannya Januari sampai bulan berjalan.',
					'Pilih periode di baris tepat di bawah judulnya: **Dari** (bulan — atau **Sepanjang tahun** — dan tahun) dan **Sampai**. Kosongkan **Sampai** (—) untuk satu bulan saja; tekan tanda silang di sebelahnya untuk menghapus rentang. Bila satu bulan yang dipilih belum ada datanya, tekan **Lihat** bulan sebelumnya di kartu.',
					'Kartu berisi tabel seperti Hidrologi Bulanan: kolom **Target**, **Prediksi**, dan **Realisasi** (GWh). Baris **Energi** adalah total seluruh bulan dalam periode; baris **Energi akumulasi** adalah posisi Januari s.d. bulan terakhir yang berdata. Di bawah masing-masing ada **Prosentase agregat terhadap target** dan **Prosentase rata-rata PLTA terhadap target**, dan di bawah akumulasi ada **Status per PLTA**.',
					'Untuk laporan Excel periode yang sama, tekan tautan **Unduh laporan Excel** di ujung kanan baris periode.',
					'Grafik **Energi seluruh PLTA** memakai tahun yang sama: batang = energi tiap bulan, garis = akumulasi Januari s.d. bulan itu, untuk target, prediksi, dan realisasi.'
				],
				notes: [
					'**Prosentase agregat** adalah total energi seluruh PLTA dibagi total targetnya, jadi PLTA besar berbobot lebih besar. Di kolom **Realisasi**, penyebutnya hanya target PLTA yang realisasinya sudah diisi.',
					'**Prosentase rata-rata PLTA** adalah rata-rata persentase pencapaian tiap PLTA: setiap PLTA, besar maupun kecil, berbobot sama. Pada kedua baris, badge **Tercapai** berarti angkanya 100% atau lebih.',
					'**Status per PLTA** menghitung PLTA yang tercapai dan tidak tercapai pada akumulasi, untuk prediksi dan realisasi. Jumlah yang tidak tercapai ditulis merah.',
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
				title: 'Hidrologi Bulanan',
				steps: [
					'Buka **Telemetering › Hidrologi Bulanan**.',
					'Pilih bulan dan tahun di kanan atas, di sebelah pemilih PLTA.',
					'Baca tabel di bagian **Ringkasan**: tiap parameter punya kolom **Target**, **Prediksi**, dan **Realisasi**. Baris yang tidak punya target (prosentase pencapaian) memakai kolom **Target** untuk namanya; **N/A** berarti nilainya seharusnya ada tetapi belum diisi.',
					'Baris **Inflow** adalah rata-rata debit masuk waduk bulan itu (m³/s), tanpa akumulasi. Seperti energi, di bawahnya ada prosentase pencapaian terhadap target beserta badge **Tercapai** / **Tidak tercapai**.',
					'Pada baris energi, kolom **Prediksi** adalah **prognosa ketersediaan energi primer**, sedangkan target dan realisasi adalah produksi energi listrik. Energi ditulis dalam **GWh**. Baris **Prosentase pencapaian terhadap target** di bawahnya berisi prognosa dibagi target (di kolom **Prediksi**) dan realisasi dibagi target (di kolom **Realisasi**); keduanya diberi badge **Tercapai** / **Tidak tercapai** (bertanda seru), atau tanpa badge bila nilainya belum diisi.',
					'Kondisi hidrologi tampil sebagai teks berbingkai warna: merah **Kering**, jingga **Normal Kering**, hijau **Normal**, biru muda **Normal Basah**, dan biru **Basah**.',
					'Lihat juga peta **Curah Hujan** dan **Sifat Hujan** di bagian **Gambar Hujan**: baris **Prediksi** di atas, **Realisasi** di bawahnya. Klik gambar untuk memperbesar.'
				],
				notes: [
					'Bulan dan tahun yang dipilih tetap terbawa saat Anda berpindah PLTA lewat pemilih PLTA.',
					'Tekan **Buka laporan** di sebelah judul **Ringkasan** untuk membuka menu **Laporan** tab **Laporan Hidrologi** yang sudah terisi PLTA dan bulan ini. Di sana rentang dan cakupan PLTA masih bisa diubah sebelum menekan **Unduh Excel**.',
					'Grafik **Energi** di bawah tabel memuat tahun yang dipilih: **batang** **Target**, **Prediksi**, dan **Realisasi** adalah energi tiap bulan (sumbu kiri), dan **garis** berwarna sama adalah akumulasinya sejak Januari (sumbu kanan). Arahkan kursor ke satu bulan untuk melihat keenam angkanya. Bulan yang belum diisi tidak diberi batang dan memutus garis — bukan bernilai nol.'
				]
			},
			{
				title: 'Mengisi ringkasan bulanan',
				example: 'monthly-input-button',
				access: 'dataTools',
				steps: [
					'Pada bagian **Ringkasan**, tekan **Input data** — atau **Edit data** bila periode itu sudah terisi.',
					'Pilih kondisi hidrologi (target, prediksi, dan realisasi) — **Kering**, **Normal Kering**, **Normal**, **Normal Basah**, atau **Basah** — lalu isi inflow bulan ini (m³/s), energi bulan ini, dan energi akumulasi (dalam GWh): target, prediksi atau prognosa, dan realisasi.',
					'Tekan **Simpan Data**.'
				],
				notes: [
					'Angka inflow dan energi yang dikosongkan tidak menimpa data yang sudah tersimpan. Kondisi hidrologi yang diubah ke **Belum diisi** dikosongkan.',
					'Prosentase pencapaian terhadap target beserta kesimpulan **Tercapai** / **Tidak tercapai** dihitung otomatis oleh server.',
					'Untuk mengisi seluruh PLTA sekaligus, gunakan menu **Upload** tab **Excel Bulanan**.'
				]
			},
			{
				title: 'Hidrologi Harian',
				example: 'source-markers',
				notes: [
					'Menampilkan kondisi **hari ini** untuk tiga zona: hulu, bendungan, dan hilir.',
					'Legenda penanda sumber ada di bawah citra bendungan, tepat di atas kartu Hulu, Bendungan, dan Hilir. Penanda **Realtime aktif** berarti koneksi ke server terbuka. Seluruh angka panel diperbarui otomatis paling lama tiap satu menit, tanpa memuat ulang halaman. Bila tertulis **Realtime belum aktif**, aplikasi terus mencoba menyambung sendiri; tekan **Hubungkan ulang** bila tombol itu muncul dan Anda tidak ingin menunggu.',
					'Penanda di depan setiap nilai menunjukkan asalnya: **Realtime** (sensor; di legenda tertulis **Realtime aktif**), **Formulasi** (dihitung), **Input** (diisi manual), atau **Konstanta (input)** (konstanta yang diisi operator). Baris yang belum berisi nilai menampilkan N/A dengan penanda sumbernya.',
					'Untuk mempersempit tampilan, tekan **Mode** di kanan atas, di sebelah pemilih PLTA. Pilih **Zona** (Hulu, Bendungan, atau Hilir) dan **Baris** (Perlu perhatian, Isian manual, atau Ringkas). Mode yang aktif tertulis di tombol itu menggantikan kata Mode; **Tampilkan semua** mengembalikannya.',
					'Rencana debit turbin per unit menampilkan rencana yang berlaku saat ini. Tekan **Jadwal** di barisnya untuk melihat rencana sehari penuh per rentang jam; rentang yang sedang berlaku ditandai **berlaku**.'
				]
			},
			{
				title: 'Menyembunyikan dan mengurutkan parameter',
				access: 'dataTools',
				steps: [
					'Di Hidrologi Harian, tekan ikon pengatur di sebelah judul panel yang ingin diatur — **Hulu**, **Bendungan**, atau **Hilir**. Setiap panel diatur sendiri-sendiri.',
					'Matikan sakelar parameter yang tidak ingin ditampilkan — misalnya pH di PLTA yang tidak punya sensornya.',
					'Untuk mengubah urutan, seret baris parameter ke atas atau ke bawah. Di tablet atau HP, seret lewat pegangan titik-titik di kiri baris. Dengan keyboard: fokuskan pegangannya, lalu tekan panah atas atau bawah.',
					'Tekan **Simpan**.'
				],
				notes: [
					'Pengaturan berlaku untuk **PLTA yang sedang dibuka** dan terlihat oleh semua pengguna PLTA itu. PLTA lain tidak terpengaruh.',
					'Parameter yang disembunyikan tidak dihapus: datanya tetap tersimpan dan bisa ditampilkan kembali kapan saja.',
					'Parameter hanya bisa diurutkan di dalam panelnya sendiri (Hulu, Bendungan dan pelepasan, Hilir), tidak bisa dipindah ke panel lain.',
					'**Urutan bawaan** muncul pada panel yang pernah diurutkan; tekan lalu **Simpan** untuk mengembalikan urutan aslinya.'
				]
			},
			{
				title: 'Mengganti nama parameter',
				access: 'userManagement',
				steps: [
					'Di sheet yang sama, ubah langsung nama parameter di kotaknya (sakelar Tampil/Sembunyi ada di kanan kotak itu), lalu tekan **Simpan**. Nama berlaku untuk PLTA yang sedang dibuka.',
					'Untuk kembali ke nama bawaan, tekan ikon putar balik di ujung kotak nama, atau kosongkan kotaknya.'
				],
				notes: [
					'Bila satu nama ditolak — kosong, terlalu panjang, atau sama dengan nama lain — tidak ada nama yang tersimpan.'
				]
			},
			{
				title: 'Umur pembacaan sensor',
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
				example: 'dmn-picker',
				steps: [
					'Di zona hulu, cari bagian **Pilih Beban Unit untuk Perkiraan Service Hour** — tepat di atas baris **Service Hour Full Load**, dan ikut berpindah bila baris itu diurutkan ulang. Bila baris itu disembunyikan atau terlipat, bagian ini ada di bawah judul **Hulu**.',
					'Klik unit untuk menyalakan atau mematikannya. Nilai DMN di kanan menyesuaikan.',
					'Untuk nilai tertentu, buka **DMN manual**, isi nilai dalam MW, lalu tekan **Terapkan**.'
				],
				notes: [
					'Pengaturan ini memengaruhi DMN Beban Penuh, Service Hour Full Load, dan nilai "thd target".'
				]
			},
			{
				title: 'Mengisi data harian',
				example: 'metric-row',
				access: 'dataTools',
				steps: [
					'Pada baris parameter yang bisa diisi manual, tekan **Input data** atau **Edit data**.',
					'Pilih tab **Input Manual** untuk mengetik nilai, atau **Upload Excel** untuk mengunggah satu berkas.',
					'Input Manual: isi **Tanggal**, **Jam**, dan **Nilai**. Tekan **Tambah titik data** untuk beberapa jam sekaligus.',
					'Tekan **Simpan Data** atau **Upload Excel**.'
				],
				notes: [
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
				access: 'dataTools',
				steps: [
					'Tekan **Input data** atau **Edit data** pada baris parameter itu, lalu pilih tab **Hapus Data**.',
					'Isi **Dari** dan **Sampai** (tanggal dan jam). Bawaannya satu hari penuh.',
					'Tekan **Hapus Data**, lalu **Ya, Hapus** pada konfirmasi.'
				],
				notes: [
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
		summary: 'Prediksi inflow dan TMA waduk PLTA Soedirman.',
		blocks: [
			{
				title: 'Melihat prediksi',
				example: 'forecast-controls',
				steps: [
					'Buka menu **Forecasting**.',
					'Pilih parameter: **Inflow** atau **TMA Waduk**.',
					'Pilih horizon: **24 Jam** atau **7 Hari**.'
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
				title: 'Kelayakan prediksi',
				example: 'forecast-accuracy',
				notes: [
					'Bagian **Kelayakan Prediksi** menunjukkan seberapa dapat diandalkan model saat ini.',
					'Bila muncul peringatan **Akurasi model belum layak jadi acuan tunggal**, gunakan prediksi bersama data aktual dan pertimbangan operator.'
				]
			},
			{
				title: 'Akurasi prediksi yang tersaji',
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
				example: 'trend-period',
				steps: [
					'Buka menu **Tren & Grafik** dan pilih PLTA di kanan atas.',
					'Pilih periode di baris kontrol di atas grafik: **24 jam**, **7 hari**, atau **30 hari** terakhir. Untuk 30 hari, pilih juga **Per hari** atau **Per jam**; 24 jam dan 7 hari selalu per jam.',
					'Bila daftar tren PLTA ini sudah diatur admin, pilih grafiknya dari kotak pilihan paling kiri di baris kontrol. Ketik nama grafik atau metriknya di **Cari grafik atau metrik** untuk menemukannya lebih cepat. Tanpa pilihan, yang terbuka adalah grafik pertama yang berisi data sensor. Pilihannya mengikuti urutan dan grup daftar tren: metrik yang satu grup digambar dalam satu grafik dan namanya tertulis di bawah nama grupnya, sedangkan satuan kedua memakai sumbu kanan.',
					'Bila belum diatur, halaman menampilkan satu grafik — pilih parameternya dari kotak pilihan di atas grafik.',
					'Arahkan kursor ke grafik untuk melihat nilai seluruh garisnya pada waktu tertentu.'
				],
				notes: [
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
				access: 'userManagement',
				steps: [
					'Tekan **Atur daftar tren** di kanan atas halaman Tren & Grafik.',
					'Pilih metrik di **Tambah metrik**, lalu tekan **Tambah**. Seret barisnya untuk mengubah urutan, atau tekan × lalu **Buang** untuk membuangnya.',
					'Isi **Grup** yang sama pada beberapa metrik untuk menggambarnya dalam satu grafik. Satu grup paling banyak berisi dua satuan berbeda.',
					'Isi **Nama khusus** bila nama di grafik perlu berbeda dari nama panel harian, lalu tekan **Simpan daftar**.'
				],
				notes: [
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
				example: 'report-create',
				access: 'dataTools',
				steps: [
					'Buka menu **Laporan**, tab **Laporan Parameter**, dan pilih PLTA di kanan atas.',
					'Tekan **Buat Laporan**.',
					'Isi **Dari tanggal** dan **Sampai tanggal** — atau tekan **Bulan ini** / **Bulan lalu** — lalu centang parameter yang dibutuhkan.',
					'Tekan **Buat Laporan** pada panel.'
				],
				notes: [
					'Laporan diproses di server dan langsung muncul di daftar.',
					'Rentangnya bebas, maksimal 366 hari; tanggal awal dan akhir ikut dihitung sehari penuh. Tiap bulan menjadi satu sheet per parameter, dan bulan yang hanya tersentuh sebagian memuat tanggal di dalam rentang saja (mis. 10–15 Desember).'
				]
			},
			{
				title: 'Unduh langsung Excel per jam',
				steps: [
					'Di tab **Laporan Parameter**, tekan **Excel per jam** di kanan atas daftar laporan.',
					'Isi **Dari** dan **Sampai**, lalu tekan **Unduh Excel**.'
				],
				notes: [
					'Berkasnya langsung terunduh, tanpa antrean. Bila daftar tren PLTA itu sudah diatur, kolomnya mengikuti daftar tren — isinya sama dengan Tren & Grafik — dan rentang maksimal 366 hari.',
					'Bila daftar tren belum diatur, berkasnya memakai format lama: 13 kolom rata-rata per jam, rentang maksimal 62 hari.'
				]
			},
			{
				title: 'Mengunduh laporan',
				example: 'report-status',
				steps: [
					'Tunggu sampai status laporan menjadi **Selesai**. Daftar diperbarui sendiri selama ada laporan yang **Menunggu** atau **Diproses**.',
					'Tekan **Unduh Excel** pada baris laporan tersebut.'
				],
				notes: [
					'Bila statusnya **Gagal**, buat ulang laporannya. Bila tetap gagal, hubungi administrator.',
					'Gunakan kotak pencarian untuk menemukan laporan lama.',
					'Kolom **Dibuat** juga menyebut akun yang membuat laporan.'
				]
			},
			{
				title: 'Laporan hidrologi seluruh PLTA',
				steps: [
					'Buka menu **Laporan**, tab **Laporan Hidrologi**.',
					'Di baris pemilih di atas, pilih **Bulan** — atau **Sepanjang tahun** — dan **Tahun**.',
					'Untuk **Laporan Hidrologi Bulanan**, isi **Sampai** di baris yang sama bila ingin beberapa bulan dalam satu berkas; tanda silang di sebelahnya menghapus rentang.',
					'Unduh **Laporan Hidrologi Bulanan** atau **Laporan Hidrologi Harian** dengan **Unduh Excel**.'
				],
				notes: [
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
		summary: 'Excel ringkasan bulanan, gambar hujan, dan kurva EVA per PLTA.',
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
				title: 'Excel Bulanan',
				example: 'excel-rejected',
				steps: [
					'Buka **Upload**, tab **Excel Bulanan**.',
					'Pilih **Bulan** dan **Tahun** di panel kanan, lalu tekan **Unduh Template**. Template sudah terisi data tersimpan, jadi cukup dikoreksi.',
					'Isi template. Kolom **kode_plta** adalah kuncinya; **nama_plta** hanya rujukan. Kondisi hidrologi dipilih dari daftar di selnya.',
					'Tarik berkas ke kotak unggah, atau klik kotaknya untuk memilih berkas.',
					'Tekan **Unggah sekarang**.'
				],
				notes: [
					'Berkas langsung tersimpan — tidak ada tahap pratinjau.',
					'Bila satu baris bermasalah, **seluruh berkas ditolak** dan tabel **Baris bermasalah** menunjukkan barisnya. Perbaiki lalu unggah ulang.',
					'Sel yang dikosongkan tidak menghapus nilai lama. Format harus .xlsx, maksimum 5 MB.'
				]
			},
			{
				title: 'Excel Harian',
				steps: [
					'Buka **Upload**, tab **Excel Harian**.',
					'Isi rentang tanggal **Dari** dan **Sampai**, pilih **Baris per tanggal**, lalu tekan **Unduh Template**.',
					'**Satu baris per tanggal** (bawaan) mencakup maksimal 92 hari; **Per jam (24 baris)** maksimal 31 hari; **Per setengah jam (48 baris, 00.00–23.30)** maksimal 15 hari — pilih ini untuk rencana debit turbin per unit.',
					'Isi template: satu baris per PLTA per tanggal. Biarkan kosong sel yang berlatar gelap.',
					'Tarik berkas ke kotak unggah. Pilih perlakuan **Sel kosong di berkas**, lalu tekan **Unggah sekarang**.'
				],
				notes: [
					'Template sudah terisi nilai yang tersimpan, jadi cukup dikoreksi. Sel kosong tidak menghapus nilai lama.',
					'**Dilewati** (bawaan): sel kosong tidak mengubah apa pun. **Isi nilai terakhir**: sel kosong diisi nilai terisi terakhir pada kolom dan PLTA yang sama, diurut waktu — nilai yang diisi itu tersimpan sebagai data, dan jumlahnya tampil di hasil unggahan sebagai **Diisi nilai lama**.',
					'Bila satu sel bermasalah, **seluruh berkas ditolak** dan daftar **Sel bermasalah** menyebut baris dan kolomnya.',
					'Konstanta seperti batas TMA dan SWC tidak ada di template — isi lewat **Input data** di Hidrologi Harian.'
				]
			},
			{
				title: 'Gambar Hujan',
				steps: [
					'Buka **Upload**, tab **Gambar Hujan**.',
					'Tekan **Unggah** pada salah satu dari empat gambar: **Prediksi Curah Hujan**, **Prediksi Sifat Hujan**, **Realisasi Curah Hujan**, atau **Realisasi Sifat Hujan**.',
					'Pilih **Bulan**, **Tahun**, dan berkas gambarnya.',
					'Tekan **Unggah Gambar**.'
				],
				notes: [
					'Mengunggah ulang periode dan jenis yang sama akan menggantikan gambar sebelumnya.',
					'Gambar yang salah terunggah dan belum ada penggantinya bisa dihapus lewat **Hapus**: pilih periode, periksa gambarnya, lalu tekan **Hapus Gambar** dan **Ya, Hapus**. Penghapusan berlaku untuk seluruh PLTA dan tidak dapat dibatalkan.',
					'Gambar tampil di **Telemetering › Hidrologi Bulanan** untuk seluruh PLTA.'
				]
			},
			{
				title: 'Input EVA',
				steps: [
					'Buka **Upload**, tab **Input EVA**.',
					'Pilih **PLTA** dan **Tahun data** di panel kanan.',
					'Tekan **Unduh Template** untuk mendapatkan kurva yang sudah tersimpan.',
					'Isi kolom **Elevasi**, **Volume**, dan **Area**, lalu pilih berkasnya.',
					'Setel sakelar **Setelah diproses** ke **Publish** bila kurva langsung dipakai.',
					'Tekan **Unggah ke Server**.'
				],
				notes: [
					'Mengganti PLTA setelah memilih berkas akan mengosongkan pilihan berkas, supaya berkas tidak terunggah ke PLTA yang salah.',
					'Kurva yang diunggah dengan sakelar **Draft** tersimpan sebagai **Draft** dan belum dipakai menghitung volume waduk.',
					'Mengunggah ulang tahun yang kurvanya sudah di-publish dengan sakelar **Draft** membuat kurva itu kembali draft, dan volume waduk tidak memakainya sampai di-publish lagi. Panel kanan memperingatkan hal ini sebelum Anda mengunggah.'
				]
			},
			{
				title: 'Status dan publish kurva EVA',
				steps: [
					'Di tab **Input EVA**, tabel **Status kurva seluruh PLTA** menunjukkan setiap PLTA: **Siap** (kurva dipakai perhitungan), **Draft** (sudah diunggah, belum dipakai), atau **Belum ada**.',
					'Klik nama PLTA di tabel itu untuk membukanya di panel unggah.',
					'Di bagian **Kurva** PLTA itu, tekan **Publish** pada kurva draft agar dipakai menghitung volume waduk.',
					'Untuk menarik kurva dari perhitungan, tekan **Jadikan draft**. Kurva draft yang salah unggah bisa dihapus dengan ikon tempat sampah.'
				],
				notes: [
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
				steps: [
					'Buka menu **Katalog Data**.',
					'Pilih tab **Wilayah Sungai**, **PLTA**, atau **Tag & Parameter**.',
					'Di tab **Tag & Parameter**, saring daftar berdasarkan PLTA, protokol, dan status.'
				],
				notes: [
					'Satu Wilayah Sungai bisa menaungi beberapa PLTA, tetapi setiap PLTA hanya berada di satu Wilayah Sungai.'
				]
			},
			{
				title: 'Menambah dan mengubah PLTA atau Wilayah Sungai',
				access: 'userManagement',
				steps: [
					'Di tab **Wilayah Sungai** atau **PLTA**, tekan **Tambah Wilayah Sungai** atau **Tambah PLTA** di kanan atas tabel. Untuk mengubah, tekan **Ubah** pada baris Wilayah Sungai, atau ⋯ › **Ubah** pada baris PLTA.',
					'Buat Wilayah Sungai lebih dulu bila PLTA-nya berada di wilayah baru.',
					'Isi **Kode**, **Nama**, dan untuk PLTA juga **Wilayah Sungai**. **Lintang** dan **Bujur** diisi berpasangan; tanpa keduanya PLTA tidak tampil di peta Overview.',
					'Tekan **Tambah** atau **Simpan**.'
				],
				notes: [
					'**Kode** ditulis huruf besar, angka, dan tanda hubung (mis. **PLTA-KTG1**); kode Wilayah Sungai diawali **WS-** (mis. **WS-SERAYU**). Kode tidak bisa diubah setelah dibuat, karena dipakai sebagai kunci di template Excel.',
					'Wilayah Sungai yang belum membawahi PLTA bisa dihapus dengan tombol **Hapus** di barisnya — misalnya untuk membuat ulang yang salah ketik kodenya. PLTA tidak bisa dihapus; untuk menghentikannya, ubah **Status PLTA** menjadi **Nonaktif**.',
					'**Urutan** menentukan posisi PLTA di semua daftar dan unduhan (1 = teratas). Kosongkan untuk menaruhnya paling akhir. Mengubah urutan satu PLTA tidak menggeser PLTA lain, jadi periksa kolom **Urutan** di tabel supaya tidak ada yang sama.',
					'Konstanta PLTA tidak ikut berubah saat PLTA disimpan; aturlah lewat ⋯ › **Konstanta** di barisnya.'
				]
			},
			{
				title: 'Mengatur konstanta PLTA',
				access: 'userManagement',
				steps: [
					'Di tab **PLTA**, tekan ⋯ pada baris PLTA yang dimaksud lalu **Konstanta**.',
					'Ubah **Batas TMA**, **Unit pembangkit**, **SWC per unit**, **DMN per unit**, atau **Inflow untuk estimasi waktu limpas**. Tekan **Tambah unit** untuk menambah baris per unit.',
					'Tekan **Simpan**.'
				],
				notes: [
					'Hanya bidang yang diubah yang disimpan. Mengosongkan sebuah bidang menghapus konstantanya; mengosongkan seluruh baris SWC atau DMN per unit menghapus daftarnya.',
					'Unit yang tidak tercantum di **SWC per unit** memakai **SWC acuan PLTA**. Bila **DMN per unit** diisi, isian itu menggantikan **Jumlah unit** × **Kapasitas per unit**.',
					'Konstanta yang diisi lewat **Input data** di Hidrologi Harian menimpa nilai di sini pada panel; bidangnya diberi keterangan **Berlaku** dengan nilai yang sedang dipakai. Menyimpan konstanta yang sama dari sini juga langsung menjadi nilai yang berlaku.',
					'Setiap perubahan tercatat di **Riwayat perubahan** di dasar panel, beserta nilai sebelum dan sesudahnya.'
				]
			},
			{
				title: 'Mengatur skema debit unit',
				access: 'userManagement',
				steps: [
					'Di tab **PLTA**, tekan ⋯ pada baris PLTA yang dimaksud lalu **Skema debit**.',
					'Untuk tiap unit turbin, pilih **Debit terukur** (debit dari meter realtime) atau **SWC konstan** (debit = beban × SWC acuan ÷ 3,6).',
					'Bila beralih ke **Debit terukur** dan alamat meternya belum pernah aktif, isi **Protokol** dan alamat meternya.',
					'Tekan **Simpan**.'
				],
				notes: [
					'Pakai **SWC konstan** untuk unit yang meternya mati atau selalu 0 — **Debit terakhir** yang kosong selama 7 hari menandai meter seperti itu.',
					'**SWC konstan** butuh **SWC acuan**: isi **SWC per unit** atau **SWC acuan PLTA** lewat ⋯ › **Konstanta** lebih dulu.',
					'Perubahan berlaku mulai jam berikutnya; simpan paling lambat 5 menit sebelum pergantian jam. Riwayat yang sudah tercatat tidak dihitung ulang.',
					'Bila satu unit ditolak, tidak ada unit yang diubah; alasannya tertulis per unit.'
				]
			},
			{
				title: 'Menambah parameter',
				access: 'userManagement',
				steps: [
					'Di tab **Tag & Parameter**, pilih PLTA-nya, lalu tekan **Tambah parameter** di kanan atas tabel.',
					'Pilih **Parameter**. Isi **Station** bila parameter itu punya beberapa sumber (mis. pintu G1–G4); kosongkan bila hanya satu.',
					'Untuk parameter yang belum ada di daftar, pilih **Parameter Kustom (nama baru)** paling atas, lalu isi **Nama parameter baru**. **KODE** boleh dikosongkan: dibuat dari namanya (Debit Irigasi Kanan → DEBIT_IRIGASI_KANAN).',
					'Pilih **Protokol** lalu isi alamatnya: Node ID untuk OPC UA, register untuk Modbus, query SELECT untuk SQL, URL untuk REST, atau biarkan "upload" untuk **Input manual**.',
					'Untuk REST dan OPC UA, tekan **Uji sumber** untuk membaca nilainya sekarang sebelum menyimpan. Pada REST yang responsnya berupa daftar, isi **Kunci daftar** supaya hasil uji menampilkan isi tiap elemen.',
					'Bila perlu, isi **Satuan**, **Nama tampilan**, skala/offset, dan batas valid, lalu tekan **Tambah**. **Panel Hidrologi Harian** hanya bisa dipilih untuk Parameter Kustom dan Rumus kustom; parameter lain letaknya sudah ditentukan server.',
					'Untuk nilai yang dihitung server, pilih Protokol **Formulasi (dihitung server)** lalu **Jenis formulasi**: **Debit unit dari SWC** (isi **Unit turbin**, mis. T1) atau **Rumus kustom** (isi **Kode rumus**, **Ekspresi**, dan **Variabel**, lalu tekan **Uji rumus** sebelum **Tambah**).'
				],
				notes: [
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
				access: 'userManagement',
				steps: [
					'Di tab **Tag & Parameter**, pilih PLTA-nya, lalu tekan ⋯ pada baris parameter yang dimaksud dan pilih **Ubah**.',
					'Ubah **Protokol**, alamat, **Satuan**, **Nama tampilan**, **Panel Hidrologi Harian** (Parameter Kustom dan Rumus kustom), skala/offset, batas valid, status, atau rumusnya. Tekan **Simpan**.',
					'Untuk menghapus, pilih ⋯ › **Hapus** pada barisnya lalu **Ya, Hapus**.',
					'Untuk memeriksa parameter REST atau OPC UA yang sudah tersimpan, pilih ⋯ › **Uji sumber** pada barisnya.'
				],
				notes: [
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
				steps: [
					'Di tab **Tag & Parameter**, tekan **Atur batas** pada tag yang dimaksud. Admin mengaturnya lewat **Ubah**.',
					'Isi **Batas bawah** dan/atau **Batas atas**. Biarkan kosong bila tidak ada batas di sisi itu.',
					'Tekan **Simpan**.'
				],
				notes: [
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
				steps: [
					'Buka menu **User Management** dan tekan **Tambah User**.',
					'Isi **Nama Lengkap**, **Username**, **Email**, dan **Password Awal** (minimal 8 karakter).',
					'Pilih **Peran** dan **Status akun**, lalu tekan **Simpan Pengguna**.'
				],
				notes: [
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
				steps: [
					'Klik nama Anda di pojok kiri bawah sidebar, lalu pilih **Profil Saya**.',
					'Ubah **Nama Lengkap** atau **Email** di bagian **Informasi Profil**.',
					'Tekan **Simpan Profil**.'
				]
			},
			{
				title: 'Mengganti password',
				steps: [
					'Di bagian **Ganti Password**, isi **Password Saat Ini**.',
					'Isi **Password Baru** dan ulangi di **Konfirmasi Password Baru**.',
					'Tekan **Ubah Password**.'
				]
			},
			{
				title: 'Keluar dari semua perangkat',
				steps: [
					'Di bagian **Sesi di perangkat lain**, tekan **Keluar dari semua perangkat**.',
					'Tekan **Ya, keluar dari semua** pada kotak konfirmasi.'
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
				title: 'Unggahan Excel ditolak',
				access: 'dataTools',
				notes: [
					'Periksa tabel **Baris bermasalah** di bawah kotak unggah. Pastikan format berkas .xlsx, ukurannya di bawah 5 MB, dan kolomnya sesuai template terbaru.'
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
			matches(chapter.title, block.title, ...(block.steps ?? []), ...(block.notes ?? []))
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
