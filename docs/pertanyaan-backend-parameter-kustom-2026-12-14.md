# Pertanyaan untuk Backend: parameter kustom dan variabel rumus

Disusun 14 Des 2026 oleh tim frontend (tele-frontend-v2 Svelte), dicocokkan
dengan Swagger `192.168.105.99:8000/docs` pada hari yang sama.

Latar belakangnya dua permintaan tim di menu **Katalog Data › Tag & Parameter**:

1. Di form **Tambah parameter**, isian **Parameter** bisa diketik bebas, tidak
   hanya dipilih dari daftar.
2. Variabel **Rumus kustom** dipilih dari tag yang ada di PLTA itu, bukan dari
   seluruh daftar parameter.

Poin 2 **sudah dikerjakan FE** dengan kontrak sekarang (bagian B hanya
meminta konfirmasi). Poin 1 **tidak bisa** tanpa perubahan backend (bagian A).

---

## A. Parameter dengan nama sendiri

### Kontrak sekarang

- `POST /tags`: bidang `parameter` bertipe enum `ParameterType` (51 kunci:
  `water_level`, `inflow`, …, `plan_outflow_flushing`, `rumus`). Kunci di luar
  enum ditolak `422`.
- `GET /parameter`: nama, satuan, dan kelompok **setiap kunci enum**. Kata
  Swagger: _"berubah hanya saat rilis"_.
- `VariabelDeret.parameter` (variabel rumus) juga bertipe `ParameterType`.
- Satu-satunya cara membuat deret "baru" saat ini adalah **Rumus kustom**
  (`parameter: "rumus"`, `station` = kode bebas yang cocok dengan
  `pola_kode`). Tag dengan protokol lain tidak bisa memakai kode bebas.

Karena itu FE tidak bisa sekadar mengganti dropdown dengan isian ketik:
apa pun yang diketik di luar 51 kunci itu pasti ditolak server.

### Pertanyaan

| #   | Pertanyaan                                                                                                                                                                                                                  |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | Apakah parameter kustom akan didukung? Kalau ya, lewat jalur apa: endpoint baru (mis. `POST /parameter` berisi kunci, nama, satuan, kelompok), atau `POST /tags` langsung menerima kunci bebas dan mendaftarkannya sendiri? |
| A2  | Aturan kuncinya: pola karakter (huruf kecil + `_`?), panjang maksimal, dan harus unik secara **global** atau **per PLTA**? Apakah kunci baru boleh bertabrakan dengan nama tampilan parameter resmi?                        |
| A3  | Bidang apa yang wajib: nama tampilan, satuan, kelompok (`telemetri` / `rencana` / `konstanta` / …), panel harian (`hulu` / `dam` / `hilir`)?                                                                                |
| A4  | Apakah parameter kustom ikut muncul di `GET /parameter`, panel Hidrologi Harian, daftar dan data Tren, laporan Excel, WebSocket monitoring, dan sebagai variabel rumus (`VariabelDeret.parameter`)?                         |
| A5  | Apakah parameter kustom bisa diganti namanya atau dihapus? Apa yang terjadi pada tag, riwayat bacaan, daftar tren, dan rumus yang memakainya (ditolak `409` seperti hapus tag yang masih dibaca rumus?)                     |
| A6  | Protokol apa saja yang boleh memakai parameter kustom: semuanya (`opcua`, `modbus`, `sql`, `rest`, `upload`) atau hanya sebagian?                                                                                           |
| A7  | Siapa yang boleh membuatnya: hanya `admin`, sama seperti `POST /tags`?                                                                                                                                                      |
| A8  | Kalau parameter kustom **tidak** akan didukung, apakah jalan yang disarankan memakai Rumus kustom (kode bebas di `station`)? Kalau ya, FE akan mengarahkan pengguna ke sana dan isian ketik tidak dibuat.                   |

Usulan FE bila A1 = ya: dropdown **Parameter** tetap ada, ditambah pilihan
**"Parameter baru…"** yang membuka isian kunci, nama, dan satuan. Dengan begitu
parameter resmi tidak ikut diketik ulang dengan ejaan berbeda (`water_level`
vs `waterlevel`).

---

## B. Sumber variabel Rumus kustom

### Sudah dikerjakan FE (14 Des 2026)

Pilihan variabel diambil dari `GET /plta/{plta_id}/tags?enabled=true`, bukan
lagi dari `GET /parameter`. Setiap tag sudah membawa pasangan
(`parameter`, `station`) yang dibutuhkan `VariabelDeret`, beserta `label`
dan `unit`. Akibatnya:

- operator memilih mis. **"Unit PB01 · PB01"**, tidak lagi memilih
  parameter lalu mengetik station sendiri (salah ketik station = variabel
  selalu kosong);
- hasil rumus lain (tag `derived` ber-`parameter: "rumus"`) ikut muncul,
  sehingga kode rumus juga tidak perlu diketik;
- variabel yang sudah tersimpan tetapi tag-nya kini nonaktif atau terhapus
  tetap ditampilkan di mode Ubah, ditandai **(bukan tag aktif)**, supaya rumus
  lama bisa disimpan ulang tanpa kehilangan variabel;
- pilihan **Lainnya** tetap membuka isian parameter + station manual untuk
  deret yang tidak punya tag (menunggu jawaban B2).

`GET /trends/plta/{plta_id}/catalog` sudah dipertimbangkan, tetapi isinya
kunci metrik panel (`tma_waduk`, `inflow`) dengan `jenis` cara hitung, bukan
pasangan (`parameter`, `station`), jadi tidak bisa langsung menjadi
`VariabelDeret`.

### Pertanyaan

| #   | Pertanyaan                                                                                                                                                                                                                                                                                            |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | Apakah `GET /plta/{id}/tags?enabled=true` sumber yang tepat untuk pilihan variabel? Atau ada deret sah yang **tidak** punya tag?                                                                                                                                                                      |
| B2  | Metrik panel yang dihitung server — inflow, volume efektif, head, total outflow — apakah disimpan sebagai deret (`parameter`, `station`) dan sah menjadi variabel? Kalau ya, dengan `station` apa, dan bisakah ia ikut di daftar tag (atau endpoint terpisah, mis. `GET /tags/rumus/deret?plta_id=`)? |
| B3  | Tag **nonaktif**: deretnya tidak di-poll lagi. Apakah rumus yang membacanya ditolak saat disimpan, atau hanya bernilai `kosong`? FE berencana tidak menawarkannya untuk variabel baru.                                                                                                                |
| B4  | `GET /plta/{id}/tags` maksimal `limit=200` per halaman. Berapa jumlah tag terbanyak per PLTA saat ini? Kalau di bawah 200, FE cukup memuat satu halaman.                                                                                                                                              |
