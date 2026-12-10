# Pertanyaan untuk Backend

Disusun 27 Okt 2026 dari tim frontend (tele-frontend-v2 Svelte). Semua poin
sudah dicocokkan dengan Swagger prod (`192.168.105.99:8000/docs`) hari ini;
Swagger staging identik.

Urutan menurut dampak: **A** bisa membuat data di layar keliru atau fitur tidak
bisa dipakai, **B** soal hak akses, **C** kerapian kontrak. **D** (ditambahkan
3 Des 2026) adalah tindak lanjut review klien 13 Nov 2026, dicocokkan dengan
Swagger staging dan prod 2 Des 2026.

**Pembaruan 8 Des 2026**: Swagger staging dan prod kini **identik** (hanya
judulnya berbeda). Status tiap poin ditandai di bawah:

| #     | Status 8 Des 2026 (D3, D7: 10 Des)                                                        |
| ----- | ----------------------------------------------------------------------------------------- |
| A4    | ✅ Selesai, termasuk status realisasi — FE sudah memakainya                               |
| A5    | ✅ `GET /hydrology/monthly/total?tahun=` — grafik Energi seluruh PLTA sudah memakainya    |
| B     | ✅ Peran kini tertulis di Swagger; semuanya sama dengan keputusan FE                      |
| C1    | ✅ Run berisi NaN tidak lagi disimpan; `value` selalu angka                               |
| C2    | ✅ Schema `LaporanAkurasi` (ditambah `mae_naif`, `skill`)                                 |
| C3    | ✅ `409` terdokumentasi                                                                   |
| C4    | ✅ `nilai tersimpan = mentah × scale + offset`; `upload`/`derived` disimpan apa adanya    |
| C6    | Masih `deprecated`, belum ada tanggal hapus                                               |
| D1    | ✅ Sudah naik ke prod                                                                     |
| D2    | ✅ Ya: `status_realisasi_*_vs_target_*` dan `jumlah_realisasi_*` di overview              |
| D3    | ✅ (10 Des) `label_status` tanpa "!"; FE kini merender teks dan `satuan` dari server      |
| D4    | ❌ Tetap hanya `PLTA `/`PLTM ` yang dipangkas                                             |
| D5–D6 | ❌ Belum ada perubahan                                                                    |
| D7    | ✅ (10 Des) `PATCH /plta/{id}/constants` per kunci, divalidasi; layar FE: sheet Konstanta |
| D8–D9 | ❌ Belum ada perubahan                                                                    |

---

## A. Prioritas tinggi

### A1. Cara mengisi Target TMA

- **Yang tertulis di Swagger**
  - `GET /dashboard/plta/{plta_id}/daily`: _"Target TMA ber-`input` `null`
    karena bukan tag telemetri — ubah lewat RTOW."_
  - `GET /telemetry/upload-template.xlsx`: `resolusi=hari` disebut _"untuk
    nilai harian seperti Target TMA"_.
- **Masalahnya**: upload RTOW sudah diputuskan tidak dipakai di aplikasi,
  jadi Target TMA saat ini **tidak bisa diubah dari aplikasi sama sekali**.
  Kedua bagian Swagger di atas juga saling bertentangan.
- **Pertanyaan**: Target TMA diisi lewat apa? Bisakah barisnya diberi `input`
  di data harian (supaya muncul tombol **Input data**), atau lewat template
  Excel per parameter?

### A2. Sumber kebenaran nilai konstanta (`const_*`)

- **Yang tertulis di Swagger**: di data harian, `source: constant` berarti
  _"konfigurasi PLTA"_ (`plta.constants`). Di sisi lain, `const_tma_limpas`,
  `const_swc`, dan konstanta lain diterima `POST /telemetry/upload` (dan
  ditolak di template/unggah Excel karena _"tak berdimensi waktu"_).
- **Yang dilakukan frontend**: form isian konstanta hanya meminta **Nilai**
  dan mengirimnya sebagai satu titik pada waktu sekarang (WIB), dengan anggapan
  **nilai unggahan terbaru** yang dipakai.
- **Pertanyaan**: kalau operator mengisi `const_tma_limpas` lewat
  `POST /telemetry/upload`, apakah nilai itu yang dipakai panel harian dan
  seluruh perhitungan? Atau yang dipakai tetap `plta.constants`? Bagaimana
  keduanya berhubungan?

### A3. Periode nilai ARR (curah hujan) Soedirman

- **Konteks**: Overview menampilkan hujan terukur dari penakar ARR. Contoh nilai
  ARR Soedirman: 03.56 = 0,2 · 04.00 = 0,2 · 04.06 = 0 — terlihat seperti
  keadaan, bukan akumulasi. Swagger tidak menyebut periodenya.
- **Pertanyaan**:
  1. Nilai ARR itu curah hujan per periode berapa (per 6 menit, per jam, atau
     kumulatif)?
  2. Waktu pembacaan ARR Soedirman di `GET /monitoring/plta/{id}/latest`
     tertinggal berhari-hari dibanding `/trends`. Apakah itu bug?
- **Dampak**: kategori intensitas hujan BMKG di Overview ditahan sampai ini
  jelas.

### A4. Pencapaian realisasi terhadap target (review klien 13 Nov 2026)

> **Status 2 Des 2026**: sudah ada di Swagger **staging** (persentase realisasi
> ÷ target bulanan, akumulasi, dan ringkasan overview), **belum di prod**.
> Statusnya tetap hanya untuk prediksi. Frontend sudah membacanya; di prod
> kolomnya tetap "—" sampai prod diperbarui.

- **Konteks**: klien meminta Hidrologi Bulanan menampilkan persentase
  pencapaian **realisasi ÷ target** di samping **prediksi ÷ target**, untuk
  energi bulan berjalan maupun akumulasi. Server sekarang hanya mengirim
  `prosentase_pencapaian_*` dan `status_pencapaian_*` untuk prediksi ÷ target.
- **Permintaan**: tambahkan persentase dan status (`tercapai` /
  `tidak_tercapai`) realisasi ÷ target untuk bulanan dan akumulasi di
  `GET /hydrology/monthly`, panel bulanan, dan bila perlu blok overview.
  Frontend sengaja tidak menghitungnya sendiri: persentase yang dibulatkan
  bisa memberi kesimpulan berbeda dari penilaian server (99,996% terbaca 100).
- **Dampak**: kolom Realisasi di baris "Prosentase pencapaian terhadap target"
  berisi "—" sampai field ini ada.

### A5. Energi gabungan seluruh PLTA per bulan (review klien 13 Nov 2026)

- **Konteks**: Overview kini punya grafik **Energi seluruh PLTA** (batang =
  energi per bulan, garis = akumulasi; target / prediksi / realisasi).
  `GET /hydrology/monthly/chart` tanpa PLTA tidak memuat prediksi maupun energi
  per bulan, jadi frontend memanggil `GET /hydrology/monthly?tahun=` **per
  PLTA** (±18 permintaan) lalu menjumlahkannya di browser.
- **Permintaan**: satu endpoint gabungan per tahun — per bulan: jumlah target,
  prediksi, dan realisasi (bulanan dan akumulasi), plus jumlah PLTA yang
  mengisi tiap nilai (seperti `n_target` / `n_realisasi`).
- **Dampak**: tanpa itu grafik tetap jalan, tetapi lambat lewat jaringan yang
  pelan dan PLTA yang gagal dimuat hanya bisa dilewati.

### A6. Nama PLTA tanpa awalan di laporan Excel (review klien 13 Nov 2026)

> **Status 2 Des 2026**: Swagger **staging** menyebut `POST`/`PATCH /plta`
> membuang awalan `PLTA `/`PLTM ` otomatis. Belum jelas apakah nama yang sudah
> tersimpan ikut diganti, dan PLTMH/PB tidak disebut. Belum di prod.

- **Konteks**: klien meminta nomenklatur seragam — nama unitnya saja, tanpa
  PLTA / PLTM / PLTMH / PB. Di layar frontend sudah memangkas awalannya, tetapi
  laporan Excel dibuat server dari `nama` di data (mis. "PLTA PB Soedirman").
- **Pertanyaan**: nama di data diganti (oleh backend sekaligus, atau admin
  lewat **Katalog Data › PLTA › Ubah**), atau server memangkas awalannya saat
  membuat laporan?
- **Dampak**: sampai diputuskan, nama di Excel masih berbeda dengan di layar.

---

## B. Hak akses (Swagger tidak menyebut peran)

Sementara ini frontend memutuskan sendiri. Bila backend ternyata lebih ketat,
tombolnya tampil tetapi server membalas `403`.

| Endpoint                                                                        | Keputusan FE sekarang | Pertanyaan            |
| ------------------------------------------------------------------------------- | --------------------- | --------------------- |
| `PUT /dashboard/plta/{id}/daily/visibility` (sembunyikan/urutkan metrik harian) | Operator dan Admin    | Peran apa yang boleh? |
| `PATCH /tags/{id}/bounds` (batas valid tag)                                     | Operator dan Admin    | Peran apa yang boleh? |
| `POST`/`PATCH /plta`, `POST`/`PATCH /wilayah-sungai`                            | Admin saja            | Peran apa yang boleh? |

Catatan: `POST /tags` sudah jelas khusus admin di Swagger.

---

## C. Kerapian kontrak

| #   | Topik                                       | Keadaan sekarang                                                                                        | Permintaan                                                                |
| --- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| C1  | `ForecastPoint.value`                       | Swagger: wajib, `number`. Kenyataannya bisa `null` (run 1 Okt 2026 00.30 WIB mengirim 24 titik kosong)  | Tandai `value` boleh `null`                                               |
| C2  | `GET /forecasts/accuracy`                   | Respons ditulis sebagai objek bebas (`additionalProperties: true`)                                      | Tuliskan schema-nya (metrik, `n`, `per_versi`)                            |
| C3  | `POST /plta` dengan kode yang sudah dipakai | Respons yang terdokumentasi: 201, 400, 401, 403, 422, 500 — tidak jelas kode duplikat jatuh ke mana     | Sebutkan status dan bentuk pesannya                                       |
| C4  | `scale` dan `offset` pada tag               | Tidak ada deskripsi                                                                                     | Rumusnya `nilai × scale + offset`, atau urutan lain?                      |
| C5  | Nama parameter (`ParameterType`)            | Hanya kunci (`plan_outflow_hjv`, …) tanpa nama tampilan; frontend merumuskan nama sendiri               | Daftar nama resmi, atau `label` per parameter di API                      |
| C6  | `GET /dashboard/plta/{id}/timeseries.xlsx`  | `deprecated`; frontend masih memakainya sebagai cadangan untuk PLTA yang daftar trennya belum diatur    | Kapan endpoint ini dihapus?                                               |
| C7  | Koordinat PLTA                              | Per catatan frontend, kebanyakan masih `null`, sehingga PLTA itu tidak tampil di peta Overview          | Diisi backend, atau admin mengisinya lewat **Katalog Data › PLTA › Ubah** |
| C8  | Satuan energi hidrologi bulanan             | Swagger tidak menyebut satuan; frontend kini menulis **GWh** (besarnya ±29,5 per bulan untuk Soedirman) | ✅ Staging 2 Des 2026: GWh + field `satuan` (prod belum)                  |

---

## D. Tindak lanjut review klien 13 Nov 2026 (3 Des 2026)

Ringkasan:

| #   | Topik                                      | Jenis      | Yang diminta dari backend                               |
| --- | ------------------------------------------ | ---------- | ------------------------------------------------------- |
| D1  | Perubahan staging 2 Des ke prod            | Jadwal     | Kapan naik ke prod                                      |
| D2  | Status pencapaian realisasi                | Keputusan  | Apakah realisasi juga dinilai Tercapai / Tidak tercapai |
| D3  | `label_status` dan `satuan`                | Kontrak    | Teks tanpa "!", dan apakah satuan bisa selain GWh       |
| D4  | Nama PLTA yang sudah tersimpan             | Data       | Siapa yang mengganti, dan bagaimana awalan PB / PLTMH   |
| D5  | Inflow waduk dari formulasi masih N/A      | Data/rumus | Penyebab N/A dan cara memvalidasi hasilnya              |
| D6  | SWC Unit 3 tidak tampil, nilai SWC janggal | Data/rumus | Penyebab dan validasi rumus SWC                         |
| D7  | Mengubah SWC per unit dan rumus inflow     | Kontrak    | Format `swc_units` / `inflow_formula`, atau jalur lain  |
| D8  | Mengganti formulasi menjadi data sensor    | Penjelasan | Langkahnya, untuk Panduan dan pelatihan operator        |
| D9  | Forecasting memakai inflow sungai hulu     | Kelayakan  | Bisa atau tidak, dan apakah API-nya berubah             |

A5 (endpoint energi gabungan seluruh PLTA) **masih terbuka**: Swagger staging
2 Des belum menambahkannya.

### D1. Kapan perubahan staging 2 Des 2026 naik ke prod?

- **Konteks**: Swagger staging sudah memuat persentase realisasi ÷ target
  (bulanan, akumulasi, ringkasan overview), `satuan`, `label_status`, dan
  pemangkasan awalan nama PLTA. Swagger prod belum.
- **Yang dilakukan frontend**: field baru dibaca sebagai opsional. Di prod
  kolom Realisasi tetap "—" dan kartu Overview tanpa kolom **Realisasi seluruh
  PLTA**.
- **Pertanyaan**: kapan prod diperbarui? Setelah itu frontend menjadikan
  field-nya wajib, supaya perubahan kontrak berikutnya muncul sebagai galat.

### D2. Apakah realisasi juga dinilai Tercapai / Tidak tercapai?

- **Konteks**: klien meminta tanda seru (!) untuk yang belum tercapai. Swagger
  staging menulis `status_pencapaian_*` _"menilai PREDIKSI terhadap target"_;
  untuk realisasi hanya ada persentase.
- **Yang dilakukan frontend**: kolom Realisasi berisi persentase **tanpa**
  badge. Frontend sengaja tidak menilai sendiri dari angka yang dibulatkan
  (99,996% terbaca 100).
- **Pertanyaan**: memang disengaja tanpa status, atau akan ditambah
  `status_pencapaian_realisasi_*` (bulanan dan akumulasi), beserta
  `jumlah_tercapai` versi realisasi di ringkasan overview?

### D3. `label_status` dan `satuan`

- **`label_status`**: Swagger meminta teks status dirender dari server
  (`Tercapai` / `Tidak tercapai!`). Badge frontend sudah menggambar ikon seru
  sendiri, jadi teks server membuat tandanya dobel.
  - **Permintaan**: kirim teks tanpa "!" (tanda seru = urusan tampilan), atau
    setujui frontend tetap memakai teksnya sendiri.
- **`satuan`**: saat ini selalu `GWh` (energi) dan `%` (prosentase).
  - **Pertanyaan**: apakah nilainya bisa berubah per PLTA atau di masa depan?
    Bila tidak, frontend tetap memakai konstanta GWh dan `satuan` hanya
    dicocokkan.

### D4. Nama PLTA yang sudah tersimpan

- **Konteks**: Swagger staging menyebut `POST`/`PATCH /plta` membuang awalan
  `PLTA ` dan `PLTM ` secara otomatis. Itu hanya berlaku saat nama disimpan.
- **Pertanyaan**:
  1. Nama yang **sudah** tersimpan (mis. "PLTA PB Soedirman") diganti backend
     sekaligus, atau admin mengubahnya satu per satu lewat **Katalog Data ›
     PLTA › Ubah**?
  2. Awalan `PB` dan `PLTMH` tidak disebut. "PLTA PB Soedirman" menjadi
     "PB Soedirman", bukan "Soedirman". Disengaja?
- **Dampak**: laporan Excel memakai nama dari data, jadi sampai nama diganti,
  awalannya masih muncul di Excel walau di layar sudah tidak.

### D5. Inflow waduk dari formulasi masih N/A

- **Konteks**: klien meminta Inflow Waduk memakai formulasi. Di Hidrologi
  Harian barisnya masih N/A, dan klien meminta hasil formulasinya divalidasi.
- **Pertanyaan**:
  1. Rumus inflow mana yang berlaku per PLTA (`plta.constants.inflow_formula`)
     dan masukan apa yang belum tersedia sehingga hasilnya N/A?
  2. Apakah kasus itu ikut disebut di `pending_formulas` respons harian?
     Frontend menampilkan banner dari field itu.
  3. Bagaimana hasilnya divalidasi (dibandingkan dengan perhitungan manual
     operator, atau data historis)? Klien ingin melihat buktinya.

### D6. SWC Unit 3 tidak pernah tampil, dan nilai SWC janggal

- **Konteks**: di panel hilir Soedirman, SWC Unit 3 selalu `0 m³/kWh`
  sementara Unit 1 dan 2 berisi (±4,5 dan ±3,1). Pada tangkapan layar lain di
  review, SWC Unit 3 dan 4 bernilai 45,09 dan 33,75 m³/kWh, padahal Unit 1, 2,
  dan SWC Acuan ±1,6–1,9.
- **Pertanyaan**:
  1. Kenapa SWC Unit 3 nol: unitnya tidak beroperasi, tag-nya belum ada, atau
     rumusnya tidak berjalan untuk unit itu?
  2. Rumus SWC per unit yang dipakai server apa, dan sudah divalidasi dengan
     data operator?
  3. Nilai 33–45 m³/kWh itu wajar, atau tanda rumus/satuan yang keliru?

### D7. Mengubah SWC per unit dan rumus inflow dari aplikasi

- **Konteks**: klien bertanya cara mengubah SWC. **SWC Acuan** sudah bisa
  diisi lewat **Edit data** (`const_swc`). SWC per unit (`swc_units`) dan rumus
  inflow (`inflow_formula`, `inflow_projection_source`) menurut Swagger hanya
  bisa diubah lewat `PATCH /plta`, dan frontend belum punya layarnya. Frontend
  juga tidak pernah mengirim `constants`, karena server menimpanya utuh.
- **Pertanyaan**:
  1. Bentuk `swc_units` dan `inflow_formula` itu apa (struktur, satuan, nilai
     yang sah)? Swagger hanya menyebut namanya.
  2. Bisakah `PATCH /plta` menerima perubahan **satu kunci** `constants` tanpa
     menimpa kunci lain? Tanpa itu satu layar kecil bisa menghapus konstanta
     yang tidak ditampilkannya.
  3. Atau SWC per unit lebih tepat lewat `POST /telemetry/upload`
     (`const_swc_unit_<n>`), supaya tercatat di jejak audit seperti konstanta
     lain?
  4. Siapa yang boleh mengubahnya: admin saja, atau operator juga?

### D8. Cara mengganti formulasi menjadi data sensor

- **Konteks**: klien minta diajari bila suatu saat sebuah metrik (mis. Inflow
  Waduk) berpindah dari formulasi ke data sensor.
- **Pertanyaan**: langkahnya bagaimana?
  1. Cukup menambah tag `opcua` dengan parameter dan station yang sama lewat
     **Katalog Data › Tag & Parameter**?
  2. Bila formulasi dan sensor sama-sama ada, mana yang dipakai panel?
  3. Apakah tag formulasinya perlu dinonaktifkan, dan riwayat datanya tetap
     terbaca di Tren?
- **Dampak**: jawabannya akan ditulis di Panduan dan dipakai untuk pelatihan
  operator.

### D9. Forecasting memakai inflow sungai hulu

- **Konteks**: klien bertanya apakah prediksi bisa ditambah data inflow sungai
  hulu. Panel harian sudah punya **Debit Sungai Hulu** (`debit_sungai_hulu`,
  jumlah debit stasiun AWLR).
- **Pertanyaan**:
  1. Apakah debit sungai hulu bisa dipakai sebagai masukan model inflow / TMA
     Soedirman, dan berapa lama data historisnya cukup untuk melatih?
  2. Apakah ada perubahan API (parameter baru di `GET /forecasts`, atau
     keterangan masukan model di respons) yang perlu disiapkan frontend?
