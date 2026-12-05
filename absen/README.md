# Aplikasi Pembaca Data Pengawasan Ujian (Per Kelas)

Aplikasi web **read-only** berbasis Google Apps Script untuk mempermudah panitia
membaca data kehadiran peserta ujian dari spreadsheet pusat. Mobile-friendly
(card view di HP), caching server untuk load cepat, rekap PDF per sesi/hari,
data diurutkan otomatis per **Ruang (1 → 27)**.

> URL aplikasi (sudah live):
> <https://script.google.com/macros/s/AKfycbyI2eEXi8LLGiMZV0IVg1vOHGb8BHMMwnUCX-zL1getRBiezrV3kSN68IuVutYWLhhO/exec>

## Fitur

### Tampilan & Performa
- **Mobile-friendly**: card view otomatis di layar < 768px (HP), table view di desktop
- **Caching server**: data di-cache 5 menit di `CacheService` → load berulang jadi cepat (~100ms vs 3-5s)
- **Skeleton loader** + indikator waktu saat memuat
- **Tombol Muat Ulang**: paksa baca ulang dari spreadsheet (lewati cache)
- **Indikator sumber data**: "dari cache · 2m lalu · 120ms" atau "langsung · 2.3s"
- Sticky topbar & touch targets ≥ 44px
- Responsif: 5 kolom stats di desktop, 2 kolom di HP

### Data & Sort
- Data **diurutkan otomatis per Ruang** (Ruang 1 → Ruang 27) di server
- Timestamp (kolom A) hanya untuk urutan update di spreadsheet, tampilan tetap urut per Ruang
- Kolom mapping: A=Timestamp, B=Mata Pelajaran, C=Hari/Tanggal, D=Pengawas, E=Ruang, F=Kelas, dst.
- Filter per Kelas (dropdown)
- Pencarian instan di sisi klien

### Rekap PDF
- **Per Sesi (Mata Pelajaran)** — pilih mapel + kelas opsional → 1 PDF
- **Per Hari** — pilih hari/tanggal → 1 PDF berisi semua sesi hari itu
- **Tombol PDF per baris** — di tabel (desktop) / card (mobile), untuk rekap 1 sesi
- Format A4 landscape, header navy + ringkasan + tabel detail + footer timestamp

## File

| File               | Keterangan                                                    |
| ------------------ | ------------------------------------------------------------- |
| `Code.gs`          | Server: caching + sort by Ruang + fungsi baca data           |
| `index.html`       | Frontend: mobile card view + skeleton + refresh + jsPDF       |
| `appsscript.json`  | Manifest: `executeAs=USER_DEPLOYING`, `access=ANYONE`         |

## Konfigurasi

Edit konstanta di bagian atas `Code.gs`:

```javascript
const SPREADSHEET_ID = '1SUmmEqMBzEgYt6o5uyIhwcDJ9oGaawczsfmH5763Y5s';
const SHEET_NAME     = 'Sheet1';
const CACHE_TTL      = 300;   // 5 menit (detik)
```

## Cara Deploy

1. Buka <https://script.google.com> → **New project**.
2. Salin isi `Code.gs` ke file `Code.gs` (overwrite default).
3. **File → New → HTML file** beri nama `index` (tanpa ekstensi), salin isi `index.html`.
4. **Project Settings → "Show appsscript.json" manifest file in editor**, ganti isinya dengan `appsscript.json`.
5. **Deploy → New deployment**:
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
6. **Deploy**, izinkan akses, salin URL.

> URL stabil — tidak berubah saat buat version baru. Update kode →
> **Deploy → Manage deployments → Edit → Version: New version → Deploy**.

## Cara Pakai

### Baca Data
- Buka URL aplikasi di HP atau desktop
- Filter per Kelas via dropdown, atau cari via kotak pencarian
- Data sudah urut per Ruang (1 → 27)

### Refresh Data
- Klik tombol **Muat Ulang** di pojok kanan atas topbar
- Cache di server akan di-overwrite dengan data terbaru dari spreadsheet
- Indikator sumber data akan berubah dari "dari cache" → "langsung"

### Rekap PDF
- **Per Sesi**: pilih mode "Per Sesi" → pilih Mata Pelajaran → (opsional) pilih Kelas → klik Download PDF
- **Per Hari**: pilih mode "Per Hari" → pilih Hari/Tanggal → klik Download PDF
- **Per Baris**: klik tombol **PDF** di baris/card manapun

## Optimasi Performa

### Caching (server-side)
- `CacheService.getScriptCache()` menyimpan data 5 menit
- Hit pertama: baca spreadsheet (~2-5 detik)
- Hit berikutnya (dalam 5 menit): baca dari cache (~100-300ms)
- Otomatis invalid setelah TTL, atau bisa di-refresh manual

### Mobile-friendly
- Desktop (≥ 768px): tabel horizontal lengkap
- Mobile (< 768px): card view vertikal — judul + ruang + meta + stats + detail + tombol PDF
- Topbar sticky, touch target ≥ 44px, font 14-15px di input

## Catatan Teknis

- PDF dibuat 100% di browser via jsPDF dari CDN (cdnjs.cloudflare.com)
- Cache limit: 100KB per key — bila data > 90KB, caching diskip (data tetap dikembalikan)
- Aplikasi hanya baca: `SpreadsheetApp.openById(...).getValues()` — tidak ada tulis/edit/hapus
- `executeAs=USER_DEPLOYING` + `access=ANYONE` → pengunjung tidak perlu login Google

## Troubleshooting

| Masalah                                | Solusi                                                    |
| -------------------------------------- | --------------------------------------------------------- |
| "Sheet bernama Sheet1 tidak ditemukan" | Ubah `SHEET_NAME` di `Code.gs`                            |
| Tabel kosong                           | Pastikan baris pertama spreadsheet berisi header persis   |
| Data tidak urut per Ruang              | Reload — sort dilakukan di server, cache lama mungkin masih dipakai. Klik **Muat Ulang** |
| Load lambat setelah deploy             | Cold start Apps Script ~3-5 detik normal. Hit ke-2 cepat karena cache |
| Tombol PDF tidak berfungsi             | Periksa console (F12); CDN jsPDF mungkin diblokir firewall |
| Card view tidak muncul di HP           | Pastikan viewport meta tag ada, refresh halaman           |

## Sync GitHub

```bash
npm install -g @google/clasp
clasp login
clasp clone <SCRIPT_ID>     # dari Project Settings
# update Code.gs, index.html, appsscript.json
clasp push
```
