# Update Frontend — 14 Des 2026

Rangkuman pengerjaan 12 task tim per 14 Des 2026 (branch `ui/sidebar-sembunyi`),
beserta pertanyaan yang masih menunggu backend. Semua sudah lolos
`bun run check` (928 test, build sukses) dan dicek di browser pada lebar
laptop 1366 px.

## Status 12 task

| #   | Halaman           | Task                                                     | Status             |
| --- | ----------------- | -------------------------------------------------------- | ------------------ |
| 1   | Overview          | Ringkasan memakai blok bulanan + akumulasi, tanpa rerata | ✅ Selesai         |
| 2   | Overview          | Pemilih periode pindah ke atas ringkasan                 | ✅ Selesai         |
| 3   | Overview          | Periode bawaan Januari s.d. bulan berjalan               | ✅ Selesai         |
| 4   | Overview          | `jumlah_*` hanya dari blok akumulasi                     | ✅ Selesai         |
| 5   | Overview          | Ringkasan jadi tabel seperti Hidrologi Bulanan           | ✅ Selesai         |
| 6   | Overview          | Pakai `prosentase_rata2`, `_n` tidak ditampilkan         | ✅ Selesai         |
| 7   | Hidrologi Bulanan | Strip "—" di kolom Target dihilangkan                    | ✅ Selesai         |
| 8   | Tren & Grafik     | 30 hari bisa Per hari (1d) / Per jam (1h)                | ✅ Selesai         |
| 9   | Tren & Grafik     | "Saat ini" di tooltip hanya di titik terakhir            | ✅ Selesai         |
| 10  | Hidrologi Harian  | Mode isian disembunyikan                                 | ✅ Selesai         |
| 11  | Katalog Data      | Parameter bisa diketik bebas                             | ⏳ Menunggu BE (A) |
| 12  | Katalog Data      | Variabel rumus kustom diambil dari tag PLTA              | ✅ Selesai         |

## Rincian perubahan

### Overview — Ringkasan hidrologi seluruh PLTA (task 1–6)

- Kartu ringkasan kini **satu tabel** berkolom **Target / Prediksi / Realisasi**,
  sama seperti Hidrologi Bulanan.
- Dua kelompok baris:
  1. **Energi {periode}** — dari blok `bulanan` (total seluruh rentang yang
     dipilih).
  2. **Energi akumulasi s.d. {bulan}** — dari blok `akumulasi` (Januari s.d.
     bulan terakhir berdata pada rentang itu; hanya ujung rentang yang
     berpengaruh, sesuai backend).
- Tiap kelompok punya baris **Prosentase rata-rata PLTA terhadap target**
  (nama ini sejak 15 Des 2026; sebelumnya "Prosentase pencapaian terhadap target"):
  Prediksi = `prosentase_rata2`, Realisasi = `prosentase_realisasi_rata2`.
  `prosentase_rata2_n` / `_realisasi_rata2_n` tidak ditampilkan.
- Baris **Status per PLTA** (`jumlah_tercapai` / `jumlah_tidak_tercapai` /
  `jumlah_belum_dinilai`) hanya ada di kelompok akumulasi.
- Tabel `rerata` dan `prosentase_agregat` tidak dipakai lagi.
- Pemilih periode **Dari … Sampai …** dan **Unduh laporan Excel** pindah ke
  baris tepat di atas tabel ringkasan (dulu di kepala halaman).
- Bawaan periode: **Januari s.d. bulan berjalan** tahun ini. Begitu periode
  diubah, pilihan tersimpan di URL.

### Kolom Target yang tidak berlaku digabung (task 7)

Baris yang tidak punya target (Kondisi hidrologi, Prosentase pencapaian,
Status per PLTA) kini **menggabungkan sel namanya ke kolom Target**
(`colspan`), jadi tidak ada lagi sel "—" yang membingungkan. Berlaku di
tabel Hidrologi Bulanan **dan** tabel ringkasan Overview. Pembaca layar
tetap mendengar "Tidak berlaku".

### Tren & Grafik (task 8–9)

- Rentang **30 hari** punya pilihan **Per hari** (bawaan, `1d`) atau
  **Per jam** (`1h`, 720 titik). Rentang 24 jam dan 7 hari selalu per jam.
  Pilihan tersimpan di URL (`?resolusi=1h`).
- Akhiran **"Saat Ini" / "Hari Ini" / "Bulan Ini" / "Terkini" / "Sekarang"**
  pada nama item tren hanya tampil di tooltip **titik terakhir**. Titik lampau
  memakai nama tanpa akhiran (mis. "TMA Waduk"). Nama di judul grafik tidak
  berubah; namanya sendiri tetap diatur admin lewat **Atur daftar tren**.

### Hidrologi Harian — Mode isian (task 10)

Bagian **Mode isian** di sheet pengatur panel disembunyikan (kodenya tetap,
bisa dinyalakan lagi). Metrik yang sudah `manual` di server tetap manual dan
tombol **Input data**-nya tetap muncul. Bab Mode isian di Panduan dihapus.

### Katalog Data — Variabel Rumus kustom (task 12)

- Isian variabel **Deret** kini dipilih dari **tag aktif PLTA itu**
  (`GET /plta/{id}/tags?enabled=true`). Satu pilihan mengisi parameter dan
  station sekaligus, mis. "Unit PB01 · PB01" — station tidak perlu diketik
  lagi.
- Hasil rumus lain ikut ditawarkan ("Hasil rumus · …"); rumus yang sedang
  diisi tidak.
- Variabel tersimpan yang tag-nya kini nonaktif/terhapus tetap tampil dengan
  tanda **(bukan tag aktif)**, supaya rumus lama bisa disimpan ulang.
- Pilihan **Lainnya — isi parameter dan station** membuka isian manual seperti
  sebelumnya, untuk deret yang tidak punya tag (lihat pertanyaan B2).

### Panduan

Bab Ringkasan hidrologi, Hidrologi Bulanan, Tren & Grafik, dan Tambah
parameter sudah disesuaikan dengan perubahan di atas.

## Pertanyaan untuk backend

Rincian lengkap dan latar belakangnya ada di
[`pertanyaan-backend-parameter-kustom-2026-12-14.md`](pertanyaan-backend-parameter-kustom-2026-12-14.md).
Ringkasnya:

| #   | Pertanyaan                                                                                                         | Memblokir |
| --- | ------------------------------------------------------------------------------------------------------------------ | --------- |
| A1  | Apakah parameter kustom (kunci di luar enum `ParameterType`) akan didukung, dan lewat endpoint apa?                | Task 11   |
| A2  | Aturan kunci: pola karakter, panjang, unik global atau per PLTA?                                                   | Task 11   |
| A3  | Bidang wajib: nama, satuan, kelompok, panel harian?                                                                | Task 11   |
| A4  | Apakah ikut di `GET /parameter`, panel harian, Tren, Excel, WebSocket, dan variabel rumus?                         | Task 11   |
| A5  | Bisa diganti nama/dihapus? Nasib tag, riwayat, tren, dan rumus yang memakainya?                                    | Task 11   |
| A6  | Protokol apa saja yang boleh memakai parameter kustom?                                                             | Task 11   |
| A7  | Hanya `admin` yang boleh membuat?                                                                                  | Task 11   |
| A8  | Bila tidak didukung, apakah jalan resminya Rumus kustom (kode bebas di `station`)?                                 | Task 11   |
| B1  | Apakah tag aktif sumber yang tepat untuk variabel rumus, atau ada deret sah tanpa tag?                             | —         |
| B2  | Metrik panel hitungan server (inflow, volume efektif, head, total outflow): sah jadi variabel? Dengan station apa? | —         |
| B3  | Rumus yang membaca tag nonaktif: ditolak saat simpan, atau hanya bernilai `kosong`?                                | —         |
| B4  | Jumlah tag terbanyak per PLTA saat ini — masih di bawah `limit=200`?                                               | —         |

Pertanyaan B tidak memblokir: task 12 sudah jalan, dan jawabannya hanya
menentukan apakah pilihan **Lainnya** masih diperlukan.

## Keputusan yang masih terbuka di FE

- **Badge di baris Prosentase Overview.** Badge memakai rata-rata persentase
  ≥ 100. Pada data staging, akumulasi tertulis **Tercapai** (rata-rata 101%)
  padahal 11 dari 18 PLTA tidak tercapai dan total prediksi di bawah target.
  Opsi: hapus badge (usulan FE), tetap rata-rata, atau ikut total gabungan.
