# Asas Kelas - Web App Data Peserta & Label Ruang

Paket ini berisi 2 file untuk deploy Google Apps Script Web App yang menampilkan data peserta ujian dan mencetak label ruang ukuran F4 Landscape.

## Konfigurasi Hardcode

Berikut nilai yang sudah di-hardcode di kode (sesuai request user):

| Variabel | Nilai | Lokasi |
|----------|-------|--------|
| `SPREADSHEET_ID` | `1W6BSnt-fpk8Q9YJqc03GiHd6jAzIrbaCwfBElI4tx0w` | `kode.gs` (baris atas) + `index.html` |
| `WEB_APP_URL` | `https://script.google.com/macros/s/AKfycbx0LJzQA0YEeWTIkUXKW4J2amZF-nvmlIOB8fcxqkqWJ159HR33XjBYTXTrJW5HpIPDeA/exec` | `index.html` (baris atas script) |

**URL Spreadsheet:** https://docs.google.com/spreadsheets/d/1W6BSnt-fpk8Q9YJqc03GiHd6jAzIrbaCwfBElI4tx0w/edit

## Isi Paket

```
asas-kelas-webapp.zip
├── kode.gs       (Google Apps Script - server side, dengan SPREADSHEET_ID hardcode)
├── index.html    (UI Web App - client side, dengan WEB_APP_URL hardcode)
└── README.md     (dokumentasi ini)
```

> **Catatan v3.0 (PERBAIKAN BUG)**: Ada 3 perbaikan:
>
> 1. **Distribusi Daftar Piket dikembalikan ke 2,3,3,3,3,2 = 16 baris per ruang** — Sejak v2.3, jumlah baris piket per hari mengikuti jumlah sesi mapel di sheet JADWALPELAJARAN (yang totalnya hanya 12 sesi, bukan 16). Akibatnya, kolom HARI & TANGGAL tidak terisi penuh untuk ruang yang punya 16 peserta. **Fix**: Jumlah baris piket per hari kini dikunci ke distribusi hardcoded: Sabtu=2, Senin=3, Selasa=3, Rabu=3, Kamis=3, Jum'at=2 (total=16). HARI & TANGGAL tetap dari sheet JADWALPELAJARAN (jadi bila admin ubah tanggal, kolom Tanggal ikut berubah). Perbaikan ini berlaku di: tab Daftar Piket (web app), Download Excel Piket, dan menu spreadsheet "📋 Buat Daftar Piket" (kode.gs). Konstanta: `PIKET_DISTRIBUTION = [2,3,3,3,3,2]` di index.html, `PIKET_DISTRIBUSI = [2,3,3,3,3,2]` di kode.gs.
>
> 2. **Dashboard "SUB TOTAL TINGKAT 9" tidak lagi terpotong ke 2 baris** — Sebelumnya teks "SUB TOTAL TINGKAT 9" di baris subtotal dashboard ter-split jadi "SUB TOTAL TINGKAT" + "9" (wrap) karena cell `colspan=2` (170px) terlalu sempit untuk teks 14px bold. **Fix**: Tambah `white-space:nowrap` + kurangi `padding-right` dari 16px ke 10px pada cell label subtotal. Sekarang "SUB TOTAL TINGKAT 9" tampil sejajar dalam satu baris.
>
> 3. **Default logo Kartu Peserta diganti dari Tut Wuri Handayani ke Pemalang** — Semua 6 referensi default/fallback `cardLogo` diubah dari `tut.jpg` ke `pemalang.png`. Tombol pilih cepat Pemalang kini ditempatkan pertama (default aktif). Tombol Tut Wuri Handayani tetap tersedia sebagai opsi kedua.
>
> Versi dinaikkan ke 3.0.

> **Catatan v2.9 (PERBAIKAN BUG)**: Ada 2 bug yang diperbaiki:
>
> 1. **Bug "Data peserta belum dimuat. Klik Refresh dulu." saat Download Excel Piket** — Penyebab: `state.dataPeserta` diset tidak konsisten. Fungsi `loadDataPeserta()` menyimpannya sebagai array (`result.ruangList`), sedangkan `loadDataKartu()`/`loadDataDenah()` menyimpannya sebagai object (`result`). Pengecekan di `downloadPiketExcel()` memaksa `state.dataPeserta.ruangList` (object property) — jadi gagal saat data dimuat dari tab Piket. **Fix**: Semua load function kini memakai helper `applyPesertaResult(result)` yang menyimpan `state.dataPeserta = result` (object utuh) secara konsisten. Selain itu, bila data belum dimuat saat klik Download, otomatis dipicu `loadDataPeserta()`.
>
> 2. **Bug "ganti nama siswa di sheet KELAS9 tidak terupdate di Kartu Peserta"** — Penyebab: Tombol Refresh di tab Piket hanya me-refresh `state.dataPeserta` & render piket, **tidak** me-refresh `state.dataKartu`. Akibatnya, user sudah edit nama di sheet KELAS9 + klik Refresh di tab Piket, tapi saat buka tab Kartu, nama yang tampil masih nama lama (karena `state.dataKartu` tidak di-refresh). **Fix**: Helper `applyPesertaResult(result)` kini me-refresh **semua tab peserta yang sudah dimuat** (Piket, Kartu, Denah, Pembagian Ruang, No Meja) sekaligus — dengan mempertahankan filter/dropdown user. Jadi klik Refresh/Muat Data di salah satu tab → semua tab lain ikut diperbarui. Plus: bila user sudah pernah load salah satu tab peserta, lalu pindah ke tab peserta lain, data langsung dirender dari cache (tanpa API call baru) lewat `ensurePesertaTabLoaded()`.
>
> Versi dinaikkan ke 2.9.

> **Catatan v2.8**: (1) **Koreksi tombol Tutup popup About**: di v2.7 pakai `text-align:center` yang tidak efektif (karena `.btn` adalah `inline-flex`); kini diganti `display:flex; align-items:center; justify-content:center;` — teks "Tutup" benar-benar rata tengah sekarang. (2) **Denah Kursi — jarak PENGAWAS**: ditambah jarak ~2 baris kursi (≈128px) antara kotak PENGAWAS (bawah) dan baris meja siswa terdepan, supaya proporsional. Berlaku di preview, print, & PDF. Versi dinaikkan ke 2.8.
>
> **Catatan v2.7**: (1) **Dashboard — lebar kolom rekap siswa diratakan** antar kelas 7/8/9: tabel kini pakai `table-layout:fixed` + lebar kolom tetap (No 60px, Kelas 110px, Laki-laki/Perempuan/Jumlah 110px, Nama Wali Kelas sisanya). Nama wali panjang otomatis word-break, tidak menggeser kolom. (2) **Rekap Jumlah Siswa** (grand total): kolom **"L/P Belum Diisi" dihilangkan** (header, body, footer, & Export Excel). (3) **Popup About**: teks tombol **Tutup** kini `text-align:center` (sebelumnya rata kiri). (4) **Simbol aplikasi 🎓** di header diganti **gambar logo** (`https://yanuar-moga.github.io/assets/logo.jpg`, bulat 32px, border putih). Versi dinaikkan ke 2.7.
>
> **Catatan v2.6**: (1) **Posisi kotak PENGAWAS** di denah kursi dipindah dari atas ke **bawah** (baris belakang), dan lebarnya dibuat **proporsional** (selebar teks "PENGAWAS" + sedikit, ~130px, posisi tengah) — bukan lagi menjangkau seluruh lebar grid. Berlaku di preview, print, PDF, dan Export Excel. (2) Di tab Konfigurasi, field **URL Logo Kiri Atas Kartu** kini punya tombol pilih cepat: **🏫 Tut Wuri Handayani** (`tut.jpg`) & **🛡️ Pemalang** (`pemalang.png`), plus preview thumbnail. Versi dinaikkan ke 2.6.
>
> **Catatan v2.5**: (1) **Kotak PENGAWAS** ditambahkan di baris depan denah kursi (tengah, menjangkau seluruh lebar grid, latar hijau) — muncul di preview & cetak/print PDF. (2) **Popup About** didesain ulang jadi minimalis & profesional: hero gradient (logo + nama + tagline), info ringkas 3 baris (Versi/Build/Sekolah), link lynk.id, footer copyright. Versi dinaikkan ke 2.5.
>
> **Catatan v2.4**: (1) Perbaikan bug tanggal di sheet JADWALPELAJARAN — cell `HARI, TANGGAL` yang ter-convert jadi Date object (tampil `"Sat Dec 05 2026 15:00:00 GMT+0700..."`) kini otomatis diformat balik ke `"Sabtu, 5 Desember 2026"`. Tersedia menu **⚙️ PESERTA → 🔧 Perbaiki Tanggal Jadwal** untuk sheet yang sudah ada. (2) Tab baru **🏫 Pembagian Ruang** menampilkan daftar ruang ujian (NO, RUANGAN DIPAKAI, KELAS, JUMLAH PESERTA, NOMOR PESERTA rentang).
>
> **Catatan v2.3**: Sistem memakai sheet **JADWALPELAJARAN** sebagai sumber tunggal jadwal mata pelajaran. Semua tampilan jadwal (kartu peserta, label soal, daftar piket) mengambil data dari sheet ini. Edit sheet → semua tampilan jadwal ikut berubah. Lihat langkah deploy #6.
>
> **Catatan v2.2**: Sistem memakai sheet **DASHBOARD** sebagai cache rekap. Sheet ini otomatis dibuat saat pertama kali web app membuka tab Dashboard, dan otomatis diperbarui saat admin mengedit sheet KELAS7/8/9 (via `onEdit`). Admin juga bisa refresh manual lewat menu **⚙️ PESERTA → 📊 Refresh Dashboard (Rekap)**.

## Cara Deploy

### 1. Upload kode.gs ke Apps Script Project

1. Buka spreadsheet `Template V4` Anda di Google Sheets
2. Buka menu **Extensions → Apps Script**
3. Hapus semua kode lama di `Code.gs`
4. **Rename** file `Code.gs` menjadi `kode.gs` (klik kanan → Rename)
5. Copy seluruh isi file `kode.gs` dari paket ini, paste ke editor
6. Save (Ctrl+S)

### 2. Tambahkan file index.html

1. Di Apps Script editor, klik tombol **+** di samping "Files"
2. Pilih **HTML**
3. Beri nama: `index` (otomatis jadi `index.html`)
4. Hapus kode default, copy seluruh isi file `index.html` dari paket ini
5. Save (Ctrl+S)

### 3. Deploy sebagai Web App

1. Klik **Deploy → New deployment** (pojok kanan atas)
2. Klik ikon roda ⚙️ → pilih **Web app**
3. Isi:
   - **Description**: `Asas Kelas Web App`
   - **Execute as**: `Me (email Anda)`
   - **Who has access**: pilih salah satu:
     - `Anyone` (publik, siapa saja dengan link bisa akses)
     - `Anyone with Google account` (perlu login Google)
4. Klik **Deploy**
5. **Authorize access** saat diminta
6. Copy **Web app URL** yang muncul (format: `https://script.google.com/macros/s/XXXX/exec`)

### 4. Akses Web App

Buka URL deployment di browser. Anda akan melihat:
- **Tab Label Kaca**: tabel ringkasan per ruang + tombol cetak label
- **Tab Daftar Piket**: daftar peserta per ruang dengan jadwal piket
- **Tab Konfigurasi**: atur judul/format label

### 5. Setup Sheet DASHBOARD (cache rekap — agar dashboard load cepat)

Mulai v2.2, tab **Dashboard** membaca rekap dari sheet **DASHBOARD** (bukan memindai KELAS7/8/9 setiap kali). Sheet ini otomatis dibuat saat pertama kali membuka tab Dashboard, tapi disarankan dibuat sekali manual agar dashboard langsung cepat:

1. Di spreadsheet, refresh halaman (F5) agar menu **⚙️ PESERTA** muncul.
2. Klik menu **⚙️ PESERTA → 📊 Refresh Dashboard (Rekap)**.
3. Akan muncul notifikasi + sheet baru bernama **DASHBOARD** otomatis terbuat.
4. **Auto-refresh**: setiap kali admin mengedit sheet KELAS7/8/9, sheet DASHBOARD otomatis di-update (via trigger `onEdit` bawaan — tidak perlu setup tambahan).
5. **Force-refresh** dari web app: buka `URL?force=1`, atau klik Refresh sambil tahan **Shift**.

**Struktur sheet DASHBOARD** (bisa dilihat langsung oleh admin di spreadsheet):

| Baris | Isi |
|---|---|
| 1 | Judul: `DASHBOARD REKAP DATA KELAS` |
| 2 | `Data per: dd/MM/yyyy HH:mm:ss` (timestamp refresh terakhir) |
| 3 | Header: `TINGKAT \| KELAS \| L \| P \| JUMLAH \| L/P KOSONG \| WALI KELAS` |
| 4+ | Data per kelas (9A..9I), diikuti baris `SUB TOTAL 9` |
| ... | Begitu seterusnya untuk Tingkat 7 dan 8 |
| terakhir | `GRAND TOTAL` |

> Sheet DASHBOARD hanya berisi ~32 baris, sehingga API membacanya dalam <300ms (vs memindai 3 sheet besar ~3 detik). Baris `L/P KOSONG` menandai siswa yang kolom L/P-nya belum diisi — siswa tersebut tetap dihitung ke JUMLAH (bukan diabaikan).

### 6. Setup Sheet JADWALPELAJARAN (sumber tunggal jadwal mata pelajaran)

Mulai v2.3, **semua tampilan jadwal** (kartu peserta bagian kanan, label soal, daftar piket) mengambil data dari sheet **JADWALPELAJARAN**. Jadi ketika Anda ingin mengubah jadwal, cukup edit sheet ini — semua data terkait ikut berubah.

**Header sheet JADWALPELAJARAN** (5 kolom):

| NO | HARI, TANGGAL | WAKTU | MATA PELAJARAN | KETERANGAN |
|---|---|---|---|---|

**Aturan pengisian** (penting):
- Setiap hari diawali baris dengan **NO** (mis. `1.`, `2.`, ...) dan **HARI, TANGGAL** lengkap (mis. `Sabtu, 5 Desember 2026`).
- Sesi mata pelajaran berikutnya di hari yang sama: biarkan **NO** & **HARI, TANGGAL** kosong, isi hanya WAKTU + MATA PELAJARAN + (opsional) KETERANGAN.
- **KETERANGAN** untuk mapel yang berlaku khusus kelas tertentu, mis. `Kelas 7` atau `Kelas 8 dan 9`. Bila kosong → berlaku untuk semua kelas (7, 8, 9).

**Contoh data default** (sesuai jadwal ASAS 2026/2027):

```
NO  HARI, TANGGAL            WAKTU          MATA PELAJARAN        KETERANGAN
1.  Sabtu, 5 Desember 2026   07.30 - 09.30  IPS
                             10.00 - 11.30  Bahasa Jawa
2.  Senin, 7 Desember 2026   07.30 - 09.30  Bahasa Indonesia
                             10.00 - 12.00  PABP
3.  Selasa, 8 Desember 2026  07.30 - 09.30  Pendidikan Pancasila
                             10.00 - 11.30  Informatika
4.  Rabu, 9 Desember 2026    07.30 - 09.30  Bahasa Inggris
                             10.00 - 11.30  Seni Budaya            Kelas 7
                             10.00 - 11.30  Prakarya               Kelas 8 dan 9
5.  Kamis, 10 Desember 2026  07.30 - 09.30  IPA
                             10.00 - 11.30  PJOK
6.  Jum'at, 11 Desember 2026 07.30 - 09.30  Matematika
```

**Cara setup:**
1. Buka spreadsheet → refresh (F5) agar menu **⚙️ PESERTA** muncul.
2. Klik **⚙️ PESERTA → 📅 Buat Sheet JADWALPELAJARAN**. Sheet akan otomatis dibuat dengan data default di atas (jika belum ada). Jika sudah ada, isi dibiarkan apa adanya.
3. Edit sheet sesuai kebutuhan. Setiap kali sheet di-edit, cache jadwal otomatis di-invalidasi (`onEdit`).
4. Di web app, buka tab **📅 Jadwal** → klik **🔄 Refresh** untuk melihat perubahan.

**Tab 📅 Jadwal di web app:**
- Stat cards: jumlah hari, total sesi, jumlah mata pelajaran.
- Tabel jadwal dengan rowspan (NO & HARI digabung per hari).
- Status bar: "Sumber: Sheet JADWALPELAJARAN · Data per: <timestamp> · [segar/dari cache]".
- Tombol **📥 Export Excel** (SheetJS) dan **🖨️ Cetak Jadwal** (print window).

**Yang ikut berubah saat sheet JADWALPELAJARAN di-edit:**
- ✅ Tab **📅 Jadwal** — tampilan langsung dari sheet.
- ✅ Tab **💳 Cetak Kartu ASAS** — jadwal di kartu kanan (sebelumnya hardcoded `SCHEDULE_KARTU`).
- ✅ Tab **📋 Label Soal** — daftar mapel/tanggal/waktu dibangun dari jadwal.
- ✅ Tab **📋 Daftar Piket** — kolom HARI & TANGGAL per baris (auto-fill dari jumlah sesi per hari).
- ✅ Menu **⚙️ PESERTA → Ambil Data Peserta** di spreadsheet — HARI/TANGGAL piket dari sheet (kode.gs `bacaJadwalPiketDariSheet()`).

> **Catatan perubahan daftar piket**: sebelum v2.3, daftar piket memakai siklus hardcoded (2+3+3+3+3+2 = 16 baris per ruang). Sekarang jumlah baris per hari mengikuti jumlah sesi mapel hari tsb. Bila suatu ruang punya lebih peserta daripada total sesi (jarang), baris siswa diisi dengan hari terakhir jadwal.

## Fitur

### Tab Dashboard (v2.2, kolom konsisten v2.7)
- Rekap data per kelas (L, P, Jumlah, L/P kosong, Wali) dari sheet **DASHBOARD** (cache, load cepat)
- Subtotal per tingkat (7/8/9) + grand total
- Search, Export Excel, Cetak
- **Kolom konsisten (v2.7)**: tabel rekap per kelas pakai `table-layout:fixed` + lebar kolom tetap → kolom kelas 7/8/9 kini sama lebar & rapi (sebelumnya kolom kelas 9 beda lebar karena nama wali panjang). Nama wali panjang otomatis word-break.
- **Rekap Jumlah Siswa (v2.7)**: kolom "L/P Belum Diisi" dihilangkan dari header/body/footer & Export Excel.

### Tab Jadwal (v2.3, perbaikan tanggal v2.4)
- Jadwal mata pelajaran ASAS dari sheet **JADWALPELAJARAN** (sumber tunggal)
- Stat cards: jumlah hari, total sesi, jumlah mapel
- Tabel jadwal dengan rowspan (NO & HARI digabung per hari)
- Status bar "Sumber: Sheet JADWALPELAJARAN · Data per: <ts>"
- Export Excel, Cetak Jadwal
- **Perbaikan bug tanggal (v2.4)**: cell yang ter-convert jadi Date object otomatis diformat balik ke `"Sabtu, 5 Desember 2026"`

### Tab Pembagian Ruang (BARU v2.4)
- Daftar ruang ujian dari sheet **RUANG_UJIAN** (via `apiGetDataPeserta`)
- Header: `NO | RUANGAN DIPAKAI | KELAS | JUMLAH PESERTA | NOMOR PESERTA (rentang)`
- Stat cards: total ruang, total peserta, kapasitas maks/ruang
- Search filter (ruang/bangunan/kelas), renumber otomatis
- Export Excel, Cetak
- Grand total baris di bawah tabel

### Tab Label Kaca
- Tabel ringkasan: KETERANGAN NAMA RUANG, NAMA RUANG KELASNYA, rentang Kelas A & B
- Stat card: total ruang, total peserta A, total peserta B
- Search box untuk filter
- Tombol **🖨️ Cetak Label (F4)** untuk buka modal print

### Cetak Label Ruang (F4 Landscape)
- Preview grid kartu label (sesuai desain contoh)
- Banner **PREVIEW CETAK** yang menjelaskan bahwa tampilan kartu adalah preview label yang akan dicetak
- Klik kartu untuk pilih/batalkan
- Filter per ruang, atau "Pilih Semua"
- Tombol **🖨️ Print Sekarang** — buka dialog print browser ke ukuran **F4 / HVS (21cm × 33cm) Landscape**
- Tombol **📄 Simpan PDF** — generate file PDF langsung (F4 Landscape, satu halaman per kartu) via html2pdf.js
- Saat dialog print browser muncul:
  - **Margin**: pilih `None` atau `Default`
  - **Scale**: `100%`
  - **Background graphics**: **aktifkan** (centang)
- Format label mengikuti desain contoh:
  - Border hitam tipis dengan sudut membulat
  - Judul besar: `RUANG 4 (R4)` — **font Arial Black**, ukuran diperbesar (56mm di print), tetap wrap & terpusat di tengah bingkai
  - Subjudul: `RUANG UJIAN ASAS · 2026/2027`
  - Dua baris kelas dengan rentang nomor peserta

### Fitur Simpan PDF
- Menggunakan pustaka `html2pdf.js` (CDN: cdnjs) yang dibundle dengan jsPDF + html2canvas
- Ukuran PDF: **F4/HVS Landscape (330mm × 210mm = 33cm × 21cm)**, 1 halaman per kartu label
- Nama file otomatis: `Label_Ruang_YYYY-MM-DD.pdf`
- Hanya kartu yang **dipilih** (klik/kartu terseleksi) yang akan dimasukkan ke PDF
- Overlay loading muncul selama proses rendering PDF

### Tab Daftar Piket
- Daftar peserta lengkap per ruang
- Auto-fill jadwal piket: Sabtu(2) - Senin(3) - Selasa(3) - Rabu(3) - Kamis(3) - Jum'at(2)
- Search untuk filter ruang/kelas/nama

### Tab Cetak Kartu ASAS (BARU)
- Cetak **Kartu Peserta ASAS** di kertas **F4/HVS Portrait (21cm × 33cm)**
- Setiap lembar berisi **4 peserta** (kartu kiri = biodata + TTD kepala sekolah, kartu kanan = jadwal ASAS)
- Layout mengikuti file `card html.txt` terlampir:
  - Font **Times New Roman**, hitam-putih
  - Header kartu: logo kiri, judul tengah (KARTU PESERTA / JADWAL MATA PELAJARAN), romawi kelas kanan (VII/VIII/IX)
  - Kartu kiri: biodata (No. Peserta, Nama, Kelas, Ruang) + TTD kepala sekolah (overlay stempel)
  - Kartu kanan: tabel jadwal 6 hari (Sabtu-Jum'at) dengan mata pelajaran ASAS
  - Garis putus-putus pembatas antar peserta untuk potong kertas
- Filter per Kelas (7/8/9), per Ruang, dan search nama/no. peserta
- Stat card: Total Peserta, Akan Dicetak, Halaman F4
- Preview lembar F4 di-scale agar pas di layar
- Pagination antar halaman preview
- Tombol **🖨️ Print Kartu** — buka dialog print browser (F4 Portrait)
- Tombol **📄 Simpan PDF Kartu** — generate PDF langsung via html2pdf.js (F4 Portrait, 1 halaman per lembar)
- Pengaturan kartu (nama sekolah, tahun, kepala sekolah, NIP, tanggal, URL logo, URL TTD, toggle TTD) ada di tab Konfigurasi

### Tab Konfigurasi
- Atur judul utama, subjudul, format penomoran ruang
- Pilih layout: dua kelas (A & B) / hanya A / hanya B
- Simpan ke localStorage browser
- **Pilih cepat logo kartu (v2.6)**: field URL Logo Kiri Atas Kartu kini punya 2 tombol — 🏫 **Tut Wuri Handayani** (`tut.jpg`) & 🛡️ **Pemalang** (`pemalang.png`). Tombol aktif di-highlight, plus thumbnail preview.

### Tab Denah Kursi (BARU v2.0, PENGAWAS v2.5, posisi & ukuran v2.6, jarak v2.8)
- Layout mengular (snake) dari kanan-bawah, kolom pair (kelas A kanan + kelas B kiri) dengan lorong antar kolom
- Pilih baris (2-6) & kolom (auto/manual) per ruang
- Preview, Print (F4 landscape), Simpan PDF, Export Excel
- **Kotak PENGAWAS (v2.6/v2.8)**: dipindah ke **baris belakang (bawah)** denah — bukan lagi di atas. Lebarnya **proporsional** (~130px, selebar teks "PENGAWAS" + sedikit), posisi **tengah**. Latar hijau `#e8f5e9`, teks hijau gelap, border-radius 4px. **Jarak ~2 baris kursi (≈128px) dari baris meja siswa terdepan (v2.8)**. Muncul di preview, print, PDF & Export Excel.
- Legenda mencantumkan PENGAWAS + Kelas A + Kelas B

### Popup About (redesain v2.5, tombol Tutup rata tengah v2.8)
- **Hero gradient** biru (logo 64px + nama aplikasi + tagline "Asesmen Sumatif Akhir Semester")
- Info ringkas 3 baris: Versi, Build, Sekolah (border-bottom tipis, bukan card terpisah)
- Link lynk.id di pill latar terang + ikon 🔗
- Footer copyright kecil
- Header modal lama ("Tentang Aplikasi" + tombol ×) dihilangkan; cukup hero + tombol Tutup
- **Tombol Tutup rata tengah (v2.8)**: `display:flex; align-items:center; justify-content:center;` (sebelumnya `text-align:center` tidak efektif karena `.btn` inline-flex)

## Sumber Data

| Sheet | Fungsi |
|-------|--------|
| `CONFIG` | Info event (nama sekolah, nama event, tahun pelajaran) |
| `RUANG_UJIAN` | Data ruang + rentang nomor peserta per kelas |
| `KELAS7`, `KELAS8`, `KELAS9` | Master data siswa (untuk lookup nama di tab Daftar Piket) |

Script auto-detect posisi kolom dari header, jadi tangguh terhadap perbedaan struktur sheet (ada/tidaknya kolom HEAD di awal).

## Mode Akses

Web App ini mendukung 2 mode:

1. **Mode Web App (google.script.run)** — default saat diakses via URL deployment Google. Aman, tidak perlu konfigurasi tambahan.

2. **Mode Standalone (fetch)** — jika ingin host `index.html` di tempat lain (GitHub Pages, Netlify, dll), buka tab Konfigurasi dan set Web App URL.

## Troubleshooting

### ❌ "Failed to fetch" / Data tidak muncul

**Penyebab paling umum & solusinya:**

#### 1. Halaman dibuka via `file://` (paling sering)
Jika Anda membuka `index.html` langsung dari folder (URL: `file:///C:/...`), browser **block semua fetch** karena alasan keamanan.

**Solusi A — Pakai mode Web App (recommended):**
1. Upload `index.html` ke Apps Script project (bukan buka lokal)
2. Deploy sebagai Web App
3. Akses via URL deployment (`https://script.google.com/macros/s/XXXX/exec`)

**Solusi B — Host di GitHub Pages/Netlify:**
1. Upload `index.html` ke repository GitHub
2. Enable GitHub Pages
3. Akses via URL `https://username.github.io/repo/`

#### 2. Web App belum di-deploy dengan access "Anyone"
Jika access = "Anyone with Google account", response API akan jadi halaman login (bukan JSON).

**Solusi:**
1. Apps Script editor → Deploy → Manage deployments
2. Edit deployment → Who has access: **Anyone** (bukan "Anyone with Google account")
3. Save

#### 3. Fungsi API belum di-deploy
Setiap kali Anda edit `kode.gs`, perlu **deploy ulang** supaya perubahan aktif.

**Solusi:**
1. Apps Script editor → Deploy → New deployment (atau Manage deployments → Edit → Version: New version)
2. Test dengan tombol **🧪 Test Koneksi** di tab Konfigurasi

#### 4. Authorization belum diberikan
**Solusi:** Buka URL deployment → klik "Authorize" → pilih akun Google → Allow

---

### 🧪 Test Koneksi (Fitur Baru)

Tab **Konfigurasi** sekarang punya tombol **🧪 Test Koneksi** yang menampilkan:
- Mode aktif (Web App / Standalone)
- URL halaman + protocol
- WEB_APP_URL dan SPREADSHEET_ID yang aktif
- Hasil test request ke API
- Pesan error spesifik + solusi

Klik tombol ini untuk diagnosa cepat masalah koneksi.

### Masalah Lain

| Masalah | Solusi |
|---------|--------|
| Error "Authorization required" | Buka Apps Script → Deploy → Manage deployments → Authorize |
| Data tidak muncul | Pastikan sheet `RUANG_UJIAN`, `KELAS7/8/9`, `CONFIG` ada di spreadsheet |
| Print label tidak sesuai ukuran | Set margin `None` + scale `100%` + centang `Background graphics` |
| Label terpotong | Pastikan printer di-set ke ukuran F4/Folio Landscape |
| Web App URL berubah | Setiap kali deploy ulang dengan version baru, URL bisa berubah. Update jika pakai mode Standalone |

## Versi

- **Versi**: 2.8
- **Tahun Pelajaran**: 2026/2027
- **Sekolah**: SMP Negeri 1 Moga

## Changelog v2.8

### Perbaikan 1: Tombol Tutup popup About benar-benar rata tengah

#### Masalah (v2.7)
Di v2.7 tombol Tutup diberi `text-align:center`, tapi ternyata **tidak efektif** karena class `.btn` memakai `display: inline-flex; align-items: center;` — `text-align` tidak mengatur konten flex. Akibatnya teks "Tutup" tetap rata kiri (terlihat di screenshot user).

#### Solusi (v2.8)
- Inline style tombol Tutup diganti: `display:flex; align-items:center; justify-content:center;` (mengganti `text-align:center`).

#### Verifikasi
- `getComputedStyle(button).justifyContent` = `center`, `display` = `flex`, teks "Tutup" ✓

---

### Perbaikan 2: Jarak PENGAWAS di Denah Kursi

#### Masalah
Kotak PENGAWAS (di bawah) terlalu menempel ke baris meja siswa terdepan — kurang proporsional.

#### Solusi (v2.8)
- `.denah-table td.denah-pengawas-wrap` padding-top dinaikkan dari `6px` → `120px` (≈ 2× tinggi baris kursi 60px). Ditambah border-spacing tabel 8px → total jarak visual ≈ 128px.
- Berlaku di preview, print, & PDF (karena dirender di `renderDenahPageHtml`).

#### Verifikasi
- Jarak visual (last seat row bottom → PENGAWAS box top) = **128px ≈ 2.1 baris kursi** ✓
- `paddingTop` computed = `120px` ✓

#### Catatan deploy
- Cukup redeploy Web App dgn `index.html` baru (perubahan v2.8 hanya di sisi klien, tidak ada perubahan `kode.gs`).

## Changelog v2.7

### Perubahan 1: Lebar kolom rekap siswa diratakan (kelas 7/8/9)

#### Masalah
Di Dashboard, tabel rekap per kelas (kelas 7, 8, 9) adalah 3 tabel terpisah dgn `table-layout` auto. Lebar kolom dihitung per-tabel berdasarkan konten, jadi kalau nama wali kelas 9 lebih panjang/pendek, kolomnya bergeser — terlihat tidak rapi antar tingkat.

#### Solusi (v2.7)
- `.table-rekap` kini `table-layout: fixed`.
- Lebar kolom tetap via kelas: `col-no` (60px), `col-kelas` (110px), `col-num` (110px) untuk Laki-laki/Perempuan/Jumlah, `col-wali` sisanya (auto).
- Header `th` di `renderDashboard` ditambah kelas tsb (ganti inline `style="width:50px;"` lama).
- `tbody td` ditambah `word-break: break-word` supaya nama wali panjang (mis. "Prof. Dr. H. Muhammad Rizki Pratama, M.Pd., Ph.D.") tetap muat tanpa menggeser kolom.

#### Verifikasi
- 3 grade block, lebar kolom tiap grade **identik**: `60,110,110,110,110,560` (No, Kelas, L, P, Jumlah, Wali) ✓
- Nama wali panjang (kelas 9A) tidak menggeser kolom ✓

---

### Perubahan 2: Kolom "L/P Belum Diisi" dihilangkan dari Rekap Jumlah Siswa

#### Masalah
Di tabel **REKAP JUMLAH SISWA** (grand total), kolom "L/P Belum Diisi" tidak diisi / tidak relevan untuk tampilan ringkas.

#### Solusi (v2.7)
- Hapus `<th>L/P Belum Diisi</th>` dari header HTML.
- Hapus sel L/P dari `tbodyGrandTotal` & `tfootGrandTotal` di `renderDashboard`.
- Hapus kolom "L/P Belum Diisi" dari Sheet 2 ("Rekap Jumlah Siswa") di `exportDashboardExcel` (header + body + grand total + `!cols`).

#### Verifikasi
- Header grand total = 6 kolom (No, Tingkat, Jumlah Kelas, L, P, Total Siswa), teks "Belum Diisi" tidak ada ✓
- Catatan: peringatan L/P kosong di tabel **per-kelas** (badge ⚠ + warn banner) tetap dipertahankan — hanya kolom di tabel ringkas grand total yg dihilangkan.

---

### Perubahan 3: Tombol Tutup popup About rata tengah

#### Masalah
Teks tombol "Tutup" di popup About rata kiri (karena CSS `.btn` default `text-align:left`).

#### Solusi (v2.7)
- Tambah `text-align:center` inline pada tombol Tutup di `#aboutModal`.

#### Verifikasi
- `getComputedStyle(button).textAlign` = `center`, teks "Tutup" ✓

---

### Perubahan 4: Simbol aplikasi 🎓 diganti logo

#### Masalah
Header pakai emoji 🎓 sebagai ikon aplikasi — kurang formal/branding.

#### Solusi (v2.7)
- `<span class="icon">🎓</span>` → `<span class="icon"><img src="https://yanuar-moga.github.io/assets/logo.jpg" ...></span>` (dgn `onerror` hide bila gagal load).
- CSS `.header h1 .icon` kini `inline-flex` 32×32; `.icon img` 32×32, `object-fit:cover`, `border-radius:50%`, border putih semi-transparan — logo bulat rapi sejajar teks "Asas Kelas - Data Peserta".

#### Verifikasi
- Logo IMG hadir, emoji 🎓 hilang dari header, no overflow ✓

#### Catatan deploy
- Cukup redeploy Web App dgn `index.html` baru (perubahan v2.7 hanya di sisi klien, tidak ada perubahan `kode.gs`).
- Header langsung tampilkan logo; Dashboard kolom rapi; About tombol rata tengah.

## Changelog v2.6

### Perubahan 1: Posisi & ukuran kotak PENGAWAS di Denah Kursi

#### Masalah (v2.5)
Di v2.5 kotak PENGAWAS ditaruh di **baris depan (atas)** dan menjangkau **seluruh lebar grid**. User ingin: posisi di **bawah** (baris belakang) dan ukuran **proporsional** (selebar teks "PENGAWAS" + sedikit), bukan memanjang sepanjang grid.

#### Solusi (v2.6)
1. **Posisi**: baris PENGAWAS dipindah dari **sebelum** loop baris kursi ke **sesudah** loop (jadi baris terakhir / paling bawah).
2. **Ukuran proporsional**: cell pembungkus `td.denah-pengawas-wrap` (colspan penuh, border none, transparent, `text-align:center`) → di dalamnya `<div class="denah-pengawas">` berukuran `display:inline-block; width:130px;` jadi kotak yang terlihat hanya selebar teks + padding, posisi tengah. Border-radius 4px.
3. **Export Excel**: baris PENGAWAS juga dipindah ke akhir (setelah baris data) + di-merge penuh via `!merges` agar konsisten dgn tampilan HTML.
4. Legenda diperbarui: "PENGAWAS (baris belakang)".

#### Verifikasi
- Render test: PENGAWAS di **baris terakhir** (bukan pertama), total 5 baris (4 kursi + 1 PENGAWAS), lebar kotak **130px** (proporsional), teks "PENGAWAS" ✓

---

### Perubahan 2: Tombol pilih cepat logo di Konfigurasi

#### Fungsi
Field **URL Logo Kiri Atas Kartu** di tab Konfigurasi kini punya 2 tombol pilih cepat + thumbnail preview, supaya admin tak perlu copy-paste URL panjang.

#### Implementasi
- 2 tombol pill (`button.lqp-btn`):
  - 🏫 **Tut Wuri Handayani** → `https://apxid.github.io/informatika/asa26/assets/tut.jpg`
  - 🛡️ **Pemalang** → `https://apxid.github.io/informatika/asa26/assets/pemalang.png`
- `pilihLogoKartu(url, btn)`: isi input `cfgCardLogo` + panggil `syncLogoQuickPick()`.
- `syncLogoQuickPick()`: highlight tombol yg URL-nya cocok dgn nilai input saat ini (dipanggil juga saat `loadConfig`), tampilkan thumbnail 26×26 + label "terpilih" / "logo kustom".
- CSS `.logo-quick-pick`: flex-wrap, pill biru muda, `.active` jadi biru solid putih.

#### Verifikasi
- 2 tombol hadir, tombol tutwuri aktif by default (cocok nilai input `tut.jpg`) ✓
- Klik Pemalang → input jadi `pemalang.png`, tombol Pemalang aktif ✓
- Klik balik tutwuri → input jadi `tut.jpg`, tombol tutwuri aktif ✓
- Thumbnail preview muncul, no overflow ✓

#### Catatan deploy
- Cukup redeploy Web App dgn `index.html` baru (perubahan v2.6 hanya di sisi klien, tidak ada perubahan `kode.gs`).
- Saat admin buka tab Konfigurasi, tombol pilih cepat langsung sinkron dgn logo tersimpan di localStorage.

## Changelog v2.5

### Fitur 1: Kotak PENGAWAS di baris depan Denah Kursi

#### Fungsi
Setiap denah kursi (preview, print, PDF) kini menampilkan satu kotak **"PENGAWAS"** di baris paling depan (atas), yang menjangkau seluruh lebar grid. Berguna menandai posisi meja pengawas di depan ruang.

#### Implementasi
- Di `renderDenahPageHtml()`, sebelum loop baris kursi, sisipkan 1 `<tr>` berisi `<td class="denah-pengawas" colspan="N">PENGAWAS</td>` di mana `N = 2*kolomPair - 1` (jumlah kolom cell pair + gap antar kolom).
- CSS baru `.denah-table td.denah-pengawas`: border 2px hitam, latar hijau `#e8f5e9`, teks hijau gelap `#1b5e20`, font-weight 800, letter-spacing 2px, padding 14px.
- Legenda diperbarui: tambah chip hijau "PENGAWAS (baris depan)" di awal, `flex-wrap` agar responsif.

#### Otomatis menyesuaikan lebar
`colspan` dihitung dinamis = `2*kolomPair - 1`, jadi kotak PENGAWAS selalu menjangkau tepat seluruh lebar grid berapa pun ukuran ruang:
- 8 peserta/4 baris → 2 col-pair → colspan 3
- 16 peserta/4 baris → 4 col-pair → colspan 7
- 32 peserta/4 baris → 8 col-pair → colspan 15

Karena PENGAWAS dirender di `renderDenahPageHtml` (sumber tunggal), otomatis muncul di **preview**, **Print Denah**, **Simpan PDF Denah**, dan **Export Excel** (yang juga pakai fungsi ini).

#### Verifikasi
- Render test: 1 baris PENGAWAS + 4 baris kursi = 5 baris, teks "PENGAWAS", colspan benar ✓
- Simulasi 4 ukuran ruang: colspan = 3, 7, 15, 9 — semua = 2*kolomPair-1 ✓
- No overflow, legenda responsif ✓

---

### Fitur 2: Redesain Popup About (minimalis & profesional)

#### Sebelum
Modal About lama: header "Tentang Aplikasi" + tombol ×, logo 88px bulat, judul h2 besar, 4 info-row (Developer/Build/Versi/Sekolah) berbentuk card abu-abu terpisah, link-row latar biru dengan label "Link:" dan hint. Terkesan berdebu/terlalu padat.

#### Sesudah (v2.5)
- **Hero gradient** biru (`#2F5496 → #1b6ec2`): logo 64px bulat (border putih semi-transparan) + nama aplikasi 17px bold putih + tagline "Asesmen Sumatif Akhir Semester" 11.5px.
- **Info ringkas** 3 baris (Versi 2.5 / Build / Sekolah): flex space-between, border-bottom tipis `#f0f2f5` (bukan card), font 12.5px — bersih & ringkas.
- **Link lynk.id**: pill latar `#f4f7fb` border `#e6edf6`, ikon 🔗 + link biru. Lebih tenang daripada latar biru penuh lama.
- **Footer** copyright kecil `© 2026 · SMP Negeri 1 Moga` abu-abu.
- Header modal lama dihilangkan (`#aboutModal .modal-header { display: none }`); hero jadi header. Tombol Tutup tetap di bawah.
- Max-width 360px (sebelumnya 420px), border-radius 14px, overflow hidden.

#### Verifikasi
- Render test: nama "Aplikasi Cetak ADM ASAS", versi "2.5", hero gradient ada, no overflow ✓

#### Catatan deploy
- Cukup redeploy Web App dengan `index.html` baru (perubahan hanya di sisi klien, tidak ada perubahan `kode.gs`).
- Versi popup About otomatis jadi 2.5.

## Changelog v2.4

### Perbaikan bug: tanggal di sheet JADWALPELAJARAN ter-convert jadi Date

#### Masalah
Cell `HARI, TANGGAL` berisi `"Sabtu, 5 Desember 2026"` di sheet JADWALPELAJARAN. Google Sheets **auto-detect** teks tsb sebagai tanggal dan menyimpan sebagai Date object. Saat dibaca via `getValues()` lalu `String(date)`, hasilnya: `"Sat Dec 05 2026 15:00:00 GMT+0700 (Waktu Indonesia Barat)"` — bukan teks asli. Akibatnya tab Jadwal & kartu peserta menampilkan tanggal berantakan.

#### Solusi
1. **Saat baca** (`apiGetJadwalPelajaran`): deteksi bila `row[1]` berupa Date object → format ulang ke `"Hari, d Bulan yyyy"` (locale Indonesia) lewat helper `formatTanggalID()` + `normalisasiHariTanggal()`. Sama untuk kolom WAKTU bila ter-convert.
2. **Saat buat sheet** (`pastikanSheetJadwal`): set format cell plain-text (`@`) di kolom HARI/TANGGAL & WAKTU supaya edit selanjutnya tidak auto-convert.
3. **Menu perbaikan** (untuk sheet yang sudah ada sebelum v2.4): **⚙️ PESERTA → 🔧 Perbaiki Tanggal Jadwal** — konversi semua Date object di kolom 2-3 ke teks, set format plain-text, invalidate cache.

#### Helper baru (kode.gs)
- `formatTanggalID(dateObj, tz)` — Date → `"Sabtu, 5 Desember 2026"` (pakai array `HARI_ID`/`BULAN_ID`, `Utilities.formatDate` untuk komponen d/M/yyyy/u).
- `normalisasiHariTanggal(cellVal, tz)` — bila Date → format, bila string → trim.
- `normalisasiTanggalJadwalMenu()` — wrapper menu.

#### Verifikasi
Simulasi: Date `Sat Dec 05 2026 15:00:00 GMT+0700` → `formatTanggalID` → `"Sabtu, 5 Desember 2026"` ✓. Semua hari benar (Sabtu/Senin/Selasa/Rabu/Kamis/Jum'at/Minggu) ✓. String non-Date tetap apa adanya ✓.

---

### Fitur baru: Tab 🏫 Pembagian Ruang

#### Fungsi
Menampilkan daftar lengkap ruang ujian dengan rincian peserta per ruang. Berguna untuk ditempel di papan informasi / dibagikan ke pengawas.

#### Header tabel
`NO | RUANGAN DIPAKAI | KELAS | JUMLAH PESERTA | NOMOR PESERTA (rentang)`

- **NO**: urut 1..N
- **RUANGAN DIPAKAI**: kode ruang (mis. `R1`) + bangunan di bawahnya (mis. `Gedung Utama Lantai 1`)
- **KELAS**: `kelasA / kelasB` (mis. `7A / 7B`)
- **JUMLAH PESERTA**: `listA.length + listB.length`
- **NOMOR PESERTA (rentang)**: `"min - max"` dari seluruh noPes di ruang tsb (mis. `7001 - 7016`). Bila hanya 1 peserta → angka tunggal. Bila kosong → `-`. Bila noPes non-numerik (mis. `9A01`) → urut string.

#### Sumber data
`apiGetDataPeserta` (sama dengan tab Daftar Piket) — sheet `RUANG_UJIAN` + `KELAS7/8/9`. Dipakai ulang, tidak ada API baru.

#### UI
- Stat cards: total ruang, total peserta, kapasitas maks/ruang
- Search box (filter ruang/bangunan/kelas) dengan renumber otomatis
- Tombol Muat Data, Export Excel (SheetJS), Cetak (print window)
- Grand total baris di bawah tabel
- Status bar "Sumber: Sheet RUANG_UJIAN"

#### Verifikasi
Simulasi: 4 ruang sample → tabel 5 baris (4 + grand total), R1 = `7A / 7B | 16 | 7001 - 7016`, grand total = 64 ✓. Visual render: no overflow, badge rapi ✓.

#### Catatan deploy
- Redeploy Web App dengan version baru (kode.gs: helper tanggal + menu baru; index.html: tab Pembagian Ruang + 5 fungsi baru).
- Bila sheet JADWALPELAJARAN sudah ada dan tanggalnya berantakan: buka spreadsheet → refresh → **⚙️ PESERTA → 🔧 Perbaiki Tanggal Jadwal** sekali.
- Bila sheet JADWALPELAJARAN belum ada: **⚙️ PESERTA → 📅 Buat Sheet JADWALPELAJARAN** (sekarang otomatis set format plain-text).

## Changelog v2.3

### Fitur: Sheet JADWALPELAJARAN — sumber tunggal jadwal mata pelajaran

#### Masalah
Sebelumnya jadwal ASAS **hardcoded** di 3 tempat berbeda: `SCHEDULE_KARTU` di index.html (kartu peserta), array `jadwal` di index.html (daftar piket, 2 instance), dan `jadwalPiket` di kode.gs (auto-fill piket). Mengubah jadwal berarti edit kode di banyak tempat — rawan tidak sinkron.

#### Solusi: sheet JADWALPELAJARAN sebagai single source of truth
- **Sheet baru `JADWALPELAJARAN`** dengan header `NO | HARI, TANGGAL | WAKTU | MATA PELAJARAN | KETERANGAN`.
- **API baru `apiGetJadwalPelajaran()`** membaca sheet → return struktur terkelompok per hari (`{no, hari, hariPendek, tanggal, sessions:[{waktu,mapel,ket}]}`).
- **Auto-seed**: `pastikanSheetJadwal()` membuat sheet dengan data default (jadwal ASAS 2026/2027) bila belum ada. Dipicu dari menu & otomatis saat API pertama dipanggil.
- **Cache** (TTL 60s, key `jadwal_v1`); di-invalidasi `onEdit` saat sheet di-edit. Force-refresh via `?force=1`.

#### Yang kini mengambil dari sheet (semua jadwal terpusat)
1. **Tab 📅 Jadwal** (baru) — tampilkan jadwal lengkap + Export Excel + Cetak. Stat cards: jumlah hari/sesi/mapel.
2. **Tab 💳 Cetak Kartu ASAS** — `SCHEDULE_KARTU` di-override runtime dengan hasil fetch API (fallback hardcoded bila fetch gagal).
3. **Tab 📋 Label Soal** — `buildLabelSoalList()` memakai `SCHEDULE_KARTU` yang sudah di-fetch.
4. **Tab 📋 Daftar Piket** — array `jadwal` klien diturunkan dari `SCHEDULE_KARTU` (hariPendek + tanggal + jumlah sesi).
5. **Menu Ambil Data Peserta (kode.gs)** — `jadwalPiket` diganti `bacaJadwalPiketDariSheet()` (auto-fill HARI/TANGGAL piket dari sheet, fallback hardcoded bila error).

#### Auto-refresh
- `onEdit` di spreadsheet: bila `JADWALPELAJARAN` di-edit → hapus cache `jadwal_v1`.
- Startup web app: `loadJadwal()` jalan di background; saat data sampai → re-render Label Soal & Daftar Piket bila sudah kebuka.
- Tab Jadwal dibuka → `loadDataJadwal()` otomatis.

#### UI
- **Tab 📅 Jadwal** baru di tab-bar (setelah Dashboard).
- Status bar: "Sumber: Sheet JADWALPELAJARAN · Data per: <ts> · [segar/dari cache]".
- Tombol Refresh, Export Excel (SheetJS, format sama dengan sheet), Cetak Jadwal (print window).

#### Verifikasi (simulasi round-trip)
- Seed sheet → parse via `apiGetJadwalPelajaran` logika → 6 hari, 12 sesi, semua mapel/keterangan/waktu cocok dengan input user (IPS, Bahasa Jawa, ..., Matematika; Rabu 3 sesi dgn ket "Kelas 7" & "Kelas 8 dan 9") ✓.
- Daftar piket turunan: 2+2+2+3+2+1 = 12 baris (mengikuti jumlah sesi per hari, bukan hardcoded 16) — konsisten dengan sumber.
- Visual render: 6 hari, 12 sesi, 12 mapel, 12 baris tabel, no overflow.

#### Catatan perubahan daftar piket
Sebelum v2.3, daftar piket pakai siklus hardcoded (2+3+3+3+3+2 = 16 baris/ruang). Sekarang jumlah baris per hari = jumlah sesi mapel hari tsb. Bila ruang punya lebih peserta daripada total sesi (jarang), baris siswa diisi dengan hari terakhir jadwal (loop fallback). Ini konsekuensi logis dari satu sumber data — bila ingin distribusi berbeda, edit sesi di sheet JADWALPELAJARAN.

#### Catatan deploy
- Wajib **redeploy Web App** dengan version baru (kode.gs: fungsi baru `pastikanSheetJadwal`, `apiGetJadwalPelajaran`, `bacaJadwalPiketDariSheet`, `buatSheetJadwalMenu`; `jadwalPiket` diganti; `onEdit` + menu ditambah; index.html: tab Jadwal + loadJadwal + override SCHEDULE_KARTU).
- Setelah deploy: buka spreadsheet → refresh → klik **⚙️ PESERTA → 📅 Buat Sheet JADWALPELAJARAN** sekali.
- Edit sheet sesuai kebutuhan, lalu di web app buka tab **📅 Jadwal → Refresh**.

## Changelog v2.2

### Fitur: Sheet DASHBOARD (cache rekap) — load dashboard jadi cepat

#### Masalah
Tab Dashboard lama memindai 3 sheet kelas (KELAS7/8/9, total ~850 baris) setiap kali dibuka → butuh ~3 detik (GAS cold start + baca banyak baris). Walaupun v2.1 sudah pakai CacheService, panggilan pertama setelah cache expired tetap lambat.

#### Solusi: sheet DASHBOARD sebagai cache terstruktur
- **Sheet baru `DASHBOARD`** berisi tabel rekap ringkas (~32 baris): per kelas (L, P, Jumlah, L/P kosong, Wali) + subtotal per tingkat + grand total + timestamp "Data per: ...".
- `apiGetDashboardRekap()` sekarang **baca dari sheet DASHBOARD** (1 sheet kecil) → **<300ms**. Bila sheet belum ada → auto-build sekali, lalu baca.
- Sheet DASHBOARD **bisa dilihat langsung admin** di spreadsheet — tidak perlu buka web app untuk cek rekap.
- Refactor: logika hitung dipisah ke `hitungRekapDariKelas()` (dipakai `bangunSheetDashboard`).

#### Auto-refresh (data selalu segar)
- **Trigger `onEdit` bawaan**: setiap kali admin mengedit sheet KELAS7/8/9, sheet DASHBOARD otomatis di-update. Tidak perlu setup trigger manual.
- **Menu manual**: **⚙️ PESERTA → 📊 Refresh Dashboard (Rekap)** — rebuild paksa + notifikasi hasil.
- **Force-refresh dari web app**: `URL?force=1` atau klik Refresh + tahan **Shift** → bypass CacheService.
- CacheService (TTL 30s) tetap dipakai untuk panggilan berulang instan; di-invalidasi otomatis saat `bangunSheetDashboard()` jalan.

#### UI: transparansi sumber data
- **Status bar** baru di atas tabel: "📊 Sumber: Sheet DASHBOARD di spreadsheet · Data per: dd/MM/yyyy HH:mm · [segar/dari cache]".
- Badge "segar" (hijau) atau "dari cache" (kuning) menandakan apakah data baru diambil dari sheet atau dari cache.

#### Verifikasi (simulasi round-trip)
- Bangun sheet DASHBOARD dari data → parse balik → bandingkan: 9A=30 ✓, L=13, P=16, lpKosong=1 ✓, grand total konsisten ✓, timestamp terjaga ✓, kelasCount benar (hanya kelas berisi) ✓.

#### Catatan deploy
- Wajib **redeploy Web App** dengan version baru (kode.gs berubah signifikan: fungsi baru `hitungRekapDariKelas`, `bangunSheetDashboard`, `bangunSheetDashboardMenu`, `onEdit`; `apiGetDashboardRekap` dirombak).
- Setelah deploy: buka spreadsheet → refresh → klik menu **⚙️ PESERTA → 📊 Refresh Dashboard (Rekap)** sekali untuk membuat sheet DASHBOARD. Setelah itu dashboard web app akan cepat.

## Changelog v2.1

### Perbaikan: Akurasi Jumlah Siswa + Kecepatan Load Dashboard

#### 1. Bug jumlah siswa 9A (29 → 30) — FIXED
- **Akar masalah**: logika lama menghitung `jumlah = L + P`. Jika ada siswa dengan kolom **L/P (jenis kelamin) kosong** di sheet database, siswa tersebut tidak terhitung ke L maupun P, sehingga jumlah kelas jadi kurang. Di KELAS9, **9A** punya 1 siswa (Muhamad Arif Alfarizzi, NOPES 9014) yang kolom L/P-nya kosong → jumlah tercatat 29, padahal seharusnya 30.
- **Solusi**: `jumlah` sekarang dihitung dari **total baris siswa** (siswa dengan NAMA + KELAS terisi), bukan L+P. L & P tetap jadi sub-rincian; siswa dengan L/P kosong ditandai di field baru `lpKosong` agar transparan.
- **Verifikasi terhadap data live** (spreadsheet `1W6BSnt…` via endpoint `apiGetDashboardRekap`):
  - 9A: L=13 · P=16 · **jumlah=30** (sebelumnya 29) · lpKosong=1 ✓
  - Tingkat 9 total: 282 (sebelumnya 281)
  - Grand total: 856 siswa (sebelumnya 855)
  - Semua kelas lain tidak berubah (karena L/P-nya lengkap).

#### 2. UI: transparansi L/P kosong
- **Banner peringatan** muncul di atas tabel bila ada siswa dengan L/P kosong, menyebutkan kelas mana & berapa siswa.
- **Badge ⚠ kuning** di samping nama kelas yang bermasalah, dengan tooltip.
- Baris kelas bermasalah di-highlight kuning lembut.
- Kolom baru **"L/P Belum Diisi"** di tabel REKAP JUMLAH SISWA (per tingkat + grand total).
- Subtotal per tingkat juga menampilkan "L/P kosong: N" bila ada.
- Export Excel: kedua sheet kini menyertakan kolom "L/P Belum Diisi".

#### 3. Kecepatan load + feedback loading
- **CacheService** di `apiGetDashboardRekap()` (TTL 30 detik): panggilan pertama ~3 dtk (cold start GAS + baca 3 sheet), panggilan berikutnya **<100ms**. `eventInfo` selalu di-refresh agar info sekolah/event selalu segar.
- **Force-refresh**: tambah `?force=1` di URL web app, atau klik Refresh sambil tahan **Shift** → bypass cache. Endpoint `?action=apiGetDashboardRekap&force=1`. Fungsi baru `apiClearDashboardCache()` untuk mode `google.script.run`.
- **Timer loading**: teks "Memuat... (N dkt)" menghitung mundur; jika >8 dkt muncul pesan "server sibuk", >14 dkt saran cek deployment.
- **Tombol "Coba lagi"** muncul saat gagal load (bukan hanya pesan error).

#### 4. Catatan penting untuk deployment
- Karena backend `kode.gs` diubah (logika hitung + cache + endpoint force), **wajib redeploy Web App** dengan version baru di Apps Script (Deploy → Manage deployments → Edit → New version). Tanpa redeploy, dashboard live masih pakai logika lama (9A=29) dan cache belum aktif.
- Setelah redeploy, buka tab Dashboard → klik Refresh. 9A akan menunjukkan **30**.

## Changelog v2.0

### Menu Baru: Dashboard (Rekap Data Per Kelas)
- **Tab baru "📊 Dashboard"** ditambahkan di awal nav (menjadi tab default/aktif saat aplikasi dibuka). Auto-load data saat tab dibuka.
- **Backend baru di `kode.gs`**: fungsi `apiGetDashboardRekap()` membaca sheet `KELAS7`, `KELAS8`, `KELAS9` lalu menghitung per kelas:
  - **Laki-laki (L)** — jumlah siswa dengan kolom L/P = "L" / "LAKI-LAKI"
  - **Perempuan (P)** — jumlah siswa dengan kolom L/P = "P" / "PEREMPUAN"
  - **Jumlah** — L + P
  - **Nama Wali Kelas** — diambil dari kolom WALI KELAS baris pertama kelas tersebut
  - Auto-detect posisi kolom (NAMA SISWA, L/P, KELAS, WALI KELAS) dari header tiap sheet, tangguh terhadap ada/tidaknya kolom HEAD di awal.
  - Endpoint: `?action=apiGetDashboardRekap` (ditambahkan ke branch `doGet()`) dan dipetakan juga di `callApi()` (mode Web App `google.script.run` maupun mode Standalone `fetch`).
- **Layout tabel per tingkat**: satu blok per tingkat (7, 8, 9) dengan header berwarna berbeda:
  - Tingkat 7 (biru), Tingkat 8 (ungu), Tingkat 9 (hijau).
  - Tiap blok menampilkan tabel: No · Kelas · Laki-laki · Perempuan · Jumlah · Nama Wali Kelas.
  - Kelas diurutkan **7A → 7I**, lalu **8A → 8I**, lalu **9A → 9I**.
  - Kelas kosong tetap tampil (dengan angka 0) supaya layout konsisten.
  - Baris **SUB TOTAL TINGKAT** di bawah tiap blok.
- **REKAP JUMLAH SISWA** (di bawah tabel per kelas): tabel ringkasan per tingkat + **GRAND TOTAL**:
  - Kolom: No · Tingkat · Jumlah Kelas · Laki-laki · Perempuan · Total Siswa.
  - Baris Grand Total di `tfoot` (tebal, highlight).
- **Stat cards (atas)**: Total Kelas · Total Laki-laki · Total Perempuan · Total Siswa (angka grand total).
- **Toolbar**: search box (cari kelas / wali kelas), Refresh, Export Excel, Cetak Dashboard.
  - **Search**: filter kelas per tingkat (subtotal & grand total dihitung ulang dari hasil filter).
  - **📥 Export Excel**: 2 sheet — "Rekap Per Kelas" (semua kelas 7A–9I + subtotal per tingkat + grand total) dan "Rekap Jumlah Siswa" (per tingkat + grand total). Nama file otomatis: `Dashboard_Rekap_Kelas_<Sekolah>_YYYY-MM-DD.xlsx`.
  - **🖨️ Cetak Dashboard**: cetak rekap ke A4 Portrait (header + tabel per kelas + rekap jumlah siswa). Cleanup otomatis setelah `afterprint`.
- **Verifikasi data** (terhadap database `APP V 1.8`):
  - Tingkat 7: 9 kelas · L=136 · P=152 · Total=288
  - Tingkat 8: 9 kelas · L=129 · P=157 · Total=286
  - Tingkat 9: 9 kelas · L=124 · P=157 · Total=281
  - **GRAND TOTAL: 27 kelas · L=389 · P=466 · Total=855 siswa**
  - Nama wali kelas per kelas ikut terbaca benar (mis. 7A → Naryoto, S.Pd.; 9I → Yanuar Bayu Triono, S.I.Pust.).
- **Update ID**: `SPREADSHEET_ID` (kode.gs + index.html) → `1W6BSnt-fpk8Q9YJqc03GiHd6jAzIrbaCwfBElI4tx0w`; `WEB_APP_URL` (index.html) → `https://script.google.com/macros/s/AKfycbx0LJzQA0YEeWTIkUXKW4J2amZF-nvmlIOB8fcxqkqWJ159HR33XjBYTXTrJW5HpIPDeA/exec`. ID/URL lama sudah tidak tersisa di mana pun.
- **Build**: 3 Desember 2026.

## Changelog v1.9

### Menu Baru: Label 4 Kolom (F4 Landscape, grid 2×2 = 4 ruang per lembar)
- **Tab baru "🪟 Label 4 Kolom"** ditambahkan di nav (tepat setelah "🏷️ Label Kaca"). Auto-load data saat tab dibuka (sumber data sama dengan Label Kaca: `apiGetDataLabel`).
- **Tanpa backend baru** — memakai ulang `apiGetDataLabel`. `state.dataLabel4` menyimpan ruangList sendiri agar tidak mengganggu state tab lain. Jika `state.dataLabel` sudah dimuat di tab Label Kaca, tab ini langsung memakainya tanpa fetch ulang.
- **Layout per lembar**: 1 lembar F4 Landscape (330mm × 210mm) dibagi **grid 2×2** — 2 kolom di atas, 2 kolom di bawah. Tiap cell = 1 label ruang (165mm × 105mm, seperempat lembar F4).
- **Isi label (4 baris)**:
  - Baris 1: **Judul "RUANG 1 (R1)"** — font Arial Black 18mm, dengan garis tipis pemisah di bawah judul.
  - Baris 2: "Kelas 7A" — nilai bangunan kelas saja, tanpa prefix (font Arial bold 6mm).
  - Baris 3: "KELAS A : 7A (7001 - 7016)" — tanpa prefix "BERISI".
  - Baris 4: "KELAS B : 7B (9001 - 9016)" — tanpa prefix "BERISI".
  - Catatan: bangunan diformat via `formatRuangKelas()` sehingga selalu diawali "Kelas " bila berbentuk kode kelas (mis. "7A" → "Kelas 7A").
  - Border hitam 1.2mm dengan **sudut membulat (radius 6mm)** — rounded corner.
  - **4 kotak di kertas F4 dengan gap kecil** — gap antar cell 2mm + cell padding 2mm, sehingga tiap kotak = ±160mm × 100mm (sedikit lebih kecil dari 1/4 lembar F4). 4 kotak terpisah dengan ruang putih kecil di antara & di tepi kertas.
  - **Garis putus-putus panduan potong (cutting guides)** — garis dashed gray #888 selebar 0.4mm membentuk silang (+) di tengah page: 1 horizontal (y=105mm, full width) + 1 vertikal (x=165mm, full height). Memudahkan pemotongan agar tepi 4 kotak sama & proporsional.
  - Inner box `height: 100%; width: 100%` dari cell, inner padding 1.2mm × 2.5mm, stack gap 1.2mm — text tetap terpusat & rapi.
  - Title font 16mm (Arial Black), info font 6mm (Arial bold).
  - Cell kosong (placeholder borderless) otomatis diisi jika jumlah ruang tidak kelipatan 4 — menjaga layout 2×2 tetap konsisten.
- **Mekanisme pilih ruang**: sama seperti Label Kaca — tombol "🖨️ Cetak Label 4 Kolom (F4)" buka modal, klik kartu untuk pilih/batalkan, filter per ruang, "Pilih Semua".
- **Stat card**: Total Ruang, Lembar F4 (= ceil(n/4)), Akan Dicetak (jumlah ruang dipilih).
- **Toolbar**: search box (cari ruang/kelas/nomor peserta), Refresh, Cetak Label 4 Kolom (F4).
- **Tabel ringkasan**: sama seperti Label Kaca — KETERANGAN NAMA RUANG, NAMA RUANG KELASNYA, kelas A & B + rentang nomor peserta. Tombol 🖨️ di kolom Aksi langsung cetak 1 lembar untuk ruang tersebut.
- **Preview di modal**: lembar F4 di-scale agar pas lebar kontainer. Info banner menampilkan "Total X ruang · Y lembar preview · Z ruang dipilih = W lembar akan dicetak".
- **Print/PDF**: `body.printing-label4` menyembunyikan app & menampilkan `#label4PrintArea`; `@page { size: 330mm 210mm; margin:0 }` diinject (id `label4-landscape-style`). Cleanup di `afterprint` (hapus class, kosongkan area, hapus style) — konsisten dengan mekanisme Kartu/Denah/Meja.
- **Tombol Print Sekarang** (`printSelected4`) — buka dialog print browser ke F4 Landscape.
- **Tombol Simpan PDF** (`saveAsPDF4`) — generate PDF langsung via html2pdf.js (F4 Landscape, 1 halaman per lembar, format `[330, 210]`). Nama file otomatis: `Label_4Kolom_YYYY-MM-DD.pdf`.
- **Verifikasi visual**: 4 quadrants per lembar render pas, semua 4 baris konten tampil (RUANG, BANGUNAN, KELAS A, KELAS B), border hitam rounded, layout konsisten antar halaman. Multi-halaman: 6 ruang → 2 lembar (page 1: R1–R4 penuh, page 2: R5, R6 + 2 placeholder kosong).
- **Versi & About**: Versi dinaikkan ke 1.9, Build 3 Desember 2026.

## Changelog v1.9 — Tambahan: Menu Label Soal

### Menu Baru: Label Soal (F4 Landscape, grid 2×2 = 4 label per lembar)
- **Tab baru "📋 Label Soal"** ditambahkan di nav (tepat setelah "🪟 Label 4 Kolom"). Auto-load data saat tab dibuka — sumber data **lokal** dari `SCHEDULE_KARTU` (hardcoded, sama dengan Cetak Kartu ASAS), tidak perlu API/backend.
- **Build daftar label**: dari `SCHEDULE_KARTU × kelas [7, 8, 9]`. Setiap session di setiap hari dijadikan label untuk setiap kelas yang berlaku:
  - Session tanpa `ket` → label dibuat untuk semua kelas (7, 8, 9)
  - Session dengan `ket` mengandung kelas tertentu (mis. "Kelas 7") → label hanya dibuat untuk kelas tersebut
  - Contoh: "Seni Budaya" (ket: "Kelas 7") → 1 label (Kelas VII). "Prakarya" (ket: "Kelas 8 dan 9") → 2 label (Kelas VIII, IX).
  - Total label untuk SCHEDULE_KARTU saat ini: **33 label** (8 lembar F4).
- **Isi label (3 baris)** — layout & style sama dengan Label 4 Kolom (reuse `.label4-*` CSS):
  - Baris 1: **Judul = nama Mata Pelajaran** (Arial Black 16mm, dengan garis tipis di bawah).
  - Baris 2: "KELAS : VII" / "VIII" / "IX" (Arial bold 6mm).
  - Baris 3: "TANGGAL : <hari, tanggal>" (Arial bold 6mm) — diambil dari field `hari` SCHEDULE_KARTU.
- **Stat card**: Total Label Soal, Lembar F4 (= ceil(n/4)), Akan Dicetak.
- **Toolbar**: filter Kelas (Semua/7/8/9), filter Mata Pelajaran (auto-populate dari data), search box, Refresh, Cetak Label Soal (F4).
- **Tabel daftar**: No, Mata Pelajaran, Kelas (badge Roman), Tanggal ASAS, Waktu, Aksi (tombol pilih/cetak).
- **Modal cetak**: layout identik dengan Label 4 Kolom — Pilih Semua, filter Kelas, filter Mapel, klik kartu untuk pilih/batalkan, tombol Print Sekarang + Simpan PDF.
- **Print/PDF**: `body.printing-labelsoal` menyembunyikan app & menampilkan `#labelSoalPrintArea`; `@page { size: 330mm 210mm; margin:0 }` diinject (id `labelsoal-landscape-style`). Cleanup di `afterprint`.
- **Tombol Print Sekarang** (`printSelectedSoal`) — buka dialog print browser ke F4 Landscape.
- **Tombol Simpan PDF** (`saveAsPDFSoal`) — generate PDF via html2pdf.js (F4 Landscape, 1 halaman per lembar). Nama file otomatis: `Label_Soal_ASAS_YYYY-MM-DD.pdf`.
- **Verifikasi visual**: 4 label per lembar tampil benar (mapel title + KELAS + TANGGAL), border hitam rounded, layout konsisten dengan Label 4 Kolom.

## Changelog v1.8

### Login PIN (Layer Awal) + Footer About
- **Login overlay PIN** sebagai layer awal — hanya orang dengan PIN yang bisa masuk. PIN disimpan di sheet `CONFIG` (baris dengan `KUNCI=PIN`, `NILAI=54321`).
  - UI: overlay full-screen dengan gradient biru, kartu putih rounded, logo aplikasi (`https://yanuar-moga.github.io/assets/logo.jpg`), input PIN (password), tombol "Masuk Aplikasi".
  - Animasi: shake saat PIN salah, fade-out saat berhasil login.
  - Session: `sessionStorage.setItem('asas_auth', '1')` — login bertahan selama tab browser tidak ditutup. Refresh halaman tidak perlu login ulang.
  - Enter key pada input PIN otomatis submit.
- **Backend baru di `kode.gs`**:
  - `apiVerifyPin(pin)` — baca sheet CONFIG, cari baris dengan KUNCI=PIN, cocokkan nilai. Return `{success:true}` atau `{success:false, error:'PIN salah. Coba lagi.'}`.
  - `apiGetConfig()` — expose info CONFIG (nama sekolah, tahun, dst) tanpa PIN (keamanan).
  - Branch baru di `doGet()`: `?action=apiVerifyPin&pin=XXX` dan `?action=apiGetConfig`.
- **Footer About** di bagian bawah halaman dengan link "About".
- **About Modal** popup berisi:
  - Logo aplikasi (circular)
  - **Aplikasi Cetak ADM ASAS**
  - Developer: MB
  - Build: 29 November 2026
  - Versi: 1.8
  - Sekolah: SMP Negeri 1 Moga
  - Link: `lynk.id/mb_dprint` (klikable, buka tab baru)
  - Tombol Tutup

### Patch 29 Nov 2026 — Fix Login PIN & Layout Cetak Kartu

**1. Fix "PIN belum diset" padahal CONFIG sudah berisi `PIN = 54321`**
- Penyebab: `apiVerifyPin()` & `bacaEventInfo()` di `kode.gs` hardcode baca KUNCI dari kolom **B** dan NILAI dari kolom **C** (asumsi layout 3-kolom `HEAD | KUNCI | NILAI`). Padahal sheet CONFIG user pakai layout 2-kolom `KUNCI | NILAI` (KUNCI di kolom **A**) sesuai README → kode baca sel salah, tak ketemu baris PIN.
- Fix: helper baru `bacaConfigMap()` memakai `deteksiKolom()` (auto-detect posisi kolom dari header, case-insensitive), tangguh ada/tidaknya kolom HEAD. `apiVerifyPin()` & `bacaEventInfo()` kini memakainya.

**2. Fix layout cetak kartu — kartu tidak fit lembar F4 (sisi kanan & bawah kosong, limpah ke hal. 2)**
- Penyebab: `.print-unit` pakai `display: grid; grid-template-columns: 1fr 1fr` + `height: 25%`. **html2canvas** (html2pdf.js "Simpan PDF") tidak andal merentangkan item grid `1fr` maupun menyelesaikan tinggi persen → kartu mengecil ke ukuran konten (~75% lebar × 81% tinggi), sisi kanan & bawah lembar kosong. Tinggi `25%` yang tidak resolve juga membuat konten melimpah ke halaman ke-2 (blank).
- Fix:
  - `.print-unit`: `display: grid` → **`display: flex`**, `height: 25%` → **`height: 82mm`** (eksplisit).
  - `.pcard`: tambah **`width: 100mm`** & **`height: 77mm`** eksplisit (2 kartu × 100mm + gap 2mm = 202mm = lebar dalam print-page 210mm).
  - `.print-page`: `height: 330mm` → **`328mm`** (2mm slack bawah agar tidak melimpah ke hal. 2 akibat pembulatan sub-pixel html2canvas/print). `@page`/jsPDF tetap 330mm (kertas F4).
  - Sembunyikan `.app-footer` saat print (sebelumnya ikut tercetak, menambah ~14mm dan memicu hal. 2 blank).
- Hasil verifikasi (4 peserta): **Print Kartu (window.print) = 1 halaman**, **Simpan PDF (html2pdf) = 1 halaman**, kartu terisi **100% lebar × 99% tinggi**, kolom kiri (biodata) & kanan (jadwal) sama-sama terisi penuh.

### Patch 29 Nov 2026 — UI: Denah Jumlah Siswa, Footer, About di Layar Login
- **Denah Kursi — keterangan jumlah siswa kelas A & B per ruang**: subtitle tiap ruang kini menampilkan `Kelas A: <nama> (<n> siswa) · Kelas B: <nama> (<n> siswa) · Total: <nA+nB> siswa`. Berlaku di **preview**, **Print Denah**, **Simpan PDF Denah**, dan **Export Excel** (semuanya lewat `renderDenahPageHtml` / baris subtitle Excel).
- **Footer disederhanakan**: hapus teks `© 2026 SMP Negeri 1 Moga · Sistem Cetak ADM ASAS`, **cukup tombol About** saja.
- **About tampil juga di layar login (layer 1)**: kartu masuk aplikasi kini menampilkan blok keterangan — `Aplikasi Cetak ADM ASAS`, `Developer: MB · Versi 1.8 · Build 29 November 2026`, dan link `lynk.id/mb_dprint` (menggantikan baris © lama). Overlay login pakai `align-items: safe center` + `overflow-y: auto` agar kartu tetap terbaca penuh (bisa di-scroll) di layar pendah/landscape.

### Patch 29 Nov 2026 — Cetak Kartu: Tanggal di atas Kepala Sekolah + Stempel Naik 1 Baris
- **Tambah baris tanggal di atas "Kepala Sekolah,"**: blok `.psign` kini diawali `<div class="pdate">Moga, 5 Desember 2026</div>` (CSS-nya sudah ada, baru dirakit ulang). Berlaku di **Preview, Print Kartu, dan Simpan PDF** (semua lewat `renderLeftCard`).
- **Stempel/TTD otomatis naik 1 baris**: `.pttd-img` di-anchor `top:0` pada `.psign` (yang bottom-anchored via `margin-top:auto`), sehingga menambah baris tanggal di puncak blok menggeser puncak `.psign` ke atas 1 baris — stempel ikut naik tepat 1 baris (top 201.4px → 187.8px) tanpa menggeser teks Kepala Sekolah/Nama/NIP. Sekaligus stempel tidak lagi melimpah ke bawah NIP (bottom 279.9 → 266.3, pas di dalam blok).
- **Tanggal dapat diedit** lewat panel Konfigurasi (field "Tanggal di Kartu (TTD)" — `cfgCardTanggal`, default `Moga, 5 Desember 2026`), menggantikan catatan "Field tanggal dihilangkan". Disimpan ke `labelConfig` (localStorage) seperti field kartu lain.
- **Footer disederhanakan lagi**: tombol About kini **cukup text "About"** (ikon SVG ⓘ dihapus).

### Patch 29 Nov 2026 — Tombol Keluar (Logout) & Sederhanakan Layar Login
- **Tombol Keluar/Logout di header**: sebelumnya fungsi `doLogout()` sudah ada tapi tidak ada UI pemanggilnya. Kini header kanan menampilkan tombol **"Keluar"** (di sebelah info sekolah/event). Klik → `sessionStorage.removeItem('asas_auth')` + `showLogin()` → layar PIN (layer 1) muncul kembali. Saat reload setelah keluar, auth check (line 3638) juga kembali menampilkan login. Tombol ikut tersembunyi saat print (header di-hide).
- **Layar login (layer 1) disederhanakan**: hapus baris `Developer: MB · Versi 1.8 · Build 29 November 2026` dan link `lynk.id/mb_dprint` dari blok `.login-about`. Kini hanya tersisa nama **"Aplikasi Cetak ADM ASAS"**. Detail developer/versi/link tetap tersedia di modal **About** (tombol footer).

### Patch 29 Nov 2026 — Update APP URL & Spreadsheet ID ke deployment asli
- **`WEB_APP_URL`** (index.html) diperbarui ke deployment asli: `https://script.google.com/macros/s/AKfycbzvvEsaVqabRc9LoV4nzCiN5ITP--7XHwfCj59OzUFA8HPd5C0VSlSegbVgErhb3PJdeQ/exec`. Dipakai oleh mode standalone (fetch `?action=...`) untuk verifikasi PIN, ambil data peserta, denah, dll.
- **`SPREADSHEET_ID`** (index.html + kode.gs) diperbarui ke `16yEfOp9EzPEhhx8_ejGG530oKNujt8Wht1E6A58meYo` (sumber data utama). Komentar URL spreadsheet di kode.gs ikut disinkronkan.
- Nilai lama (`AKfycbxYYe…` / `1fqs6Fx7…`) sudah tidak tersisa di mana pun (diverifikasi: 0 referensi).
- Catatan: pada **v2.0** kedua nilai ini diperbarui lagi ke deployment & spreadsheet baru (lihat bagian "Konfigurasi Hardcode" di atas untuk nilai yang aktif sekarang).

### Patch 29 Nov 2026 — Menu Baru: Cetak No Meja (F4 Portrait, 2 kolom × 16 baris)
- **Tab baru "🔢 Cetak No Meja"** ditambahkan di nav (antara Denah Kursi & Konfigurasi). Auto-load data saat tab dibuka (sama seperti tab lain).
- **Tanpa backend baru** — memakai ulang `apiGetDataPeserta` (sumber data sama dengan Piket/Denah/Kartu). `state.dataMeja` menyimpan `ruangList` sendiri agar tidak mengganggu state tab lain.
- **Layout per lembar**: 1 ruang = 1 halaman F4 Portrait (210×330mm). Header `RUANG {kode} ({bangunan})` + sub `NOMOR PESERTA · RUANG UJIAN ASAS · {tahun}`, lalu grid **2 kolom × 16 baris = 32 nomor** — kolom kiri = Kelas A (`listA`), kolom kanan = Kelas B (`listB`), tiap cell menampilkan `noPes` (Arial Black 36pt, kotak border tegas). Cell kosong jika peserta kurang dari 32.
- **Toolbar**: dropdown filter ruang (Semua / tunggal), 🔄 Muat Data, 🖨️ Print No Meja, 📄 Simpan PDF (html2pdf, portrait F4). Preview di-scale agar pas lebar kontainer + pagination 1 ruang/halaman.
- **Print/PDF**: `body.printing-meja` menyembunyikan app & menampilkan `#mejaPrintArea`; `@page { size: 210mm 330mm; margin:0 }` diinject (id `meja-portrait-style`). Cleanup di `afterprint` (hapus class, kosongkan area, hapus style) — konsisten dengan mekanisme Kartu/Denah.
- **Kode lama tetap utuh**: tidak ada perubahan pada Label/Piket/Kartu/Denah/Config/Kode backend. Diverifikasi: JS syntax OK, semua tab bisa di-switch tanpa error, grid terbentuk benar (7001–7032 dsb.), print flow & afterprint cleanup berfungsi.

## Changelog v1.7

### Kartu Peserta - Prefix "Kelas" + Geser TTD ke Kiri
- **Prefix "Kelas " otomatis** pada keterangan ruang kelas di biodata kartu. Fungsi baru `formatRuangKelas(bangunan)` memastikan label selalu diawali "Kelas " bila formatnya berupa kode kelas (mis. "7A" → "Kelas 7A"). Jika input sudah berawalan "Kelas" (mis. "Kelas 7A"), tidak dobel. Jika bukan kode kelas (mis. "Gedung B", "Lab IPA"), biarkan apa adanya.
  - Sebelum: `Ruang : R20 (7A)`
  - Sesudah: `Ruang : R20 (Kelas 7A)`
- **Geser TTD/stempel ke kiri ~2 baris** (~15pt):
  - `left: -25pt` → **`left: -40pt`**
  - Layout & ukuran tetap sama (110pt × 57pt, top: 0pt). Hanya posisi horizontal yang berubah.
- Verifikasi visual PDF dengan data bangunan="7A": semua 4 kartu menampilkan `Ruang : R20 (Kelas 7A)`, TTD lebih ke kiri, semua elemen tetap terbaca.

## Changelog v1.6

### Kartu Peserta - Tambah Keterangan Ruang Kelas & Perbesar TTD
- **Tambah keterangan ruang kelas** di biodata kartu kiri: baris "Ruang" sekarang menampilkan kode ruang + nama ruang kelas (bangunan). Contoh: `Ruang : R20 (Kelas 9D)`. Data `bangunan` diambil dari field yang sudah ada di `apiGetDataPeserta`.
- **Perbesar TTD/stempel kepala sekolah** ~15%:
  - Width: 95pt → **110pt**
  - Height: 49pt → **57pt** (rasio asli tetap dipertahankan)
- **Geser TTD ke atas 1 baris** (~7pt):
  - `top: 7pt` → **`top: 0pt`**
  - `left: -20pt` → **`left: -25pt`** (disesuaikan agar midpoint tetap sejajar, proporsi letak tetap)
- TTD tetap **overlay** di antara "Kepala Sekolah," dan nama kepala sekolah, tidak menggeser layout teks lainnya.
- Verifikasi visual PDF: 4 kartu sample R20 (Kelas 9D), TTD lebih besar dan lebih ke atas, semua elemen tetap terbaca.

## Changelog v1.5

### Denah Kursi - Opsi ALL (export 1 file, banyak sheet R1-R27)
- **Opsi "📊 ALL — Semua Ruang (R1 s/d R27)"** ditambahkan di awal dropdown filter ruang di tab Denah Kursi (default terpilih saat data dimuat).
- Saat ALL dipilih:
  - **Preview**: menampilkan SEMUA ruang (R1, R2, R3, ..., R27) stacked vertically dengan info banner "Mode ALL aktif".
  - **📥 Export Excel**: generate **1 file Excel** dengan **banyak sheet** — masing-masing ruang jadi sheet sendiri (R1, R2, R3, ..., R27). Format persis seperti v1.4 (judul, subtitle, header, snake layout).
  - **🖨️ Print Denah**: cetak semua ruang (1 halaman per ruang).
  - **📄 Simpan PDF Denah**: PDF dengan semua ruang (1 halaman per ruang).
- Saat ruang tunggal dipilih (mis. R5): hanya ruang tersebut yang di-preview / di-export (1 sheet saja).
- Test verifikasi dengan 27 ruang mock: 1 file Excel berukuran 126 KB berisi **27 sheet (R1, R2, ..., R27)**.

## Changelog v1.4

### Denah Kursi - Export Excel (BARU)
- Tombol **📥 Export Excel** ditambahkan di toolbar Denah Kursi.
- Setiap ruang menjadi **sheet sendiri** dengan nama = kode ruang (mis. `R1`, `R2`, `R3`, dst).
- Layout snake dipetakan ke cell Excel: 1 cell pair = 2 kolom (B kiri | A kanan), dengan kolom gap sebagai lorong antar pair.
- Struktur sheet:
  - Baris 1: Judul "DENAH KURSI RUANG Rx (Bangunan)" — merge across all columns
  - Baris 2: Subtitle kelas A/B + info layout snake — merge across all columns
  - Baris 3: Header "Kelas B" | "Kelas A" per kolom pair
  - Baris 4..N+3: data denah snake (4 baris default)
- Lebar kolom: B=10, A=10, gap=3.
- Nomor peserta sebagai **string** (bukan number) agar leading zero tetap aman.
- Filter: jika ruang tertentu dipilih → hanya 1 sheet; jika "Semua Ruang" → semua ruang jadi sheet sendiri-sendiri.
- Refactor: fungsi `buildDenahGrid()` diekstrak sebagai reusable — dipakai bersama oleh HTML render (`renderDenahPageHtml`) dan Excel export (`exportDenahExcel`).
- Nama file otomatis: `Denah_Kursi_ASAS_YYYY-MM-DD.xlsx`.

## Changelog v1.3

### Cleanup UI & Label
- **Hilangkan TEXT TANGGAL**: tanggal "Moga, 5 Desember 2026" dihapus dari kartu peserta; field "Tanggal Penerbitan Kartu" dihapus dari Konfigurasi.
- **Hilangkan URL APLIKASI**: section "🔗 Koneksi Web App" (input Web App URL, Spreadsheet ID, tombol Test Koneksi, diagResult) dihapus seluruhnya dari tab Konfigurasi. URL tetap hardcoded di kode (tidak tampil di UI).
- **Hilangkan NAMA LABEL**: hapus "preview-banner" dan help text "Klik kartu untuk pilih/batalkan..." di print modal (text di luar rounded corner label ruang).
- **Pertebal border label ruang**: dari 0.4mm → **1.2mm** di mode print.
- **Tambah garis tipis pemisah**: border-bottom 0.2mm di bawah title; border-top 0.15mm di atas tiap baris kelas (kecuali baris pertama yang sudah punya garis title).

### Daftar Piket - Excel Download (BARU)
- Tombol **📥 Download Excel** ditambahkan di toolbar Daftar Piket.
- Menggunakan pustaka **SheetJS (xlsx) v0.18.5** dari CDN cdnjs.
- Output file `.xlsx` dengan 3 sheet:
  1. **Ringkasan** — per ruang: kelas A/B, jumlah peserta, rentang nomor.
  2. **Daftar Piket** — semua peserta gabung dengan kolom Hari/Tanggal Piket, No. Peserta A/B, Nama A/B.
  3. **Per Ruang** (sheet R1, R2, dst.) — satu sheet per ruang (maks 30 ruang) dengan jadwal piket 16 hari.
- Nama file otomatis: `Daftar_Piket_ASAS_YYYY-MM-DD.xlsx`.
- Search filter di tab piket ikut difilter ke Excel.

### TAB BARU: Denah Kursi (layout mengular / snake)
- Menu **🪑 Denah Kursi** ditambahkan di nav tabs (antara Cetak Kartu ASAS dan Konfigurasi).
- Layout tempat duduk diisi nomor peserta dengan **pola mengular (snake)**:
  - Dimulai dari **cell KANAN-BAWAH paling kanan** = nomor peserta Kelas A terkecil + Kelas B terkecil.
  - Kolom paling kanan: isi dari bawah ke atas.
  - Kolom ke-2 dari kanan: isi dari atas ke bawah.
  - Kolom ke-3 dari kanan: isi dari bawah ke atas.
  - ... (alternating).
- Setiap cell berisi 2 nomor peserta: **Kelas B (kiri, kuning) | Kelas A (kanan, biru)**.
- Ada **lorong (gap)** antar kolom pair.
- Filter: pilih ruang, atur jumlah baris (4/5/6/8), atur jumlah kolom pair (auto/2/3/4/5).
- Stat card: Total Ruang, Peserta Kelas A, Peserta Kelas B.
- Tombol **🖨️ Print Denah** (window.print, F4 Landscape) dan **📄 Simpan PDF Denah** (html2pdf.js, format [330, 210] landscape).
- Tombol **📥 Export Excel** — setiap ruang menjadi **sheet sendiri** (nama sheet = kode ruang, mis. `R1`, `R2`, `R3`). Jika filter ruang dipilih, hanya sheet ruang tersebut yang di-export. Jika filter kosong (Semua Ruang), semua ruang di-export masing-masing sebagai sheet. Setiap sheet berisi:
  - Baris 1: Judul "DENAH KURSI RUANG Rx (Bangunan)"
  - Baris 2: Subtitle kelas A/B + info layout snake
  - Baris 3: Header "Kelas B | Kelas A" per kolom pair (dengan kolom gap lorong)
  - Baris 4 dst: data denah snake (B | A per cell, dengan kolom gap)
  - Lebar kolom: B=10, A=10, gap=3
  - Merge cell untuk title & subtitle
  - Nomor peserta disimpan sebagai string (leading zero aman, mis. "7001")
- Contoh layout (ruang 16 peserta A + 16 peserta B, 4×4):
  ```
  9013 7013 | 9012 7012 | 9005 7005 | 9004 7004
  9014 7014 | 9011 7011 | 9006 7006 | 9003 7003
  9015 7015 | 9010 7010 | 9007 7007 | 9002 7002
  9016 7016 | 9009 7009 | 9008 7008 | 9001 7001
  ```
