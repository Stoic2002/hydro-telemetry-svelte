# tele-frontend-v2 (Svelte)

Dashboard monitoring & telemetering PLTA (klien: IP Mrica, wilayah Jawa Tengah).
SvelteKit 2 + Svelte 5 runes + Vite + Tailwind 4, mode **SPA**. TanStack Query
untuk server state, runes untuk session state, Zod untuk validasi kontrak API.

Penulisan ulang dari versi React di `../tele-frontend-v2`. Kalau ragu bagaimana
sesuatu seharusnya berperilaku, berkas React-nya masih ada di sana dan boleh
dibaca sebagai rujukan.

Dokumen yang sudah ada — baca dulu sebelum mengubah apa pun:

- `README.md` — tech stack, env var, cara jalan, deployment
- `docs/architecture.md` — layer, dependency direction, struktur feature
  (WAJIB dibaca sebelum menambah folder/file baru)
- `docs/redesign.md` — bahasa visual yang berlaku sejak 22 Des 2026 (susunan
  dan ukuran, rujukan `anthropic.com`; warna dan font tetap), beserta daftar
  phase-nya. WAJIB dibaca sebelum menyentuh UI.
- `docs/design-system.md` — rujukan lama (dari `app.uniswap.org`); masih berlaku
  untuk warna dan tipografi, kalah oleh `redesign.md` bila berbeda. Token warna, tipografi, dan penyimpangan
  yang disengaja dari dokumen itu ada di `src/routes/layout.css` (blok
  `@theme` dan komentarnya). `system-style-design-guide.md` dihapus 17 Des
  2026 atas keputusan user; jangan dibuat ulang.

File ini hanya berisi hal yang tidak tertulis di dokumen-dokumen itu.

## Cara kerja & komunikasi

- Bahasa Indonesia.
- Runtime & package manager: **Bun**, bukan npm/yarn. `bun install`, `bun run dev`,
  `bun run check`.
- **Jangan menjalankan dev server sendiri.** User menjalankannya di
  `localhost:5173` dan akan bilang "gunakan localhost:5173" ketika sudah siap.
  Verifikasi lewat URL itu.
- Untuk pekerjaan besar: buat rencana ber-phase, kerjakan **2 phase per request**,
  bukan sekaligus. User ingin melihat hasil bertahap.
- Kalau membandingkan/menganalisis banyak item, **sajikan dalam tabel**, bukan
  paragraf. User kesulitan membaca teks panjang.
- Sebelum menghapus/mengubah sesuatu yang berdampak, beri opsi + alasan, lalu
  tunggu keputusan user.

## Perintah

```bash
bun run check      # typecheck + lint + test + build — jalankan sebelum menyatakan selesai
bun run typecheck  # svelte-kit sync && svelte-check
bun run lint       # prettier --check && eslint
bun run format     # prettier --write
bun run test
```

## Jebakan khas Svelte di project ini

Hal-hal yang sudah pernah menggigit dan tidak akan terlihat dari membaca kode:

- **Parameter query harus accessor.** `createTrendQuery(() => input)`, bukan
  `createTrendQuery(input)`. svelte-query v6 membaca opsi lewat fungsi; nilai
  biasa akan membekukan query pada nilai render pertama.
- **Peringatan `state_referenced_locally` sering menunjuk bug nyata.** Sudah dua
  kali: `EditUserSheet` dan `TelemetryUploadSheet` hanya menangkap nilai awal
  prop, sehingga membuka panel untuk target berbeda menampilkan isian lama.
  Perbaikannya `$effect` yang menyetel ulang, bukan mematikan peringatannya.
- **`load` induk dan anak berjalan paralel.** `load` root yang menunggu
  `/auth/me` tidak membuat guard di bawahnya ikut menunggu. Guard yang membaca
  `authStore` harus `await authStore.initialize()` sendiri, dan `load` yang
  memanggil API harus `await parent()`. Pernah membuat setiap refresh browser
  terlempar ke Overview.
- **`$effect` yang menjalankan mutation harus `untrack`.** `mutateAsync`
  membaca status mutation, jadi effect-nya ikut bergantung pada status itu dan
  berjalan lagi setiap kali status berubah. `TagTestSheet` (15 Des 2026) menguji
  ulang tanpa henti dan tertahan di "Menguji sumber…".
- **Fokus awal `Sheet` jatuh ke panelnya, bukan ke elemen pertama**
  (`onOpenAutoFocus`, 22 Des 2026). Elemen pertama sering ikon (i) di
  keterangan, dan fokus membuka tooltip-nya sampai menutupi isian.
- **`jsdom` di-pin ke `26.1.0`.** Versi 30 mensyaratkan Node ≥ 22; mesin dev
  memakai Node 20 dan seluruh test DOM gagal dengan
  `webidl.util.markAsUncloneable is not a function`.
- **Uji komponen butuh `resolve.conditions: ['browser']`.** Tanpa itu Svelte
  ter-resolve ke build server dan `mount()` tidak tersedia. Sudah disetel di
  project uji `client` pada `vite.config.ts`.
- **Aturan lint `svelte/prefer-svelte-reactivity`** menolak `new Map()`,
  `new URL()`, `new Date()`, dan `new URLSearchParams()` yang dimutasi. Di
  beberapa tempat itu false positive — objek sekali pakai yang tidak pernah
  dibaca ulang dari template. Yang sudah dinonaktifkan per baris punya alasan
  tertulis di kodenya; jangan menonaktifkan yang baru tanpa alasan yang sama
  jelasnya.
- **`svelte/no-navigation-without-resolve` dimatikan** di `eslint.config.js`.
  Aplikasi disajikan nginx di root domain dan `paths.base` kosong. Kalau nanti
  pindah ke sub-path, aturan ini harus dinyalakan lagi lebih dulu.
- **`$app` bukan alias yang boleh dipakai** — nama itu milik SvelteKit. Karena
  itu composition root tinggal di `src/core` dengan alias `$core`, bukan
  `src/app`. Alias project: `$api`, `$components`, `$core`, `$features`,
  `$shared`. `$lib` juga tidak dipakai; `src/lib` sudah dihapus.

## Domain

- **Wilayah Sungai (WS) 1 : N PLTA. Satu PLTA hanya punya satu `ws_id`.**
  Ini pernah salah dimodelkan sebagai many-to-many.
- Role: `admin`, `operator`, `viewer`. Role `viewer` tidak boleh melihat menu
  Upload dan Katalog Data, dan **tidak bisa mengubah data** di Hidrologi Harian
  maupun Bulanan: tombol "Input data"/"Edit data" beserta form isiannya tidak
  dirender (`canEditHydrologyData`). Halamannya sendiri tetap terbuka untuk
  dibaca.
- Menu: Overview (peta Jawa Tengah), Telemetering, Forecasting, Tren & Grafik,
  Laporan, Upload, Katalog Data, dan User Management. **Panduan dan Profil Saya
  tidak ada di daftar menu** — keduanya dibuka lewat menu akun (klik nama di
  dasar sidebar), bersama Keluar.

## Backend & integrasi

- Base URL lewat `VITE_API_BASE_URL`. Alamat backend **sering berganti**
  (tunnel trycloudflare / IP LAN seperti `192.168.105.99:8000`). Kalau host baru
  perlu diakses dev server, tambahkan ke **`VITE_DEV_ALLOWED_HOSTS`** di
  `.env.local` — bukan ke `vite.config.ts` seperti dulu.
- **Staging dan production memakai proxy, bukan URL absolut**: `.env.staging`
  dan `.env.production` berisi `VITE_API_BASE_URL=/`, dan service-nya
  menjalankan `static-server.ts --api http://127.0.0.1:18000` (staging) atau
  `:8000` (production). Server punya dua alamat: LAN `192.168.105.99` dan
  Tailscale `100.94.60.11`. Dulu bundle menunjuk IP Tailscale, sehingga pengguna
  VPN bisa login tetapi pengguna WiFi kantor (`10.8.51.x`) tidak.
- **ufw di server menolak semua koneksi masuk secara bawaan.** Port frontend
  harus dibuka untuk subnet pengguna, dan WiFi kantor ada di `10.8.51.0/24`,
  bukan `192.168.105.0/24`. Lewat VPN port yang tertutup pun tetap bisa dibuka
  (Tailscale memasang aturan iptables sendiri), jadi "bisa lewat VPN" tidak
  membuktikan port-nya terbuka. `curl` dari server itu sendiri juga tidak
  membuktikan apa-apa karena lewat loopback. Blokir terlihat di
  `sudo journalctl -k | grep "DPT=<port>"` beserta IP asalnya.
- Swagger backend ada di `<base>/docs`. Kalau user bilang "ada update dari
  backend", cek Swagger dan bandingkan query param / request body / response
  dengan schema Zod.
- Auth: `POST /api/v1/auth/login` dengan **`x-www-form-urlencoded`** (username,
  password), `/auth/refresh`, `/auth/me`. **Logout sekarang dicabut di server**
  (9 Okt 2026; dulu murni sisi klien karena endpoint-nya belum ada):
  `authStore.logout()` membersihkan sesi lokal **lebih dulu** lalu mengirim
  `POST /auth/logout` dengan access token di header **dan** `refresh_token` di
  badan (tanpa refresh token sesi bisa hidup lagi 7 hari). Galat dan waktu
  tunggu > 3 dtk diabaikan — server selalu membalas 204, dan keluar tidak boleh
  bisa gagal. **Keluar dari semua perangkat** (Profil Saya,
  `POST /auth/logout-all`) justru harus berhasil dulu: bila gagal, sesi lokal
  dipertahankan dan galatnya tampil. Admin bisa **Cabut sesi** user lain di
  User Management (`POST /users/{id}/revoke-sessions`; akunnya tetap aktif).
- **Sesi habis (13 Okt 2026)**: guard membawa halaman asal ke
  `/login?kembali=<path>` dan login kembali ke sana (`safeReturnPath` hanya
  menerima `/dashboard…`). Guard `load` hanya berjalan saat berpindah halaman,
  jadi `dashboard/+layout.svelte` punya `$effect` yang mengantar ke login begitu
  sesi turun di tengah pemakaian — kecuali `authStore.endedByUser` (tombol
  Keluar). `?sesi=habis` menampilkan "Sesi Anda sudah berakhir". Token yang
  ditolak saat pemulihan **tidak** menyetel `authStore.error`; dulu layar login
  langsung menampilkan "Username atau password salah".
- **Sesi dibagi ke tab baru (12 Nov 2026, temuan QA T1)**: token tetap di
  `sessionStorage` (menutup semua tab = keluar), tetapi tab tanpa sesi bertanya
  lewat `BroadcastChannel` `tele.auth.events` (`session-request` →
  `session-share`, tunggu ±300 ms di `authStore.initialize`). Refresh yang
  merotasi token menyiarkan `session-rotated` beserta refresh token lamanya;
  hanya tab yang memegang token lama yang sama yang ikut berganti — tab yang
  login dengan akun lain tidak tersentuh. Tanpa siaran itu tab kembar memegang
  refresh token basi, refresh-nya ditolak, dan logout menyebar ke semua tab.
  **Sejak 22 Des 2026** tab yang refresh-nya kalah cepat memakai token tab lain
  (dulu `null` → simpan data gagal 401), dan tab yang refresh token-nya ditolak
  bertanya dulu lewat `session-successor-request` (±300 ms). Sesi yang
  benar-benar habis menyiarkan `session-ended` beserta refresh token-nya, jadi
  tab berakun lain tidak ikut keluar; `logout` (tombol Keluar) tetap untuk semua
  tab.
- **Realtime tidak pernah menyerah (22 Des 2026)**: sesudah 8 kegagalan status
  `error` dan tombol "Hubungkan ulang" tampil, tetapi percobaan jalan terus
  tiap ±30 detik, dan langsung saat jaringan kembali (`online`). Penutupan
  berkode 1000 dari server juga disambung ulang.
- **Pengalihan selalu dijelaskan (13 Nov 2026, QA T2)**: PLTA tak dikenal di
  URL (bentuk rusak atau `404`) dan halaman yang tidak tersedia untuk role
  dialihkan ke Overview lewat `redirectWithNotice` (`core/guards.ts`), yang
  memasang toast lebih dulu — dulu pengalihannya diam-diam.
- **Pesan galat server** melewati `localizeServerMessage`
  (`api/http/server-message.ts`): potongan bahasa Inggris dari pustaka Python
  ("File is not a zip file") diganti kalimat Indonesia, dan teks status HTTP
  ("Bad Request", "Conflict") hanya cadangan terakhir (QA T18).
- Realtime: `wss://<host>/api/v1/ws/monitoring?plta_id=${pltaId}` dengan token
  lewat **subprotocol** `new WebSocket(url, ['bearer', accessToken])` (13 Des
  2026; `?token=` usang karena tercatat di log proksi). Proxy
  `deploy/static-server.ts` meneruskan `Sec-WebSocket-Protocol` ke backend dan
  menjawab `bearer` — tanpa jawaban itu browser menolak jabat tangan, jadi
  **service staging/prod harus di-restart dengan proxy baru** bersamaan dengan
  bundle baru.
- Upload Excel: kirim file mentah ke server. **Jangan parsing Excel di frontend** —
  ini perubahan dari implementasi awal yang parsing di klien.
- Endpoint yang sudah diputuskan **tidak dipakai**: legacy, auth LDAP, opc-tools,
  alerts, report-ROH, dan upload RTOW. Fitur "monitoring" lama sudah diganti
  "telemetering".

## Perilaku fitur yang sudah diputuskan

- **Telemetering**: kondisi hidrologi harian selalu ambil hari ini (tanpa pemilih
  tanggal); tombol "Input data" berubah jadi "Edit data" bila datanya sudah ada;
  ada **gambar statis bendungan** dengan overlay SVG penanda hulu / dam / hilir.
  Gambarnya di-host sendiri di `features/plta/dam/<nama>.avif` (diimpor lewat Vite supaya ber-hash dan di-cache setahun — dari `static/` server mengirimnya `no-store`, 18 Des 2026; logo ikut ke `shared/assets/`) dan posisi penanda
  ditulis sebagai persen (`xPercent`/`yPercent`) di
  `features/plta/dam-imagery.ts`. Dulu citra Esri World Imagery di-_export_ on
  demand: setiap kali halaman dibuka browser menembak server pihak ketiga di
  luar jaringan dan menunggu JPG 1600x1000 di-render di sana — lambat lewat LAN
  dan tunnel, dan gagal total kalau internet putus. Sekarang citra yang sama
  diambil **sekali** lalu disimpan. Orientasi ditentukan saat menyimpan berkas,
  bukan di kode — kalau sebuah berkas diputar, anchor dan bentuk `field` tiap
  zona harus dihitung ulang terhadap bingkainya. Rasio bingkai juga **per
  bendungan** (field `frame`), bukan konstanta. Arsiran zona punya dua bentuk:
  `ellipse` (pendekatan kasar) dan `outline` (batas sesungguhnya). Soedirman
  memakai `outline` hasil telusur dari citranya sendiri — air diklasifikasi per
  warna lalu konturnya disederhanakan — sehingga arsiran berhenti tepat di garis
  pantai waduk. **Seluruh 18 PLTA prod sudah punya citra dan `outline`.** Lima yang menyusul 13 Des 2026 (Tapen, Siteki, Plumbungan, Gunung Wugul, Lambur) belum dikonfirmasi tim — saluran dan sungainya digambar manual dari garis tengah yang dilebarkan, hanya waduk dan teluk Tapen yang hasil flood fill; bingkainya ±1,2 km di sekitar koordinat PLTA dari backend, arah aliran dari ketinggian SRTM, dan gedung PLTM-nya belum ditemukan. Siteki dan Plumbungan berada pada satu saluran irigasi (±670 m terpisah); Tapen di teluk barat Waduk Mrica, dan hubungannya dengan saluran itu belum terlihat jelas. Air yang
  jelas ditelusuri otomatis (flood fill warna dari titik benih); tanggul,
  gedung PLTA, dan perairan yang berkabut, berbuih, atau tertutup hutan
  digambar manual di atas grid persen. **Lima batas ditelusuri
  ulang 22 Des 2026** (Soedirman, Wonogiri, Kedungombo, Gunung Wugul, Lambur;
  seluruh penanda kini di dalam zonanya, dijaga uji `dam-imagery.test.ts`).
  Zona digambar warna tipis + garis tepi utuh; garis arsiran hanya di zona yang
  disorot. Belum terjawab tim: zona Bendungan Tapen berada di atas kolam air,
  dan apakah genangan barat tanggul Wonogiri termasuk Hulu. Sidorejo, Klambu, dan Pejengkolan bendung, bukan bendungan waduk.
  Garung, Jelok, Timo, Ketenger, dan Tulis memakai saluran/terowongan panjang,
  jadi bingkainya 2,4–6,6 km dan "hilir" = gedung PLTA (kecuali Tulis, yang
  gedungnya belum ditemukan). Rantai Timo: Rawa Pening → Bendung Tuntang →
  PLTA Jelok → Kolam Tando → terowongan ±4 km → PLTA Timo. Bendung Sidorejo
  tidak ada di OpenStreetMap — posisinya dikenali dari citra di Kali Serang
  dekat Desa Ngleses, Juwangi, dan belum dikonfirmasi tim. Citra diambil dari
  endpoint `export` Esri World Imagery (utara di atas, 1600x1000), dengan posisi
  dari OpenStreetMap — waktu itu koordinat PLTA di backend kebanyakan masih
  `null` (per 9 Des 2026 ke-18 PLTA di prod sudah berkoordinat).
  Berkasnya **AVIF** (total ±3,1 MB untuk 18 PLTA, separuh JPG dengan kualitas setara; WebP 1,2× lebih besar),
  di-encode dari unduhan Esri asli, bukan dari JPG yang sudah dikompresi.
  AVIF butuh Chrome 85+, Firefox 93+, Safari 16.4+, atau Edge 121+; browser
  yang lebih tua memicu `onImageError` dan jatuh ke skema generik. `<picture>`
  tidak bisa dipakai karena gambarnya `<image>` di dalam SVG.
  **Buka peta satelit** di baris legenda, di luar citra (22 Des 2026; dulu
  melayang di pojok citra dan menimpa penanda Hilir Jelok).
  Tidak ada overlay keterangan di atas citra: kotak nama bendungan + kredit
  sumber sudah dihapus atas permintaan tim
  karena dinilai mengganggu, jadi **isinya masih citra Esri tapi kreditnya tidak
  ditampilkan** — mengganti berkasnya dengan foto milik PLN menyelesaikan itu.
  Kalau `getDamImagery()` null atau gambarnya gagal dimuat, halaman jatuh ke
  skema generik, jadi PLTA tanpa gambar tetap aman.
  **Tinggi wadah citra per bendungan (14 Nov 2026)**: `fitDamFigureHeight`
  memilih tinggi serendah mungkin (min. **420 px**, maks. **520 px** sejak 13
  Des 2026 — dulu 380/480, dan sebelum 2 Des 2026 min. 260 px) tanpa memunculkan bilah gelap di
  kiri-kanan, dihitung dari sebaran tegak ketiga penanda. Di laptop 1366×768
  Soedirman, Kedungombo, Tulis, Sidorejo, Klambu, Wadaslintang, dan
  Pejengkolan memakai tinggi minimum (Soedirman semula 443 px dan angka pertama panel
  baru terlihat setelah menggulir); Garung, Timo, Sempor, dan Ketenger memakai maksimum
  karena penandanya tersebar tegak. **Jangan** memendekkan wadah lewat CSS
  saja: `fitDamViewBox` akan memperkecil citra dan bilah gelapnya sampai 59%.
- **Umur pembacaan sensor** (Hidrologi Harian): "Realtime aktif" hanya berarti
  WebSocket terbuka, bukan sensornya masih mengirim. Karena itu baris sensor
  diberi badge umur dari field `time` (angkanya diredupkan ke `text-muted` saat
  merah). **Ambangnya per kelompok interval sensor**, diukur dari data staging
  25 Sep 2026: bawaan kuning 30 / merah 60 menit (TMA tiap 1 menit, debit 6,
  suhu 10–23, pH/turbidity 1), sedangkan seluruh `curah_hujan*` dan
  `elevasi_sedimen` yang mengirim sekali per jam kuning 90 / merah 180. Satu ambang untuk semua
  membuat sensor per jam kuning 45 menit dari setiap jam. Hanya `source: measured` dan nilai realtime;
  formula, rencana, konstanta, dan realisasi yang punya tombol isian (diisi
  manual) sengaja dikecualikan. Banner ringkasan hanya memuat yang merah —
  yang kuning biasanya sekadar pengiriman tertunda. Jam halaman berdetak per
  menit, karena justru saat sensor diam tidak ada data baru yang memicu render.
  **Sensor bermasalah (6 Nov 2026)**: sejak Swagger 6 Nov, tag yang dinyatakan
  tidak sehat oleh OPC dikirim `quality: bad/uncertain` + `value: null`, dan
  pembacaan mustahil `quality: impossible`; panel harian hanya menerima `value:
null` untuk keduanya. Banner **"N sensor bermasalah"** (merah bila ada yang
  putus komunikasi, kuning bila hanya nilai tidak wajar) dibaca dari
  `createPLTASensorHealthQuery` — snapshot `/monitoring/.../latest` dengan
  kunci sendiri, disegarkan tiap menit, **bukan** `pltaLatest`: memuat snapshot
  ke `pltaLatest` akan menimpa nilai panel harian, dan status `bad` bertahan
  tanpa pesan realtime baru. Respons harian tidak menyebut sensor di balik tiap
  metrik, jadi peringatannya per sensor (nama dari `GET /parameter` + station),
  bukan per baris. Angka beku TMA Soedirman 30 Okt–6 Nov sudah dihapus backend.
- **Penyegaran panel harian (22 Des 2026)**: `GET …/daily` dimuat ulang tiap
  menit selama halaman Harian terbuka (`isLive`, `DAILY_REFRESH_MS`) dan saat
  tab kembali dibuka. Aliran realtime hanya menimpa tiga baris: TMA Waduk
  (`water_level` station `""`), TMA Tailrace, dan Debit Turbin total
  (`total_outflow` station `""`), dan hanya bila mutunya sah
  (`isUsableReading`) serta lebih baru dari nilai panel (`realtimeOverride`).
  **Jangan** mengambil station mana pun yang terbaru: total Soedirman pernah
  tampil 53,68 m³/s dari sensor unit bermutu `impossible`, padahal 95,32.
- **Tren & Grafik — daftar tren per PLTA (13 Okt 2026)**: admin mengatur item,
  urutan, grup, dan nama khusus lewat **Atur daftar tren** (sejak 15 Des 2026,
  permintaan Robi: pilih metrik lalu tombol **Tambah**, dan × membuang lewat
  `ConfirmDialog`)
  (`TrendListSheet`, `PUT /trends/plta/{id}/series`, `canConfigureDisplay` =
  admin). Seluruh grafik datang dari satu `GET …/data`; item segrup = satu
  grafik, satuan kedua di sumbu kanan (dipetakan ke ruang sumbu kiri,
  `axisMapping`), `sumber: plan` digambar bertangga (`stepCornerTimes` + `stepValueAt` — `d3-shape` bukan dependensi langsung; **sejak 13 Des 2026 rencana berhenti pukul 24.00 WIB** dan tidak berlanjut ke tanggal berikutnya, sesuai backend, dan nilainya diisi di setiap waktu grafik karena `Spline` memutus garis di waktu tanpa nilai — dulu rencana harian di antara titik per jam deret lain tampil terputus; sudut akhir hari dibatasi data terakhir deret lain supaya sumbu 24 jam tidak memanjang ke tengah malam), curah hujan tunggal sebagai batang — **batang di
  sumbu waktu wajib `xInterval` di `Chart`** (`barTimeInterval` di
  `shared/utils/chart.ts`); tanpa itu LayerChart menggambar setiap `<rect>`
  0×0 dan grafik hujan tampil kosong (temuan QA 4 Nov 2026). **Sejak 17 Des
  2026 semua titik di bawah `1d` berlabel akhir periodenya** dan deret
  diakhiri titik pada waktu permintaan (mis. 10:42), jadi batang per jam
  digambar ke kiri (titik 13:00 = 12:00–13:00), lebarnya dari titik tepat di
  pergantian jam saja, dan `xDomain` diisi `barTimeDomain`; batang per hari
  tetap ke kanan. Unduhan
  `data.xlsx`/`data.csv` di atas grafik (CSV diambil sebagai blob supaya BOM
  UTF-8 tetap ada). **Sejak 17 Okt 2026 hanya SATU grafik yang tampil**,
  dipilih lewat `?grafik=` (dulu seluruh grafik bertumpuk, dinilai boros).
  Pilihannya per grafik admin — grup tidak dipecah, tetapi isinya ditulis di bawah nama grup (22 Des 2026; klien mengira Kekeruhan Air Hilir tidak ada karena yang tampil hanya "Metrik A") dan pemilihnya berkolom cari (`SearchSelect`; nama metrik di dalam grup ikut dicari) — dan nilainya kunci
  metrik (`tma_waduk`), dicocokkan dengan item mana pun di grafik itu; tak
  dikenal = grafik pertama (`selectTrendChart`). Data diminta hanya untuk item
  grafik itu (`?item=` berulang; `url.ts` kini mengirim array sebagai
  parameter berulang, bukan `a,b`), sedangkan unduhan tetap seluruh daftar. Tanpa `?grafik=`, bawaannya grafik pertama yang memuat item
  `measured` (17 Okt 2026) — item `plan` seperti Target TMA sering kosong, dan
  dulu halaman dibuka dengan kotak "Belum ada data". Grafik TMA Waduk dan TMA
  Tailrace diberi **garis batas** (Limpas/MOL, maks. hilir) dari panel harian
  hari ini (`withTrendReferences`); batas yang lebih jauh dari selebar rentang
  data hanya ditulis di keterangan beserta jaraknya, supaya garis TMA tidak
  rata. Sumbu `mdpl` paling sempit **0,2 m** (`minimumAxisSpan`, keputusan
  tim 17 Okt 2026) — 4 cm dulu digambar setinggi grafik. TMA yang datar sama
  sekali juga selebar 0,2 m, bukan ±2% nilainya (±4,5 m menyeret garis MOL ke
  grafik 24 jam, T13). Warna deret tidak memakai token berurutan
  (`TREND_SERIES_COLORS`: token 1/2/4 serumpun biru, T14). Grafik beresolusi jam
  (24 jam, 7 hari) menyegarkan diri tiap 5 menit; jam halaman ikut berdetak
  karena rentangnya dibulatkan ke akhir jam berjalan. **Resolusi (14 Des 2026)**: 30 hari boleh **Per hari** (`1d`, bawaan) atau **Per jam** (`1h`,
  720 titik, batas server 5.000) lewat `?resolusi=`; 24 jam dan 7 hari selalu
  `1h` (`trends/trend-period.ts`). **PLTA yang `diatur: false` jatuh ke tampilan lama** di
  bawah ini (`ParameterTrendView`), supaya halamannya tidak kosong.
- **Tren & Grafik (cadangan, daftar belum diatur)**: hanya **satu** grafik dengan pemilih parameter (bukan 4
  grafik). Rentang default 24 jam; `?period=` berisi **kunci** (`24-jam`,
  `7-hari`, `30-hari`), bukan kalimat label — tautan lama
  `?period=7+Hari+Terakhir` tetap dikenali (QA T16, 13 Nov 2026), berlaku juga
  untuk daftar tren. Daftar parameter diambil dari API tags. Garis
  grafik menampilkan nilai saat di-hover. `agg` = penggabungan **antar-stasiun**, bukan antar-waktu: hanya
  `total_outflow` yang `sum`; curah hujan `avg` (rata-rata total antar-penakar —
  server sudah menjumlah per jam/hari per stasiun; `sum` dulu membuat hujan
  Soedirman ±4 kali lipat, 9 Nov 2026), sisanya `avg`; curah hujan digambar sebagai
  batang. **Pembanding periode** (`?compare=previous|last-year`, garis
  putus-putus di sumbu waktu yang sama) **dihapus 27 Okt 2026 atas keputusan
  rapat tim**, di tampilan cadangan maupun daftar tren; `?compare=` di tautan
  lama diabaikan dan dibersihkan saat filter lain diubah.
- **Laporan**: alur = pilih laporan → masuk daftar tabel → status `completed` →
  download. **Buat Laporan** tidak dirender untuk Viewer (`canCreateReports`;
  `POST /reports` hanya admin dan operator); Viewer tetap bisa mengunduh. Tombol **Excel per jam** di toolbar daftar (sheet; dulu kartu permanen
  "Unduh langsung" di atas daftar, diubah 23 Okt 2026): sejak 13 Okt
  2026 `GET /trends/plta/{id}/data.xlsx` (resolusi 1h, kolom = daftar tren PLTA,
  maks. 366 hari) bila daftar trennya sudah diatur; selain itu cadangan
  `GET /dashboard/plta/{id}/timeseries.xlsx?start=&end=` (**deprecated**, 13
  kolom mockup PBS, maks. 62 hari inklusif). Rentang yang pasti ditolak tidak
  dikirim — `features/reports/timeseries-range.ts`. **Sejak 15 Des 2026 Buat
  Laporan memakai rentang tanggal bebas** (Dari/Sampai tanggal + pintasan Bulan
  ini/Bulan lalu, bawaan awal bulan s.d. hari ini; dulu Bulan + Tahun): dikirim
  `YYYY-MM-DDT00:00:00` s.d. `T23:59:59` tanpa zona (= WIB), `type` hanya label
  riwayat (`parameterReportType`). Server tidak membatasi rentangnya; FE
  membatasi 366 hari (`MAX_PARAMETER_REPORT_DAYS`). Hanya parameter time series:
  konstanta (`const_*`, kelompok `konstanta`) **tidak ditawarkan** di Buat
  Laporan karena tak berdimensi waktu (T15, 12 Nov 2026). Daftar laporan
  pakai paginasi + search, tanpa tombol "Perbarui"; polling berhenti sendiri
  begitu tidak ada baris `pending`/`processing`.
- **Forecasting**: khusus PLTA Soedirman, tanpa pemilih PLTA. PLTA-nya
  **dicari dari katalog lewat nama** (`findForecastingPlant`: `soedirman` /
  `mrica`), bukan UUID tertulis — id Soedirman berbeda per environment (staging
  `4b4747da…`, backend lain `727c0a7e…`), dan dulu Forecasting di staging
  meminta prediksi untuk PLTA yang tidak ada. `/dashboard/forecasting` selalu
  mengalihkan ke Soedirman. Pilihan parameter dan horizon ada di URL
  (`?parameter=water_level&horizon=168`, QA T16). `points[].value` boleh `null` walau Swagger
  menyebutnya wajib: run 1 Okt 2026 00.30 WIB mengirim 24 titik kosong semua,
  dan halaman menampilkan "Prediksi terbaru belum berisi nilai", bukan galat
  kontrak. Sejak 4 Okt 2026 server menjamin angka finit (catatan backend C1);
  penerimaan `null` sengaja dibiarkan sebagai pengaman (keputusan 11 Des 2026). Badge **Kelayakan Prediksi** mengikuti `layak_disajikan`: **Layak**
  (hijau) / **Belum layak** (merah) / **Belum dinilai** — dulu `false` ditulis
  "Layak dengan catatan" (T27, 12 Nov 2026). Nama model teknis
  `plta-<uuid>-<parameter>-h<jam>` ditampilkan ramah (`formatForecastModelName`),
  nama aslinya di tooltip. **Akurasi prediksi yang tersaji** (`GET /forecasts/accuracy`, 9 Okt 2026) di dasar halaman: prediksi jatuh tempo 30 hari terakhir vs realisasi —
  MAE, RMSE, galat relatif, akurasi %, dan pecahan `per_versi` (kunci
  `fallback` = tanpa model). Schema Swagger-nya kini `LaporanAkurasi` (dulu
  objek bebas): hanya `n` yang wajib, jadi schema Zod yang toleran (metrik
  boleh hilang; `{n: 0, per_versi: {}}` = belum ada yang jatuh tempo) sudah
  sesuai. Rentangnya dihitung **sekali** per halaman dan dibulatkan
  ke jam (`forecastAccuracyWindow`) — rentang yang dihitung ulang tiap render
  mengubah kunci query dan memicu permintaan tanpa henti.
- **User Management**: limit paginasi 10 item. **Reset password** (6 Nov 2026): admin menetapkan password baru untuk user lain tanpa password
  lama (`POST /users/{id}/password`, `ResetUserPasswordSheet`); server ikut
  mencabut semua sesi user itu. Untuk akun sendiri tetap lewat Profil Saya.
- **Aksi baris di balik ⋯ (15 Des 2026, permintaan Robi)**: di Katalog
  Data (PLTA: Ubah/Konstanta/Skema debit, Tag admin: Ubah/Uji sumber/Hapus) dan User Management (Edit pengguna, Reset
  password, Cabut semua sesi, Hapus pengguna) memakai `OverflowMenu
size="sm"`; item `tone: 'danger'` merah dan dipisah garis. **Lihat
  Parameter** (semua peran), **Atur batas** (operator), dan **Profil Saya**
  (baris sendiri) tetap tombol karena tunggal; Wilayah Sungai tetap tombol
  **Ubah** (+ **Hapus** bila tanpa PLTA) karena paling banyak dua. Nama tombol di bawah ini kini
  nama item menunya.
- **Manajemen PLTA dan Wilayah Sungai (23 Okt 2026)** ada di **Katalog Data**,
  bukan menu baru: tombol **Tambah** di toolbar dan **Ubah** per baris pada tab
  Wilayah Sungai dan PLTA, khusus admin (`canManagePlants`, sesuai Swagger). Sheet-nya `PlantFormSheet` dan
  `RiverBasinFormSheet`; validasi murni di `features/plta/plant-form.ts`. Kode
  tidak bisa diubah (`PATCH` tidak menerimanya) dan harus sesuai pola Swagger
  6 Nov 2026 — PLTA `^[A-Z][A-Z0-9]*(-[A-Z0-9]+)*$`, WS `^WS-[A-Z0-9]+(-[A-Z0-9]+)*$`,
  huruf dibesarkan otomatis (`PLANT_CODE_PATTERN`/`RIVER_BASIN_CODE_PATTERN`).
  **Urutan PLTA (Swagger 12 Nov 2026)**: `urutan` (1 = teratas, `null` =
  paling akhir menurut kode) menentukan urutan SEMUA daftar dan unduhan PLTA;
  server sudah mengurutkan dan **FE tidak mengurutkan ulang** (daftar hujan
  terukur di peta dulu urut abjad, kini mengikuti katalog). Diisi lewat
  **Urutan (opsional)** di form PLTA, tampil sebagai kolom pertama tabel PLTA;
  PLTA lain tidak digeser otomatis, jadi dua PLTA bisa berurutan sama.
  PLTA tidak bisa dihapus — menonaktifkan lewat status. **Wilayah Sungai tanpa
  PLTA bisa dihapus** (`DELETE /wilayah-sungai/{id}`, 6 Nov 2026) untuk
  membereskan salah ketik kode; tombolnya hanya dirender bila jumlah PLTA-nya
  nol, dan server menolak `409` bila masih membawahi PLTA. `PATCH` hanya mengirim bidang yang berubah, dan
  **saat mengubah, hanya bidang yang berubah yang divalidasi**
  (`parsePlantEdit`/`parseRiverBasinEdit`): sebagian PLTA tersimpan dengan
  data yang tak lolos aturan form (mis. lintang tanpa bujur), dan dulu tombol
  Simpan mati tanpa pesan saat hanya mengubah status (laporan tim 27 Okt 2026).
  **`constants` tidak pernah dikirim lewat `PATCH /plta`**: server menimpanya
  utuh. **Sejak 10 Des 2026 konstanta diatur lewat tombol Konstanta** per baris
  PLTA (khusus admin, `PlantConstantsSheet` di `routes/dashboard/catalog`,
  `PATCH /plta/{id}/constants`): server mengubah per kunci, `null` menghapus,
  kunci di luar `KonstantaUbah` ditolak `422`. Logika murni di
  `features/plta/constants-form.ts` — hanya kunci yang diubah yang dikirim dan
  divalidasi; `swc_units`/`dmn_units` dikirim utuh, terurut nomor unit. Yang
  tampil nilai DASAR dari `GET /plta`; `const_*` yang diunggah menimpanya di
  panel, dan menyimpan kunci itu di sheet dicatat server sebagai unggahan
  terbaru (kedua jalan berakhir sama). Riwayatnya (`audit jenis=konstanta`,
  `rincian.sebelum/sesudah`) tampil ringkas di dasar sheet (`ConstantHistory`),
  bukan `UploadHistoryPanel` yang selebar 680 px. Kunci angka yang
  ditimpa `const_*` diberi keterangan **Berlaku** dari `plta.constants` di
  `GET /dashboard/plta/{id}/daily` (`overriddenConstants`). **Tambah parameter** (27 Okt 2026, rapat tim: hanya
  yang bukan formulasi) ada di tab Tag & Parameter, khusus admin:
  `TagFormSheet`, `POST /tags`, validasi murni di `features/plta/tag-form.ts`.
  **Protokol Formulasi (`derived`) ditawarkan sejak 9 Nov 2026** (dulu server
  menolaknya): jenis **Debit unit dari SWC** (`address: computed:swc`,
  parameter dikunci `total_outflow`, station `T<n>`, peringatan "tandai semua
  unit" tertulis langsung) dan **Rumus kustom** (`parameter: rumus`, `address:
rumus`, station = kode rumus dibesarkan otomatis, `rumus: {ekspresi,
variabel}`; editor `FormulaEditor`, logika murni `formula-form.ts`; kamus
  `GET /tags/rumus/kamus` dimuat hanya saat jenis ini dipilih; **Uji rumus** =
  `POST /tags/rumus/uji`, aturan sama persis dengan simpan). **Deret variabel
  dari tag aktif PLTA itu** (14 Des 2026, `GET /plta/{id}/tags?enabled=true`,
  `formulaSeriesOptions`): satu pilihan mengisi parameter + station, hasil
  rumus lain ikut, rumus yang sedang diisi tidak; deret tersimpan yang bukan
  tag aktif tetap tampil "(bukan tag aktif)"; **Lainnya** membuka isian
  parameter + station tangan untuk deret tanpa tag (pertanyaan BE B2 di
  `docs/pertanyaan-backend-parameter-kustom-2026-12-14.md`). Skala/offset
  derived wajib 1/0 dan disembunyikan. Bidang REST
  (`http_headers`, `value_path`, `timestamp_path`) hanya dikirim untuk `rest`
  karena server menolaknya di protokol lain. Nama dan satuan parameter dari
  `GET /parameter` (`tagParameterOptions`), dengan kuncinya di samping; satuan
  terisi otomatis selama belum diisi tangan. Parameter yang belum dikenal FE dilewati di data monitoring dan
  realtime, bukan menolak seluruh snapshot. `409` = kombinasi PLTA/parameter/station
  sudah ada; `400` membawa `detail.masalah[]`. **Ubah dan hapus tag (10 Des
  2026, admin)**: `TagFormSheet` dengan prop `tag` = mode Ubah
  (`PATCH /tags/{id}`, `parseTagEdit`): parameter, station, dan jenis
  formulasi terkunci, hanya bidang berubah yang dikirim dan divalidasi, dan
  pindah dari REST mengirim bidang REST `null` (server menilai keadaan akhir
  tag). Admin melihat menu ⋯ (Ubah, Uji sumber, Hapus), bukan **Atur batas** (yang tetap
  untuk operator). Hapus (`DELETE /tags/{id}`) lewat `ConfirmDialog`; riwayat
  bacaan tidak ikut terhapus, `409` = masih dibaca rumus kustom (pesan server
  menyebut kodenya). Petunjuk alamat dan peringatan "klien tidak menyala"
  (`aktif: false`, mis. Modbus di staging) dari `GET /protocol`. **Riwayat
  konfigurasi** (`audit jenis=tag`, `TagHistory`) di bawah tabel, semua peran.
  **Parameter kustom (Swagger 15 Des 2026, dokumen integrasi §12.1)** =
  parameter dengan nama baru: entri `kustom` di `GET /parameter`, ditaruh
  paling atas pilihan Parameter sebagai "(nama baru)". Nama (`label`) wajib,
  station = **KODE** (opsional; kosong = diturunkan server dari nama, huruf
  besar/angka/_ maks 32, dibesarkan otomatis, tidak bisa diubah), protokol
  Formulasi tidak ditawarkan, panel kosong = bawaan Bendungan. Data datang
  sebagai parameter `kustom` + station KODE (sudah di `MONITORING_PARAMETERS`)
  dan metrik/item tren `kustom:<KODE>`. `409` kini juga berarti node OPC UA
  sudah dipakai tag aktif lain; pesan server (menyebut tag itu) yang tampil.
  **Uji sumber REST/OPC UA** (sama-sama 15 Des 2026): tombol **Uji sumber** di
  `TagFormSheet` (`POST /tags/uji`, `parseTagSourceTest`; isian **Kunci
  daftar** = `list_key`, hanya untuk uji) dan ⋯ › **Uji sumber** per baris tag
  REST/OPC di Katalog untuk admin (`TagTestSheet`, `POST /tags/{id}/uji`).
  Hasil (`TagTestResult`): `pesan` server apa adanya + nilai, mentah, mutu,
  waktu sumber, cuplikan/daftar REST, status OPC. Gagal di sumber tetap `200`
  `berhasil: false`; `503`/`504`/`429` OPC punya pesan sendiri
  (`getTagTestErrorDetail`). OPC dibaca lewat sesi subscriber yang sudah ada
  (±14 dtk untuk node baru); `POST /opc/read`/`browse` jangan dipakai.
  OPC browse belum.
- **Overview**: peta Jawa Tengah dengan batas kabupaten/kota, garis aliran
  sungai, dan overlay **awan hujan Himawari-9** (NASA GIBS, kanal 13
  inframerah, tertinggal ~30–40 menit). Dulu RainViewer, tetapi RainViewer
  **tidak punya cakupan radar di atas Indonesia** — ubinnya selalu transparan
  dan peta cakupannya hitam di seluruh Jawa, jadi overlay-nya tidak pernah
  tampil sekalipun musim hujan. NASA IMERG ditolak karena tertinggal 3–4 jam.
  Ubin GIBS berupa gambar opak, jadi `components/map/cloud-mask.ts` membaca
  ulang warnanya menjadi suhu puncak awan lewat colormap GIBS dan hanya
  menggambar awan ≤ -32 °C. Ini perkiraan, bukan hujan terukur.
  Penanda PLTA yang jaraknya < 26 px **di layar** disebar melingkar dengan
  garis ke koordinat aslinya (`components/map/marker-spread.ts`, 13 Okt 2026);
  dihitung ulang saat ukuran peta berubah. Nama PLTA memilih satu dari
  delapan posisi (empat sisi + empat diagonal) di sekitar penandanya supaya
  tidak saling tindih (`components/map/marker-label-placement.ts`, QA T10;
  review klien 13 Nov 2026 menambah diagonal, jarak aman, peninjauan ulang
  beberapa putaran, dan **lebar terukur** lewat kanvas di `JavaMap` — jsdom
  tidak punya kanvas, jadi `getContext` di-stub `null` di `src/test/setup.ts`)
  — beda dengan `label-placement.ts`, yang menempatkan nama **kabupaten**.
  **Penunjuk utara** ("U") di pojok kiri bawah peta (review 13 Nov 2026).
  **Panel Awan Hujan dan Legenda di luar peta** (review 13 Nov 2026, dikerjakan
  2 Des 2026): kolom `<aside>` 232 px di kanan peta mulai `lg`, di bawah peta
  di layar lebih sempit. Dulu melayang di kanan atas peta, dan pusat proyeksi
  digeser ke kiri setengah lebar kolom (`horizontalShiftForWidth`, dihapus)
  supaya daratan tidak tertutup. Petanya kini sedikit lebih sempit.
  **Penanda menurut pencapaian dihapus (9 Des 2026, permintaan tim)**: sempat
  ada (14 Nov) penanda hijau/merah/cyan + strip "Pencapaian PLTA s.d. …" di
  dasar peta, dari `GET /hydrology/monthly` **per PLTA** (±18 permintaan tiap
  buka Overview, karena status per PLTA tidak ada di endpoint gabungan).
  Penanda kembali polos (cyan aktif, abu nonaktif) dan kartu sorot kembali
  memuat Koordinat; namanya tetap lewat `getPlantDisplayName`. Pencapaian per
  PLTA dibaca di kartu ringkasan. Bila dihidupkan lagi, minta dulu endpoint
  status per PLTA ke backend supaya tidak kembali ke 18 permintaan.
  **Nomenklatur nama PLTA** (review 13 Nov 2026): nama unitnya saja, tanpa
  PLTA/PLTM/PLTMH — `getPlantDisplayName` memangkas awalan itu, dan kalimat
  di layar tidak lagi menulis "PLTA {nama}". Backend sudah mengganti ke-18
  nama tersimpan (prod 6 Des 2026), jadi Excel dan layar sama. **"PB" tidak
  dipangkas sejak 11 Des 2026**: "PB Soedirman" adalah nama di daftar client
  16 Nov dan di Excel (catatan backend D4); dulu layar menulis "Soedirman".
  **Hujan terukur** (penakar ARR milik PLTA, `features/monitoring/rainfall.ts`)
  melengkapinya: cincin biru di penanda PLTA, makin lebat makin besar dan pekat dalam tiga tingkat (`RAIN_LEVELS`: < 5, 5–10, ≥ 10 mm/jam; 22 Des 2026) + daftar di panel (PLTA tanpa
  koordinat tetap masuk daftar). Per 25 Sep 2026 hanya Soedirman (4 stasiun
  OPC), Sidorejo, dan Wadaslintang yang punya penakar. **Sejak 11 Des 2026**
  angkanya **total per jam** dari `/trends?resolution=1h` per stasiun (catatan
  backend A3: ARR PBS = akumulasi mm sejak awal jam, reset tiap jam; `/trends`
  1h sudah menjadikannya total). Yang tampil = yang lebih besar antara jam
  berjalan (ditulis "11:00–sekarang", total sementara) dan jam lengkap
  sebelumnya, beserta **kategori intensitas BMKG** per jam (`rainIntensity`:
  Sangat ringan < 1 · Ringan 1–5 · Sedang 5–10 · Lebat 10–20 · Sangat lebat
  > 20 mm/jam; "Sangat ringan" keputusan tim). Dulu nilai mentah diringkas
  > dengan maksimum 60 menit bergulir, yang bisa mencampur dua jam. Penakar
  > mengirim 0 tiap jam saat kering, sehingga "tidak ada pembacaan > 3 jam"
  > tampil **Tidak diperbarui**, bukan "tidak hujan". Bug waktu tertinggal di
  > snapshot `/latest` sudah diperbaiki backend 4 Okt 2026; bukti "masih
  > mengirim" tetap dipadukan dengan jam berdata di `/trends`.
  > **Titik `1h` berlabel AKHIR jam sejak 17 Des 2026** (Swagger, dibuktikan di
  > staging: hujan 12:26–12:56 tercatat di titik 13:00), dan jam berjalan
  > menjadi titik pada waktu permintaan (10:42 = 10:00–sekarang) — hanya bila
  > penakar sudah mengirim di jam itu. `rainHourFromPoint` menerjemahkannya ke
  > awal jam; dulu titik dianggap awal jam. Selama hujan terukur dan citra awan
  > dimuat, panel Awan Hujan berisi shimmer dan pojok kanan atas peta menulis
  > "Memuat lapisan hujan…"; petanya tidak ditahan. Lambatnya dari snapshot
  > `/monitoring/wilayah-sungai/{id}/latest` (±2,1 dtk menunggu server di
  > staging, 17 Des 2026).
- **Upload** (`/dashboard/upload`) adalah menu sendiri, bukan lagi sub-menu
  Telemetering, dengan empat tab lewat `?tab=`: **Excel Bulanan**, **Excel Harian**
  (`/hydrology/daily/template.xlsx` + `/hydrology/daily/excel`), **Gambar
  Hujan** (empat gambar BMKG: prakiraan dan realisasi × curah dan sifat hujan),
  dan **Input EVA** (dulu menu "Input GHW"). Tiga tab pertama berlaku
  untuk seluruh PLTA, jadi rutenya sengaja tidak memuat `pltaId`. Input EVA
  milik satu PLTA; PLTA-nya dipilih di dalam panel tab itu dan dibawa lewat
  `?plta=`. URL lama (`/dashboard/telemetering/upload`,
  `/dashboard/plta/<id>/input-ghw`) dialihkan ke sini.
  **Pengelolaan kurva EVA (8 Okt 2026)** di tab Input EVA:
  tabel status seluruh PLTA (`GET /elevations/status`: `siap` / `draft` /
  `belum_ada`, dinilai dengan aturan kurva **berlaku** = published terbaru
  ber-tahun ≤ tahun berjalan, jadi kurva 2024 bisa berlaku di 2026) dan daftar
  kurva PLTA terpilih (`GET /elevations/curves`) dengan **Publish**,
  **Jadikan draft** (`PATCH /elevations/{id}/status`), dan hapus draft
  (`DELETE /elevations/{id}`; published ditolak 409). Kurva draft **tidak
  dipakai perhitungan apa pun** — dulu publish hanya bisa lewat Swagger, jadi
  unggahan dari aplikasi tidak berpengaruh. Publish langsung jalan; menurunkan
  kurva yang sedang berlaku dan menghapus draft lewat `ConfirmDialog`. Server
  menolak publish kurva yang titiknya identik dengan PLTA lain (`kembar`), dan
  peringatannya tampil di baris kurva. Setiap perubahan kurva menyegarkan cache
  hidrologi juga (`invalidateElevationCurves`), karena volume waduk dan
  turunannya ikut berubah. **Sejak 9 Des 2026 unggah ulang tahun yang sudah
  published tanpa Publish mengembalikannya ke draft** (dulu status lama
  dipertahankan); panel memperingatkannya di bawah sakelar sebelum unggah
  (`publishedCurveForYear`) dan pesan suksesnya ikut menyebutnya.
- **Hidrologi Bulanan** menyajikan parameter berpasangan dalam satu tabel:
  kolom **Target / Prediksi / Realisasi**, satu baris per parameter
  (`buildMonthlyComparison` di `telemetering/presentation.ts`). Kolom
  **Target yang tidak berlaku digabung ke sel nama baris** (`colspan`,
  keputusan tim 14 Des 2026; dulu "—", lalu sempat sel kosong) — berlaku juga
  di tabel ringkasan Overview. Bukan "N/A": "N/A" berarti seharusnya ada
  tetapi belum terisi. **Review klien 13 Nov 2026**: tabel bergaris kisi penuh; energi
  ditulis **GWh** (`ENERGY_UNIT`, hanya label — besarnya memang GWh, dan
  Swagger staging 2 Des 2026 menegaskannya; dulu "MWh" di semua layar); baris
  di bawah energi bernama **"Prosentase pencapaian terhadap target"** dan
  nilainya per kolom: Prediksi = prognosa ÷ target, Realisasi = realisasi ÷
  target, **masing-masing dengan status dari server** (`status_pencapaian_target_*`
  dan `status_realisasi_*_vs_target_*`; status realisasi sejak Swagger 8 Des
  2026 — sebelumnya kolom Realisasi tanpa badge). Overview membawa
  `prosentase_realisasi_rata2/_agregat`, `total_realisasi` /
  `total_target_realisasi` (penyebutnya hanya target PLTA yang realisasinya
  terisi) dan `jumlah_realisasi_*`, dipakai kolom Realisasi kartu ringkasan
  Overview (lihat Rekap Hidrologi di bawah; `isFleetAchieved` /
  `isFleetActualAchieved` dihapus 14 Des 2026).
  **Sejak 8 Des 2026 Swagger staging dan prod identik**, jadi seluruh field
  ini wajib di schema Zod. **Sejak Swagger 10 Des 2026 teks badge dan satuan
  energi dirender dari server**: `label_status` (kini tanpa "!" — tanda serunya
  ikon `AchievementBadge`; "!" di ujung tetap dibuang) dan `satuan`
  (`resolveStatusLabels`/`resolveEnergyUnit` di `hydrology/energy-unit.ts`),
  di tabel bulanan, kartu ringkasan Overview, dan grafik energi. Keduanya
  `optional` di Zod dengan cadangan teks FE dan `ENERGY_UNIT`, karena hanya
  teks tampilan. Kesimpulan **"Tidak tercapai"** merah bertanda seru
  (`AchievementBadge`, juga di Overview), bukan "Belum tercapai"; kondisi
  hidrologi berbingkai warna per kelas (`HydrologyConditionBadge`, merah Kering
  → biru Basah; isian di luar kelas tetap polos).
  **Periode (`?tahun=`, `?bulan=`) ada di URL**, bukan state komponen:
  pemilih PLTA membawa query string, jadi berpindah PLTA tidak mengembalikan
  periode ke bulan berjalan. Tiap baris energi memuat persentase dan status
  **dari server** (bukan dihitung ulang: persentase dibulatkan, 99,996% terbaca
  100). Keempat gambar hujan tampil sekaligus (baris Prediksi lalu Realisasi,
  dengan "Sumber: laporan BMKG" tertulis di bawahnya — review 13 Nov 2026),
  bukan lewat tab — sejak 7 Okt 2026. Menu **Telemetering** di sidebar membuka Hidrologi
  Bulanan lebih dulu, bukan Harian.
- **Kontrak hidrologi bulanan berubah 5 Okt 2026** (Swagger prod dan staging
  identik). Nama lama (`aktual_hidrologi`, `prediksi_produksi_mwh`,
  `pencapaian_sd_prev_mwh`, `prosentase_pencapaian`, `image_sifat_hujan`, …)
  ditolak `422` pada `PUT`, dan responsnya memakai nama baru: energi bulan
  berjalan (`prediksi_ketersediaan_energi_primer`, `target_produksi_energi_listrik`,
  `realisasi_produksi_energi_listrik`) dan akumulasinya (`*_akumulasi_*`), dua
  persentase + dua status `tercapai`/`tidak_tercapai`, dan **empat** gambar
  (`prediksi`/`realisasi` × `sifat`/`curah` hujan). Overview kini dua blok
  `bulanan` dan `akumulasi`; ringkasan seluruh PLTA di Overview memakai blok
  **akumulasi**. Field wajib di schema Zod bulanan **sengaja tanpa `default`**
  agar perubahan kontrak berikutnya muncul sebagai galat, bukan N/A diam-diam.
  **Kondisi hidrologi (6 Nov 2026)** wajib salah satu dari lima kelas
  `GET /hydrology/monthly/kondisi` (Kering · Normal Kering · Normal · Normal
  Basah · Basah; huruf bebas), nilai lain ditolak `422` — form memakai dropdown,
  dengan "Belum diisi" = `""` = kosongkan. Isian bebas lama di luar kelas tampil
  sebagai opsi nonaktif dan **tidak dikirim ulang** bila tidak disentuh, supaya
  simpan bidang lain tidak ikut ditolak. Gambar hujan disajikan WebP (±7x lebih
  kecil, `?asli=true` = berkas unggahan) dengan `ETag`; jangan pakai
  `cache: 'no-store'` di `getMonthlyImage`. Permintaan gambar menyerah sesudah
  **20 detik** (QA T11) dan kartunya menawarkan **Coba lagi**; dulu permintaan
  yang menggantung membuat "Memuat…" selamanya. Gambar BMKG disebut
  **Prediksi**/Realisasi di semua layar, termasuk Upload (dulu "Prakiraan",
  QA T18); kunci tab `?tab=prakiraan` tidak berubah.
  Metrik harian `hidden: true` (disembunyikan operator lewat
  `PUT /dashboard/plta/{id}/daily/visibility`) tetap dikirim server tetapi
  **tidak dirender** — disaring di `dashboardMetricRows`, jadi ikut hilang dari
  ringkasan sensor basi. Layar pengubahnya: ikon pengatur di sebelah judul
  tiap kartu panel Hidrologi Harian (`DailyVisibilitySheet` dengan prop
  `panel`; satu sheet per panel sejak 7 Okt 2026), satu sakelar per metrik dan
  hanya perubahan yang dikirim. Dirender untuk `canEditHydrologyData` (bukan Viewer), sesuai Swagger. Berlaku per PLTA untuk semua penggunanya.
  **Urutan metrik harian (6 Okt 2026)**: tiap metrik membawa `urutan` (posisi
  di panelnya, 0 = teratas) dan panel **dirender menurutnya** — urutan kunci
  JSON hanya mengikuti skema server. Daftar kunci di halaman Harian
  (`preferredKeys` pada `dashboardMetricRows`) tinggal cadangan bila `urutan`
  tidak dikirim, dan hanya dipakai bila **seluruh** metrik panel itu tanpa
  `urutan` (dua sumber urutan tidak dicampur). Urutan diubah di sheet yang
  sama dengan **seret-lepas** (`components/ui/SortableList.svelte`) — pointer
  events, bukan drag-and-drop HTML5, karena yang terakhir mati di layar sentuh;
  pegangannya juga bisa digerakkan dengan panah atas/bawah. Mouse menyeret dari
  mana saja di baris, sentuhan hanya dari pegangan (supaya daftar tetap bisa
  digulir). Gerak didengar di `window`, bukan di pegangan: baris yang dipindah
  di DOM kehilangan pointer capture, dan dulu itu membuat seretan tersangkut. Draf sheet hanya
  memuat yang disentuh operator (sakelar maupun urutan), bukan salinan seluruh
  status: query-nya di bawah `dashboardRoot`, dan salinan penuh akan
  membatalkan perubahan operator lain saat disimpan. Urutan dikirim per panel
  berisi **seluruh** kuncinya (server menaruh kunci yang tak disebut kembali
  ke posisi bawaan); **Urutan bawaan** mengirim `[]` dan hanya muncul untuk
  panel yang `urutan_diatur`-nya pernah `true`.
  **Istilah label mengikuti lembar client (mockup "FORECAST BULAN")**, bukan
  nama field BE dan bukan istilah lisan operator — penyebutan lisan mereka
  sering berganti (TMA / WL / water level / elevasi). Di lembar itu prediksi
  energi disebut **"Prognosa Ketersediaan Energi Primer"** (potensi energi
  primer, bukan produksi listrik), sedangkan target dan realisasinya
  **"Produksi Energi Listrik"**; "Kesimpulan" = status `tercapai` /
  `tidak_tercapai`. Kolom tabel tetap bernama Prediksi/Target/Realisasi, dengan
  keterangan di bawahnya. **Arti akumulasi sudah terkonfirmasi** (Swagger 7 Okt
  2026): setiap `*_akumulasi_*` = Januari s.d. bulan barisnya, termasuk bulan
  itu sendiri. Nama kunci `rerata` di overview juga terkonfirmasi dari respons
  staging 6 Okt 2026: keenamnya persis nama field bulanan
  (`OVERVIEW_AVERAGE_KEYS`).
  **Ganti nama (13 Okt 2026, khusus admin = `canConfigureDisplay`)**: metrik
  harian per PLTA lewat isian di `DailyVisibilitySheet` (`PUT …/daily/labels`,
  dikirim sesudah tata letak — dua endpoint, dua hak akses); bidang bulanan
  untuk seluruh PLTA dulu lewat **Nama bidang** di Hidrologi Bulanan — **dihapus
  27 Okt 2026 atas keputusan rapat tim** (`MonthlyFieldLabelSheet` dan
  pemanggil `PUT /hydrology/monthly/labels` ikut dihapus; `GET`-nya tetap
  dipakai daftar kolom template di Upload › Excel Bulanan). `OverflowMenu`
  kini dipakai sel aksi baris (lihat **Aksi baris** di bawah). Draf hanya
  memuat isian yang disentuh (`labelChanges`); kosong **atau sama dengan nama
  bawaan** = `null` = nama bawaan. Sejak 23 Okt 2026 kotak nama berisi nama yang
  berlaku (bawaan pun) dan menggantikan teks nama di atasnya — satu baris per
  metrik/bidang, sakelar Tampil di kanannya, ikon putar balik = nama bawaan.
  Panel harian sudah merender `label` server, jadi nama baru langsung tampil;
  tabel bulanan **belum** (masih di-hold, lihat di bawah) — nama bulanan baru
  terlihat di template, Excel, dan pesan impor.
  **Swagger 7 Okt 2026 menambah `label`** (nama tampilan, mis. "… s.d. Bulan
  September 2026") di data bulanan, blok overview (`label`, `label_prediksi`,
  `label_target`), `rerata`, dan grafik (`label`, plus `sd_bulan` per titik).
  Backend meminta nama baris dirender dari `label`; **FE sengaja belum
  memakainya** — penyesuaian nama di Hidrologi Bulanan di-hold sampai
  diputuskan tim, jadi istilah lembar client di atas masih berlaku. Yang sudah
  dipakai: `sd_bulan` di tooltip grafik akumulasi, dan `periode_awal` /
  `periode_akhir` blok overview. Untuk rentang, blok `bulanan` = total seluruh
  rentang, sedangkan blok `akumulasi` = **satu bulan**, yang terakhir berdata
  (menjumlahkan akumulasi lintas bulan menghitung bulan yang sama berkali-kali).
  Kartu Overview memakai blok akumulasi, jadi ia menulis "Akumulasi s.d.
  <bulan itu>", bukan rentang yang dipilih. Template Excel bulanan kini dua
  baris judul: baris 1 nama tampilan, baris 2 kunci yang dibaca importir.
- **Tambahan Swagger 5 Okt 2026** (di luar kontrak bulanan): **Excel harian**
  punya opsi `per_jam` (template 24 baris per PLTA per tanggal; sejak 13 Des
  2026 juga `per_setengah_jam`, 48 baris 00.00–23.30, didahulukan server;
  pemilih **Baris per tanggal** dengan batas 92/31/15 hari, 744 baris per PLTA)
  dan `isi_kosong`
  (`lewati` bawaan | `bawa_terakhir`; hasilnya `titik_diwarisi`) — dikirim hanya
  bila dipilih. **Tag** punya `label`, `min_valid`, `max_valid`; batas valid
  diubah lewat `PATCH /tags/{id}/bounds` (**kedua sisi selalu dikirim**, karena
  sisi yang hilang ditimpa `null`; server menolak `min` ≥ `max`) dan berlaku
  ke depan saja. Dirender untuk `canEditTagBounds` (non-Viewer, sesuai Swagger). **Tren** menyebut sumber seri yang sungguh dibaca server
  (`station` + `aggregated_stations`), bukan lagi selalu "agregasi lintas
  stasiun". **Laporan** menampilkan `requested_by_username`.
- **Rentang periode hidrologi bulanan** (`tahun`, `bulan`, `tahun_akhir`,
  `bulan_akhir`; maks 60 bulan, 400 bila terbalik): aturan isian kosong
  mengikuti server — `bulan` kosong = Januari, tahun akhir kosong = tahun awal,
  bulan akhir kosong = `bulan` (satu bulan) atau Desember bila `bulan` juga
  kosong. Semuanya di `routes/dashboard/hydrology-report.ts`
  (`resolveReportRange`, `reportRangeError`) dan dipakai label, validasi, dan
  nama berkas supaya sepakat dengan server; rentang yang pasti ditolak **tidak
  dikirim** (query `enabled` mati). Rentang ada di **overview** (kaki kartu ringkasan di dasar peta,
  `?tahun_akhir=&bulan_akhir=`) dan **laporan bulanan** (tab Laporan Hidrologi);
  **laporan harian tidak mendukung rentang**. Mengubah beberapa parameter URL
  harus dalam satu `goto` (`setPeriods`/`setFilters`) — dua `goto` berturut-turut
  sama-sama membaca URL lama dan yang kedua membatalkan yang pertama.
- **Grafik energi** (9 Nov 2026) di Hidrologi Bulanan, per PLTA aktif untuk
  tahun terpilih (Jan–Des): **satu** grafik kombinasi (`MonthlyEnergyChart`)
  dari `GET /hydrology/monthly?tahun=` (`createMonthlyHydrologyQuery`,
  `telemetering/energy-chart.ts`). **Batang** = energi bulan itu (target /
  prediksi / realisasi, sumbu kiri), **garis** = akumulasi Januari s.d. bulan
  itu (warna sama, pekat; target putus-putus; sumbu kanan lewat `axisMapping`,
  kini di `shared/utils/chart.ts`). Kedua sumbu dari nol — akumulasi Desember
  ±12× energi sebulan, jadi satu sumbu membuat batang tenggelam. Server hanya
  mengirim bulan yang diisi; sisanya `null` → tanpa batang dan garis terputus,
  bukan nol. Dulu dua grafik terpisah, dan akumulasinya dari
  `GET /hydrology/monthly/chart` (batang 13 Okt–9 Nov, sebelumnya garis) yang
  **tidak memuat prediksi**; `createMonthlyChartQuery` tetap ada untuk grafik
  gabungan seluruh PLTA kelak (nilai = JUMLAH seluruh PLTA, periksa
  `n_target`/`n_realisasi` sebelum membandingkan). Test komponen grafik butuh
  stub `window.matchMedia` di `src/test/setup.ts` (layerchart →
  `svelte/motion`). **Buka laporan** di kepala kartu Ringkasan = tautan ke
  Laporan › Laporan Hidrologi (`?tab=hidrologi&tahun=&bulan=&plta=`) untuk PLTA
  dan bulan yang dibuka (semua peran); sengaja tautan, bukan unduhan langsung
  (9 Nov 2026), supaya rentang dan cakupan masih bisa diubah.
- **Inflow dan target kondisi di Hidrologi Bulanan (Swagger 15 Des 2026)**:
  baris **Inflow** (m³/s, `prediksi_inflow`/`target_inflow`/`realisasi_inflow`,
  rata-rata bulan itu, diisi manual) di antara Kondisi hidrologi dan Energi,
  dengan prosentase + status server seperti energi. **Tanpa akumulasi dan
  hanya per PLTA**: tidak ada di overview, selalu `null` di `/monthly/total`.
  Kondisi hidrologi kini punya kolom **Target** (`target_hidrologi`, 5 kelas,
  aturan kirim sama dengan prediksi/realisasi), jadi sel nama barisnya tidak
  lagi digabung. Satuan dari `satuan.target_inflow` (`m3/s` → `m³/s`,
  `resolveInflowUnit`).
- **Daftar PLTA per status di Overview (15 Des 2026, permintaan Robi)**:
  `plta_tercapai`/`plta_tidak_tercapai`/`plta_belum_dinilai` dan
  `plta_realisasi_*` di tiap blok overview (`PLTAPencapaian`, panjang =
  `jumlah_*`). Ditampilkan terbuka di bawah tabel ringkasan
  (`FleetPlantStatus`), dari blok **akumulasi** seperti hitungan Status per
  PLTA, jadi satu PLTA muncul sekali; di blok `bulanan` rentang satu PLTA bisa
  muncul sekali per bulan (bulannya ditulis bila begitu). Nama = tautan ke
  Hidrologi Bulanan PLTA itu pada bulan yang dinilai.
- **Tombol "Input data" di Hidrologi Harian** mengikuti **hanya** field `input`
  (`{parameter, station}`) dari server — di tingkat metrik, atau per entri
  `stations` untuk metrik multi-stasiun (pintu spillway G1–G4 jadi pilihan
  Station di satu form). Sejak 13 Okt 2026 tidak lagi memakai daftar tag maupun
  tabel cadangan `METRIC_UPLOAD_BINDINGS` (dihapus): backend menegaskan tujuan
  **tidak boleh diturunkan dari `source`** — Pintu Air ber-`source` `plan`
  padahal tagnya tak ada, dan `input` yang tidak `null` dijamin diterima.
  **Target TMA** (Swagger per 2 Nov 2026) kini ber-`input` `plan_water_level`: satu
  titik per tanggal pukul 00.00 WIB, karena beberapa titik sehari dirata-rata.
  Form isiannya tanpa Jam dan templatenya selalu satu bulan per hari
  (`isDailyValueParameter`).
- **Rencana per setengah jam (13 Des 2026)**: seluruh `plan_*` dibaca server
  sebagai jadwal — isian berlaku sampai baris terisi berikutnya pada tanggal
  yang sama. Template satu parameter punya cakupan `day-half-hourly` /
  `month-half-hourly` (`resolusi=setengah_jam`); bawaannya setengah jam hanya
  untuk `plan_outflow_turbine` (rencana debit turbin per unit), rencana lain
  tetap per jam (`defaultTemplateScope`). Isian manual sudah menerima menit.
- **Jadwal rencana turbin per unit (13 Des 2026)**: `rencana_debit_turbin_unit_N`
  membawa `jadwal` (48 slot `{time, value}`, dipetakan ke `schedule`); `value`
  baris = slot yang berlaku. Baris itu punya tombol **Jadwal** yang meringkas
  slot bernilai sama menjadi rentang (`scheduleSegments`), rentang berlaku
  ditandai. `rencana_debit_turbin_total` kini **volume harian m³**, satuannya
  dari `unit` server.
- **Mode isian dan `source: manual` dibatalkan backend (Swagger 15 Des 2026)**: `PUT …/daily/mode-isian`, `mode_isian`/`mode_isian_keterangan` di
  visibilitas, dan `manual` di enum `source` dihapus. FE ikut membuang seluruh
  kodenya (sakelar Mode isian di `DailyVisibilitySheet`, penanda `manual` →
  Input/Konstanta (input), baris manual tak ditimpa realtime) atas permintaan
  tim. Fitur itu hidup 13–14 Des 2026 (commit `b8bd38a`, `8cbcfc4`); bila
  kembali, mulai dari sana.
  **Penggantinya: Skema debit per unit (15 Des 2026, Robi: "disesuaikan
  ulang", bukan dibuang)** — tombol **Skema debit** per baris PLTA di Katalog
  (khusus admin, `FlowSchemeSheet`, `GET/PUT /plta/{id}/skema-debit`), di
  sebelah Konstanta karena `swc_konstan` butuh SWC acuan. Per unit
  `debit_terukur` ↔ `swc_konstan`; logika murni `flow-scheme-form.ts`: hanya
  unit yang berubah dikirim, alamat meter (`sumber`) wajib hanya bila
  `cadangan_meter.aktif` bukan `true`, dan cadangan aktif yang tak disentuh
  dikirim tanpa `sumber`. `400 GalatSkemaDebit` = tidak ada yang berubah,
  alasan per unit. `peringatan` di respons membuat sheet tetap terbuka.
  Berlaku jam berikutnya. `keterangan` server hanya tampil untuk unit
  `skema: null`.
  **Dokumen integrasi BE 15 Des 2026** juga meminta: `source` yang belum
  dikenal tidak boleh menjadi galat (Zod `.catch('derived')`), dan isian
  **Cara hitung inflow** (`inflow_formula`) dibuang dari sheet Konstanta —
  usang sejak 14 Des 2026 (inflow semua PLTA neraca air 1 jam, `delta_only`
  ditolak `422`); labelnya tetap untuk membaca riwayat lama.
- **Prediksi usang (13 Des 2026)**: Forecasting memberi badge **Usang** dan
  catatan bila `generated_at` lebih tua dari 26 jam (`isForecastStale`; run
  harian 00.30 WIB + tenggang). Server menyajikan run sah terakhir, jadi run
  yang gagal tampil sebagai prediksi lama, bukan galat.
- **Konstanta tanpa tanggal (27 Okt 2026, rapat tim)**: parameter `const_*`
  (TMA limpas, MOL, SWC, …) tidak berdimensi waktu, dan Swagger menolaknya di
  template serta unggah Excel. Form isian untuk target konstanta hanya berisi
  **Nilai** — tanpa tanggal/jam dan tanpa tab Upload Excel maupun Hapus Data —
  dan dikirim sebagai satu titik pada waktu sekarang WIB (`buildConstantPoint`)
  supaya menjadi nilai terbaru. Sudah dikonfirmasi Swagger 2 Nov 2026: titik ber-`time`
  terbaru menimpa `plta.constants` di panel dan seluruh perhitungan.
- **Form isian harian punya tab Hapus Data dan template (17 Okt 2026)**:
  `DELETE /telemetry/points` (rentang tanggal+jam, **inklusif di kedua ujung**,
  bawaan satu hari penuh 00.00–23.59, maks. 366 hari, selalu lewat
  `ConfirmDialog`). Server hanya menghapus baris `quality='manual'` pada tag
  `upload`, jadi data sensor aman; 0 titik terhapus bukan galat — panel tetap
  terbuka. Tab Upload Excel kini punya **Unduh Template**
  (`GET /telemetry/upload-template.xlsx`, satu parameter + station; harian per
  jam, bulanan per jam, atau bulanan per hari) yang **dipra-isi nilai
  tersimpan**. Rentang yang pasti ditolak tidak dikirim
  (`buildDeleteRange`, `telemetryTemplateQuery`). Unggah maupun hapus kini
  ikut menyegarkan cache monitoring `latest` dan tren PLTA itu.
- **Mode tampilan Hidrologi Harian** (13 Okt 2026; sejak 23 Okt 2026 di balik
  tombol **Mode** ⋯ `DailyViewModeMenu` di kepala halaman, bukan dua
  segmented control; ikon polos di baris penanda tidak terlihat tim — nama mode
  aktif menggantikan kata Mode; bukan "Tampilan" karena ikon pengatur panel
  sudah bernama "Atur tampilan"): dua sumbu di URL yang bisa
  dipadukan — `?zona=` (hulu/bendungan/hilir; satu zona = kartu selebar
  halaman, baris dua kolom **dibaca per kolom** — separuh pertama turun di kiri,
  sisanya di kanan, permintaan tim 9 Nov 2026; dulu grid terisi per baris dan
  urutannya terbaca acak) dan `?baris=` (perhatian/manual/ringkas;
  `filterMetricRows`). Baris tersaring tampil semua tanpa batas ringkas lima
  baris. "Isian manual" tidak ditawarkan ke Viewer. Isi mode Ringkas
  (`SUMMARY_METRIC_KEYS`) masih usulan dan menunggu kesepakatan tim. Mengganti
  penyebut DMN mempertahankan panel lama (placeholder) dan hanya men-shimmer
  SHFL dan DMN Beban Penuh. Pemilih penyebutnya (`DmnUnitPicker`) bernama **"Pilih Beban Unit
  untuk Perkiraan Service Hour"** dan menempel **di atas** baris Service Hour
  Full Load (`zoneControlBeforeKey`), jadi ikut berpindah bila baris itu
  diurutkan ulang — review klien 13 Nov 2026; dulu "Unit beban penuh" di
  bawahnya.
- **Penanda sumber panel harian hanya empat** (13 Okt 2026): Realtime
  (`measured`), Formulasi (`derived`), Input (`plan`), Konstanta (input)
  (`constant`). **Sejak 15 Des 2026 legendanya di antara citra bendungan dan
  kartu zona** (prop `legend` `HydrologySpatialLayout`; tanpa citra, di atas
  kartu zona) — 23 Okt–15 Des di kepala halaman di bawah pemilih PLTA, dinilai
  tim terlalu jauh dari datanya. Status koneksi digabung ke penanda Realtime ("Realtime
  aktif"/"Realtime belum aktif") — dulu titik status terpisah yang terbaca
  sama dengan penanda Realtime. "Konstanta" polos dan "Belum tersedia" dihapus atas permintaan
  tim; baris tanpa nilai tampil N/A dengan penanda sumbernya.
  **Tabel Hidrologi Bulanan tanpa penanda sumber sejak 15 Des 2026** (Robi:
  penanda milik Harian saja); baris kepalanya `bg-surface-overlay` di atas
  badan putih karena tabelnya tidak di kartu putih seperti Overview.
  `source: manual` sempat ada 12–14 Des 2026 dan sudah dibatalkan (lihat di atas).
  Formulasi yang N/A karena datanya belum ada (kurva, TMA) ditandai
  `value: null` + `derived`, **bukan** lewat `pending_formulas` — bidang itu
  selalu `[]` sejak 9 Des 2026 (catatan backend D5). Banner "N formula masih
  menunggu data" sengaja dibiarkan (keputusan 11 Des 2026) dan baru muncul
  lagi bila kelak ada formulasi yang belum tersedia.
- **Rekap Hidrologi sudah dipecah** (29 Sep 2026) dan submenunya dihapus dari
  Telemetering. **Ringkasan hidrologi seluruh PLTA** (`/hydrology/monthly/overview`)
  kini **kartu di bawah peta Overview**, disusul grafik **Energi seluruh PLTA**
  (`FleetEnergyChart`; review klien 13 Nov 2026 — dulu kartu menempel di dasar
  peta lewat slot `bottomOverlay` `JavaMap`, yang kini tidak dipakai Overview).
  Grafiknya `MonthlyEnergyChart` yang sama dengan Hidrologi Bulanan (keduanya
  kini di `routes/dashboard/`). Sejak 8 Des 2026 datanya satu permintaan
  `GET /hydrology/monthly/total?tahun=` (`createMonthlyHydrologyTotalQuery`),
  yang sudah dijumlah server; dulu dijumlah di browser (`sumEnergyMonths`,
  dihapus) dari ±18 permintaan per PLTA. Di bawah judul tertulis berapa PLTA
  yang mengisi target, prediksi, dan realisasi pada bulan terakhir berdata
  (`n_plta`), jingga bila belum semua. **Sejak 14 Des 2026 kartunya satu tabel
  seperti Hidrologi Bulanan** (Target / Prediksi / Realisasi): kelompok blok
  **`bulanan`** (total seluruh rentang) lalu **`akumulasi`** (posisi bulan
  terakhir berdata), masing-masing dengan baris Prosentase dari
  **`prosentase_rata2`** / `prosentase_realisasi_rata2`, barisnya bernama
  **"Prosentase rata-rata PLTA terhadap target"** (15 Des 2026, Robi: nama
  lama "Prosentase pencapaian" tidak terbaca sebagai rata-rata PLTA). **Sejak
  15 Des 2026 (Robi) baris "Prosentase agregat terhadap target"**
  (`prosentase_agregat` / `prosentase_realisasi_agregat`, total ÷ total target)
  tampil di atasnya — keduanya angka berbeda; badge keduanya ≥ 100 (`_n` tidak
  ditampilkan; badge = rata-rata ≥ 100, `isAverageAchieved`, karena server
  tidak menilai rata-rata ini). `jumlah_*` (Status per PLTA) hanya dari blok
  akumulasi; `rerata` tidak dipakai lagi. **Periode
  bawaan Januari s.d. bulan berjalan** (`fleetSummaryPeriod`; begitu satu
  parameter periode ada di URL, URL dibaca apa adanya, dan `fleetSummarySearch`
  menulis bawaannya dulu supaya mengganti bulan awal tidak menghapus rentang).
  **Pemilih periode ("Dari … Sampai …") + Unduh laporan Excel di baris tepat di
  atas tabelnya, di bawah judul** (`FleetSummaryControls`, dirender `FleetSummary`)
  sejak 22 Des 2026 — di atas judul sejak 14 Des 2026 — 23 Okt s.d. 14 Des
  2026 di kepala halaman, sebelumnya di kaki kartu. Dulu kartu **Detail ringkasan** terlipat di
  kolom kanan peta (`FleetSummaryDetail`, slot `rightPanel` — keduanya dihapus);
  tim menilai buka-tutupnya membuat isinya tidak ketahuan. Keduanya membaca
  periode yang sama dari URL lewat `overview/fleet-summary.svelte.ts`.
  `Select` memakai `w-full` di akarnya: lebar tetap dipasang di pembungkusnya,
  bukan lewat prop `class` (yang kalah dan membuat pemilihnya bertumpuk). Bila
  satu bulan yang dipilih kosong, kartu menawarkan bulan sebelumnya. Riwayat penempatan: kolom 300px di samping
  peta (mengecilkan peta 15–20%), lalu strip di kanan judul (kurang terlihat),
  lalu panel di bawah peta (bukan yang dimaksud tim).
  **Unduhan Excel** (`/hydrology/monthly/report.xlsx`,
  `/hydrology/daily/report.xlsx`) kini tab **Laporan Hidrologi** di menu Laporan
  (`?tab=hidrologi`), dengan cakupan PLTA sendiri — bukan PlantSwitcher, karena
  bawaannya seluruh PLTA. Periode (`?tahun=`, `?bulan=` atau `bulan=semua`) dan
  `?plta=` tetap di URL; alamat lama `/dashboard/telemetering/rekap` dialihkan
  ke tab itu beserta query-nya. Aturan bersama keduanya di
  `routes/dashboard/hydrology-report.ts`. Sejak 23 Okt 2026 seluruh pemilih
  (Bulan, Tahun, Sampai, Cakupan) satu baris di atas kedua kartu; kartu harian
  hanya menyisakan pilihan panel.
- **Hapus gambar hujan** ada di Upload › Gambar Hujan (dulu "Prakiraan Hujan"; kunci
  tab `?tab=prakiraan` tidak berubah), lewat
  pratinjau gambar lalu `ConfirmDialog`. Berlaku untuk seluruh PLTA dan tidak
  bisa dibatalkan; backend mencatatnya di jejak audit.
- **Panduan** (`/dashboard/panduan`): isi ditulis sebagai data di
  `routes/dashboard/panduan/guide.ts`, bukan markup, dan disaring per role
  dengan aturan yang sama seperti menu (`canAccessDataTools`, `canManageUsers`)
  — Viewer tidak melihat bab Upload, Katalog Data, User Management, maupun
  langkah input data. **Sejak 23 Des 2026 disusun per tugas** (pilihan user:
  "ikuti nomor di gambar layar"; dulu ±5.700 kata dalam satu halaman per menu):
  halaman depan hanya daftar judul tugas + Pertanyaan Umum yang dibuka di tempat,
  dan tiap tugas punya alamat `/dashboard/panduan/<bab>/<judul>` — mengganti judul
  mengganti alamatnya. Tugas ber-`screen` menampilkan langkah di kiri dan gambar
  layar bernomor di kanan (`GuideScreen`, `panduan/screens/`): komponen asli dengan
  data contoh, tetapi **susunannya ditulis ulang**, jadi bila tombol pindah tempat
  di halaman asli gambarnya ikut dipindah. Satu langkah = satu `GuideTarget`
  (dijaga uji). **Setiap tugas berlangkah wajib punya gambar** (35 tugas, dijaga uji);
  yang tanpa langkah hanya bacaan, sebagian dengan **contoh tampilan**
  (`GuideExample.svelte`). Nomor di gambar bisa diklik untuk pindah langkah: gambarnya
  `inert`, jadi langkahnya dicari dari posisi klik (`guideStepAt`), dan bagian yang
  tertutup sheet atau dialog (`data-guide-layer`) tidak ikut. **Mengenal istilah
  TMA, MOL, dan Head** memakai penampang PLTA (`PlantCrossSection`, skema; dasarnya
  `plant-cross-section.svg`, garis dan label digambar komponen dalam ruang 1062×380); arti
  kedelapan istilahnya ditulis FE dan belum dikonfirmasi tim teknis.
  **Nama tombol dan label di sana ditulis persis seperti di layar; kalau label
  sebuah halaman diubah, kalimat panduannya ikut diubah.** Penekanan
  `**tebal**` dirender tanpa `{@html}`.
- **Upload Excel bulanan**: satu berkas mengisi seluruh PLTA. Tidak ada pratinjau — server tidak menyediakan mode uji
  coba, dan satu baris bermasalah menolak seluruh berkas.

## Status penulisan ulang

**Selesai.** Seluruh halaman, komponen, dan fitur sudah berpindah dari versi
React; tidak ada lagi placeholder.

Catatan tentang peta: `react-simple-maps` tidak punya padanan Svelte, jadi
`components/map/JavaMap.svelte` memakai `d3-geo` langsung — `geoMercator()`
untuk proyeksi dan `geoPath()` untuk menghasilkan atribut `d`, lalu `<path>` SVG
ditulis sendiri. Cabang `customMarkers` dari versi React **tidak** ikut diport:
hanya Overview yang memakai `JavaMap`, dan ia tidak pernah mengirim prop itu.

## Catatan

Riwayat pengerjaan versi React (45 sesi) berasal dari Codex dan disarikan ke
`CLAUDE.md` di project itu; korpus mentahnya tidak disimpan di repo.
