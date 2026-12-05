# Aplikasi Pembaca Data Pengawasan Ujian — Versi 2.0

Aplikasi web **read-only** berbasis Google Apps Script untuk mempermudah panitia
membaca data kehadiran peserta ujian dari spreadsheet pusat. Versi 2.0 membawa
**performa real-time** dan **admin dashboard** dengan filter Tanggal + Tingkat
(Kelas 7/8/9) + Sub-kelas.

> Yang baru di v2.0:
> - **JSON endpoint** via `?mode=data` → frontend pakai `fetch()` async (lebih cepat dari `google.script.run`).
> - **Cache TTL 60 detik** (sebelumnya 300s) → mendekati real-time.
> - **Chunked cache** → data > 90KB tetap ke-cache (multi-key).
> - **ETag (lastRow|lastCol)** → spreadsheet hanya dibaca ulang bila baris/header berubah.
> - **Time-driven trigger** tiap 1 menit → cache selalu hangat.
> - **Admin filter bar**: Tanggal → Tingkat → Sub-kelas → Mode (Total Ruang / Per Sesi).
> - **Default mata pelajaran**: 12 mapel SD/SMP standar.
> - **Default ruang**: Ruang 1 s/d Ruang 27.
> - **Default kelas**: 7a–7i, 8a–8i, 9a–9i (27 kelas).

## Fitur

### Admin Dashboard (Halaman Awal)
1. **Filter Tanggal** — pilih hari/tanggal ujian (data diurut naik).
2. **Filter Tingkat** — pilih Kelas 7 / 8 / 9 atau Semua.
3. **Filter Sub-Kelas** — pilih kelas spesifik (9A, 9B, …). Dropdown menyesuaikan tingkat.
4. **Mode Tampilan**:
   - **Total Ruang** — tampilkan semua ruang yang terpakai pada tanggal terpilih (default).
   - **Per Sesi Detail** — tampilkan tabel rinci per sesi.
5. **Quick pills tingkat** — tombol cepat Kelas 7 / 8 / 9 di bawah filter utama.
6. **Breakdown per tingkat** — kartu ringkasan tiap tingkat (klik untuk filter cepat).

### Performa Real-Time
- `fetch()` ke `?mode=data` — async, tanpa RPC overhead `google.script.run`.
- Cache TTL 60s + **trigger tiap 1 menit** menjaga cache tetap hangat.
- **ETag check** — bila `lastRow`/`lastCol` spreadsheet tidak berubah, langsung pakai cache (tidak baca spreadsheet).
- Auto-refresh tiap 60 detik di frontend (toggle on/off).
- Tombol **Muat Ulang** → paksa baca spreadsheet (`?force=1`).
- Indikator sumber data: "dari cache · 12s lalu · 142ms · 27|12" (27=lastRow, 12=lastCol).

### Data & Sort
- Data **diurutkan otomatis per Ruang** (Ruang 1 → Ruang 27) di server.
- Kolom mapping: A=Timestamp, B=Mata Pelajaran, C=Hari/Tanggal, D=Pengawas, E=Ruang, F=Kelas, dst.
- Filter admin: Tanggal + Tingkat + Sub-kelas (server-side, kurangi payload).
- Pencarian instan di sisi klien.
- Default dropdown selalu lengkap walau spreadsheet kosong.

### Rekap PDF (jsPDF)
- **Per Sesi** — pilih Mata Pelajaran + (opsional) Kelas → 1 PDF.
- **Per Hari** — pilih Hari/Tanggal → 1 PDF berisi semua sesi hari itu.
- **Per Tingkat** (baru) — pilih Kelas 7 / 8 / 9 → 1 PDF berisi semua kelas tingkat itu.
- **Tombol PDF per baris** — rekap 1 sesi dari tabel/card.
- Format A4 landscape, header navy + ringkasan + tabel detail + footer timestamp.

### Mobile-Friendly
- Card view otomatis di layar < 768px (HP).
- Table view di desktop.
- Sticky topbar, touch target ≥ 44px, font 14-15px di input.

## File

| File               | Keterangan                                                    |
| ------------------ | ------------------------------------------------------------- |
| `Code.gs`          | Server v2.0: JSON endpoint, chunked cache, etag, trigger.    |
| `index.html`       | Frontend v2.0: admin filter bar + fetch() + breakdown.       |
| `appsscript.json`  | Manifest: `executeAs=USER_DEPLOYING`, `access=ANYONE`.        |
| `preview.html`     | Preview statis dengan data dummy (buka di browser untuk demo). |

## Konfigurasi

Edit konstanta di bagian atas `Code.gs`:

```javascript
const SPREADSHEET_ID = '1SUmmEqMBzEgYt6o5uyIhwcDJ9oGaawczsfmH5763Y5s';
const SHEET_NAME     = 'Sheet1';
const CACHE_TTL      = 60;             // 60 detik (real-time)
const CACHE_CHUNK_SIZE = 80000;        // <90KB per cache key
const DEFAULT_MAPEL  = [ /* 12 mata pelajaran */ ];
const DEFAULT_TINGKAT = ['7', '8', '9'];
const KELAS_SUFIX     = ['a','b','c','d','e','f','g','h','i'];
const RUANG_COUNT     = 27;
```

## Cara Deploy (Pertama Kali)

1. Buka <https://script.google.com> → **New project**.
2. Salin isi `Code.gs` ke file `Code.gs` (overwrite default).
3. **File → New → HTML file** beri nama `index` (tanpa ekstensi), salin isi `index.html`.
4. **Project Settings → "Show appsscript.json" manifest file in editor**, ganti isinya dengan `appsscript.json`.
5. **Deploy → New deployment**:
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
6. **Deploy**, izinkan akses, salin URL.

## Setup Trigger Real-Time (PENTING — jalankan sekali setelah deploy)

Setelah deploy pertama atau setelah `clasp push`:

1. Buka Apps Script Editor (link dari deployment).
2. Pilih fungsi **`setupTrigger`** di dropdown.
3. Klik **Run**, izinkan akses (Script app akan meminta permission).
4. Cek di **Triggers** (ikon jam di sidebar kiri) — harus ada trigger `warmCacheTrigger` tiap 1 menit.

Trigger ini menjaga cache tetap hangat. Setiap request frontend selalu membaca dari cache (cepat, ~100-300ms). Spreadsheet hanya dibaca ulang bila `lastRow` atau `lastCol` berubah.

> **Catatan**: Setelah `clasp push` (sync dari GitHub), trigger lama terhapus karena container Apps Script direcreate. Jalankan ulang `setupTrigger` setelah push.

## Sync GitHub (clasp)

```bash
npm install -g @google/clasp
clasp login
clasp clone <SCRIPT_ID>     # dari Project Settings
# update Code.gs, index.html, appsscript.json
clasp push
# SETELAH PUSH: buka editor, jalankan setupTrigger sekali lagi
```

## URL Web App

URL stabil — tidak berubah saat buat version baru. Update kode →
**Deploy → Manage deployments → Edit → Version: New version → Deploy**.

URL untuk fetch data JSON:
```
<WEB_APP_URL>?mode=data&tanggal=...&tingkat=...&kelas=...&force=1&ts=...
```

Endpoint lain:
- `?mode=meta` — ringkasan + dropdown defaults + unique values (tanpa rows).
- `?mode=refresh` — paksa refresh cache.
- `?mode=page` (default) — halaman HTML utama.

## Optimasi Performa

### Sebelumnya (v1)
- TTL 300s (5 menit) → data bisa basi 5 menit.
- `google.script.run` RPC overhead ~300-500ms per call.
- Single cache key, payload >90KB tidak di-cache.
- Baca spreadsheet setiap cache miss (~2-5 detik).

### Sekarang (v2.0)
- TTL 60s + trigger tiap 1 menit → cache selalu hangat.
- `fetch()` async → tanpa RPC overhead.
- Chunked cache (multi-key) → data besar tetap ke-cache.
- ETag check → spreadsheet hanya dibaca bila `lastRow`/`lastCol` berubah.
- `getDisplayValues()` → tanpa parsing Date (lebih cepat dari `getValues()`).
- Server-side filter → payload kecil (hanya rows yang difilter).

### Estimasi Waktu Response
| Skenario                          | v1            | v2.0            |
| --------------------------------- | ------------- | --------------- |
| Hit pertama (cache empty)         | 3-5s          | 1-3s (getDisplayValues lebih cepat) |
| Hit berulang dalam TTL            | 300-500ms     | 100-200ms       |
| Setelah spreadsheet di-edit       | tunggu TTL    | 60s (atau trigger refresh 1 menit) |
| Setelah clasp push                | cache hilang, 3-5s hit pertama | trigger warmup dalam 1 menit |
| Filter tanggal + tingkat          | load all, filter client | filter server-side, payload lebih kecil |

## Troubleshooting

| Masalah                                | Solusi                                                    |
| -------------------------------------- | --------------------------------------------------------- |
| "Sheet bernama Sheet1 tidak ditemukan" | Ubah `SHEET_NAME` di `Code.gs`                            |
| Tabel kosong                           | Pastikan baris pertama spreadsheet berisi header persis   |
| Data tidak urut per Ruang              | Klik **Muat Ulang** — sort di server, cache lama mungkin masih dipakai |
| Load lambat setelah deploy             | Jalankan `setupTrigger` sekali → cache diwarmup tiap 1 menit |
| Tombol PDF tidak berfungsi             | Periksa console (F12); CDN jsPDF mungkin diblokir firewall |
| fetch() gagal (CORS)                   | Pastikan deploy dengan access=ANYONE. Fallback google.script.run otomatis |
| Trigger hilang setelah clasp push      | Jalankan `setupTrigger` lagi setelah push                 |
| Cache selalu MISS                      | Cek apakah lastRow/lastCol spreadsheet berubah terus — normal saat pengawas input data |
| Tanggal tidak muncul di dropdown       | Pastikan kolom C (HARI, TANGGAL) terisi. Filter pakai string persis. |

## Cara Pakai

### Baca Data sebagai Admin
1. Buka URL aplikasi.
2. **Pilih Tanggal** (default: tanggal terbaru yang ada data).
3. Pilih **Tingkat** (Semua / 7 / 8 / 9) — atau klik kartu breakdown.
4. Pilih **Sub-Kelas** spesifik bila perlu (9A, 9B, …).
5. Pilih **Mode**: Total Ruang (ringkasan) atau Per Sesi Detail (tabel rinci).

### Refresh Data
- Klik tombol **Muat Ulang** (pojok kanan atas) untuk paksa baca spreadsheet.
- Atau aktifkan **Auto-refresh 60s** (toggle di bawah filter).

### Rekap PDF
- **Per Sesi**: pilih mode "Per Sesi" → Mata Pelajaran → (opsional) Kelas → Download PDF.
- **Per Hari**: pilih mode "Per Hari" → Hari/Tanggal → Download PDF.
- **Per Tingkat**: pilih mode "Per Tingkat" → Kelas 7/8/9 → Download PDF.
- **Per Baris**: klik tombol **PDF** di baris/card manapun.

## Catatan Teknis

- PDF dibuat 100% di browser via jsPDF dari CDN.
- Cache limit: 100KB per key. Data >80KB otomatis dipecah ke multi-key chunk.
- Aplikasi hanya baca: `SpreadsheetApp.openById(...).getDisplayValues()` — tidak ada tulis/edit/hapus.
- `executeAs=USER_DEPLOYING` + `access=ANYONE` → pengunjung tidak perlu login Google.
- Filter admin diterapkan di server-side untuk minimasi payload, kecuali search yang dilakukan di client-side.
- `fetch()` ke `?mode=data` mengikuti redirect 302 ke googleusercontent.com secara otomatis. CORS diizinkan karena access=ANYONE.
