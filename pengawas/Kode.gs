/**********************************************************************
 * SISTEM JADWAL PENGAWAS ASAS — SMP NEGERI 1 MOGA (Google Apps Script)
 * --------------------------------------------------------------------
 * APLIKASI MULTI-FUNGSI (3 HALAMAN WEB):
 *  1. index.html      — publik/guru: lihat jadwal, cek bentrok,
 *                       perbaiki jadwal, unduh PDF. Login PIN.
 *  2. admin.html      — admin: semua fungsi manajemen + dashboard
 *                       absensi, tukar ruang, data kelas, statistik.
 *  3. pengawasan.html — pengawas ruang: input absensi siswa (kelas A/B),
 *                       jumlah hadir/tidak hadir + alasan, daftar
 *                       pengawas yang sudah kirim, tukar ruang.
 *
 * LAYER 1: PIN login web app. PIN disimpan di sheet CONFIG (sel B3).
 *
 * SHEET BARU (auto-dibuat saat dipakai pertama kali):
 *  - DATA KELAS  : jumlah siswa kelas A & B per ruang (1-27).
 *  - ABSENSI     : rekap absensi per sesi (input dari pengawasan.html).
 *  - TUKAR RUANG : log pertukaran ruang antar pengawas.
 *
 * ZONA WAKTU: WIB (GMT+7 Jakarta) untuk semua timestamp.
 *
 * PEMASANGAN: lihat CARA_PAKAI.txt.
 **********************************************************************/

var KONFIG = {
  // ===== ID spreadsheet master (sudah diisi — sesuai deployment production) =====
  SPREADSHEET_ID: '1qscZGkQUPbbiybVbIu40MDKJc5mQS_euRWvuH88pGNc',

  FOLDER_PDF: 'PDF JADWAL PENGAWAS ASAS 2026',
  SHEET_CETAK: 'JADWAL',
  SHEET_PIN: 'CONFIG',
  SEL_PIN: 'B3',                // PIN index/guru (untuk index.html)
  SEL_PIN_ADMIN: 'B4',          // PIN pengawas = PIN admin (shared, untuk pengawasan.html & admin.html)
  PIN_DEFAULT: '1234',          // default PIN index bila B3 kosong
  PIN_PENGAWAS_ADMIN_DEFAULT: 'admin',  // default PIN pengawas/admin bila B4 kosong
  HIJAU_STABILO: '#B8F23F',
  HIJAU_TEKS_TUA: '#1E7B0F',
  TZ: 'Asia/Jakarta'            // WIB GMT+7
};

var SHEET_JADWAL_LONG = 'JADWAL PENGAWAS';
var SHEET_KODE = 'KODE PENGAWAS';
var SHEET_MATRIKS = 'MATRIKS BERWARNA';
var SHEET_DATA_KELAS = 'DATA KELAS';
var SHEET_ABSENSI = 'ABSENSI';
var SHEET_TUKAR_RUANG = 'TUKAR RUANG';
var SHEET_REKAP_HADIR = 'REKAP HADIR SISWA';

var KELAS_LIST = ['7A','7B','7C','7D','7E','7F','7G','7H','7I',
                  '8A','8B','8C','8D','8E','8F','8G','8H','8I',
                  '9A','9B','9C','9D','9E','9F','9G','9H','9I'];

/* ====================================================================
 *  UTILITAS WAKTU — WIB (GMT+7 Jakarta)
 * ==================================================================== */
function sekarangWIB_() {
  return new Date(new Date().toLocaleString('en-US', { timeZone: KONFIG.TZ }));
}

function formatWIB_(date) {
  var d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '';
  var hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var bln = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
             'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var wib = new Date(d.toLocaleString('en-US', { timeZone: KONFIG.TZ }));
  var hh = String(wib.getHours()).padStart(2, '0');
  var mm = String(wib.getMinutes()).padStart(2, '0');
  var ss = String(wib.getSeconds()).padStart(2, '0');
  return hari[wib.getDay()] + ', ' + wib.getDate() + ' ' + bln[wib.getMonth()] + ' ' +
         wib.getFullYear() + ' • ' + hh + ':' + mm + ':' + ss + ' WIB';
}

function formatTanggalID_(date) {
  var d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '';
  var bln = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
             'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var wib = new Date(d.toLocaleString('en-US', { timeZone: KONFIG.TZ }));
  return wib.getDate() + ' ' + bln[wib.getMonth()] + ' ' + wib.getFullYear();
}

function timestampSingkat_() {
  var wib = sekarangWIB_();
  var hh = String(wib.getHours()).padStart(2, '0');
  var mm = String(wib.getMinutes()).padStart(2, '0');
  var ss = String(wib.getSeconds()).padStart(2, '0');
  var dd = String(wib.getDate()).padStart(2, '0');
  var mo = String(wib.getMonth() + 1).padStart(2, '0');
  return dd + '/' + mo + '/' + wib.getFullYear() + ' ' + hh + ':' + mm + ':' + ss + ' WIB';
}

/* ====================================================================
 *  MESIN WARNA (identik dengan palet spreadsheet — jangan diubah)
 * ==================================================================== */
var GOLDEN = 137.508;

function hslToHex_(h, s, l) {
  h /= 360; s /= 100; l /= 100;
  var f = function (n) {
    var k = (n + h * 12) % 12;
    var a = s * Math.min(l, 1 - l);
    var v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return ('0' + Math.round(v * 255).toString(16)).slice(-2);
  };
  return (f(0) + f(8) + f(4)).toUpperCase();
}

function hexToHsl_(hex) {
  var r = parseInt(hex.substr(0, 2), 16) / 255;
  var g = parseInt(hex.substr(2, 2), 16) / 255;
  var b = parseInt(hex.substr(4, 2), 16) / 255;
  var max = Math.max(r, g, b), min = Math.min(r, g, b);
  var h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    var d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

function luminance_(hex) {
  var lin = function (c) {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(parseInt(hex.substr(0, 2), 16)) +
         0.7152 * lin(parseInt(hex.substr(2, 2), 16)) +
         0.0722 * lin(parseInt(hex.substr(4, 2), 16));
}

function warnaKode_(kode, hexDariSheet) {
  var aksen = (hexDariSheet || '').replace('#', '').toUpperCase();
  if (!/^[0-9A-F]{6}$/.test(aksen)) aksen = hslToHex_((kode * GOLDEN) % 360, 62, 40 + (kode % 2) * 5);
  var hsl = hexToHsl_(aksen);
  hsl.s = 55; hsl.l = 88;
  return {
    aksen: '#' + aksen,
    muda: '#' + hslToHex_(hsl.h, hsl.s, hsl.l),
    teksAksen: luminance_(aksen) >= 0.5 ? '#1A1A1A' : '#FFFFFF',
    teksMuda: '#1A1A1A'
  };
}

/* ====================================================================
 *  LAYER 1 — PIN (disimpan di sheet CONFIG)
 *  PIN biasa (B3) → untuk index.html & pengawasan.html (guru/pengawas)
 *  PIN admin (B4) → untuk admin.html (admin)
 * ==================================================================== */
function getPin_() {
  try {
    var sh = getSS_().getSheetByName(KONFIG.SHEET_PIN);
    if (!sh) return KONFIG.PIN_DEFAULT;
    var v = sh.getRange(KONFIG.SEL_PIN).getValue();
    v = String(v == null ? '' : v).trim();
    return v || KONFIG.PIN_DEFAULT;
  } catch (e) {
    return KONFIG.PIN_DEFAULT;
  }
}

function getPinPengawasAdmin_() {
  // PIN pengawas = PIN admin (shared di sel B4).
  // Bila B4 kosong, fallback ke default.
  try {
    var sh = getSS_().getSheetByName(KONFIG.SHEET_PIN);
    if (!sh) return KONFIG.PIN_PENGAWAS_ADMIN_DEFAULT;
    var v = sh.getRange(KONFIG.SEL_PIN_ADMIN).getValue();
    v = String(v == null ? '' : v).trim();
    return v || KONFIG.PIN_PENGAWAS_ADMIN_DEFAULT;
  } catch (e) {
    return KONFIG.PIN_PENGAWAS_ADMIN_DEFAULT;
  }
}

function cekPin_(pin) {
  // PIN index/guru (B3)
  return String(pin == null ? '' : pin).trim() === getPin_();
}

function cekPinPengawasAdmin_(pin) {
  // PIN pengawas = PIN admin (B4, shared)
  return String(pin == null ? '' : pin).trim() === getPinPengawasAdmin_();
}

// Alias untuk kompatibilitas kode lama
function getPinAdmin_() { return getPinPengawasAdmin_(); }
function cekPinAdmin_(pin) { return cekPinPengawasAdmin_(pin); }

function pinGuard_(pin) {
  // Guard untuk index.html (PIN guru B3)
  if (!cekPin_(pin)) return { ok: false, msg: 'PIN salah. Lihat sheet CONFIG sel ' + KONFIG.SEL_PIN + ' (PIN guru).' };
  return null;
}

function pinGuardPengawas_(pin) {
  // Guard untuk pengawasan.html (PIN pengawas B4)
  if (!cekPinPengawasAdmin_(pin)) return { ok: false, msg: 'PIN pengawas salah. Lihat sheet CONFIG sel ' + KONFIG.SEL_PIN_ADMIN + ' (PIN pengawas/admin).' };
  return null;
}

function pinGuardAdmin_(pin) {
  // Guard untuk admin.html (PIN admin B4, sama dengan pengawas)
  if (!cekPinPengawasAdmin_(pin)) return { ok: false, msg: 'PIN admin salah. Lihat sheet CONFIG sel ' + KONFIG.SEL_PIN_ADMIN + ' (PIN pengawas/admin).' };
  return null;
}

function webCekPin(pin) {
  // Cek PIN untuk halaman index (guru)
  if (cekPin_(pin)) return { ok: true, msg: 'PIN benar.', peran: 'guru' };
  return { ok: false, msg: 'PIN salah. Lihat sheet CONFIG sel ' + KONFIG.SEL_PIN + ' (PIN guru).' };
}

function webCekPinPengawas(pin) {
  // Cek PIN untuk halaman pengawasan (pengawas = admin, B4)
  var g = pinGuardPengawas_(pin);
  return g ? g : { ok: true, msg: 'PIN pengawas benar.', peran: 'pengawas' };
}

function webCekPinAdmin(pin) {
  // Cek PIN untuk halaman admin (B4, sama dengan pengawas)
  var g = pinGuardAdmin_(pin);
  return g ? g : { ok: true, msg: 'PIN admin benar.', peran: 'admin' };
}

/* ====================================================================
 *  AKSES DATA
 * ==================================================================== */
function getSS_() {
  var id = (KONFIG.SPREADSHEET_ID || '').trim();
  if (id && id.indexOf('ISI_ID') === -1) return SpreadsheetApp.openById(id);
  var aktif = SpreadsheetApp.getActiveSpreadsheet();
  if (aktif) return aktif;
  throw new Error('SPREADSHEET_ID pada kode.gs belum diisi.');
}

function getPengawas_() {
  var sh = getSS_().getSheetByName(SHEET_KODE);
  if (!sh) throw new Error('Sheet "' + SHEET_KODE + '" tidak ditemukan.');
  var vals = sh.getDataRange().getValues();
  var out = [];
  for (var r = 3; r < vals.length; r++) {
    var kode = vals[r][0];
    var nama = vals[r][1];
    if (!kode || !nama || String(kode).toUpperCase() === 'TOTAL') continue;
    out.push({
      kode: Number(kode),
      nama: String(nama).trim(),
      target: Number(vals[r][2]) || 0,
      jmlRuang: Number(vals[r][3]) || 0,
      jmlCadangan: Number(vals[r][4]) || 0,
      hariTugas: String(vals[r][5] || '').trim(),
      warna: warnaKode_(Number(kode), String(vals[r][6] || ''))
    });
  }
  return out;
}

function getJadwalLong_() {
  var sh = getSS_().getSheetByName(SHEET_JADWAL_LONG);
  var out = [];
  if (!sh) return out;
  var vals = sh.getDataRange().getValues();
  for (var r = 1; r < vals.length; r++) {
    if (!vals[r][0]) continue;
    out.push({
      kode: Number(vals[r][0]),
      nama: String(vals[r][1]),
      hari: String(vals[r][2]),
      tanggal: String(vals[r][3]),
      jam: String(vals[r][4]),
      mapel: String(vals[r][5]),
      ruang: String(vals[r][6]),
      status: String(vals[r][7])
    });
  }
  return out;
}

function getMatriksCetak_() {
  var sh = getSS_().getSheetByName(KONFIG.SHEET_CETAK);
  if (!sh) throw new Error('Sheet "' + KONFIG.SHEET_CETAK + '" tidak ditemukan.');
  var vals = sh.getDataRange().getValues();
  var rxWaktu = /^\d{1,2}[.:]\d{2}\s*[-\u2013]\s*\d{1,2}[.:]\d{2}$/;
  var out = [];
  var lastHari = '', lastCadText = '', lastCadBaris = 0;
  for (var r = 0; r < vals.length; r++) {
    var waktu = String(vals[r][2] || '').trim();
    if (!rxWaktu.test(waktu)) continue;
    var hariRaw = String(vals[r][1] || '').trim();
    if (hariRaw) lastHari = hariRaw;
    var cadText = String(vals[r][31] || '').trim();
    if (cadText) { lastCadText = cadText; lastCadBaris = r + 1; }
    var m = lastHari.match(/^(.*?),\s*(.*)$/);
    var kodes = {};
    for (var c = 4; c < 31; c++) {
      var v = vals[r][c];
      if (v !== '' && v !== null && !isNaN(Number(v))) kodes[c - 3] = Number(v);
    }
    out.push({
      baris: r + 1,
      cadBaris: lastCadBaris,
      hari: lastHari,
      namaHari: m ? m[1].trim() : lastHari,
      tanggal: m ? m[2].trim() : '',
      jam: waktu,
      mapel: String(vals[r][3] || '').trim(),
      kodes: kodes,
      cadanganText: lastCadText,
      cadangan: lastCadText.split(',').map(function (x) { return parseInt(x.trim(), 10); })
                            .filter(function (x) { return !isNaN(x); })
    });
  }
  return out;
}

function getSekolah_() {
  var sh = getSS_().getSheetByName(KONFIG.SHEET_CETAK);
  return {
    baris1: String(sh.getRange('A1').getValue() || ''),
    nama: String(sh.getRange('A2').getValue() || ''),
    alamat: String(sh.getRange('A3').getValue() || ''),
    judul: String(sh.getRange('A6').getValue() || '')
  };
}

/* ====================================================================
 *  DATA KELAS — jumlah siswa kelas A & B per ruang (1-27)
 *  Sheet: DATA KELAS — kolom A=RUANG, B=JUMLAH A, C=JUMLAH B, D=KET
 * ==================================================================== */
function sheetDataKelas_() {
  var ss = getSS_();
  var sh = ss.getSheetByName(SHEET_DATA_KELAS);
  if (!sh) {
    sh = ss.insertSheet(SHEET_DATA_KELAS);
    sh.getRange('A1:D1').setValues([['RUANG', 'JUMLAH SISWA KELAS A', 'JUMLAH SISWA KELAS B', 'KETERANGAN']])
      .setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 80);
    sh.setColumnWidth(2, 180);
    sh.setColumnWidth(3, 180);
    sh.setColumnWidth(4, 200);
    // default 27 ruang
    var rows = [];
    for (var r = 1; r <= 27; r++) rows.push([r, 28, 28, '']);
    sh.getRange(2, 1, 27, 4).setValues(rows);
  }
  return sh;
}

function getDataKelas_() {
  var sh = sheetDataKelas_();
  var vals = sh.getDataRange().getValues();
  var out = {};
  for (var r = 1; r < vals.length; r++) {
    var ruang = Number(vals[r][0]);
    if (!ruang) continue;
    out[ruang] = {
      ruang: ruang,
      jumlahA: Number(vals[r][1]) || 0,
      jumlahB: Number(vals[r][2]) || 0,
      keterangan: String(vals[r][3] || '')
    };
  }
  return out;
}

function setDataKelas_(ruang, jumlahA, jumlahB, keterangan) {
  var sh = sheetDataKelas_();
  var vals = sh.getDataRange().getValues();
  for (var r = 1; r < vals.length; r++) {
    if (Number(vals[r][0]) === Number(ruang)) {
      sh.getRange(r + 1, 2).setValue(Number(jumlahA) || 0);
      sh.getRange(r + 1, 3).setValue(Number(jumlahB) || 0);
      sh.getRange(r + 1, 4).setValue(String(keterangan || ''));
      return true;
    }
  }
  sh.appendRow([Number(ruang), Number(jumlahA) || 0, Number(jumlahB) || 0, String(keterangan || '')]);
  return true;
}

/* ====================================================================
 *  ABSENSI — input dari pengawasan.html
 *  Sheet: ABSENSI
 *  Kolom: TIMESTAMP | KODE | NAMA | HARI | TANGGAL | JAM | MAPEL |
 *         RUANG | JUMLAH_A | JUMLAH_B | HADIR_A | HADIR_B |
 *         TIDAK_HADIR_A | TIDAK_HADIR_B | DETAIL_TIDAK_HADIR (JSON) |
 *         KETERANGAN | ID_SESI
 * ==================================================================== */
function sheetAbsensi_() {
  var ss = getSS_();
  var sh = ss.getSheetByName(SHEET_ABSENSI);
  if (!sh) {
    sh = ss.insertSheet(SHEET_ABSENSI);
    var header = ['TIMESTAMP WIB', 'KODE', 'NAMA PENGAWAS', 'HARI', 'TANGGAL',
                  'JAM', 'MAPEL', 'RUANG', 'JUMLAH SISWA A', 'JUMLAH SISWA B',
                  'HADIR A', 'HADIR B', 'TIDAK HADIR A', 'TIDAK HADIR B',
                  'DETAIL TIDAK HADIR (JSON)', 'KETERANGAN', 'ID SESI'];
    sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 180);
    sh.setColumnWidth(2, 60);
    sh.setColumnWidth(3, 240);
    sh.setColumnWidth(4, 90);
    sh.setColumnWidth(5, 130);
    sh.setColumnWidth(6, 130);
    sh.setColumnWidth(7, 130);
    sh.setColumnWidth(8, 60);
    sh.setColumnWidth(9, 100);
    sh.setColumnWidth(10, 100);
    sh.setColumnWidth(11, 80);
    sh.setColumnWidth(12, 80);
    sh.setColumnWidth(13, 90);
    sh.setColumnWidth(14, 90);
    sh.setColumnWidth(15, 360);
    sh.setColumnWidth(16, 240);
    sh.setColumnWidth(17, 200);
  }
  return sh;
}

function idSesi_(kode, hari, tanggal, jam, ruang) {
  return [kode, hari, tanggal, jam, ruang].join('|').replace(/\s+/g, '_');
}

function simpanAbsensi_(data) {
  var sh = sheetAbsensi_();
  var nama = namaPengawasByKode_(data.kode);
  var detail = JSON.stringify(data.tidakHadir || []);
  var ts = formatWIB_(sekarangWIB_());
  var idS = idSesi_(data.kode, data.hari, data.tanggal, data.jam, data.ruang);
  // cek duplikasi: hapus entry lama untuk ID sesi yg sama (replace terbaru)
  var vals = sh.getDataRange().getValues();
  for (var r = vals.length - 1; r >= 1; r--) {
    if (String(vals[r][16] || '') === idS) {
      sh.deleteRow(r + 1);
    }
  }
  sh.appendRow([
    ts,
    Number(data.kode) || 0,
    nama,
    String(data.hari || ''),
    String(data.tanggal || ''),
    String(data.jam || ''),
    String(data.mapel || ''),
    String(data.ruang || ''),
    Number(data.jumlahA) || 0,
    Number(data.jumlahB) || 0,
    Number(data.hadirA) || 0,
    Number(data.hadirB) || 0,
    Number(data.tidakHadirA) || 0,
    Number(data.tidakHadirB) || 0,
    detail,
    String(data.keterangan || ''),
    idS
  ]);
  // Auto-update sheet REKAP HADIR SISWA berdasarkan data tidak hadir
  try { updateRekapHadir_(data); } catch (e) { Logger.log('updateRekap err: ' + e); }
  return true;
}

function getAbsensiAll_() {
  var sh = getSS_().getSheetByName(SHEET_ABSENSI);
  if (!sh) return [];
  var vals = sh.getDataRange().getValues();
  var out = [];
  for (var r = 1; r < vals.length; r++) {
    if (!vals[r][0]) continue;
    var detail = [];
    try { detail = JSON.parse(String(vals[r][14] || '[]')); } catch (e) { detail = []; }
    out.push({
      timestamp: String(vals[r][0]),
      kode: Number(vals[r][1]) || 0,
      nama: String(vals[r][2]),
      hari: String(vals[r][3]),
      tanggal: String(vals[r][4]),
      jam: String(vals[r][5]),
      mapel: String(vals[r][6]),
      ruang: String(vals[r][7]),
      jumlahA: Number(vals[r][8]) || 0,
      jumlahB: Number(vals[r][9]) || 0,
      hadirA: Number(vals[r][10]) || 0,
      hadirB: Number(vals[r][11]) || 0,
      tidakHadirA: Number(vals[r][12]) || 0,
      tidakHadirB: Number(vals[r][13]) || 0,
      tidakHadir: detail,
      keterangan: String(vals[r][15] || ''),
      idSesi: String(vals[r][16] || '')
    });
  }
  return out;
}

/** Ringkasan untuk publik (pengawasan page): siapa saja yg sudah submit. */
function getAbsensiRingkas_() {
  var all = getAbsensiAll_();
  var seen = {}, out = [];
  all.forEach(function (a) {
    var key = a.kode + '|' + a.hari + '|' + a.tanggal;
    if (seen[key]) return;
    seen[key] = true;
    out.push({
      kode: a.kode,
      nama: a.nama,
      hari: a.hari,
      tanggal: a.tanggal,
      ruang: a.ruang,
      mapel: a.mapel,
      timestamp: a.timestamp,
      jumlahSesi: all.filter(function (x) {
        return x.kode === a.kode && x.hari === a.hari && x.tanggal === a.tanggal;
      }).length
    });
  });
  return out;
}

function namaPengawasByKode_(kode) {
  var p = getPengawas_().filter(function (x) { return x.kode === Number(kode); })[0];
  return p ? p.nama : '';
}

/* ====================================================================
 *  TUKAR RUANG — log pertukaran ruang antar pengawas
 *  Sheet: TUKAR RUANG
 *  Kolom: TIMESTAMP | KODE_A | NAMA_A | RUANG_A | KODE_B | NAMA_B | RUANG_B |
 *         HARI | TANGGAL | JAM | MAPEL | ALASAN | STATUS
 * ==================================================================== */
function sheetTukarRuang_() {
  var ss = getSS_();
  var sh = ss.getSheetByName(SHEET_TUKAR_RUANG);
  if (!sh) {
    sh = ss.insertSheet(SHEET_TUKAR_RUANG);
    var header = ['TIMESTAMP WIB', 'KODE ASAL', 'NAMA ASAL', 'RUANG ASAL',
                  'KODE TUJUAN', 'NAMA TUJUAN', 'RUANG TUJUAN',
                  'HARI', 'TANGGAL', 'JAM', 'MAPEL', 'ALASAN', 'STATUS'];
    sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 180);
    [2, 5].forEach(function (c) { sh.setColumnWidth(c, 80); });
    [3, 6].forEach(function (c) { sh.setColumnWidth(c, 220); });
    [4, 7].forEach(function (c) { sh.setColumnWidth(c, 80); });
    [8, 9, 10, 11].forEach(function (c) { sh.setColumnWidth(c, 120); });
    sh.setColumnWidth(12, 240);
    sh.setColumnWidth(13, 100);
  }
  return sh;
}

function catatTukarRuang_(data) {
  var sh = sheetTukarRuang_();
  var ts = formatWIB_(sekarangWIB_());
  sh.appendRow([
    ts,
    Number(data.kodeAsal) || 0,
    String(data.namaAsal || ''),
    String(data.ruangAsal || ''),
    Number(data.kodeTujuan) || 0,
    String(data.namaTujuan || ''),
    String(data.ruangTujuan || ''),
    String(data.hari || ''),
    String(data.tanggal || ''),
    String(data.jam || ''),
    String(data.mapel || ''),
    String(data.alasan || ''),
    String(data.status || 'SELESAI')
  ]);
  return true;
}

function getTukarRuangAll_() {
  var sh = getSS_().getSheetByName(SHEET_TUKAR_RUANG);
  if (!sh) return [];
  var vals = sh.getDataRange().getValues();
  var out = [];
  for (var r = 1; r < vals.length; r++) {
    if (!vals[r][0]) continue;
    out.push({
      timestamp: String(vals[r][0]),
      kodeAsal: Number(vals[r][1]) || 0,
      namaAsal: String(vals[r][2]),
      ruangAsal: String(vals[r][3]),
      kodeTujuan: Number(vals[r][4]) || 0,
      namaTujuan: String(vals[r][5]),
      ruangTujuan: String(vals[r][6]),
      hari: String(vals[r][7]),
      tanggal: String(vals[r][8]),
      jam: String(vals[r][9]),
      mapel: String(vals[r][10]),
      alasan: String(vals[r][11] || ''),
      status: String(vals[r][12] || 'SELESAI')
    });
  }
  return out;
}

/* ====================================================================
 *  PEMERIKSA JADWAL GANDA (bentrok jam & tanggal)
 * ==================================================================== */
function cekGanda_(matriks) {
  var nama = {};
  getPengawas_().forEach(function (p) { nama[p.kode] = p.nama; });
  var hasil = [];
  matriks.forEach(function (s) {
    var sesi = s.namaHari + ', ' + s.tanggal + '  ' + s.jam + ' (' + s.mapel + ')';
    var hitungRuang = {};
    var ruangPerKode = {};
    for (var ruang in s.kodes) {
      var kode = s.kodes[ruang];
      hitungRuang[kode] = (hitungRuang[kode] || 0) + 1;
      if (!ruangPerKode[kode]) ruangPerKode[kode] = [];
      ruangPerKode[kode].push(ruang);
    }
    for (var ruang2 in s.kodes) {
      var kode2 = s.kodes[ruang2];
      if (hitungRuang[kode2] > 1) {
        hasil.push({ jenis: 'DUA RUANG SEKALIGUS', kode: Number(kode2),
                     nama: nama[kode2] || '?', sesi: sesi,
                     detail: 'Kode ' + kode2 + ' tertulis di ' + hitungRuang[kode2] +
                             ' ruang berbeda pada sesi ini (Ruang ' + ruangPerKode[kode2].join(', ') + ').' });
      }
    }
    s.cadangan.forEach(function (ck) {
      if (hitungRuang[ck]) {
        hasil.push({ jenis: 'RUANG + CADANGAN BERSAMAAN', kode: ck,
                     nama: nama[ck] || '?', sesi: sesi,
                     detail: 'Kode ' + ck + ' bertugas di Ruang ' + ruangPerKode[ck].join(', ') +
                             ' sekaligus tercatat CADANGAN pada sesi ini.' });
      }
    });
    for (var ruang3 = 1; ruang3 <= 27; ruang3++) {
      if (!s.kodes[ruang3]) {
        hasil.push({ jenis: 'RUANG TANPA PENGAWAS', kode: 0, nama: '-', sesi: sesi,
                     detail: 'Ruang ' + ruang3 + ' tidak memiliki kode pengawas.' });
      }
    }
  });
  return hasil;
}

/* ====================================================================
 *  PERBAIKAN BENTROK OTOMATIS (perubahan minimal)
 * ==================================================================== */
function sesiTeks_(s) {
  return s.namaHari + ', ' + s.tanggal + '  ' + s.jam + ' (' + s.mapel + ')';
}

function parseListCad_(teks) {
  return String(teks || '').split(',').map(function (x) { return parseInt(x.trim(), 10); })
                          .filter(function (x) { return !isNaN(x); });
}

function formatListCad_(list) {
  return list.join(', ');
}

function rencanaPerbaikan_(matriks) {
  var nama = {};
  getPengawas_().forEach(function (p) { nama[p.kode] = p.nama; });

  var cadText = {};
  matriks.forEach(function (s) {
    if (!(s.cadBaris in cadText)) cadText[s.cadBaris] = s.cadangan.slice();
  });

  var rencana = [];
  var dilakukan = {};

  matriks.forEach(function (s) {
    var list = cadText[s.cadBaris];
    var holder = {};
    for (var ruang in s.kodes) holder[s.kodes[ruang]] = true;
    var sesi = sesiTeks_(s);
    list.forEach(function (ck) {
      if (!holder[ck]) return;
      var key = s.cadBaris + ':' + ck;
      if (dilakukan[key]) return;
      dilakukan[key] = true;
      rencana.push({
        jenis: 'CADANGAN DITANGGALKAN', baris: s.cadBaris, col: 32, cad: true,
        kode: ck, nama: nama[ck] || '?', sesi: sesi,
        detail: 'Kode ' + ck + ' (' + (nama[ck] || '?') + ') tetap mengawas ruangnya (jadwal awal ' +
                'dipertahankan); kode tersebut dilepas dari daftar CADANGAN ' + s.hari + '.'
      });
    });
    cadText[s.cadBaris] = list.filter(function (ck) { return !holder[ck]; });
  });

  matriks.forEach(function (s) {
    var perKode = {};
    for (var ruang in s.kodes) {
      var kd = s.kodes[ruang];
      if (!perKode[kd]) perKode[kd] = [];
      perKode[kd].push(Number(ruang));
    }
    var sesi = sesiTeks_(s);
    for (var kd2 in perKode) {
      var ruangs = perKode[kd2].sort(function (a, b) { return a - b; });
      if (ruangs.length < 2) continue;
      var kodeN = Number(kd2);
      for (var i = 1; i < ruangs.length; i++) {
        var ruangV = ruangs[i];
        var pool = cadText[s.cadBaris].slice();
        var holderSekarang = {};
        for (var r2 in s.kodes) holderSekarang[s.kodes[r2]] = true;
        var pilih = 0;
        for (var pi = 0; pi < pool.length; pi++) {
          if (!holderSekarang[pool[pi]]) { pilih = pool[pi]; break; }
        }
        if (pilih) {
          s.kodes[ruangV] = pilih;
          cadText[s.cadBaris] = pool.filter(function (x) { return x !== pilih; });
          rencana.push({
            jenis: 'RUANG DIGANTI PENGAWAS', baris: s.baris, col: 4 + ruangV,
            kodeBaru: pilih, sesi: sesi, ruang: ruangV,
            detail: 'Ruang ' + ruangV + ': semula kode ' + kodeN + ' (' + (nama[kodeN] || '?') +
                    ', memegang ' + ruangs.length + ' ruang sekaligus) digantikan kode ' + pilih +
                    ' (' + (nama[pilih] || '?') + ', pengawas cadangan). Ruang ' + ruangs[0] +
                    ' tetap kode ' + kodeN + '.'
          });
        } else {
          delete s.kodes[ruangV];
          rencana.push({
            jenis: 'PERLU DIISI MANUAL', baris: s.baris, col: 4 + ruangV,
            kodeBaru: '', sesi: sesi, ruang: ruangV,
            detail: 'Ruang ' + ruangV + ' dikosongkan (kode ' + kodeN + ' memegang ' + ruangs.length +
                    ' ruang sekaligus), namun tidak ada pengawas cadangan yang bebas. Silakan isi manual.'
          });
        }
      }
    }
  });

  matriks.forEach(function (s) {
    s.cadanganText = formatListCad_(cadText[s.cadBaris]);
    s.cadangan = s.cadanganText ? parseListCad_(s.cadanganText) : [];
  });
  return { rencana: rencana, cadText: cadText, konflikSisa: cekGanda_(matriks) };
}

function tulisCadanganCell_(sh, baris, teks) {
  var cell = sh.getRange(baris, 32);
  var mrg = cell.getMergedRanges();
  if (mrg && mrg.length) cell = mrg[0];
  cell.setValue(String(teks || ''));
}

function backupJadwal_() {
  var ss = getSS_();
  var sh = ss.getSheetByName(KONFIG.SHEET_CETAK);
  if (!sh) throw new Error('Sheet "' + KONFIG.SHEET_CETAK + '" tidak ditemukan.');
  var namaBak = 'JADWAL_BACKUP';
  var lama = ss.getSheetByName(namaBak);
  if (lama) ss.deleteSheet(lama);
  var bak = sh.copyTo(ss);
  bak.setName(namaBak);
  try { bak.hideSheet(); } catch (e) { /* biarkan terlihat */ }
  return namaBak;
}

function terapkanRencana_(plan) {
  var sh = getSS_().getSheetByName(KONFIG.SHEET_CETAK);
  if (!sh) throw new Error('Sheet "' + KONFIG.SHEET_CETAK + '" tidak ditemukan.');
  if (!plan.rencana.length) return { perubahan: 0, backup: '' };
  var namaBak = backupJadwal_();

  var byBaris = {};
  plan.rencana.forEach(function (x) {
    if (!byBaris[x.baris]) byBaris[x.baris] = [];
    byBaris[x.baris].push(x);
  });
  Object.keys(byBaris).forEach(function (b) {
    var baris = Number(b);
    byBaris[b].forEach(function (x) {
      if (x.cad) {
        tulisCadanganCell_(sh, baris, formatListCad_(plan.cadText[baris] || []));
      } else {
        sh.getRange(baris, x.col).setValue(x.kodeBaru == null ? '' : x.kodeBaru);
      }
    });
  });
  SpreadsheetApp.flush();
  return { perubahan: plan.rencana.length, backup: namaBak };
}

/* ====================================================================
 *  PENGECUALIAN HARI
 * ==================================================================== */
var SHEET_EXC = 'KECUALI HARI';
var NAMA_HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function sheetException_() {
  var ss = getSS_();
  var sh = ss.getSheetByName(SHEET_EXC);
  if (!sh) {
    sh = ss.insertSheet(SHEET_EXC);
    sh.getRange('A1:D1').setValues([['KODE', 'NAMA', 'HARI', 'TIPE']]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 60);
    sh.setColumnWidth(2, 240);
    sh.setColumnWidth(3, 130);
    sh.setColumnWidth(4, 130);
  } else if (String(sh.getRange('D1').getValue() || '').trim() === '') {
    sh.getRange('D1').setValue('TIPE').setFontWeight('bold');
  }
  return sh;
}

function getExceptions_() {
  var sh = getSS_().getSheetByName(SHEET_EXC);
  if (!sh) return [];
  var vals = sh.getDataRange().getValues();
  var out = [];
  for (var r = 1; r < vals.length; r++) {
    var kode = Number(vals[r][0]);
    var hari = String(vals[r][2] || '').trim();
    if (!kode || !hari) continue;
    out.push({
      kode: kode,
      nama: String(vals[r][1] || '').trim(),
      hari: hari,
      tipe: String(vals[r][3] || '').trim().toUpperCase() === 'HANYA BISA' ? 'HANYA BISA' : 'TIDAK BISA'
    });
  }
  return out;
}

function tipeException_(tipe) {
  var t = String(tipe || 'TIDAK BISA').trim().toUpperCase();
  return t === 'HANYA BISA' ? 'HANYA BISA' : 'TIDAK BISA';
}

function tambahException_(kode, hari, tipe) {
  var hariN = NAMA_HARI.filter(function (h) {
    return h.toLowerCase() === String(hari || '').trim().toLowerCase();
  })[0];
  if (!hariN) throw new Error('Hari tidak dikenal: ' + hari + ' (pilih: ' + NAMA_HARI.join(', ') + ').');
  var tipeN = tipeException_(tipe);
  kode = Number(kode);
  if (!kode) throw new Error('Kode pengawas tidak valid.');
  var p = getPengawas_().filter(function (x) { return x.kode === kode; })[0];
  if (!p) throw new Error('Kode pengawas ' + kode + ' tidak ditemukan.');
  var sh = sheetException_();
  var vals = sh.getDataRange().getValues();
  for (var r = 1; r < vals.length; r++) {
    if (Number(vals[r][0]) === kode &&
        String(vals[r][2] || '').trim().toLowerCase() === hariN.toLowerCase() &&
        tipeException_(vals[r][3]) === tipeN) {
      return { dup: true };
    }
  }
  sh.appendRow([kode, p.nama, hariN, tipeN]);
  return { dup: false };
}

function hapusException_(kode, hari, tipe) {
  var tipeN = tipeException_(tipe);
  var sh = sheetException_();
  var vals = sh.getDataRange().getValues();
  for (var r = vals.length - 1; r >= 1; r--) {
    if (Number(vals[r][0]) === Number(kode) &&
        String(vals[r][2] || '').trim().toLowerCase() === String(hari || '').trim().toLowerCase() &&
        tipeException_(vals[r][3]) === tipeN) {
      sh.deleteRow(r + 1);
      return true;
    }
  }
  return false;
}

function dilarangHari_(excTidak, excHanya, kode, namaHari) {
  var h = String(namaHari || '').trim().toLowerCase();
  if ((excTidak[kode] || []).indexOf(h) !== -1) return true;
  var hanya = excHanya[kode] || [];
  return hanya.length > 0 && hanya.indexOf(h) === -1;
}

function rencanaBaru_(matriks, exceptions) {
  var pengawas = getPengawas_();
  var nama = {}, byKode = {};
  pengawas.forEach(function (p) { nama[p.kode] = p.nama; byKode[p.kode] = p; });

  var excTidak = {}, excHanya = {};
  (exceptions || []).forEach(function (x) {
    var k = Number(x.kode), h = String(x.hari || '').trim().toLowerCase();
    if (String(x.tipe || 'TIDAK BISA').trim().toUpperCase() === 'HANYA BISA') {
      if (!excHanya[k]) excHanya[k] = [];
      excHanya[k].push(h);
    } else {
      if (!excTidak[k]) excTidak[k] = [];
      excTidak[k].push(h);
    }
  });

  var sesi = matriks.map(function (s) {
    var kodes = {}, asli = {};
    for (var r in s.kodes) { kodes[r] = s.kodes[r]; asli[r] = s.kodes[r]; }
    return { baris: s.baris, hari: s.hari, namaHari: s.namaHari, tanggal: s.tanggal,
             jam: s.jam, mapel: s.mapel, cadBaris: s.cadBaris,
             kodes: kodes, asli: asli, cadanganAsli: s.cadangan.slice() };
  });
  var cadText = {};
  sesi.forEach(function (s) {
    if (!(s.cadBaris in cadText)) cadText[s.cadBaris] = s.cadanganAsli.slice();
  });
  var alasanCad = {};
  function catatCad(cb, teks) { (alasanCad[cb] = alasanCad[cb] || []).push(teks); }

  var vacated = [];
  sesi.forEach(function (s) {
    var perKode = {};
    for (var r in s.kodes) {
      var kd = s.kodes[r];
      if (!perKode[kd]) perKode[kd] = [];
      perKode[kd].push(Number(r));
    }
    for (var kd2 in perKode) {
      var kodeN = Number(kd2);
      var ruangs = perKode[kd2].sort(function (a, b) { return a - b; });
      var larang = dilarangHari_(excTidak, excHanya, kodeN, s.namaHari);
      if (!larang && ruangs.length < 2) continue;
      var keep = larang ? 0 : ruangs[0];
      for (var i = 0; i < ruangs.length; i++) {
        if (ruangs[i] === keep) continue;
        delete s.kodes[ruangs[i]];
        vacated.push({ s: s, ruang: ruangs[i],
                       alasan: larang ? ('pengecualian hari ' + s.namaHari)
                                      : ('bentrok dua ruang (Ruang ' + ruangs[0] + ' tetap kode ' + kodeN + ')') });
      }
    }
  });

  Object.keys(cadText).forEach(function (cb) {
    var cbN = Number(cb);
    var daySesi = sesi.filter(function (s) { return s.cadBaris === cbN; });
    if (!daySesi.length) return;
    var hariN = daySesi[0].namaHari;
    var out = [];
    (cadText[cbN] || []).forEach(function (ck) {
      var alasan = '';
      if (dilarangHari_(excTidak, excHanya, ck, hariN)) {
        alasan = 'kode ' + ck + ' (' + (nama[ck] || '?') + ') punya pengecualian hari ' + hariN;
      } else {
        for (var i = 0; i < daySesi.length && !alasan; i++) {
          for (var r in daySesi[i].kodes) {
            if (daySesi[i].kodes[r] === ck) {
              alasan = 'kode ' + ck + ' (' + (nama[ck] || '?') + ') mengawas ruang sesi ' + daySesi[i].jam;
              break;
            }
          }
        }
      }
      if (alasan) catatCad(cbN, alasan); else out.push(ck);
    });
    cadText[cbN] = out;
  });

  var hitR = {};
  sesi.forEach(function (s) {
    for (var r in s.kodes) hitR[s.kodes[r]] = (hitR[s.kodes[r]] || 0) + 1;
  });
  vacated.forEach(function (v) {
    var s = v.s, ruang = v.ruang, pilih = 0, dariCadangan = false;
    var pool = cadText[s.cadBaris] || [];
    for (var i = 0; i < pool.length; i++) {
      var ck = pool[i];
      if (dilarangHari_(excTidak, excHanya, ck, s.namaHari)) continue;
      var pegang = false;
      for (var r in s.kodes) { if (s.kodes[r] === ck) { pegang = true; break; } }
      if (!pegang) { pilih = ck; dariCadangan = true; break; }
    }
    if (!pilih) {
      var kandidat = pengawas.filter(function (p) {
        if (dilarangHari_(excTidak, excHanya, p.kode, s.namaHari)) return false;
        if ((cadText[s.cadBaris] || []).indexOf(p.kode) !== -1) return false;
        for (var r in s.kodes) { if (s.kodes[r] === p.kode) return false; }
        return true;
      }).sort(function (a, b) {
        var sa = (hitR[a.kode] || 0) - (byKode[a.kode] ? byKode[a.kode].jmlRuang : 0);
        var sb = (hitR[b.kode] || 0) - (byKode[b.kode] ? byKode[b.kode].jmlRuang : 0);
        if (sa !== sb) return sa - sb;
        return a.kode - b.kode;
      });
      if (kandidat.length) pilih = kandidat[0].kode;
    }
    if (pilih) {
      if (dariCadangan) {
        cadText[s.cadBaris] = (cadText[s.cadBaris] || []).filter(function (x) { return x !== pilih; });
        catatCad(s.cadBaris, 'kode ' + pilih + ' (' + (nama[pilih] || '?') +
                 ') naik mengawas Ruang ' + ruang + ' sesi ' + s.jam);
      }
      s.kodes[ruang] = pilih;
      hitR[pilih] = (hitR[pilih] || 0) + 1;
    }
  });

  Object.keys(cadText).forEach(function (cb) {
    var cbN = Number(cb);
    var daySesi = sesi.filter(function (s) { return s.cadBaris === cbN; });
    if (!daySesi.length) return;
    var hariN = daySesi[0].namaHari;
    var target = daySesi[0].cadanganAsli.length;
    while ((cadText[cbN] || []).length < target) {
      var holderHari = {};
      daySesi.forEach(function (s) { for (var r in s.kodes) holderHari[s.kodes[r]] = true; });
      var hitC = {};
      Object.keys(cadText).forEach(function (cb2) {
        (cadText[cb2] || []).forEach(function (ck) { hitC[ck] = (hitC[ck] || 0) + 1; });
      });
      var kandidat = pengawas.filter(function (p) {
        if (dilarangHari_(excTidak, excHanya, p.kode, hariN)) return false;
        if (holderHari[p.kode]) return false;
        if ((cadText[cbN] || []).indexOf(p.kode) !== -1) return false;
        return true;
      }).sort(function (a, b) {
        var ca = hitC[a.kode] || 0, cbx = hitC[b.kode] || 0;
        if (ca !== cbx) return ca - cbx;
        if ((hitR[a.kode] || 0) !== (hitR[b.kode] || 0)) return (hitR[a.kode] || 0) - (hitR[b.kode] || 0);
        return a.kode - b.kode;
      });
      if (!kandidat.length) break;
      var p = kandidat[0];
      (cadText[cbN] = cadText[cbN] || []).push(p.kode);
      catatCad(cbN, 'kode ' + p.kode + ' (' + p.nama + ') ditambahkan sebagai cadangan pengganti');
    }
  });

  var diffSesi = [], diffCad = [], perubahan = [], nManual = 0;
  sesi.forEach(function (s) {
    var daftar = {};
    for (var r1 in s.asli) daftar[r1] = true;
    for (var r2 in s.kodes) daftar[r2] = true;
    Object.keys(daftar).map(Number).sort(function (a, b) { return a - b; }).forEach(function (r) {
      var lama = s.asli[r] || 0, baru = s.kodes[r] || 0;
      if (lama === baru) return;
      diffSesi.push({ baris: s.baris, col: 4 + r, kode: baru });
      var vac = null;
      for (var vi = 0; vi < vacated.length; vi++) {
        if (vacated[vi].s === s && vacated[vi].ruang === r) { vac = vacated[vi]; break; }
      }
      if (baru) {
        perubahan.push({
          jenis: 'RUANG DIGANTI PENGAWAS', sesi: sesiTeks_(s), ruang: r,
          kodeLama: lama, kodeBaru: baru,
          detail: 'Ruang ' + r + ': kode ' + lama + ' (' + (nama[lama] || '?') + ') → kode ' +
                  baru + ' (' + (nama[baru] || '?') + '). Alasan: ' +
                  (vac ? vac.alasan : 'penataan ulang') + '.'
        });
      } else {
        nManual++;
        perubahan.push({
          jenis: 'PERLU DIISI MANUAL', sesi: sesiTeks_(s), ruang: r,
          kodeLama: lama, kodeBaru: 0,
          detail: 'Ruang ' + r + ' dikosongkan (semula kode ' + lama + ' — ' +
                  (vac ? vac.alasan : 'penataan ulang') +
                  '); tidak ada pengawas yang tersedia. Silakan isi manual.'
        });
      }
    });
  });

  Object.keys(cadText).forEach(function (cb) {
    var cbN = Number(cb);
    var daySesi = sesi.filter(function (s) { return s.cadBaris === cbN; });
    if (!daySesi.length) return;
    var lama = daySesi[0].cadanganAsli.join(', ');
    var baru = (cadText[cbN] || []).join(', ');
    if (lama === baru) return;
    diffCad.push({ baris: cbN, teks: baru });
    perubahan.push({
      jenis: 'DAFTAR CADANGAN BERUBAH',
      sesi: daySesi[0].namaHari + ' (berlaku sehari penuh)',
      ruang: 0, kodeLama: 0, kodeBaru: 0,
      detail: 'CADANGAN hari ' + daySesi[0].namaHari + ': "' + (lama || '(kosong)') + '" → "' +
              (baru || '(kosong)') + '". ' + (alasanCad[cbN] || []).join('; ') + '.'
    });
  });

  var hitC2 = {};
  Object.keys(cadText).forEach(function (cb) {
    (cadText[cb] || []).forEach(function (ck) { hitC2[ck] = (hitC2[ck] || 0) + 1; });
  });

  var matriksSim = sesi.map(function (s) {
    return { namaHari: s.namaHari, tanggal: s.tanggal, jam: s.jam, mapel: s.mapel,
             kodes: s.kodes, cadangan: (cadText[s.cadBaris] || []).slice(),
             cadanganText: (cadText[s.cadBaris] || []).join(', ') };
  });
  var konflikSisa = cekGanda_(matriksSim);

  var beban = pengawas.map(function (p) {
    return { kode: p.kode, nama: p.nama,
             targetR: p.jmlRuang, baruR: hitR[p.kode] || 0,
             targetC: p.jmlCadangan, baruC: hitC2[p.kode] || 0 };
  });

  return { ok: true, perubahan: perubahan, diffSesi: diffSesi, diffCad: diffCad,
           beban: beban, konflikSisa: konflikSisa, nManual: nManual,
           exceptions: exceptions || [] };
}

function terapkanDiff_(r) {
  var sh = getSS_().getSheetByName(KONFIG.SHEET_CETAK);
  if (!sh) throw new Error('Sheet "' + KONFIG.SHEET_CETAK + '" tidak ditemukan.');
  var namaBak = backupJadwal_();
  r.diffSesi.forEach(function (d) {
    if (d.kode) sh.getRange(d.baris, d.col).setValue(d.kode);
    else sh.getRange(d.baris, d.col).clearContent();
  });
  r.diffCad.forEach(function (d) { tulisCadanganCell_(sh, d.baris, d.teks); });
  SpreadsheetApp.flush();
  return { perubahan: r.diffSesi.length + r.diffCad.length, backup: namaBak };
}

/* ====================================================================
 *  MESIN PDF
 * ==================================================================== */
function folderPdf_() {
  var it = DriveApp.getFoldersByName(KONFIG.FOLDER_PDF);
  return it.hasNext() ? it.next() : DriveApp.createFolder(KONFIG.FOLDER_PDF);
}

function sanitize_(s) {
  return String(s).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+$/g, '');
}

function richTextCadangan_(teks, kode) {
  var rt = SpreadsheetApp.newRichTextValue().setText(String(teks));
  var style = SpreadsheetApp.newTextStyle().setBold(true)
                .setForegroundColor(KONFIG.HIJAU_TEKS_TUA).build();
  var pos = 0;
  String(teks).split(',').forEach(function (part) {
    var v = part.trim();
    if (v !== '' && Number(v) === kode) {
      var lead = part.length - part.replace(/^\s+/, '').length;
      rt.setTextStyle(pos + lead, pos + lead + v.length, style);
    }
    pos += part.length + 1;
  });
  return rt.build();
}

function parseMatriksDariSheet_(sh) {
  var vals = sh.getDataRange().getValues();
  var rxWaktu = /^\d{1,2}[.:]\d{2}\s*[-\u2013]\s*\d{1,2}[.:]\d{2}$/;
  var out = [], lastHari = '', lastCadText = '', lastCadBaris = 0;
  for (var r = 0; r < vals.length; r++) {
    var waktu = String(vals[r][2] || '').trim();
    if (!rxWaktu.test(waktu)) continue;
    var hariRaw = String(vals[r][1] || '').trim();
    if (hariRaw) lastHari = hariRaw;
    var cadText = String(vals[r][31] || '').trim();
    if (cadText) { lastCadText = cadText; lastCadBaris = r + 1; }
    var kodes = {};
    for (var c = 4; c < 31; c++) {
      var v = vals[r][c];
      if (v !== '' && v !== null && !isNaN(Number(v))) kodes[c - 3] = Number(v);
    }
    out.push({ baris: r + 1, hari: lastHari, jam: waktu, kodes: kodes,
               cadBaris: lastCadBaris,
               cadanganText: lastCadText,
               cadangan: lastCadText.split(',').map(function (x) { return parseInt(x.trim(), 10); })
                                     .filter(function (x) { return !isNaN(x); }) });
  }
  return out;
}

function legendaPengawas_(vals, k) {
  var chipCols = [1, 5, 14, 22, 30];
  var out = [];
  for (var r = 22; r < Math.min(vals.length, 40); r++) {
    for (var ci = 0; ci < chipCols.length; ci++) {
      var col = chipCols[ci];
      if (Number(vals[r][col - 1]) !== k) continue;
      out.push({
        baris: r + 1,
        chip: col,
        akhir: (ci + 1 < chipCols.length) ? chipCols[ci + 1] - 1 : 32
      });
    }
  }
  return out;
}

function pdfPengawasInternal_(p) {
  var k = p.kode;
  var folder = folderPdf_();
  var copy = DriveApp.getFileById(getSS_().getId()).makeCopy('TEMP_HL_' + Date.now(), folder);
  try {
    var tss = SpreadsheetApp.openById(copy.getId());
    var sh = tss.getSheetByName(KONFIG.SHEET_CETAK);
    var matriks = parseMatriksDariSheet_(sh);
    if (!matriks.length) {
      throw new Error('Sheet "JADWAL" tidak punya baris sesi yang terbaca.');
    }
    var lime = KONFIG.HIJAU_STABILO;
    var ranges = [];

    var adaDutyHari = {};
    matriks.forEach(function (s) {
      var duty = false;
      for (var ruang in s.kodes) {
        if (s.kodes[ruang] === k) {
          ranges.push('R' + s.baris + 'C' + (4 + Number(ruang)));
          duty = true;
        }
      }
      if (s.cadangan.indexOf(k) !== -1) duty = true;
      if (duty) {
        ranges.push('R' + s.baris + 'C3', 'R' + s.baris + 'C4');
        if (!adaDutyHari[s.hari]) {
          adaDutyHari[s.hari] = true;
          ranges.push('R' + s.baris + 'C1', 'R' + s.baris + 'C2');
        }
        if (s.cadangan.indexOf(k) !== -1) {
          sh.getRange(s.baris, 32).setRichTextValue(richTextCadangan_(s.cadanganText, k));
        }
      }
    });

    var leg = legendaPengawas_(sh.getDataRange().getValues(), k);
    leg.forEach(function (b) {
      ranges.push('R' + b.baris + 'C' + b.chip);
      if (b.akhir > b.chip) {
        sh.getRange(b.baris, b.chip + 1, 1, b.akhir - b.chip)
          .merge().setBackground(lime);
      }
    });

    if (!ranges.length) {
      throw new Error('Kode ' + k + ' (' + p.nama + ') tidak ditemukan di sheet "JADWAL".');
    }

    var ulangStabillo = function () {
      sh.getRangeList(ranges).setBackground(lime);
      leg.forEach(function (b) {
        if (b.akhir > b.chip) {
          sh.getRange(b.baris, b.chip + 1, 1, b.akhir - b.chip).setBackground(lime);
        }
      });
    };
    ulangStabillo();
    SpreadsheetApp.flush();

    var cek1 = sh.getRangeList([ranges[0]]).getRanges()[0].getBackground();
    var cek2 = (leg.length && leg[0].akhir > leg[0].chip)
      ? sh.getRange(leg[0].baris, leg[0].chip + 1).getBackground() : cek1;
    if (String(cek1).toLowerCase() !== lime.toLowerCase() ||
        String(cek2).toLowerCase() !== lime.toLowerCase()) {
      ulangStabillo();
      SpreadsheetApp.flush();
      Utilities.sleep(500);
    }
    Utilities.sleep(300);

    var nama = 'Jadwal_ASAS_2026_Kode_' + ('0' + k).slice(-2) + '_' + sanitize_(p.nama) + '.pdf';
    var blob = exportPdf_(copy.getId(), sh.getSheetId(), nama, false);
    return blob.setName(nama);
  } finally {
    try { DriveApp.getFileById(copy.getId()).setTrashed(true); } catch (e2) { }
  }
}

function buatSemuaPdfInternal_() {
  var folder = folderPdf_();
  var blobs = [];
  getPengawas_().forEach(function (p) {
    blobs.push(pdfPengawasInternal_(p));
  });
  var zip = Utilities.zip(blobs, 'PDF_Jadwal_Pengawas_ASAS_2026.zip');
  var zipFile = folder.createFile(zip);
  return {
    jumlah: blobs.length,
    zipUrl: zipFile.getUrl(),
    folderUrl: folder.getUrl(),
    file: blobs.map(function (b) { return b.getName(); })
  };
}

function exportPdf_(ssId, gid, nama, portrait) {
  var url = 'https://docs.google.com/spreadsheets/d/' + ssId + '/export?format=pdf' +
    '&gid=' + gid + '&size=A4&portrait=' + portrait + '&fitw=true' +
    '&gridlines=false&printtitle=false&sheetnames=false&pagenum=UNDEFINED' +
    '&top_margin=0.35&bottom_margin=0.35&left_margin=0.35&right_margin=0.35' +
    '&horizontal_alignment=CENTER';
  var res = UrlFetchApp.fetch(url, {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) {
    throw new Error('Gagal ekspor PDF (HTTP ' + res.getResponseCode() + ').');
  }
  return res.getBlob().setName(nama).setContentType('application/pdf');
}

/* ====================================================================
 *  REKAP HADIR SISWA — daftar kehadiran siswa per kelas (7A-9I)
 *  Sheet: REKAP HADIR SISWA
 *  Kolom: KELAS | NO PESERTA | NAMA SISWA | S1..S11 | TOTAL HADIR | TOTAL TIDAK HADIR | KET
 *  Status per sesi: H (Hadir), T (Tidak Hadir), S (Sakit), I (Izin), A (Alpha)
 *  Auto-update saat absensi disimpan dari pengawasan.html.
 * ==================================================================== */

/** Ambil daftar sesi unik dari matriks (11 sesi ujian). */
function getSesiList_() {
  var matriks = getMatriksCetak_();
  var sesi = [], seen = {};
  matriks.forEach(function (s) {
    var key = s.namaHari + '|' + s.tanggal + '|' + s.jam + '|' + s.mapel;
    if (seen[key]) return;
    seen[key] = true;
    sesi.push({
      idx: sesi.length + 1,
      hari: s.namaHari,
      tanggal: s.tanggal,
      jam: s.jam,
      mapel: s.mapel,
      label: 'S' + (sesi.length + 1) + ' ' + s.mapel,
      fullLabel: s.namaHari + ', ' + s.tanggal + ' • ' + s.jam + ' • ' + s.mapel
    });
  });
  return sesi;
}

/** Buat/ambil sheet REKAP HADIR SISWA. */
function sheetRekapHadir_() {
  var ss = getSS_();
  var sh = ss.getSheetByName(SHEET_REKAP_HADIR);
  if (!sh) {
    sh = ss.insertSheet(SHEET_REKAP_HADIR);
    rebuildRekapHeader_(sh);
  }
  return sh;
}

/** Bangun ulang header + auto-populate 27 kelas × 32 siswa. */
function rebuildRekapHeader_(sh) {
  var sesi = getSesiList_();
  var header = ['KELAS', 'NO PESERTA', 'NAMA SISWA'];
  sesi.forEach(function (s) { header.push(s.label); });
  header.push('TOTAL HADIR', 'TOTAL TIDAK HADIR', 'KETERANGAN');

  sh.clear();
  sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
  sh.setFrozenRows(1);
  sh.setFrozenColumns(3);
  sh.setColumnWidth(1, 70);
  sh.setColumnWidth(2, 80);
  sh.setColumnWidth(3, 240);
  for (var i = 4; i <= 3 + sesi.length; i++) sh.setColumnWidth(i, 95);
  sh.setColumnWidth(3 + sesi.length + 1, 90);
  sh.setColumnWidth(3 + sesi.length + 2, 110);
  sh.setColumnWidth(3 + sesi.length + 3, 200);

  // Auto-populate 27 kelas × 32 siswa (no peserta 1-32, nama kosong)
  var rows = [];
  KELAS_LIST.forEach(function (kelas) {
    for (var no = 1; no <= 32; no++) {
      var row = [kelas, no, ''];
      for (var s = 0; s < sesi.length; s++) row.push('');
      row.push(0, 0, '');
      rows.push(row);
    }
  });
  sh.getRange(2, 1, rows.length, header.length).setValues(rows);
}

/** Inisialisasi sheet REKAP (dipanggil dari menu initSheetsBaru). */
function initRekapHadir_() {
  rebuildRekapHeader_(sheetRekapHadir_());
  return true;
}

/** Baca semua data rekap hadir. */
function getRekapHadir_() {
  var sh = sheetRekapHadir_();
  var sesi = getSesiList_();
  var vals = sh.getDataRange().getValues();
  var out = [];
  for (var r = 1; r < vals.length; r++) {
    var kelas = String(vals[r][0] || '').trim();
    if (!kelas) continue;
    var no = Number(vals[r][1]) || 0;
    var nama = String(vals[r][2] || '').trim();
    var status = {};
    var hadir = 0, tidak = 0;
    for (var i = 0; i < sesi.length; i++) {
      var v = String(vals[r][3 + i] || '').trim().toUpperCase();
      status['S' + (i + 1)] = v;
      if (v === 'H') hadir++;
      else if (v === 'T' || v === 'S' || v === 'I' || v === 'A') tidak++;
    }
    out.push({
      kelas: kelas, no: no, nama: nama,
      status: status, hadir: hadir, tidakHadir: tidak,
      keterangan: String(vals[r][3 + sesi.length + 2] || '')
    });
  }
  return { sesi: sesi, siswa: out };
}

/** Update rekap hadir saat absensi disimpan.
 *  Cocokkan siswa tidak hadir berdasarkan KELAS + NO PESERTA. */
function updateRekapHadir_(absensiData) {
  try {
    var sh = sheetRekapHadir_();
    var sesi = getSesiList_();
    var sesiIdx = -1;
    for (var i = 0; i < sesi.length; i++) {
      if (String(sesi[i].hari) === String(absensiData.hari) &&
          String(sesi[i].tanggal) === String(absensiData.tanggal) &&
          String(sesi[i].jam) === String(absensiData.jam) &&
          String(sesi[i].mapel) === String(absensiData.mapel)) {
        sesiIdx = i; break;
      }
    }
    if (sesiIdx === -1) return false;
    var col = 4 + sesiIdx;
    var lastRow = sh.getLastRow();
    if (lastRow < 2) return false;
    var vals = sh.getRange(2, 1, lastRow - 1, 3).getValues();

    // Untuk setiap siswa tidak hadir, cari baris KELAS + NO yang cocok
    (absensiData.tidakHadir || []).forEach(function (t) {
      var kelas = String(t.kelas || '').trim().toUpperCase();
      var no = Number(t.no) || 0;
      if (!kelas || !no) return;
      for (var r = 0; r < vals.length; r++) {
        if (String(vals[r][0] || '').trim().toUpperCase() === kelas &&
            Number(vals[r][1]) === no) {
          var alasan = String(t.alasan || '').toLowerCase();
          var kode = 'T';
          if (alasan.indexOf('sakit') !== -1) kode = 'S';
          else if (alasan.indexOf('izin') !== -1 || alasan.indexOf('ijin') !== -1) kode = 'I';
          else if (alasan.indexOf('alpha') !== -1) kode = 'A';
          sh.getRange(r + 2, col).setValue(kode);
          break;
        }
      }
    });

    recalcRekapTotal_(sh, sesi);
    return true;
  } catch (e) {
    Logger.log('updateRekapHadir_ error: ' + e);
    return false;
  }
}

/** Hitung ulang total hadir/tidak hadir per baris. */
function recalcRekapTotal_(sh, sesi) {
  var lastRow = sh.getLastRow();
  if (lastRow < 2) return;
  var totalCols = 3 + sesi.length + 3;
  var vals = sh.getRange(2, 1, lastRow - 1, totalCols).getValues();
  var cHadir = 4 + sesi.length;
  var cTidak = 5 + sesi.length;
  for (var r = 0; r < vals.length; r++) {
    var hadir = 0, tidak = 0;
    for (var i = 0; i < sesi.length; i++) {
      var v = String(vals[r][3 + i] || '').trim().toUpperCase();
      if (v === 'H') hadir++;
      else if (v === 'T' || v === 'S' || v === 'I' || v === 'A') tidak++;
    }
    sh.getRange(r + 2, cHadir).setValue(hadir);
    sh.getRange(r + 2, cTidak).setValue(tidak);
  }
}

/** Data grafik kehadiran per hari (untuk chart di pengawasan.html). */
function getGrafikHadirPerHari_() {
  var sesi = getSesiList_();
  var rekap = getRekapHadir_();
  var siswa = rekap.siswa;
  var perHari = {};
  var hariUrut = [];
  sesi.forEach(function (s) {
    var hari = s.hari + ', ' + s.tanggal;
    if (!perHari[hari]) {
      perHari[hari] = { hari: hari, hariSingkat: s.hari, tanggal: s.tanggal, sesiList: [], hadir: 0, tidak: 0, total: 0 };
      hariUrut.push(hari);
    }
    perHari[hari].sesiList.push({ idx: s.idx, label: s.label, mapel: s.mapel, jam: s.jam });
  });
  // Hitung hadir/tidak per hari (akumulasi semua sesi hari itu)
  hariUrut.forEach(function (h) {
    var hd = perHari[h];
    hd.sesiList.forEach(function (ss) {
      var sIdx = ss.idx;
      siswa.forEach(function (sw) {
        var st = sw.status['S' + sIdx];
        if (st === 'H') { hd.hadir++; hd.total++; }
        else if (st === 'T' || st === 'S' || st === 'I' || st === 'A') { hd.tidak++; hd.total++; }
      });
    });
  });
  return hariUrut.map(function (h) { return perHari[h]; });
}

/* ---------- API REKAP HADIR (publik untuk pengawasan.html) ---------- */

/** Return rekap lengkap + data grafik. Bisa diakses PIN guru atau pengawas. */
function webGetRekapPublic(pin) {
  if (!cekPin_(pin) && !cekPinPengawasAdmin_(pin)) {
    return { ok: false, msg: 'PIN salah. Lihat sheet CONFIG sel B3 (guru) atau B4 (pengawas/admin).' };
  }
  return {
    ok: true,
    rekap: getRekapHadir_(),
    grafik: getGrafikHadirPerHari_(),
    kelasList: KELAS_LIST,
    serverTime: formatWIB_(sekarangWIB_())
  };
}

/** Export sheet REKAP HADIR as Excel (.xlsx) untuk download. */
function webDownloadRekapHadir(pin) {
  if (!cekPin_(pin) && !cekPinPengawasAdmin_(pin)) {
    return { ok: false, msg: 'PIN salah.' };
  }
  var ss = getSS_();
  var sh = sheetRekapHadir_();
  var url = 'https://docs.google.com/spreadsheets/d/' + ss.getId() +
            '/export?format=xlsx&gid=' + sh.getSheetId();
  var res = UrlFetchApp.fetch(url, {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) {
    throw new Error('Gagal ekspor Excel (HTTP ' + res.getResponseCode() + ').');
  }
  var blob = res.getBlob()
    .setName('Rekap_Hadir_Siswa_ASAS_2026.xlsx')
    .setContentType('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  var file = folderPdf_().createFile(blob);
  return { ok: true, url: file.getUrl(), nama: blob.getName(), downloadUrl: res.getBlob().getContentType() };
}

/* ====================================================================
 *  WEB APP — doGet ROUTER
 *  ?page=admin       → serve admin.html
 *  ?page=pengawasan  → serve pengawasan.html
 *  (tanpa page)      → serve index.html
 *  ?action=...&pin=  → API JSONP
 * ==================================================================== */
function doGet(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  var page = String(p.page || '');
  var action = String(p.action || '');

  if (!action) {
    var file = page === 'admin' ? 'admin'
             : page === 'pengawasan' ? 'pengawasan'
             : 'index';
    var out = HtmlService.createHtmlOutputFromFile(file);
    out.setTitle(page === 'admin' ? 'Admin — Jadwal Pengawas ASAS'
               : page === 'pengawasan' ? 'Pengawasan Ruang — ASAS'
               : 'Jadwal Pengawas ASAS — SMP Negeri 1 Moga');
    out.addMetaTag('viewport', 'width=device-width, initial-scale=1');
    return out;
  }

  var hasil;
  try {
    switch (action) {
      case 'cekPin':         hasil = webCekPin(p.pin); break;
      case 'cekPinPengawas': hasil = webCekPinPengawas(p.pin); break;
      case 'cekPinAdmin':    hasil = webCekPinAdmin(p.pin); break;
      case 'getData':        hasil = webGetData(p.pin); break;
      case 'cekGanda':       hasil = webCekGanda(p.pin); break;
      case 'buatPdf':        hasil = webBuatPdf(p.pin, p.kode); break;
      case 'buatSemua':      hasil = webBuatSemuaPdf(p.pin); break;
      case 'pdfMatriks':     hasil = webPdfMatriks(p.pin); break;
      case 'autoFixPreview': hasil = webAutoFixPreview(p.pin); break;
      case 'autoFixApply':   hasil = webAutoFixApply(p.pin); break;
      case 'excGet':         hasil = webExcGet(p.pin); break;
      case 'excAdd':         hasil = webExcAdd(p.pin, p.kode, p.hari, p.tipe); break;
      case 'excDel':         hasil = webExcDel(p.pin, p.kode, p.hari, p.tipe); break;
      case 'rencanaBaru':    hasil = webRencanaBaru(p.pin); break;
      case 'baruApply':      hasil = webBaruApply(p.pin); break;
      /* === API PENGAWASAN === */
      case 'getDataPengawasan': hasil = webGetDataPengawasan(p.pin, p.kode); break;
      case 'simpanAbsensi':     hasil = webSimpanAbsensi(p.pin, p.data); break;
      case 'getAbsensiList':    hasil = webGetAbsensiList(p.pin); break;
      case 'getAbsensiDetail':  hasil = webGetAbsensiDetail(p.pin, p.kode, p.hari, p.tanggal); break;
      case 'tukarRuang':        hasil = webTukarRuang(p.pin, p.data); break;
      /* === API REKAP HADIR (publik) === */
      case 'getRekapPublic':    hasil = webGetRekapPublic(p.pin); break;
      case 'downloadRekap':     hasil = webDownloadRekapHadir(p.pin); break;
      /* === API ADMIN === */
      case 'adminGetData':      hasil = webAdminGetData(p.pin); break;
      case 'adminSetKelas':     hasil = webAdminSetKelas(p.pin, p.ruang, p.jumlahA, p.jumlahB, p.ket); break;
      case 'adminGetAbsensi':   hasil = webAdminGetAbsensi(p.pin); break;
      case 'adminGetTukar':     hasil = webAdminGetTukar(p.pin); break;
      case 'adminHapusAbsensi': hasil = webAdminHapusAbsensi(p.pin, p.idSesi); break;
      case 'about':             hasil = webAbout(); break;
      default:                  hasil = { ok: false, msg: 'Aksi tidak dikenal: ' + action };
    }
  } catch (err) {
    hasil = { ok: false, msg: String(err && err.message ? err.message : err) };
  }

  var json = JSON.stringify(hasil);
  var cb = String(p.callback || '').replace(/[^A-Za-z0-9_.]/g, '');
  if (cb) {
    return ContentService.createTextOutput(cb + '(' + json + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}

/* ---------- API INDEX (guru) ---------- */
// getData menerima PIN guru (B3) ATAU PIN pengawas/admin (B4) — dipakai index.html
// dan pengawasan.html (untuk dropdown daftar pengawas).
function webGetData(pin) {
  if (!cekPin_(pin) && !cekPinPengawasAdmin_(pin)) {
    return { ok: false, msg: 'PIN salah. Lihat sheet CONFIG sel B3 (guru) atau B4 (pengawas/admin).' };
  }
  var matriks = getMatriksCetak_();
  var tugas = {};
  getJadwalLong_().forEach(function (j) {
    if (!tugas[j.kode]) tugas[j.kode] = [];
    tugas[j.kode].push(j);
  });
  return {
    ok: true,
    url: ScriptApp.getService().getUrl() || '',
    sekolah: getSekolah_(),
    pengawas: getPengawas_(),
    matriks: matriks,
    tugas: tugas,
    konflik: cekGanda_(matriks),
    serverTime: formatWIB_(sekarangWIB_())
  };
}

function webCekGanda(pin) {
  var g = pinGuard_(pin);
  if (g) return g;
  return { ok: true, konflik: cekGanda_(getMatriksCetak_()) };
}

function webBuatPdf(pin, kode) {
  var g = pinGuard_(pin);
  if (g) return g;
  var p = getPengawas_().filter(function (x) { return x.kode === Number(kode); })[0];
  if (!p) return { ok: false, msg: 'Kode pengawas ' + kode + ' tidak ditemukan.' };
  var blob = pdfPengawasInternal_(p);
  var file = folderPdf_().createFile(blob);
  return { ok: true, nama: blob.getName(), url: file.getUrl() };
}

function webBuatSemuaPdf(pin) {
  var g = pinGuard_(pin);
  if (g) return g;
  var r = buatSemuaPdfInternal_();
  return { ok: true, jumlah: r.jumlah, zipUrl: r.zipUrl, folderUrl: r.folderUrl };
}

function webPdfMatriks(pin) {
  var g = pinGuard_(pin);
  if (g) return g;
  var ss = getSS_();
  var sh = ss.getSheetByName(SHEET_MATRIKS);
  var blob = exportPdf_(ss.getId(), sh.getSheetId(), 'Matriks_Berwarna_ASAS_2026', false);
  var file = folderPdf_().createFile(blob);
  return { ok: true, url: file.getUrl(), nama: blob.getName() };
}

function webAutoFixPreview(pin) {
  var g = pinGuard_(pin);
  if (g) return g;
  var matriks = getMatriksCetak_();
  var konflikSekarang = cekGanda_(matriks);
  var r = rencanaPerbaikan_(matriks);
  return {
    ok: true,
    konflikSekarang: konflikSekarang,
    rencana: r.rencana,
    konflikSisa: r.konflikSisa
  };
}

function webAutoFixApply(pin) {
  var g = pinGuard_(pin);
  if (g) return g;
  var r = rencanaPerbaikan_(getMatriksCetak_());
  var hasil = terapkanRencana_(r);
  return {
    ok: true,
    perubahan: hasil.perubahan,
    backup: hasil.backup,
    data: webGetData(pin)
  };
}

function webExcGet(pin) {
  var g = pinGuard_(pin);
  if (g) return g;
  return { ok: true, exceptions: getExceptions_() };
}

function webExcAdd(pin, kode, hari, tipe) {
  var g = pinGuard_(pin);
  if (g) return g;
  var r = tambahException_(kode, hari, tipe);
  return { ok: true, dup: !!r.dup, exceptions: getExceptions_() };
}

function webExcDel(pin, kode, hari, tipe) {
  var g = pinGuard_(pin);
  if (g) return g;
  hapusException_(kode, hari, tipe);
  return { ok: true, exceptions: getExceptions_() };
}

function webRencanaBaru(pin) {
  var g = pinGuard_(pin);
  if (g) return g;
  return rencanaBaru_(getMatriksCetak_(), getExceptions_());
}

function webBaruApply(pin) {
  var g = pinGuard_(pin);
  if (g) return g;
  var r = rencanaBaru_(getMatriksCetak_(), getExceptions_());
  var hasil = terapkanDiff_(r);
  return { ok: true, perubahan: hasil.perubahan, backup: hasil.backup, data: webGetData(pin) };
}

/* ---------- API PENGAWASAN ---------- */

/** Data lengkap untuk halaman pengawasan: jadwal pengawas + data kelas + ringkasan absensi. */
function webGetDataPengawasan(pin, kode) {
  var g = pinGuardPengawas_(pin);
  if (g) return g;
  var k = Number(kode);
  if (!k) return { ok: false, msg: 'Kode pengawas tidak valid.' };
  var p = getPengawas_().filter(function (x) { return x.kode === k; })[0];
  if (!p) return { ok: false, msg: 'Kode pengawas ' + k + ' tidak ditemukan.' };

  var jadwal = getJadwalLong_().filter(function (j) {
    return j.kode === k && String(j.status).toUpperCase() === 'PENGAWAS RUANG';
  });

  // data absensi yg sudah dikirim pengawas ini
  var semuaAbs = getAbsensiAll_().filter(function (a) { return a.kode === k; });
  // ringkasan semua pengawas yg sudah submit
  var ringkas = getAbsensiRingkas_();
  var dataKelas = getDataKelas_();
  // daftar pengawas lain (untuk dropdown tukar ruang)
  var pengawasLain = getPengawas_().filter(function (x) { return x.kode !== k; });

  return {
    ok: true,
    pengawas: p,
    jadwal: jadwal,
    absensiSaya: semuaAbs,
    ringkas: ringkas,
    dataKelas: dataKelas,
    pengawasLain: pengawasLain,
    serverTime: formatWIB_(sekarangWIB_())
  };
}

/** Simpan absensi: data = JSON string berisi {
 *   kode, hari, tanggal, jam, mapel, ruang,
 *   jumlahA, jumlahB, hadirA, hadirB,
 *   tidakHadirA, tidakHadirB, tidakHadir: [{no,nama,alasan,kelas}],
 *   keterangan
 * } */
function webSimpanAbsensi(pin, data) {
  var g = pinGuardPengawas_(pin);
  if (g) return g;
  var d = typeof data === 'string' ? JSON.parse(data) : data;
  if (!d || !d.kode) return { ok: false, msg: 'Data absensi tidak lengkap (kode pengawas wajib).' };
  simpanAbsensi_(d);
  return {
    ok: true,
    msg: 'Absensi tersimpan pada ' + formatWIB_(sekarangWIB_()),
    ringkas: getAbsensiRingkas_(),
    absensiSaya: getAbsensiAll_().filter(function (a) { return a.kode === Number(d.kode); })
  };
}

/** Daftar pengawas yang sudah kirim absensi (untuk tampilan publik di pengawasan page). */
function webGetAbsensiList(pin) {
  var g = pinGuardPengawas_(pin);
  if (g) return g;
  return {
    ok: true,
    ringkas: getAbsensiRingkas_(),
    serverTime: formatWIB_(sekarangWIB_())
  };
}

/** Detail absensi satu pengawas pada satu hari/tanggal. */
function webGetAbsensiDetail(pin, kode, hari, tanggal) {
  var g = pinGuardPengawas_(pin);
  if (g) return g;
  var all = getAbsensiAll_().filter(function (a) {
    return a.kode === Number(kode) &&
           String(a.hari).toLowerCase() === String(hari).toLowerCase() &&
           String(a.tanggal).toLowerCase() === String(tanggal).toLowerCase();
  });
  return { ok: true, detail: all };
}

/** Catat pertukaran ruang: data = JSON string {
 *   kodeAsal, namaAsal, ruangAsal, kodeTujuan, namaTujuan, ruangTujuan,
 *   hari, tanggal, jam, mapel, alasan
 * } */
function webTukarRuang(pin, data) {
  var g = pinGuardPengawas_(pin);
  if (g) return g;
  var d = typeof data === 'string' ? JSON.parse(data) : data;
  if (!d || !d.kodeAsal || !d.kodeTujuan) return { ok: false, msg: 'Data tukar ruang tidak lengkap.' };
  catatTukarRuang_(d);
  return {
    ok: true,
    msg: 'Pertukaran ruang tercatat pada ' + formatWIB_(sekarangWIB_()),
    tukar: getTukarRuangAll_()
  };
}

/* ---------- API ADMIN ---------- */

function webAdminGetData(pin) {
  var g = pinGuardAdmin_(pin);
  if (g) return g;
  var matriks = getMatriksCetak_();
  return {
    ok: true,
    sekolah: getSekolah_(),
    pengawas: getPengawas_(),
    matriks: matriks,
    konflik: cekGanda_(matriks),
    dataKelas: getDataKelas_(),
    absensi: getAbsensiAll_(),
    tukar: getTukarRuangAll_(),
    exceptions: getExceptions_(),
    serverTime: formatWIB_(sekarangWIB_())
  };
}

function webAdminSetKelas(pin, ruang, jumlahA, jumlahB, ket) {
  var g = pinGuardAdmin_(pin);
  if (g) return g;
  setDataKelas_(ruang, jumlahA, jumlahB, ket);
  return { ok: true, dataKelas: getDataKelas_(), msg: 'Data kelas ruang ' + ruang + ' diperbarui.' };
}

function webAdminGetAbsensi(pin) {
  var g = pinGuardAdmin_(pin);
  if (g) return g;
  return { ok: true, absensi: getAbsensiAll_(), serverTime: formatWIB_(sekarangWIB_()) };
}

function webAdminGetTukar(pin) {
  var g = pinGuardAdmin_(pin);
  if (g) return g;
  return { ok: true, tukar: getTukarRuangAll_(), serverTime: formatWIB_(sekarangWIB_()) };
}

function webAdminHapusAbsensi(pin, idSesi) {
  var g = pinGuardAdmin_(pin);
  if (g) return g;
  var sh = getSS_().getSheetByName(SHEET_ABSENSI);
  if (!sh) return { ok: false, msg: 'Sheet ABSENSI belum ada.' };
  var vals = sh.getDataRange().getValues();
  var hapus = 0;
  for (var r = vals.length - 1; r >= 1; r--) {
    if (String(vals[r][16] || '') === String(idSesi)) {
      sh.deleteRow(r + 1);
      hapus++;
    }
  }
  return { ok: true, hapus: hapus, absensi: getAbsensiAll_() };
}

function webAbout() {
  return {
    ok: true,
    app: 'Sistem Pengawas ASAS — SMP Negeri 1 Moga',
    dev: 'MB',
    build: '29 November 2026',
    link: 'lynk.id/mb_dprint',
    versi: '2.0 Multi-Fungsi'
  };
}

/* ====================================================================
 *  MENU SPREADSHEET (untuk pemilik file, tanpa PIN)
 * ==================================================================== */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('🎨 Jadwal Pengawas')
    .addItem('Cek Jadwal Ganda (bentrok)', 'cekGandaUi')
    .addItem('Perbaiki Bentrok Otomatis (perubahan minimal)', 'perbaikiBentrokUi')
    .addSeparator()
    .addItem('Buat SEMUA PDF pengawas (highlight hijau)', 'buatSemuaPdf')
    .addItem('Buat PDF SATU pengawas (input kode)', 'buatPdfSatuUi')
    .addItem('Buat PDF Matriks Berwarna', 'buatPdfMatriks')
    .addSeparator()
    .addItem('Inisialisasi Sheet Baru (DATA KELAS, ABSENSI, TUKAR RUANG, REKAP HADIR)', 'initSheetsBaru')
    .addItem('Rebuild REKAP HADIR SISWA (27 kelas × 32 siswa)', 'initRekapHadir_')
    .addItem('Tampilkan URL Web App', 'tampilkanUrlWebApp')
    .addToUi();
}

function initSheetsBaru() {
  sheetDataKelas_();
  sheetAbsensi_();
  sheetTukarRuang_();
  sheetException_();
  initRekapHadir_();
  SpreadsheetApp.getUi().alert('SELESAI. Sheet berikut sudah siap:\n' +
    '- DATA KELAS (27 ruang, default 28 siswa)\n' +
    '- ABSENSI\n' +
    '- TUKAR RUANG\n' +
    '- KECUALI HARI\n' +
    '- REKAP HADIR SISWA (27 kelas 7A-9I × 32 siswa, auto-populate)');
}

function cekGandaUi() {
  var konflik = cekGanda_(getMatriksCetak_());
  var berat = konflik.filter(function (x) { return x.jenis !== 'RUANG TANPA PENGAWAS'; });
  var pesan;
  if (!konflik.length) {
    pesan = 'AMAN — tidak ada jadwal pengawasan ganda.';
  } else {
    pesan = 'Ditemukan ' + konflik.length + ' temuan (' + berat.length +
            ' bentrok, ' + (konflik.length - berat.length) + ' ruang kosong):\n\n';
    konflik.forEach(function (x, i) {
      pesan += (i + 1) + '. [' + x.jenis + '] ' + x.sesi + '\n   ' +
               (x.kode ? 'Kode ' + x.kode + ' — ' + x.nama + ': ' : '') + x.detail + '\n';
    });
    pesan += '\nPerbaiki sheet JADWAL, lalu jalankan pemeriksaan ulang.';
  }
  SpreadsheetApp.getUi().alert(pesan);
}

function perbaikiBentrokUi() {
  var ui = SpreadsheetApp.getUi();
  var r = rencanaPerbaikan_(getMatriksCetak_());
  if (!r.rencana.length) {
    ui.alert('Tidak ada perbaikan yang diperlukan — jadwal sudah bersih.');
    return;
  }
  var pesan = 'RENCANA PERBAIKAN (' + r.rencana.length + ' perubahan):\n\n';
  r.rencana.forEach(function (x, i) {
    pesan += (i + 1) + '. [' + x.jenis + '] ' + x.detail + '\n';
  });
  pesan += '\nKonflik tersisa: ' + r.konflikSisa.length + ' temuan.\nTERAPKAN SEKARANG?';
  var res = ui.alert('Perbaiki Bentrok Otomatis', pesan, ui.ButtonSet.YES_NO);
  if (res !== ui.Button.YES) return;
  var hasil = terapkanRencana_(r);
  var sisa = cekGanda_(getMatriksCetak_());
  ui.alert('SELESAI.\n' + hasil.perubahan + ' perubahan diterapkan.\nBackup: "' + hasil.backup + '".\n' +
           'Konflik tersisa: ' + sisa.length + ' temuan.');
}

function buatSemuaPdf() {
  var r = buatSemuaPdfInternal_();
  try {
    SpreadsheetApp.getUi().alert('SELESAI!\n' + r.jumlah + ' PDF + ZIP tersimpan.\nURL ZIP:\n' + r.zipUrl);
  } catch (e) { }
}

function buatPdfSatuUi() {
  var ui = SpreadsheetApp.getUi();
  var res = ui.prompt('Buat PDF satu pengawas', 'Masukkan kode pengawas (1-33):', ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() !== ui.Button.OK) return;
  var kode = Number(res.getResponseText().trim());
  var p = getPengawas_().filter(function (x) { return x.kode === kode; })[0];
  if (!p) { ui.alert('Kode tidak ditemukan.'); return; }
  var blob = pdfPengawasInternal_(p);
  var file = folderPdf_().createFile(blob);
  ui.alert('PDF tersimpan:\n' + file.getUrl());
}

function buatPdfMatriks() {
  var ss = getSS_();
  var sh = ss.getSheetByName(SHEET_MATRIKS);
  var blob = exportPdf_(ss.getId(), sh.getSheetId(), 'Matriks_Berwarna_ASAS_2026', false);
  var file = folderPdf_().createFile(blob);
  try { SpreadsheetApp.getUi().alert('PDF matriks tersimpan:\n' + file.getUrl()); }
  catch (e) { }
}

function tampilkanUrlWebApp() {
  var url = ScriptApp.getService().getUrl();
  var pesan = url ? ('URL WEB APP:\n\n' + url +
    '\n\nHalaman (bila HTML di-host di Apps Script):\n' +
    '- index.html (guru): ' + url + '\n' +
    '- admin.html: ' + url + '?page=admin\n' +
    '- pengawasan.html: ' + url + '?page=pengawasan\n\n' +
    'Bila HTML di-host di GitHub Pages, pakai URL GitHub langsung:\n' +
    '- index: https://USERNAME.github.io/REPO/\n' +
    '- admin: https://USERNAME.github.io/REPO/admin.html\n' +
    '- pengawasan: https://USERNAME.github.io/REPO/pengawasan.html\n\n' +
    'PIN index/guru: sheet CONFIG sel B3 (default 1234)\n' +
    'PIN pengawas = PIN admin: sheet CONFIG sel B4 (default: admin)')
                  : 'Belum ada deployment Web App.';
  try { SpreadsheetApp.getUi().alert(pesan); } catch (e) { Logger.log(pesan); }
  return url || '';
}
