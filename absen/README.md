# Aplikasi Pembaca Data Pengawasan Ujian (Per Kelas)

Aplikasi web **read-only** berbasis Google Apps Script untuk mempermudah panitia
membaca data kehadiran peserta ujian dari spreadsheet pusat, lengkap dengan
**rekap PDF per sesi mata pelajaran** dan **per hari**.

> URL aplikasi (sudah live):
> <https://script.google.com/macros/s/AKfycbyI2eEXi8LLGiMZV0IVg1vOHGb8BHMMwnUCX-zL1getRBiezrV3kSN68IuVutYWLhhO/exec>

## Fitur

- Filter data per **Kelas** (atau tampilkan semua)
- **Pencarian instan** di sisi klien (mapel, pengawas, nama peserta, ruang, dst.)
- **Kartu ringkasan**: jumlah ruang/sesi, peserta seharusnya, hadir, tidak hadir,
  dan persentase kehadiran
- Tabel responsif dengan semua 12 kolom dari spreadsheet
- **Rekap PDF** (dibuat di browser via jsPDF — tidak butuh izin tambahan):
  - **Per Sesi (Mata Pelajaran)** — pilih mapel + kelas opsional → 1 PDF berisi semua baris sesuai mapel
  - **Per Hari** — pilih hari/tanggal → 1 PDF berisi semua sesi pada hari itu
  - **Tombol PDF per baris** — di kolom "Rekap" tabel, untuk rekap 1 sesi tunggal
- Desain profesional biru navy + putih, mobile-friendly
- Akses public (siapa pun dengan link bisa membuka)

## File

| File               | Keterangan                                                |
| ------------------ | --------------------------------------------------------- |
| `Code.gs`          | Server-side Apps Script (baca data + daftar mapel/hari)   |
| `index.html`       | Frontend HTML+CSS+JS + jsPDF untuk rekap PDF              |
| `appsscript.json`  | Manifest: `executeAs=USER_DEPLOYING`, `access=ANYONE`     |

## Konfigurasi

Edit konstanta di bagian atas `Code.gs` jika perlu:

```javascript
const SPREADSHEET_ID = '1SUmmEqMBzEgYt6o5uyIhwcDJ9oGaawczsfmH5763Y5s';
const SHEET_NAME     = 'Sheet1';
```

## Cara Deploy (Google Apps Script)

1. Buka <https://script.google.com> → **New project**.
2. Hapus isi `Code.gs` default, salin seluruh isi `Code.gs` dari repo ini.
3. Klik **File → New → HTML file**, beri nama `index` (tanpa ekstensi `.html`).
   Salin isi `index.html` ke sana.
4. (Opsional) **Project Settings → "Show appsscript.json" manifest file in editor**,
   lalu ganti isinya dengan `appsscript.json` dari repo ini.
5. Klik **Deploy → New deployment**:
   - Type: **Web app**
   - Execute as: **Me** (akun pemilik spreadsheet)
   - Who has access: **Anyone**
6. Klik **Deploy**, izinkan akses, salin **Web app URL** (URL di atas).
7. Bagikan URL itu ke panitia.

> URL deploy **stabil** — tidak berubah saat Anda membuat version baru.
> Setelah mengubah `Code.gs` / `index.html`, buka **Deploy → Manage deployments**
> → pilih deployment → **Edit → Version: New version** → Deploy. URL tetap sama.

## Menggunakan Rekap PDF

### Per Sesi (Mata Pelajaran)
1. Pada panel **"Rekap & Unduh PDF"**, pastikan mode **Per Sesi** terpilih.
2. Pilih **Mata Pelajaran** dari dropdown (otomatis terisi dari data).
3. (Opsional) Pilih **Kelas** untuk mempersempit — default "Semua Kelas".
4. Klik **Download PDF**. File `rekap_sesi_<mapel>[_<kelas>].pdf` akan terunduh.

### Per Hari
1. Pilih mode **Per Hari** pada panel rekap.
2. Pilih **Hari, Tanggal** dari dropdown.
3. Klik **Download PDF**. File `rekap_hari_<tanggal>.pdf` akan terunduh.

### Per Baris (Sesi Tunggal)
- Klik tombol **PDF** di kolom **Rekap** pada baris yang diinginkan di tabel.
- File berisi data 1 sesi itu saja.

## Struktur PDF

Setiap PDF berisi:
- **Header**: judul + filter yang dipilih
- **Ringkasan**: jumlah sesi/ruang, peserta seharusnya, hadir, tidak hadir, % kehadiran
- **Tabel detail**: 11 kolom (hari/tanggal, mapel, pengawas, ruang, kelas, seharusnya,
  hadir, tidak hadir, nama peserta tidak hadir, nomer, keterangan)
- **Footer**: timestamp unduh + nomor halaman

Format: **A4 landscape**, font 8pt agar muat semua kolom.

## Catatan Teknis

- **jsPDF** + **jspdf-autotable** dimuat dari CDN (cdnjs.cloudflare.com).
  Jika PDF tidak terbuat, periksa koneksi internet / firewall yang memblokir CDN.
- PDF dibuat **100% di browser** panitia — tidak ada data dikirim ke server lain,
  tidak ada file temp di Google Drive pemilik.
- Aplikasi hanya memanggil `SpreadsheetApp.openById(...).getValues()`.
- **Tidak ada** `setValue`, `clearContent`, atau operasi tulis lain.
- Spreadsheet ID di-hardcode; pengunjung tidak melihat spreadsheet aslinya.

## Sinkronisasi dengan GitHub

Cara termudah: gunakan [clasp](https://github.com/google/clasp) (CLI resmi Google).

```bash
npm install -g @google/clasp
clasp login
clasp clone <SCRIPT_ID>        # lihat di Project Settings
# salin Code.gs, index.html, appsscript.json dari repo ini
clasp push
```

Atau secara manual: cukup copy-paste isi file setiap ada update dari GitHub.

## Troubleshooting

| Masalah                                | Solusi                                                    |
| -------------------------------------- | --------------------------------------------------------- |
| "Sheet bernama Sheet1 tidak ditemukan" | Ubah `SHEET_NAME` di `Code.gs` sesuai nama tab aktual     |
| Tabel kosong                           | Pastikan baris pertama spreadsheet berisi header persis   |
| Akses ditolak                          | Deploy ulang dengan **Execute as: Me** + **Anyone**       |
| Data tidak ter-update                  | Buat **New version** saat deploy ulang                    |
| Tombol PDF tidak berfungsi             | Periksa console (F12); kemungkinan CDN jsPDF diblokir     |
| Rekap dropdown kosong                  | Pastikan kolom MATA PELAJARAN & HARI, TANGGAL terisi      |
