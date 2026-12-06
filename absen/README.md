# Aplikasi Pembaca Data Pengawasan Ujian — Versi 2.8

Aplikasi web **read-only** berbasis Google Apps Script untuk mempermudah panitia
membaca data kehadiran peserta ujian dari spreadsheet pusat. Versi 2.2 membawa
**jadwal ujian adaptif**, **rekap absensi terurut per kelas (7a–9i)**, **menu
Fokus Kelas & Data Tabel per Kelas**, dan **PDF Per Hari multi-sesi** dengan
**tampilan premium** (biru dongker SMP, kuning OSIS, hijau #46 Valentino Rossi,
abu-netral).

> Yang baru di v2.8:
> - **Kombinasi dash/underscore = nihil**: kolom "Nama Peserta Tidak Hadir"
>   berisi `-`, `---`, `__`, `___`, `~`, `...`, atau campurannya kini dianggap
>   "semua peserta berangkat" → tidak masuk daftar susulan (sebelumnya hanya
>   `-` tunggal dan `—` yang dikenali).
> - **Download All = SATU file PDF**: tombol "Semua Kelas (1 PDF)" kini
>   menggabung ketiga tingkat (Kelas 7, 8, 9) ke dalam **satu dokumen PDF
>   gabungan** — tiap tingkat = halaman/bagian terpisah (kop + judul "KELAS X"
>   + tabel + tanda tangan masing-masing). Tidak lagi memakai ZIP/JSZip.
>   Tingkat tanpa susulan otomatis dilewati (tidak dibuatkan halaman).
> - **Tanda tangan rata kiri**: blok tanda tangan kini **rata kiri** dengan
>   tepi kiri tepat sejajar border antara kolom **KELAS** dan **KET. TIDAK
>   HADIR** (x = 226 mm), bukan rata kanan di tepi halaman. Jarak "Ketua
>   Panitia," → "Eriza Irma Ganarsih, S.Pd." tetap rapat (+22 mm).

> Yang baru di v2.7:
> - **Perbaikan kebocoran "NIIHIL"/"Niihil"**: typo varian NIHIL (Niihil,
>   NIHILL, n i h i l, dll.) kini dikenali → tidak masuk daftar susulan.
>   Termasuk `0`, `-`, kosong, TIDAK ADA, KOSONG, LENGKAP, SEMUA HADIR.
> - **Penggolongan kelas berdasarkan kolom Nama**: tingkat (7/8/9) kini
>   ditentukan dari teks di kolom "Nama Peserta Tidak Hadir" — mengenali
>   `7`/`7A`/`7a`/`VII`/`vii`/`VIIA`/`viia` (→ Kelas 7), `8`/`VIII` (→ 8),
>   `9`/`IX` (→ 9). Bila tidak terdeteksi, fallback ke field Kelas baris.
>   Angka 7/8/9 dicocokkan sebagai token berdiri sendiri agar tidak salah
>   tangkap tahun (2027) atau NIP.
> - **Download All andal**: tombol "Semua Kelas (3 file)" kini membundle
>   ketiga PDF (Kelas 7, 8, 9) ke dalam **satu file .zip** memakai JSZip —
>   tidak lagi diblokir browser. Tiap tingkat tetap file PDF terpisah di
>   dalam zip; tingkat tanpa susulan otomatis dilewati. Fallback berurutan
>   tersedia bila JSZip gagal dimuat.
> - **Posisi tanda tangan diperbaiki**: blok tanda tangan digeser ke kanan
>   (rata kanan di margin 14 mm) — lebih ke kiri dari tepi — dan jarak
>   "Ketua Panitia," → "Eriza Irma Ganarsih, S.Pd." dirapatkan (dari +32mm
>   menjadi +22mm).

> Yang baru di v2.6:
> - **Kop PDF susulan disempurnakan**: "SMP N 1 MOGA" kini berukuran lebih
>   besar (font 18) dari "PEMERINTAH KABUPATEN PEMALANG" (font 12), logo
>   Pemalang diperkecil (tinggi 16 mm) tetapi tetap proporsional.
> - **Tabel PDF all-border**: semua sel diberi garis grid penuh (warna navy)
>   supaya pemisah baris/kolom jelas; warna teks isian tabel diubah ke **hitam
>   pekat**. Tabel pratinjau di UI juga ikut diberi all-border + teks hitam.
> - **Blok tanda tangan diperbarui**: dari "Mengetahui, / Kepala SMP N 1 Moga"
>   menjadi **"Moga, \<tanggal saat download\> / Ketua Panitia, /
>   Eriza Irma Ganarsih, S.Pd. / NIP. 19820205 202421 2 024"**.
> - **Perbaikan logika pengambilan data susulan**: baris hanya masuk daftar
>   susulan bila kolom **Nama Peserta Tidak Hadir** berisi nama nyata. Bila
>   isinya `0`, `-`, `NIHIL`, `TIDAK ADA`, `KOSONG`, atau kosong tanpa simbol
>   → dianggap **semua peserta berangkat** dan **tidak dimasukkan** ke daftar
>   susulan.

> Yang baru di v2.5:
> - **Menu baru "Rekap Daftar Anak Susulan PDF"** (di urutan bawah). Mencetak
>   daftar peserta susulan (siswa tidak hadir) per kelas — **satu file PDF per
>   tingkat** (Kelas 7, 8, 9) terpisah, tidak digabung. Format mengikuti template
>   terlampir: kop sekolah (PEMERINTAH KABUPATEN PEMALANG / SMP N 1 MOGA /
>   alamat) + **logo Pemalang**, judul "DAFTAR PESERTA SUSULAN ASAS — KELAS n",
>   tabel (NO | HARI, TANGGAL | NAMA | MATA PELAJARAN | KELAS | KET. TIDAK
>   HADIR), blok tanda tangan kepala sekolah. Kertas **HVS F4 Landscape
>   (33×21 cm)**. Ada juga pratinjau tabel di atas tombol.
> - **Menu "Rekap Absensi & Unduh PDF"** dipindah ke **urutan bawah** (di bawah
>   panel Detail Data, berdampingan dengan menu susulan).
> - **Auto-refresh diubah ke 10 menit** (sebelumnya 60 detik). Tombol **Muat
>   Ulang** di header & tombol **Muat Data** di toolbar tetap tersedia untuk
>   refresh manual kapan saja.
> - **Footer "About"** di bagian paling bawah: klik untuk membuka popup berisi
>   logo aplikasi, "Dev by MB", Versi 1.0, Build 5 Desember 2026, lokasi
>   Banyumudal - Moga, dan link lynk.id/mb_dprint, dengan tombol **Tutup**
>   (juga bisa ditutup dengan Esc / klik luar).

> Yang baru di v2.4:
> - **Tombol "Muat Data"** di toolbar Detail Data: ambil ulang data dari
>   spreadsheet (force refresh) lalu otomatis menerapkan filter Tanggal +
>   Mapel yang sedang dipilih. Memperbaiki masalah panel kosong walau title
>   berubah ("Detail Data — 2026-12-05 — IPS — Urut: R1–R27").
> - **Perbaikan pencocokan tanggal**: fungsi `normTanggal` kini menangani
>   format "5 Desember 2026", "Sabtu, 5 Des 2026", "5/12/2026", dan
>   "2026-12-05 08:00:00" — bukan hanya ISO murni. Memperbaiki:
>   (1) filter Tanggal di panel Detail Data yang sebelumnya tidak menemukan
>   baris, dan (2) **Download PDF per Hari** yang tadinya tidak mengunduh
>   karena filter tanggal gagal mencocokkan baris.

> Yang baru di v2.3:
> - **Tampilan dashboard dirapikan**: dihapus panel Filter Admin (Tanggal &
>   Kelas), kartu Statistik (Jumlah Ruang / Peserta / Kehadiran), Ringkasan
>   per Tingkat, dan Data Tabel per Kelas.
> - **Toolbar baru di panel Data**: filter **Tanggal** + **Mata Pelajaran** +
>   **Urutkan** (Ruang/Mapel/Kelas) + **Grup Tampilan** (Per Mapel / Rata).
>   Semua filter berjalan lokal (tanpa reload).
> - **Tampilan "Per Mapel"** menyerupai PDF: tiap mapel jadi satu bagian
>   dengan header biru + tabel (Kelas, Ruang, Hari, Pengawas, Sehar., Hadir,
>   Tdk, Nama Peserta Tidak Hadir, Nomer, Keterangan) + tombol PDF per baris.
> - **Blok "Ringkasan" dihapus dari semua PDF** (Sesi / Hari / Tingkat) —
>   sekarang header langsung diikuti tabel. Format tetap HVS F4 Landscape
>   (33 × 21 cm).
> - Menu **Fokus Kelas** & **Rekap PDF** tetap dipertahankan.

> Yang baru di v2.2:
> - **Kontrol "Urutkan Berdasarkan"**: Ruang (R1–R27, **default**), Mata
>   Pelajaran, atau Kelas (7a–9i). Berlaku di tabel dashboard, Fokus Kelas,
>   dan semua mode Download PDF. Tiebreak dalam tiap grup SELALU ruang.
> - **PDF Per Hari multi-sesi** sekarang urut tiap bagian per **Ruang**
>   (sebelumnya per kelas), tetap berurutan sesuai jadwal (IPS → BAHASA JAWA).
> - **Format PDF: HVS F4 Landscape (33 × 21 cm)** — lebih lebar dari A4,
>   kolom Nama Peserta Tidak Hadir & Keterangan lebih lega. Berlaku untuk
>   semua mode Download PDF (Sesi / Hari / Tingkat).
> - **Filter tanggal "12 Mei 2026" disembunyikan** dari dropdown Tanggal dan
>   dropdown Rekap Per Hari (tanggal dummy/salah input tidak bisa dipilih).
> - **Menu Fokus Kelas**: menampilkan sesi yang keterangannya **bukan NIHIL**
>   (ada catatan absensi). Klik kartu untuk download PDF sesi tersebut.
> - **Menu Data Tabel per Kelas**: rekap absensi dikelompokkan per kelas
>   (7A–7I, 8A–8I, 9A–9I) dengan ringkasan sesi per sub-kelas.
> - Sintaks & semua fitur sudah divalidasi.

> Yang baru di v2.1:
> - **Jadwal Ujian adaptif**: sesi yang sedang berlangsung otomatis
>   ditandai (zona WIB / GMT+7). Panitia dapat melihat sesi aktif di banner
>   atas dan klik untuk memuat data sesi tersebut.
> - **Endpoint baru** `?mode=schedule` (daftar sesi + flag aktif) dan
>   `?mode=active` (baris data untuk sesi aktif hari ini).
> - **Rekap absensi terurut per kelas** (7a, 7b, ..., 7i, 8a, ..., 9i)
>   sesuai permintaan panitia — di dashboard maupun di PDF.
> - **Sheet otomatis terdeteksi**: `Form Responses 1` (case-insensitive),
>   fallback ke sheet pertama bila tidak ditemukan.
> - **Parsing fleksibel**: ruang angka (`1` → `Ruang 1`), kelas multi-nilai
>   (`9A, 7A` → dipisah), jumlah peserta dari teks bebas (`Kelas 9 : 16
>   Kelas 7 :16` → total 32).
> - **Modal popup animasi** menggantikan SweetAlert (sukses / error / warning
>   / info / konfirmasi) dengan ikon SVG animasi.
> - **Desain premium & mobile-friendly**: topbar dengan logo, banner sesi
>   aktif, kartu jadwal, ringkasan per tingkat, dan card view di HP.

## Palet Warna

| Warna              | Hex       | Penggunaan                                  |
| ------------------ | --------- | ------------------------------------------- |
| Biru dongker tua   | `#0b2447` | Topbar, header PDF, aksen utama             |
| Biru dongker       | `#19376d` | Tombol, border, header tabel                |
| Kuning OSIS        | `#f5c518` | Aksen, badge, tombol PDF, border rekap      |
| Hijau #46 Rossi    | `#30c75e` | Banner sesi aktif, status hadir             |
| Abu-netral         | `#6b7280` | Teks sekunder, latar kartu                  |

## Fitur

### Sesi Aktif (jadwal-aware)
1. **Banner Sesi Aktif** di atas halaman — menampilkan mata pelajaran yang
   sedang ujian beserta jam mulai–selesai (WIB).
2. **Kartu Jadwal** — semua hari ujian; hari ini disorot kuning.
3. **Klik kartu jadwal** → filter otomatis ke tanggal tersebut.
4. Bila tidak ada sesi aktif → banner menampilkan sesi berikutnya hari ini.

### Admin Dashboard
1. **Filter Tanggal** — pilih hari/tanggal ujian.
2. **Filter Tingkat** — Kelas 7 / 8 / 9 atau Semua.
3. **Filter Sub-Kelas** — dropdown menyesuaikan tingkat.
4. **Mode Tampilan**: Total Ruang / Per Sesi Detail.
5. **Quick pills tingkat** & **breakdown per tingkat** (klik untuk filter).

### Rekap Absensi (PDF)
- **Per Sesi** — Mata Pelajaran + (opsional) Kelas.
- **Per Hari** — semua sesi pada satu hari.
- **Per Tingkat** — Kelas 7 / 8 / 9.
- **Per Baris** — rekap satu sesi dari tabel/card.
- **Semua PDF diurutkan per kelas (7a–9i)**, lalu per ruang.

### Mobile-Friendly
- Card view otomatis di layar < 768px.
- Tabel desktop di layar lebih besar.
- Topbar sticky, touch target ≥ 44px, font 14–15px di input.
- Modal popup responsif (max-width 380px, padding 18px di HP).

## File

| File               | Keterangan                                                    |
| ------------------ | ------------------------------------------------------------- |
| `Code.gs`          | Server v2.1: jadwal, sesi aktif, sort per kelas, parsing fleksibel. |
| `index.html`       | Frontend v2.1: banner sesi aktif, jadwal, modal popup, premium design. |
| `appsscript.json`  | Manifest: `executeAs=USER_DEPLOYING`, `access=ANYONE`.        |
| `README.md`        | Dokumentasi ini.                                              |

## Konfigurasi

Edit konstanta di bagian atas `Code.gs`:

```javascript
const SPREADSHEET_ID = '1SUmmEqMBzEgYt6o5uyIhwcDJ9oGaawczsfmH5763Y5s';
const SHEET_NAME     = 'Form Responses 1';   // case-insensitive
const TIMEZONE       = 'Asia/Jakarta';        // WIB / GMT+7
const CACHE_TTL      = 60;
const CACHE_CHUNK_SIZE = 80000;
const DEFAULT_MAPEL  = [ /* 12 mata pelajaran */ ];
const DEFAULT_TINGKAT = ['7', '8', '9'];
const KELAS_SUFIX     = ['a','b','c','d','e','f','g','h','i'];
const RUANG_COUNT     = 27;
const JADWAL_UJIAN    = [ /* lihat di Code.gs */ ];
```

### Format Spreadsheet
Aplikasi membaca sheet `Form Responses 1` (hasil Google Form) dengan header:
```
Timestamp | MATA PELAJARAN | HARI, TANGGAL | NAMA PENGAWAS | RUANG |
KELAS | JUMLAH PESERTA SEHARUSNYA | JUMLAH PESERTA HADIR |
JUMLAH PESERTA TIDAK HADIR | NAMA PESERTA TIDAK HADIR |
NOMER PESERTA TIDAK HADIR | KETERANGAN
```
Aplikasi toleran terhadap:
- RUANG berupa angka (`1`) atau teks (`Ruang 1`).
- KELAS multi-nilai (`9A, 7A`).
- JUMLAH PESERTA berupa teks bebas (`Kelas 9 : 16 Kelas 7 :16`).
- HARI, TANGGAL sebagai Date atau teks (`5 Desember 2026`).

### Jadwal Ujian (WIB)
Didefinisikan di konstanta `JADWAL_UJIAN` dalam `Code.gs`:

| No | Hari, Tanggal                | Waktu          | Mata Pelajaran           |
| -- | ---------------------------- | -------------- | ------------------------ |
| 1  | Sabtu, 5 Desember 2026       | 07.30 – 09.30  | IPS                      |
|    |                              | 10.00 – 11.30  | Bahasa Jawa              |
| 2  | Senin, 7 Desember 2026       | 07.30 – 09.30  | Bahasa Indonesia         |
|    |                              | 10.00 – 12.00  | PABP                     |
| 3  | Selasa, 8 Desember 2026      | 07.30 – 09.30  | Pendidikan Pancasila     |
|    |                              | 10.00 – 11.30  | Informatika              |
| 4  | Rabu, 9 Desember 2026        | 07.30 – 09.30  | Bahasa Inggris           |
|    |                              | 10.00 – 11.30  | Seni Budaya              |
|    |                              | 10.00 – 11.30  | Prakarya                 |
| 5  | Kamis, 10 Desember 2026      | 07.30 – 09.30  | IPA                      |
|    |                              | 10.00 – 11.30  | PJOK                     |
| 6  | Jum'at, 11 Desember 2026     | 07.30 – 09.30  | Matematika               |

## Cara Deploy (Pertama Kali)

1. Buka <https://script.google.com> → **New project**.
2. Salin isi `Code.gs` ke file `Code.gs` (overwrite default).
3. **File → New → HTML file** beri nama `index` (tanpa ekstensi), salin isi `index.html`.
4. **Project Settings → "Show appsscript.json" manifest file in editor**,
   ganti isinya dengan `appsscript.json`.
5. **Deploy → New deployment**:
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
6. **Deploy**, izinkan akses, salin URL.

URL target: `https://script.google.com/macros/s/AKfycbyI2eEXi8LLGiMZV0IVg1vOHGb8BHMMwnUCX-zL1getRBiezrV3kSN68IuVutYWLhhO/exec`

## Setup Trigger Real-Time (PENTING — jalankan sekali setelah deploy)

1. Buka Apps Script Editor.
2. Pilih fungsi **`setupTrigger`** di dropdown.
3. Klik **Run**, izinkan akses.
4. Cek di **Triggers** — harus ada `warmCacheTrigger` tiap 1 menit.

## Endpoint JSON

| Mode        | URL                                                  | Keterangan                              |
| ----------- | ---------------------------------------------------- | --------------------------------------- |
| `page`      | `?mode=page` (default)                               | Halaman HTML utama.                     |
| `data`      | `?mode=data&tanggal=...&tingkat=...&sort=kelas`      | Data + summary + dropdown defaults.     |
| `meta`      | `?mode=meta`                                         | Meta + defaults tanpa rows.             |
| `refresh`   | `?mode=refresh`                                      | Paksa refresh cache.                    |
| `schedule`  | `?mode=schedule`                                     | Daftar sesi ujian + flag aktif.         |
| `active`    | `?mode=active`                                       | Baris data untuk sesi aktif hari ini.   |

## Troubleshooting

| Masalah                                | Solusi                                                    |
| -------------------------------------- | --------------------------------------------------------- |
| Tabel kosong                           | Pastikan header spreadsheet persis (lihat format di atas) |
| Data tidak urut per kelas              | Klik **Muat Ulang** — sort dilakukan di server            |
| Banner sesi tidak muncul               | Pastikan `JADWAL_UJIAN` di `Code.gs` terisi dengan benar  |
| Tanggal tidak muncul di dropdown       | Pastikan kolom HARI, TANGGAL terisi; jadwal tetap muncul  |
| fetch() gagal (CORS)                   | Pastikan deploy dengan access=ANYONE; fallback otomatis   |
| Trigger hilang setelah clasp push      | Jalankan `setupTrigger` lagi setelah push                 |

## Catatan Teknis
- Aplikasi **hanya baca**: `SpreadsheetApp.openById(...).getDisplayValues()`.
- Modal popup 100% CSS + JS (tanpa library eksternal).
- PDF dibuat di browser via jsPDF dari CDN.
- Cache limit 100KB per key; data >80KB otomatis dipecah.
- `executeAs=USER_DEPLOYING` + `access=ANYONE` → tanpa login Google.
- Logo: `https://yanuar-moga.github.io/assets/logo.jpg`.
