# 🎨 Aplikasi Pengawas ASAS — SMP Negeri 1 Moga (v2.3 Multi-Fungsi)

Aplikasi manajemen pengawas ujian ASAS (Asesmen Sumatif Akhir Semester) dengan arsitektur **frontend terpisah dari backend**:

- 🌐 **Frontend (HTML)** → di-host di **GitHub Pages** (gratis, cepat, CDN global)
- ⚙️ **Backend (Google Apps Script + Google Sheets)** → di Google

> **Dev by MB** • **Build:** 29 November 2026 • **Link:** [lynk.id/mb_dprint](https://lynk.id/mb_dprint)

---

## 📦 Isi Paket

```
AplikasiPengawasASAS/
├── index.html         # Halaman Guru — lihat jadwal + preview stabillo
├── admin.html         # Halaman Admin — dashboard, absensi, cek bentrok, perbaikan, PDF
├── pengawasan.html    # Halaman Pengawas — input absensi siswa, tukar ruang
├── Kode.gs            # Backend GAS (paste ke Apps Script editor)
├── appsscript.json    # Manifest Apps Script
├── CARA_PAKAI.txt     # Panduan instalasi lengkap
└── README.md          # File ini
```

---

## ✅ Konfigurasi Production (SUDAH DIISI)

| Parameter | Nilai |
|---|---|
| **SPREADSHEET_ID** | `1pimr_wMr757K-9ULJm4_LtWtPbE2GUnoNYvDgdqY50E` |
| **APP_URL** (deployment GAS) | `https://script.google.com/macros/s/AKfycbxVF87g_bRXHgmKF5RSReP-tPIq8xoDurUwFQUysrvoEAOV_hxj_6AZoCkkbKunxpH-1g/exec` |
| **Zona waktu** | WIB (GMT+7 Jakarta) |
| **Versi** | 2.3 Multi-Fungsi |

---

## 🔐 Sistem PIN (3 PIN terpisah — semua ANGKA)

| Halaman | PIN | Lokasi di CONFIG | Default |
|---|---|---|---|
| **index.html** (Guru) | PIN index/guru | Sel **B3** | `1234` |
| **pengawasan.html** (Pengawas) | PIN pengawasan | Sel **B4** | `5678` |
| **admin.html** (Admin) | PIN admin | Sel **B5** | `9012` |

> **3 PIN terpisah** — masing-masing halaman punya PIN sendiri (semua angka).
> **Ganti PIN default sebelum produksi!**
> Sesi login disimpan di **localStorage** (persist across reload & tab close).

---

## ✨ Fitur per Halaman

### 🏠 Halaman Index (Guru) — `index.html`
- 🔐 Login PIN guru (B3) — sesi persist di localStorage
- 📅 Matriks jadwal + preview highlight stabillo hijau per pengawas
- 📊 Statistik ringkas (pengawas, sesi, tugas, konflik)
- **Navbar** di bawah header: Jadwal / Pengawas / Admin
- **Footer**: hanya tombol About

### 🛡️ Halaman Admin — `admin.html`
- 🔐 Login PIN admin (B5) — sesi persist di localStorage
- 📊 Dashboard real-time (6 stat: pengawas, sesi, absensi, tukar, konflik, siswa)
- 📅 Matriks jadwal berwarna
- 👥 Daftar pengawas lengkap
- 📝 Rekap absensi semua pengawas (dengan detail siswa tidak hadir)
- 🏫 Atur jumlah siswa kelas A & B per ruang
- 🔄 Log pertukaran ruang
- 🚦 **Cek Jadwal Ganda (bentrok)** ← pindah dari index
- 🛠️ **Perbaiki Bentrok & Saran Jadwal Baru** + Aturan Hari ← pindah dari index
- 📄 **Cetak PDF massal** + matriks berwarna ← pindah dari index
- 9 tab navigasi: Dashboard, Jadwal, Pengawas, Absensi, Data Kelas, Tukar Ruang, Konflik, Perbaikan, PDF

### 📋 Halaman Pengawasan — `pengawasan.html`
- 🔐 Login PIN pengawas (B4) — sesi persist di localStorage
- 👤 Pilih pengawas → tampilkan jadwal tugas ruang
- 📝 Input absensi per sesi:
  - Jumlah siswa kelas A & B (auto-fill dari DATA KELAS)
  - Jumlah hadir A & B (otomatis hitung tidak hadir)
  - Daftar siswa tidak hadir: nomor peserta, nama, alasan, **kelas asal (7A–9I)**
  - Keterangan tambahan
- 🔄 Tukar ruang dengan pengawas lain
- ✅ Daftar pengawas yang sudah kirim absensi (visible ke semua)
- 📊 **Rekap Kehadiran Siswa per Kelas (7A–9I)** — visible ke semua orang:
  - Grafik bar chart harian dengan navigasi hari sebelum/sesudah
  - Tabel rekap per kelas (7A–9I) dengan status H/T/S/I per sesi
  - Tombol **Unduh Excel** — download sheet "REKAP HADIR SISWA" untuk panitia

---

## 🎨 Tampilan & Warna

**Palet warna identitas SMP:**
- 🔵 **Biru SMP** (`#1e3a8a`, `#2563eb`) — header, navbar aktif, tombol primary
- ⚪ **Putih** (`#ffffff`) — background card, teks pada biru
- 🟡 **Kuning OSIS** (`#facc15`, `#eab308`) — aksen, badge, underline navbar aktif
- ⚫ **Abu** (`#6b7280`, `#e5e7eb`, `#f3f4f6`) — text muted, border, background body

**Komponen UI:**
- Header: gradient biru + lingkaran kuning dekoratif
- Navbar: putih dengan link aktif biru + underline kuning
- Card: putih dengan border kiri biru
- Heading: prefix bar kuning vertikal
- Footer: gradient biru dengan tombol About bulat
- Modal: gradient top bar (biru→kuning→biru)
- Toast: border-left sesuai tipe (ok/err/warn/info)
- Animasi: fadeUp, popIn, bob, pulse, gradient shift, shake, detakHadir
- Responsive: HP/tablet/PC, `prefers-reduced-motion` respected

---

## 🚀 Cara Deploy (3 Langkah)

### Langkah 1 — Backend: Update Apps Script (WAJIB untuk v2.3)
Karena ada perubahan sistem PIN (3 PIN terpisah) + endpoint API baru, Anda **harus** update Kode.gs:

1. Buka [spreadsheet](https://docs.google.com/spreadsheets/d/1pimr_wMr757K-9ULJm4_LtWtPbE2GUnoNYvDgdqY50E/edit)
2. **Ekstensi > Apps Script**
3. Buka `Code.gs` → **overwrite seluruh isi** dengan `Kode.gs` dari paket ini
4. (Opsional) Update `index.html`, `admin.html`, `pengawasan.html` di Apps Script (untuk backup)
5. Set PIN di sheet **CONFIG** (3 PIN terpisah, semua angka):
   - Sel **B3** = PIN index/guru — default `1234`
   - Sel **B4** = PIN pengawasan — default `5678`
   - Sel **B5** = PIN admin — default `9012`
6. **Deploy > New deployment > Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
7. Jalankan fungsi `initSheetsBaru` sekali (buat sheet DATA KELAS, ABSENSI, TUKAR RUANG, REKAP HADIR) bila belum
8. **Jika PIN pengawas/admin tidak bisa**, jalankan fungsi `fixConfigPINs` dari menu (set B3=1234, B4=pengawas, B5=admin)

### Langkah 2 — Frontend: Push ke GitHub
1. Buat repo publik di GitHub
2. Push 3 file HTML ke root: `index.html`, `admin.html`, `pengawasan.html`
3. **Settings > Pages** > Source: Deploy from branch > `main` / root > Save
4. Tunggu 1-2 menit → URL: `https://USERNAME.github.io/REPO/`

### Langkah 3 — Bagikan URL
- **Guru:** `https://USERNAME.github.io/REPO/` (PIN B3 = 1234)
- **Pengawas:** `https://USERNAME.github.io/REPO/pengawasan.html` (PIN B4 = 5678)
- **Admin:** `https://USERNAME.github.io/REPO/admin.html` (PIN B5 = 9012)

Selesai!

---

## 📊 Sheet Spreadsheet

| Sheet | Fungsi |
|---|---|
| JADWAL | Matriks cetak (di-highlight pada PDF) |
| JADWAL PENGAWAS | Daftar tugas per pengawas |
| KODE PENGAWAS | Kode, nama, target, warna |
| MATRIKS BERWARNA | Matrix berwarna untuk PDF |
| CONFIG | PIN: B3=1234 (index), B4=5678 (pengawas), B5=9012 (admin) |
| KECUALI HARI | Aturan hari pengecualian |
| **DATA KELAS** ⭐ | Jumlah siswa A & B per ruang |
| **ABSENSI** ⭐ | Penyimpanan laporan absensi |
| **TUKAR RUANG** ⭐ | Log pertukaran ruang |
| **REKAP HADIR SISWA** ⭐ | Daftar siswa 7A–9I × 32 no, status H/T/S/I per sesi |

⭐ = sheet baru, auto-dibuat oleh `initSheetsBaru()`

---

## 🔧 Arsitektur

```
┌─────────────────────────────────────────────────────────────┐
│                    GITHUB PAGES (Frontend)                  │
│   index.html       admin.html       pengawasan.html         │
│   (PIN B3)         (PIN B4)         (PIN B4)                │
│       │                │                  │                 │
│       └────────────────┴──────────────────┘                 │
│                   JSONP via APP_URL                         │
└────────────────────────│────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│              GOOGLE APPS SCRIPT (Backend)                   │
│   doGet() router:                                          │
│     - cekPin (B3) / cekPinPengawas (B4) / cekPinAdmin (B4) │
│     - getData / getDataPengawasan                          │
│     - simpanAbsensi / tukarRuang / getAbsensiList          │
│     - adminGetData / adminSetKelas / adminHapusAbsensi     │
│     - cekGanda / autoFixPreview / autoFixApply             │
│     - rencanaBaru / baruApply / excGet / excAdd / excDel   │
│     - buatSemua / pdfMatriks / about                       │
└────────────────────────│────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│         GOOGLE SHEETS (Database)                            │
│  ID: 1pimr_wMr757K-9ULJm4_LtWtPbE2GUnoNYvDgdqY50E          │
│  CONFIG: B3=PIN index, B4=PIN pengawas, B5=PIN admin        │
└─────────────────────────────────────────────────────────────┘
```

---

## 📝 Lisensi & Kredit

- **Developer:** MB
- **Build:** 29 November 2026
- **Link:** [lynk.id/mb_dprint](https://lynk.id/mb_dprint)
- **Sekolah:** SMP Negeri 1 Moga, Kabupaten Pemalang

---

## ❓ Troubleshooting

| Masalah | Solusi |
|---|---|
| "Gagal menghubungi server Apps Script" | Pastikan deployment access = "Anyone" |
| PIN pengawas salah | Cek sheet CONFIG sel **B4** (bukan B3/B5) |
| PIN admin salah | Cek sheet CONFIG sel **B5** (bukan B3/B4) |
| PIN index salah | Cek sheet CONFIG sel **B3** (bukan B4/B5) |
| Sesi hilang saat reload | v2.3 pakai localStorage — pastikan gunakan kode terbaru |
| Endpoint `cekPinPengawas` tidak ditemukan | **Update Kode.gs di Apps Script & redeploy** (v2.3 wajib) |
| Halaman GitHub 404 | Tunggu 1-2 menit; cek branch = `main` |
| Data absensi tidak muncul | Jalankan `initSheetsBaru` di Apps Script |
| Menu Cek Bentrok/PDF hilang dari index | ✅ Memang pindah ke halaman Admin (tab Konflik/Perbaikan/PDF) |

Panduan lengkap: baca `CARA_PAKAI.txt`.
