# Redesign 2026 — bahasa visual

Berlaku di branch `redesign/anthropic` sejak 22 Des 2026 atas permintaan user:
bersih dan menarik tanpa berlebihan, dengan **warna dan font tetap yang lama**.
Rujukannya `anthropic.com` (beranda, newsroom, dan halaman pengumuman model).
Yang diambil cara menyusunnya — ukuran, jarak, bobot, jenis wadah — bukan warna,
font, gambar, maupun teksnya.

Bila dokumen ini berbeda dengan `design-system.md`, **dokumen ini yang berlaku**.
Nilai token tetap di `src/routes/layout.css`.

## Prinsip

1. **Satu kanvas.** Halaman, sidebar, dan kepala halaman berbagi satu latar.
   Tidak ada kartu hanya untuk mengelompokkan; pengelompokan lewat jarak dan garis.
2. **Dua jenis wadah saja**, dipilih menurut isinya:

   | Wadah     | Untuk                            | Rupa                                                |
   | --------- | -------------------------------- | --------------------------------------------------- |
   | **Panel** | teks, ringkasan, form, aksi      | isian `surface-overlay`, **tanpa** garis, radius 16 |
   | **Frame** | data: tabel, grafik, peta, citra | garis rambut, radius 8, latar putih, tanpa bayangan |

   Tidak pernah garis **dan** isian sekaligus, dan tidak ada wadah di dalam wadah.

3. **Kontrol pendek dan netral.** Tombol sekunder, menu, dan tab memakai isian abu
   tipis, bukan kotak putih. Aksen cyan hanya untuk tombol utama, tautan, dan fokus.
4. **Hierarki lewat bobot, bukan ukuran.** Dalam satu blok, nama baris tebal dan
   keterangannya biasa berukuran sama. Ukuran besar hanya judul halaman.
5. **Pilihan aktif = isian lebih gelap + teks tebal**, bukan warna.
6. **Bayangan hanya untuk yang melayang**: menu, dialog, panel geser, toast.

## Ukuran

| Bagian             | Nilai                                       | Nilai rujukan    |
| ------------------ | ------------------------------------------- | ---------------- |
| Kontrol standar    | tinggi 36, radius 8, teks 14                | 36, radius 10    |
| Kontrol kompak     | tinggi 32, radius 8, teks 13                | 28, radius 8, 13 |
| Menu sidebar       | tinggi 32, bentuk pil, teks 13              | 28, pil, 13      |
| Menu melayang      | radius 12, isi 4, item 32                   | —                |
| Panel              | radius 16, isi 24                           | 16, isi 32       |
| Frame              | radius 8                                    | 4                |
| Sel tabel          | 10 × 12, teks 13, kepala tebal berlatar abu | sama             |
| Jarak antar-panel  | 16                                          | 16               |
| Jarak antar-bagian | 40                                          | 76               |
| Tepi halaman       | 32 kiri-kanan                               | 80               |
| Judul halaman      | 22 tebal, keterangan 14 di belakangnya      | 40, pola sama    |

Angka kita lebih rapat karena layarnya laptop 1366×768 dan isinya data, bukan
artikel.

## Kelas bersama (`layout.css`)

`panel`, `frame`, `grid-table` (kisi penuh, dengan `row-name` dan `row-note`),
`list-table` (daftar: garis antarbaris saja),
`btn` (`btn-primary`, `btn-ghost`, `btn-danger`, `btn-sm`, `btn-lg`),
`field`, `segmented` + `segmented-item`, `menu` + `menu-item`, `icon-btn`.

## Ikon

Tetap Phosphor (`~icons/ph/…`); ikon milik Anthropic tidak disalin. Yang diikuti
ukurannya: grid 20, garis ±1 px, ujung bulat.

Hal khas PLTA digambar sendiri (23 Des 2026: ikon umum dinilai "pasaran"),
berkasnya di `src/shared/icons/` dan dipanggil `~icons/tele/<nama>`:

| Ikon           | Dipakai untuk                 |
| -------------- | ----------------------------- |
| `site-map`     | Overview                      |
| `hydrograph`   | Tren & Grafik                 |
| `report`       | Laporan                       |
| `sheet-upload` | Upload, pilih berkas Excel    |
| `card-index`   | Katalog Data                  |
| `operator`     | User Management, username     |
| `plant`        | PLTA (pemilih, nama)          |
| `turbine`      | beban unit untuk Service Hour |
| `guide`        | Panduan                       |

Menambah ikon: kotak 256, garis 12, ujung bulat, `currentColor` — setebal varian
`-light`, jadi pakai `size-4` ke atas. Tanda yang artinya sudah dihafal orang
(tambah, hapus, cari, unduh, unggah, tutup, panah) tetap Phosphor.

| Ukuran                     | Varian                | Dipakai di                   |
| -------------------------- | --------------------- | ---------------------------- |
| `size-5` (20)              | `-light`              | menu sidebar, tombol ikon    |
| `size-4.5` (18)            | `-light`              | tombol, kolom cari, menu ⋯   |
| `size-4` (16)              | `-light`              | tombol kompak, tautan        |
| `size-3.5` ke bawah (≤ 14) | biasa (tanpa akhiran) | panah lipat, ikon (i), badge |

Pembagian itu menjaga tebal garis tetap 0,75–0,95 px: `-light` di ukuran kecil
hilang di layar laptop biasa, varian biasa di ukuran besar terlihat tebal.
Status (toast, badge kesimpulan) boleh memakai `-fill`.

Tombol penutup form (Simpan, Tambah, Ubah Password) **tanpa ikon**; labelnya
sudah cukup. Ikon hanya di tombol yang membuka atau menjalankan sesuatu di
halaman: Tambah, Unduh, Unggah, Ubah, Hapus.

## Grafik

Judul dan nilai terkini di luar bingkai; keterangan deret **di atas** grafik, di
dalam bingkai; statistiknya di `panel` atau `list-table` tepat di bawahnya.

## Kontras

Teks minimal 4,5 : 1 terhadap latar tempat ia berdiri, bukan terhadap putih:
`text-muted` lolos di kanvas, frame, dan panel, tetapi hanya 4,05 : 1 di atas
baris terpilih (`control-active`) — di sana pakai `text-subtle`. Teks di atas
warna zona memakai tinta gelapnya (`zone-*-ink`), bukan putih.

## Layar tanpa kerangka

Login dan halaman 404 tidak memakai kartu: isinya langsung di atas kanvas.
Halaman 404 rata tengah, dengan angka kode besar yang diisi kontur waduk yang
sama (23 Des 2026, pilihan user). Panel kontur di kanan hanya milik login: 404
yang meniru susunan login terbaca sebagai diminta masuk lagi.

**Login dua kolom mulai `lg`** (23 Des 2026, pilihan user dari empat contoh:
lanskap, penampang PLTA, kontur, citra satelit): isian di kiri, gambar kontur
Waduk PB Soedirman di kanan (`shared/assets/soedirman-contours.svg`). Konturnya
dari data ketinggian asli (ubin Terrarium z13 di `elevation-tiles-prod` AWS,
bersumber SRTM tahun 2000): dihaluskan Gauss ±250 m, selang 5 m. Tepi waduk =
isi banjir di sekitar 226 m dengan toleransi 1,5 m, dibatasi garis tanggul di
barat — perkiraan (±4,2 km²) dan belum dicocokkan dengan kondisi sekarang. Garis
di dalam air hanya sejajar tepi, **bukan** kedalaman. Halaman data yang berisi
tidak diberi gambar hiasan.

## Keadaan kosong

`EmptyState` memuat kontur waduk yang sama, samar (42%) dan habis memudar
sebelum teksnya (23 Des 2026, pilihan user dari lima contoh). Satu-satunya
hiasan yang boleh ada di halaman data, karena hanya muncul saat tidak ada data.
Kotak selebar satu kolom memakai `size="sm"`. Pesan satu baris di dalam bagian
lain (akurasi prediksi, kurva EVA, ringkasan Overview) tetap teks polos.

## Phase

| #   | Isi                                                                   | Status  |
| --- | --------------------------------------------------------------------- | ------- |
| 1   | Token, spacing, komponen dasar (tombol, isian, tab, menu, badge)      | Selesai |
| 2   | Kerangka: sidebar, kepala halaman, panel geser, dialog, banner, toast | Selesai |
| 3   | Hidrologi Harian dan Bulanan                                          | Selesai |
| 4   | Overview: peta, ringkasan, status per PLTA                            | Selesai |
| 5   | Tren & Grafik, Forecasting (rupa grafik)                              | Selesai |
| 6   | Laporan, Upload, Katalog Data, User Management                        | Selesai |
| 7   | Login, Profil, Panduan, halaman galat, skeleton                       | Selesai |
| 8   | Pemeriksaan menyeluruh: lebar laptop, kontras, sisa gaya lama         | Selesai |
