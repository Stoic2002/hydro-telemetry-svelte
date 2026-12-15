# Update Frontend — 15 Des 2026

Rangkuman pengerjaan FE 15 Des 2026, mengikuti dokumen integrasi backend
(`INTEGRASI_FRONTEND`, rilis 15 Des 2026) dan daftar pertanyaan IP. Semua sudah
lolos `bun run check` (932 test, build sukses) dan dicek tim di browser.

## Ringkasan

| #   | Halaman           | Perubahan                                                      | Status         |
| --- | ----------------- | -------------------------------------------------------------- | -------------- |
| 1   | Hidrologi Harian  | Mode isian dan `source: manual` dibuang (endpoint dicabut BE)  | ✅ Selesai     |
| 2   | Katalog Data      | Tombol **Skema debit** per PLTA: Debit terukur ↔ SWC konstan   | ✅ Selesai     |
| 3   | Katalog Data      | Isian **Cara hitung inflow** dibuang dari sheet Konstanta      | ✅ Selesai     |
| 4   | Hidrologi Harian  | `source` yang belum dikenal tidak lagi menggagalkan panel      | ✅ Selesai     |
| 5   | Overview          | Baris "Prosentase rata-rata PLTA terhadap target"              | ✅ Selesai     |
| 5b  | Overview          | Baris **"Prosentase agregat terhadap target"** kembali tampil  | ✅ Selesai     |
| 6   | Overview          | Daftar PLTA **tercapai / tidak tercapai / belum dinilai**      | ✅ Selesai     |
| 7   | Hidrologi Bulanan | Baris **Inflow** (m³/s) target / prediksi / realisasi + status | ✅ Selesai     |
| 8   | Hidrologi Bulanan | **Target kondisi hidrologi**                                   | ✅ Selesai     |
| 9   | Laporan           | Laporan per parameter memakai **rentang tanggal bebas**        | ✅ Selesai     |
| 10  | Katalog Data      | Tambah parameter dengan nama sendiri                           | ⏳ Menunggu BE |
| 11  | Katalog Data      | Uji OPC / REST saat tambah atau ubah alamat parameter          | ⏳ Menunggu BE |

## Rincian

### 1. Mode isian dibuang

`PUT …/daily/mode-isian`, `mode_isian`/`mode_isian_keterangan`, dan
`source: manual` dicabut backend (Swagger 15 Des 2026). Sakelar Mode isian di
pengatur panel Hidrologi Harian dan penanda sumber "manual" ikut dibuang.
Baris isian operator kembali bertanda **Realtime** / **Konstanta (input)**
sesuai `source` dari server.

### 2. Skema debit per unit (pengganti Mode isian)

Katalog Data → tab PLTA → **Skema debit** (khusus admin, di sebelah
**Konstanta**). Memakai `GET/PUT /plta/{id}/skema-debit`.

- Satu kartu per unit turbin: sakelar **Debit terukur** / **SWC konstan**, tag
  beban unit (aktif/nonaktif), **Debit terakhir** 7 hari (kosong = meter
  mati), dan **SWC acuan** (SWC unit / SWC PLTA).
- Beralih ke **Debit terukur**: muncul isian protokol + alamat meter, terisi
  dari `cadangan_meter`; wajib diisi hanya bila alamat itu belum pernah aktif.
- Beralih ke **SWC konstan** tanpa SWC acuan: ditahan, diminta mengisi SWC
  lewat Konstanta dulu.
- Hanya unit yang diubah yang dikirim. Galat `400` tampil per unit ("Unit 3:
  …") dan tidak ada unit yang disimpan; `peringatan` di respons tampil apa
  adanya dan sheet tetap terbuka.
- Catatan di sheet: berlaku mulai jam berikutnya (simpan paling lambat 5 menit
  sebelum pergantian jam), riwayat tidak dihitung ulang.

### 3–4. Penyesuaian dokumen integrasi

- `inflow_formula` usang (inflow semua PLTA neraca air 1 jam, `delta_only`
  ditolak `422`): isiannya dibuang dari sheet Konstanta; riwayat perubahan
  lama tetap terbaca.
- Nilai `source` yang belum dikenal dibaca sebagai **Formulasi**, tidak lagi
  menolak seluruh panel harian.

### 5b. Overview — prosentase agregat

Di kartu ringkasan, tiap kelompok (Energi dan Energi akumulasi) kini punya dua
baris prosentase: **Prosentase agregat terhadap target** (`prosentase_agregat`
/ `prosentase_realisasi_agregat`, total seluruh PLTA ÷ total target, PLTA
besar berbobot lebih besar) di atas **Prosentase rata-rata PLTA terhadap
target** (`prosentase_rata2`, tiap PLTA berbobot sama). Badge keduanya
**Tercapai** bila ≥ 100%, karena server tidak menilai kedua angka ini.

### 6. Overview — daftar PLTA per status

Di bawah tabel **Ringkasan hidrologi seluruh PLTA** ada bagian **Status per
PLTA · akumulasi s.d. <bulan>**, dua kotak: **Prediksi terhadap target** dan
**Realisasi terhadap target**.

- Isinya nama PLTA **Tidak tercapai** (merah), **Tercapai**, dan **Belum
  dinilai**, beserta persentasenya. Sumber: `plta_tercapai`,
  `plta_tidak_tercapai`, `plta_belum_dinilai`, dan `plta_realisasi_*`.
- Diambil dari blok **akumulasi**, sama dengan hitungan "Status per PLTA" di
  tabel, sehingga angka dan daftarnya selalu cocok dan satu PLTA muncul
  sekali.
- Nama PLTA bisa diklik: membuka Hidrologi Bulanan PLTA itu pada bulan yang
  dinilai.

### 7–8. Hidrologi Bulanan — inflow dan target kondisi

- Baris baru **Inflow <bulan>** (m³/s) di antara Kondisi hidrologi dan Energi:
  kolom Target / Prediksi / Realisasi, lalu baris prosentase dengan badge
  **Tercapai** / **Tidak tercapai** dari server. Tanpa akumulasi, hanya per
  PLTA (tidak ada di Overview).
- Baris **Kondisi hidrologi** kini punya kolom **Target** (`target_hidrologi`).
- Form **Input data / Edit data**: tiga dropdown kondisi (Target / Prediksi /
  Realisasi) dan kelompok baru **Inflow bulan ini**. Angka yang dikosongkan
  tidak menimpa data tersimpan; kondisi "Belum diisi" mengosongkannya.
- Daftar kolom template di Upload › Excel Bulanan memuat Target Hidrologi dan
  tiga kolom inflow.

### 9. Laporan per parameter — rentang tanggal

Laporan → Laporan Parameter → **Buat Laporan**:

- **Dari tanggal** – **Sampai tanggal** (dulu Bulan + Tahun), dengan pintasan
  **Bulan ini** / **Bulan lalu**. Bawaannya tanggal 1 bulan berjalan s.d. hari
  ini.
- Dikirim `period_start: "YYYY-MM-DDT00:00:00"` dan
  `period_end: "YYYY-MM-DDT23:59:59"` tanpa zona (= WIB), sesuai Swagger.
  `type` hanya label riwayat: satu hari = Harian, 1 Jan–31 Des = Tahunan,
  selain itu Bulanan.
- Batas FE **366 hari** (server tidak membatasi; setahun sudah 12 sheet per
  parameter). Akhir sebelum awal atau lebih dari 366 hari tidak dikirim.
- Nama berkas: `laporan-parameter-<awal>_<akhir>.xlsx`.

## Masih menunggu / terbuka

| Item                                                                           | Pihak         |
| ------------------------------------------------------------------------------ | ------------- |
| Tambah parameter dengan nama sendiri                                           | BE            |
| Uji OPC / REST saat tambah atau ubah alamat parameter                          | BE            |
| Rumus inflow per jam (volume 17.00–18.00 untuk inflow 18.00)                   | BE            |
| Tag OPC debit turbin / outflow PBS                                             | BE            |
| "Kenapa harus ada hapus rentang?" dan "Kenapa harian tidak mendukung rentang?" | Keputusan tim |
| Release production                                                             | Robi          |
