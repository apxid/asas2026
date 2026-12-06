/**
 * ===========================================================================
 *  Aplikasi Pembaca Data Pengawasan Ujian (Per Kelas) — Versi 2.1
 *  Google Apps Script - Web App (READ-ONLY)
 * ===========================================================================
 *  Tujuan  : Mempermudah panitia membaca data kehadiran peserta ujian
 *            per kelas dari spreadsheet pusat, dengan filter Tanggal + Tingkat
 *            (Kelas 7/8/9) + Sub-kelas + Mode Total Ruang/Per Kelas.
 *  Prinsip : HANYA MEMBACA. Tidak ada operasi tulis/edit/hapus pada
 *            spreadsheet. Aman di-deploy sebagai "Execute as me" + "Anyone".
 *
 *  PERUBAHAN VERSI 2.1
 *  -------------------
 *  - SHEET_NAME otomatis mendeteksi 'Form Responses 1' (case-insensitive).
 *  - Jadwal Ujian (JADWAL_UJIAN) ditambahkan: panitia dapat melihat sesi
 *    ujian AKTIF berdasarkan tanggal + waktu sekarang (zona WIB / GMT+7).
 *  - Endpoint baru ?mode=schedule -> daftar semua sesi ujian + flag aktif.
 *  - Endpoint baru ?mode=active   -> baris data yang cocok dengan sesi aktif.
 *  - Rekap absensi diurutkan berdasarkan NAMA KELAS:
 *      7a, 7b, ..., 7i, 8a, ..., 8i, 9a, ..., 9i (bukan lagi per Ruang saja).
 *  - Parsing RUANG fleksibel: 1 -> "Ruang 1", "Ruang 2" tetap utuh.
 *  - Parsing KELAS multi-nilai: "9A, 7A" -> ["9A","7A"] untuk breakdown.
 *  - Parsing JUMLAH PESERTA dari teks bebas: "Kelas 9 : 16 Kelas 7 :16" -> 32.
 *  - Default mapel + ruang 1-27 + kelas 7a..9i tetap dikirim ke front-end.
 * ===========================================================================
 */

// --- Konfigurasi -----------------------------------------------------------
const SPREADSHEET_ID = '1SUmmEqMBzEgYt6o5uyIhwcDJ9oGaawczsfmH5763Y5s';
const SHEET_NAME     = 'Form Responses 1';   // dicek case-insensitive, fallback sheet pertama
const TIMEZONE       = 'Asia/Jakarta';        // WIB / GMT+7

// --- Cache konfigurasi -----------------------------------------------------
const CACHE_KEY_META   = 'pengawasan_meta_v21';
const CACHE_KEY_DATA   = 'pengawasan_rows_v21';
const CACHE_KEY_ETAG   = 'pengawasan_etag_v21';
const CACHE_TTL        = 60;                  // 60 detik (real-time feel)
const CACHE_CHUNK_SIZE = 80000;               // <90KB per cache key (limit 100KB)

// --- Default domain (untuk dropdown UI) ------------------------------------
const DEFAULT_MAPEL = [
  'BAHASA INDONESIA', 'PABP', 'MATEMATIKA', 'PENJASORKES',
  'BAHASA INGGRIS', 'PPKn', 'IPA', 'SENI BUDAYA',
  'IPS', 'INFORMATIKA', 'BAHASA JAWA', 'PRAKARYA'
];

const DEFAULT_TINGKAT = ['7', '8', '9'];
const KELAS_SUFIX      = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
const RUANG_COUNT      = 27;

function _generateDefaultKelas_() {
  const out = [];
  for (var i = 0; i < DEFAULT_TINGKAT.length; i++) {
    for (var j = 0; j < KELAS_SUFIX.length; j++) {
      out.push(DEFAULT_TINGKAT[i] + KELAS_SUFIX[j]);
    }
  }
  return out;
}

const DEFAULT_KELAS = _generateDefaultKelas_();          // 7a..9i
const DEFAULT_RUANG = (function () {                     // Ruang 1..Ruang 27
  const a = [];
  for (var i = 1; i <= RUANG_COUNT; i++) a.push('Ruang ' + i);
  return a;
})();

// --- Tanggal yang disembunyikan dari dropdown filter -----------------------
// Sengaja tidak menampilkan tanggal ujian dummy / salah input (mis.
// "12 Mei 2026") di daftar filter Tanggal dan di dropdown Rekap Per Hari.
// Format: 'YYYY-MM-DD' (zona WIB). Nilai asli di baris spreadsheet tetap
// dipertahankan; hanya tidak bisa dipilih sebagai filter.
const EXCLUDED_DATES = ['2026-05-12'];

// --- Jadwal Ujian (WIB / GMT+7) -------------------------------------------
// Setiap entri: { tanggal: 'YYYY-MM-DD', label, sesi: [{mulai,selesai,mapel}] }
const JADWAL_UJIAN = [
  {
    tanggal: '2026-12-05',
    label:   'Sabtu, 5 Desember 2026',
    sesi: [
      { mulai: '07:30', selesai: '09:30', mapel: 'IPS' },
      { mulai: '10:00', selesai: '11:30', mapel: 'BAHASA JAWA' }
    ]
  },
  {
    tanggal: '2026-12-07',
    label:   'Senin, 7 Desember 2026',
    sesi: [
      { mulai: '07:30', selesai: '09:30', mapel: 'BAHASA INDONESIA' },
      { mulai: '10:00', selesai: '12:00', mapel: 'PABP' }
    ]
  },
  {
    tanggal: '2026-12-08',
    label:   'Selasa, 8 Desember 2026',
    sesi: [
      { mulai: '07:30', selesai: '09:30', mapel: 'PENDIDIKAN PANCASILA' },
      { mulai: '10:00', selesai: '11:30', mapel: 'INFORMATIKA' }
    ]
  },
  {
    tanggal: '2026-12-09',
    label:   'Rabu, 9 Desember 2026',
    sesi: [
      { mulai: '07:30', selesai: '09:30', mapel: 'BAHASA INGGRIS' },
      { mulai: '10:00', selesai: '11:30', mapel: 'SENI BUDAYA' },
      { mulai: '10:00', selesai: '11:30', mapel: 'PRAKARYA' }
    ]
  },
  {
    tanggal: '2026-12-10',
    label:   'Kamis, 10 Desember 2026',
    sesi: [
      { mulai: '07:30', selesai: '09:30', mapel: 'IPA' },
      { mulai: '10:00', selesai: '11:30', mapel: 'PJOK' }
    ]
  },
  {
    tanggal: '2026-12-11',
    label:   "Jum'at, 11 Desember 2026",
    sesi: [
      { mulai: '07:30', selesai: '09:30', mapel: 'MATEMATIKA' }
    ]
  }
];

// --- Mapping header spreadsheet -> nama field pendek (untuk front-end) -----
const FIELD_MAP = {
  'Timestamp'                 : 'timestamp',
  'MATA PELAJARAN'            : 'mapel',
  'HARI, TANGGAL'             : 'hariTanggal',
  'NAMA PENGAWAS'             : 'pengawas',
  'RUANG'                     : 'ruang',
  'KELAS'                     : 'kelas',
  'JUMLAH PESERTA SEHARUSNYA' : 'pesertaSeharusnya',
  'JUMLAH PESERTA HADIR'      : 'pesertaHadir',
  'JUMLAH PESERTA TIDAK HADIR': 'pesertaTidakHadir',
  'NAMA PESERTA TIDAK HADIR'  : 'namaTidakHadir',
  'NOMER PESERTA TIDAK HADIR' : 'nomerTidakHadir',
  'KETERANGAN'                : 'keterangan'
};

// ===========================================================================
//  WEB APP ENTRY POINT
// ===========================================================================
function doGet(e) {
  const params = (e && e.parameter) || {};
  const mode   = String(params.mode || 'page').toLowerCase();

  if (mode === 'data')     return _serveData_(params);
  if (mode === 'meta')     return _serveMeta_(params);
  if (mode === 'refresh')  return _serveRefresh_(params);
  if (mode === 'schedule') return _serveSchedule_(params);
  if (mode === 'active')   return _serveActive_(params);

  // default: halaman HTML (admin dashboard)
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('Data Pengawasan Ujian — Per Kelas')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1')
    .setFaviconUrl('https://yanuar-moga.github.io/assets/logo.jpg');
}

// ===========================================================================
//  JSON ENDPOINTS (dipanggil front-end via fetch())
// ===========================================================================

/**
 * Endpoint utama: kembalikan data + summary + meta.
 * Filter server-side: tanggal, tingkat, kelas, ruang, mapel, force, sort.
 * sort = 'kelas' (default) -> urut 7a..9i; sort = 'ruang' -> urut Ruang 1..27.
 */
function _serveData_(params) {
  const t0   = Date.now();
  const force = params.force === '1' || params.force === 'true';
  // Default sort: 'ruang' (R1-R27). Alternatif: 'mapel', 'kelas'.
  const sortMode = (function () {
    var s = String(params.sort || 'ruang').toLowerCase();
    return (s === 'kelas' || s === 'mapel') ? s : 'ruang';
  })();
  const all  = _readAll_(force);

  const filters = {};
  let rows = all.rows;

  if (params.tanggal && params.tanggal !== 'ALL') {
    filters.tanggal = params.tanggal;
    const tgt = String(params.tanggal);
    rows = rows.filter(function (r) {
      return _normTanggal_(r.hariTanggal) === tgt;
    });
  }
  if (params.tingkat && params.tingkat !== 'ALL') {
    filters.tingkat = params.tingkat;
    const t = String(params.tingkat).toUpperCase();
    rows = rows.filter(function (r) {
      return _kelasTingkat_(r.kelas) === t;
    });
  }
  if (params.kelas && params.kelas !== 'ALL') {
    filters.kelas = params.kelas;
    const up = String(params.kelas).toUpperCase();
    rows = rows.filter(function (r) {
      return _kelasContains_(r.kelas, up);
    });
  }
  if (params.ruang && params.ruang !== 'ALL') {
    filters.ruang = params.ruang;
    const up = String(params.ruang).toUpperCase();
    rows = rows.filter(function (r) {
      return String(r.ruang || '').toUpperCase() === up ||
             'RUANG ' + _extractRuangNum_(r.ruang) === up;
    });
  }
  if (params.mapel && params.mapel !== 'ALL') {
    filters.mapel = params.mapel;
    const up = String(params.mapel).toUpperCase();
    rows = rows.filter(function (r) {
      return String(r.mapel || '').toUpperCase() === up;
    });
  }

  if (sortMode === 'kelas')      _sortByKelas_(rows);
  else if (sortMode === 'mapel') _sortByMapel_(rows);
  else                           _sortByRuang_(rows);

  const payload = {
    ok        : true,
    header    : all.header,
    rows      : rows,
    summary   : _computeSummary_(rows),
    count     : rows.length,
    source    : all.source,
    cachedAt  : all.cachedAt,
    fetchedIn : Date.now() - t0,
    etag      : all.etag,
    sortMode  : sortMode,
    filters   : filters,
    defaults  : {
      mapel   : DEFAULT_MAPEL,
      kelas   : DEFAULT_KELAS,
      ruang   : DEFAULT_RUANG,
      tingkat : DEFAULT_TINGKAT
    },
    uniqueDates : _uniqueDates_(all.rows),
    uniqueMapel : _uniqueMapel_(all.rows),
    uniqueKelas : _uniqueKelas_(all.rows),
    uniqueRuang : _uniqueRuang_(all.rows)
  };

  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Endpoint ringan: hanya meta + cache info + defaults + daftar unik.
 */
function _serveMeta_(params) {
  const force = params.force === '1' || params.force === 'true';
  const all   = _readAll_(force);
  const payload = {
    ok        : true,
    source    : all.source,
    cachedAt  : all.cachedAt,
    etag      : all.etag,
    defaults  : {
      mapel   : DEFAULT_MAPEL,
      kelas   : DEFAULT_KELAS,
      ruang   : DEFAULT_RUANG,
      tingkat : DEFAULT_TINGKAT
    },
    uniqueDates : _uniqueDates_(all.rows),
    uniqueMapel : _uniqueMapel_(all.rows),
    uniqueKelas : _uniqueKelas_(all.rows),
    uniqueRuang : _uniqueRuang_(all.rows),
    count       : all.rows.length
  };
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Endpoint refresh: paksa baca ulang spreadsheet & update cache.
 */
function _serveRefresh_(params) {
  const fresh = _readAllFromSpreadsheet_(true);
  const payload = {
    ok        : true,
    count     : fresh.rows.length,
    cachedAt  : fresh.cachedAt,
    etag      : fresh.etag,
    source    : 'spreadsheet'
  };
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Endpoint jadwal: daftar semua sesi ujian + flag "aktif" berdasarkan
 * waktu sekarang (zona WIB / GMT+7).
 */
function _serveSchedule_(params) {
  const now    = _nowWIB_();
  const today  = _ymdWIB_(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const list = JADWAL_UJIAN.map(function (d) {
    return {
      tanggal : d.tanggal,
      label   : d.label,
      isToday : d.tanggal === today,
      sesi    : d.sesi.map(function (s, idx) {
        const sMin = _hhmmToMin_(s.mulai);
        const eMin = _hhmmToMin_(s.selesai);
        const active = (d.tanggal === today) &&
                       (nowMin >= sMin && nowMin <= eMin);
        return {
          index        : idx + 1,
          mulai        : s.mulai,
          selesai      : s.selesai,
          mapel        : s.mapel,
          active       : active,
          selesaiLewat : (d.tanggal === today && nowMin > eMin),
          belumMulai   : (d.tanggal === today && nowMin < sMin)
        };
      })
    };
  });

  const activeNow = [];
  list.forEach(function (d) {
    d.sesi.forEach(function (s) {
      if (s.active) activeNow.push({ tanggal: d.tanggal, label: d.label, sesi: s });
    });
  });

  return ContentService
    .createTextOutput(JSON.stringify({
      ok         : true,
      now        : _formatWIB_(now),
      today      : today,
      schedule   : list,
      activeNow  : activeNow,
      cachedAt   : Date.now()
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Endpoint "active": baris data yang cocok dengan sesi ujian yang sedang
 * aktif sekarang (cocokkan tanggal + mapel yang sedang berlangsung).
 * Bila tidak ada sesi aktif, kembalikan baris untuk tanggal hari ini.
 */
function _serveActive_(params) {
  const t0   = Date.now();
  const all  = _readAll_(params.force === '1' || params.force === 'true');
  const now  = _nowWIB_();
  const today = _ymdWIB_(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const todaySchedule = JADWAL_UJIAN.filter(function (d) { return d.tanggal === today; })[0];
  const activeMapel = [];
  if (todaySchedule) {
    todaySchedule.sesi.forEach(function (s) {
      const sMin = _hhmmToMin_(s.mulai);
      const eMin = _hhmmToMin_(s.selesai);
      if (nowMin >= sMin && nowMin <= eMin) activeMapel.push(s.mapel.toUpperCase());
    });
  }

  let rows = all.rows.filter(function (r) {
    return _normTanggal_(r.hariTanggal) === today;
  });

  let mode = 'today';
  if (activeMapel.length > 0) {
    const filtered = rows.filter(function (r) {
      return activeMapel.indexOf(String(r.mapel || '').toUpperCase()) !== -1;
    });
    if (filtered.length > 0) { rows = filtered; mode = 'active'; }
  }

  _sortByKelas_(rows);

  return ContentService
    .createTextOutput(JSON.stringify({
      ok          : true,
      now         : _formatWIB_(now),
      today       : today,
      mode        : mode,
      activeMapel : activeMapel,
      rows        : rows,
      summary     : _computeSummary_(rows),
      count       : rows.length,
      source      : all.source,
      cachedAt    : all.cachedAt,
      fetchedIn   : Date.now() - t0,
      etag        : all.etag,
      defaults    : {
        mapel: DEFAULT_MAPEL, kelas: DEFAULT_KELAS,
        ruang: DEFAULT_RUANG, tingkat: DEFAULT_TINGKAT
      }
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ===========================================================================
//  FUNGSI UNTUK google.script.run (kompatibilitas mundur, opsional)
// ===========================================================================

function getData(kelas) {
  const t0   = Date.now();
  const all  = _readAll_(false);

  const filterKelas = kelas && String(kelas).toUpperCase() !== 'ALL'
                      ? String(kelas) : null;
  let rows = all.rows;
  if (filterKelas) {
    rows = all.rows.filter(function (r) {
      return _kelasContains_(r.kelas, filterKelas.toUpperCase());
    });
  }
  _sortByKelas_(rows);
  return {
    header    : all.header,
    rows      : rows,
    summary   : _computeSummary_(rows),
    count     : rows.length,
    source    : all.source,
    cachedAt  : all.cachedAt,
    fetchedIn : Date.now() - t0,
    defaults  : { mapel: DEFAULT_MAPEL, kelas: DEFAULT_KELAS,
                  ruang: DEFAULT_RUANG, tingkat: DEFAULT_TINGKAT }
  };
}

function refreshCache() {
  const fresh = _readAllFromSpreadsheet_(true);
  return { ok: true, count: fresh.rows.length, cachedAt: fresh.cachedAt, source: 'spreadsheet' };
}

function getCacheInfo() {
  const all = _readAll_(false);
  return { source: all.source, cachedAt: all.cachedAt, count: all.rows.length, etag: all.etag };
}

/** Kompatibilitas: kembalikan jadwal untuk google.script.run */
function getSchedule() {
  const now    = _nowWIB_();
  const today  = _ymdWIB_(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const list = JADWAL_UJIAN.map(function (d) {
    return {
      tanggal : d.tanggal,
      label   : d.label,
      isToday : d.tanggal === today,
      sesi    : d.sesi.map(function (s, idx) {
        const sMin = _hhmmToMin_(s.mulai);
        const eMin = _hhmmToMin_(s.selesai);
        return {
          index: idx + 1, mulai: s.mulai, selesai: s.selesai, mapel: s.mapel,
          active: (d.tanggal === today && nowMin >= sMin && nowMin <= eMin)
        };
      })
    };
  });
  return { ok: true, now: _formatWIB_(now), today: today, schedule: list };
}

// ===========================================================================
//  INTERNAL: BACA DATA (cache -> spreadsheet, dengan etag check)
// ===========================================================================

function _readAll_(force) {
  const sheet    = _getSheet_();
  const lastRow  = sheet.getLastRow();
  const lastCol  = sheet.getLastColumn();
  const etag     = lastRow + '|' + lastCol;

  if (!force) {
    const cached = _readCache_();
    if (cached && cached.meta && cached.rows) {
      if (cached.meta.etag === etag) {
        return {
          header   : cached.meta.header,
          rows     : cached.rows,
          source   : 'cache',
          cachedAt : cached.meta.cachedAt,
          etag     : etag
        };
      }
    }
  }

  return _readAllFromSpreadsheet_(true, etag);
}

/**
 * Baca spreadsheet, simpan ke cache, lalu kembalikan.
 * Pakai getDisplayValues() supaya Date ditampilkan sesuai timezone sheet.
 */
function _readAllFromSpreadsheet_(fillCache, etag) {
  const sheet    = _getSheet_();
  const lastRow  = sheet.getLastRow();
  const lastCol  = sheet.getLastColumn();
  if (!etag) etag = lastRow + '|' + lastCol;

  if (lastRow < 2 || lastCol < 1) {
    return { header: [], rows: [], source: 'spreadsheet', cachedAt: Date.now(), etag: etag };
  }

  const header = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0]
                   .map(function (h) { return String(h).trim(); });
  const body   = sheet.getRange(2, 1, lastRow - 1, lastCol).getDisplayValues();

  const rows = [];
  for (let r = 0; r < body.length; r++) {
    const raw = body[r];
    const obj = {};
    let hasAny = false;
    for (let c = 0; c < header.length; c++) {
      const key = FIELD_MAP[header[c]] || header[c];
      let val = String(raw[c] == null ? '' : raw[c]).trim();
      obj[key]  = val;
      if (val) hasAny = true;
    }
    if (hasAny) {
      obj.ruang      = _normRuang_(obj.ruang);
      obj.kelasList  = _parseKelasList_(obj.kelas);
      obj.tingkat    = _kelasTingkat_(obj.kelas);
      rows.push(obj);
    }
  }

  _sortByKelas_(rows);

  const cachedAt = Date.now();

  if (fillCache) {
    _writeCache_({
      header   : header,
      cachedAt : cachedAt,
      etag     : etag
    }, rows);
  }

  return {
    header   : header,
    rows     : rows,
    source   : 'spreadsheet',
    cachedAt : cachedAt,
    etag     : etag
  };
}

// ===========================================================================
//  CACHE READ/WRITE (single-key + chunked fallback)
// ===========================================================================

function _writeCache_(meta, rows) {
  const cache = CacheService.getScriptCache();
  const rowsJson = JSON.stringify(rows);

  try {
    if (rowsJson.length < CACHE_CHUNK_SIZE) {
      meta.chunks = 1;
      cache.put(CACHE_KEY_META, JSON.stringify(meta), CACHE_TTL);
      cache.put(CACHE_KEY_DATA, rowsJson, CACHE_TTL);
    } else {
      const n = Math.ceil(rowsJson.length / CACHE_CHUNK_SIZE);
      meta.chunks = n;
      for (let i = 0; i < n; i++) {
        const chunk = rowsJson.substr(i * CACHE_CHUNK_SIZE, CACHE_CHUNK_SIZE);
        cache.put(CACHE_KEY_DATA + '_c' + i, chunk, CACHE_TTL);
      }
      cache.put(CACHE_KEY_META, JSON.stringify(meta), CACHE_TTL);
    }
  } catch (e) {
    // Cache gagal — tidak fatal.
  }
}

function _readCache_() {
  const cache = CacheService.getScriptCache();
  let metaJson = null;
  try { metaJson = cache.get(CACHE_KEY_META); } catch (e) { return null; }
  if (!metaJson) return null;

  let meta;
  try { meta = JSON.parse(metaJson); } catch (e) { return null; }

  const n = meta.chunks || 1;
  let rowsJson = '';
  if (n === 1) {
    try { rowsJson = cache.get(CACHE_KEY_DATA); } catch (e) { return null; }
  } else {
    const parts = [];
    for (let i = 0; i < n; i++) {
      let p = null;
      try { p = cache.get(CACHE_KEY_DATA + '_c' + i); } catch (e) { return null; }
      if (!p) return null;
      parts.push(p);
    }
    rowsJson = parts.join('');
  }
  if (!rowsJson) return null;

  let rows;
  try { rows = JSON.parse(rowsJson); } catch (e) { return null; }
  return { meta: meta, rows: rows };
}

// ===========================================================================
//  TRIGGER REAL-TIME (time-driven, dipanggil tiap 1 menit)
// ===========================================================================

function setupTrigger() {
  const triggers = ScriptApp.getProjectTriggers();
  for (let i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'warmCacheTrigger') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger('warmCacheTrigger')
    .timeBased()
    .everyMinutes(1)
    .create();
  return 'Trigger warmCacheTrigger terpasang tiap 1 menit.';
}

function removeTrigger() {
  const triggers = ScriptApp.getProjectTriggers();
  let n = 0;
  for (let i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'warmCacheTrigger') {
      ScriptApp.deleteTrigger(triggers[i]);
      n++;
    }
  }
  return 'Trigger dihapus: ' + n;
}

function warmCacheTrigger() {
  try { _readAll_(false); } catch (e) { /* dicoba lagi menit berikutnya */ }
}

// ===========================================================================
//  INTERNAL HELPERS
// ===========================================================================

function _getSheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    // Cari sheet secara case-insensitive
    const sheets = ss.getSheets();
    for (let i = 0; i < sheets.length; i++) {
      if (String(sheets[i].getName()).trim().toLowerCase() ===
          String(SHEET_NAME).trim().toLowerCase()) {
        sh = sheets[i];
        break;
      }
    }
  }
  // Fallback: sheet pertama
  if (!sh) sh = ss.getSheets()[0];
  if (!sh) {
    throw new Error('Spreadsheet tidak memiliki sheet. Periksa SPREADSHEET_ID.');
  }
  return sh;
}

function _computeSummary_(rows) {
  let s = 0, h = 0, t = 0;
  for (let i = 0; i < rows.length; i++) {
    s += _toNum_(rows[i].pesertaSeharusnya);
    h += _toNum_(rows[i].pesertaHadir);
    t += _toNum_(rows[i].pesertaTidakHadir);
  }
  return {
    jumlahRuang       : _countUniqueRuang_(rows),
    jumlahSesi        : rows.length,
    pesertaSeharusnya : s,
    pesertaHadir      : h,
    pesertaTidakHadir : t,
    persentaseHadir   : s > 0 ? Math.round((h / s) * 1000) / 10 : 0
  };
}

function _toNum_(v) {
  if (v == null || v === '') return 0;
  if (typeof v === 'number') return v;
  var s = String(v);
  var nums = s.match(/\d+/g);
  if (!nums) return 0;
  var total = 0;
  for (var i = 0; i < nums.length; i++) total += parseInt(nums[i], 10);
  return total;
}

/**
 * Normalisasi nilai RUANG. Spreadsheet sering menyimpan angka (1, 2, ...).
 * 1 -> "Ruang 1", "Ruang 2" tetap utuh, "" -> "".
 */
function _normRuang_(ruang) {
  if (ruang == null) return '';
  var s = String(ruang).trim();
  if (!s) return '';
  if (/^ruang\s+\d+/i.test(s)) return s;
  var m = s.match(/^(\d+)$/);
  if (m) return 'Ruang ' + m[1];
  m = s.match(/(\d+)/);
  if (m) return 'Ruang ' + m[1];
  return s;
}

/**
 * Parse KELAS multi-nilai: "9A, 7A" -> ["9A","7A"]; "9F, 8A" -> ["9F","8A"].
 */
function _parseKelasList_(kelas) {
  if (!kelas) return [];
  var s = String(kelas).toUpperCase();
  var parts = s.split(/[\,;|]|&|DAN/i);
  var out = [];
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i].trim();
    if (!p) continue;
    var m = p.match(/(\d)\s*([A-I])\b/);
    if (m) out.push(m[1] + m[2]);
    else if (p) out.push(p);
  }
  return out;
}

/**
 * Cek apakah KELAS berisi kelas tertentu (untuk filter).
 */
function _kelasContains_(kelas, target) {
  if (!kelas) return false;
  var up = String(kelas).toUpperCase();
  var tgt = String(target).toUpperCase();
  if (up.indexOf(tgt) !== -1) return true;
  var list = _parseKelasList_(kelas);
  for (var i = 0; i < list.length; i++) {
    if (list[i] === tgt) return true;
  }
  return false;
}

/**
 * Normalisasi nilai kolom HARI, TANGGAL ke 'YYYY-MM-DD' (zona WIB).
 */
function _normTanggal_(v) {
  if (v == null) return '';
  if (v instanceof Date) return _ymdWIB_(v);
  var s = String(v).trim();
  if (!s) return '';
  // ISO yyyy-mm-dd
  var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[1] + '-' + m[2] + '-' + m[3];
  var bulan = {
    'JANUARI':1,'FEBRUARI':2,'MARET':3,'APRIL':4,'MEI':5,'JUNI':6,
    'JULI':7,'AGUSTUS':8,'SEPTEMBER':9,'OKTOBER':10,'NOVEMBER':11,'DESEMBER':12,
    'JAN':1,'FEB':2,'MAR':3,'APR':4,'MEI':5,'JUN':6,'JULI':7,'JUL':7,'AGU':8,'AGUST':8,
    'SEP':9,'OKT':10,'NOV':11,'DES':12
  };
  // "Senin, 5 Desember 2026" atau "5 Desember 2026"
  m = s.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (m) {
    var dd = String(m[1]).padStart(2, '0');
    var mm = String(bulan[m[2].toUpperCase()] || 0).padStart(2, '0');
    if (mm !== '00') return m[3] + '-' + mm + '-' + dd;
  }
  // "5/12/2026" atau "5-12-2026"
  m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m) {
    var dd2 = String(m[1]).padStart(2, '0');
    var mm2 = String(m[2]).padStart(2, '0');
    return m[3] + '-' + mm2 + '-' + dd2;
  }
  return s;
}

function _kelasTingkat_(kelas) {
  if (!kelas) return '';
  var s = String(kelas).trim().toUpperCase();
  var m = s.match(/^([789])\s*[A-I]/);
  if (m) return m[1];
  var m2 = s.match(/([789])\s*[A-I]/);
  if (m2) return m2[1];
  return '';
}

function _countUniqueRuang_(rows) {
  const set = {};
  let n = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = String(rows[i].ruang || '').trim();
    if (r && !set[r]) { set[r] = true; n++; }
  }
  return n;
}

function _uniqueDates_(rows) {
  const set = {};
  const excluded = {};
  for (var e = 0; e < EXCLUDED_DATES.length; e++) excluded[EXCLUDED_DATES[e]] = true;
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const v = _normTanggal_(rows[i].hariTanggal);
    if (!v || excluded[v]) continue;
    if (!set[v]) { set[v] = true; out.push(v); }
  }
  // Sertakan tanggal dari JADWAL_UJIAN (kecuali yang di-exclude)
  for (var i = 0; i < JADWAL_UJIAN.length; i++) {
    if (excluded[JADWAL_UJIAN[i].tanggal]) continue;
    if (!set[JADWAL_UJIAN[i].tanggal]) {
      set[JADWAL_UJIAN[i].tanggal] = true;
      out.push(JADWAL_UJIAN[i].tanggal);
    }
  }
  out.sort(function (a, b) {
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  });
  return out;
}

function _uniqueMapel_(rows) {
  const set = {};
  // Tambahkan mapel dari jadwal
  for (var i = 0; i < JADWAL_UJIAN.length; i++) {
    for (var j = 0; j < JADWAL_UJIAN[i].sesi.length; j++) {
      set[JADWAL_UJIAN[i].sesi[j].mapel.toUpperCase()] = true;
    }
  }
  for (var k = 0; k < DEFAULT_MAPEL.length; k++) set[DEFAULT_MAPEL[k].toUpperCase()] = true;
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const v = String(rows[i].mapel || '').trim();
    if (v && !set[v.toUpperCase()]) { set[v.toUpperCase()] = true; out.push(v); }
  }
  const merged = DEFAULT_MAPEL.slice();
  for (var x = 0; x < out.length; x++) merged.push(out[x]);
  for (var y = 0; y < JADWAL_UJIAN.length; y++) {
    for (var z = 0; z < JADWAL_UJIAN[y].sesi.length; z++) {
      var mp = JADWAL_UJIAN[y].sesi[z].mapel;
      if (merged.indexOf(mp) === -1) merged.push(mp);
    }
  }
  merged.sort(function (a, b) {
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  });
  return merged;
}

function _uniqueKelas_(rows) {
  const set = {};
  for (let i = 0; i < DEFAULT_KELAS.length; i++) set[DEFAULT_KELAS[i].toUpperCase()] = true;
  for (let i = 0; i < rows.length; i++) {
    const list = _parseKelasList_(rows[i].kelas);
    for (var j = 0; j < list.length; j++) {
      if (list[j] && !set[list[j].toUpperCase()]) set[list[j].toUpperCase()] = true;
    }
  }
  const out = Object.keys(set).map(function (k) { return k.toLowerCase(); });
  out.sort(function (a, b) {
    var ta = a.match(/^(\d)/); var tb = b.match(/^(\d)/);
    if (ta && tb && ta[1] !== tb[1]) return parseInt(ta[1],10) - parseInt(tb[1],10);
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
  });
  return out;
}

function _uniqueRuang_(rows) {
  const set = {};
  for (let i = 0; i < DEFAULT_RUANG.length; i++) set[DEFAULT_RUANG[i]] = true;
  for (let i = 0; i < rows.length; i++) {
    const v = String(rows[i].ruang || '').trim();
    if (v && !set[v]) set[v] = true;
  }
  const out = Object.keys(set);
  out.sort(function (a, b) {
    return _extractRuangNum_(a) - _extractRuangNum_(b);
  });
  return out;
}

/**
 * Urutkan baris by kelas (7a, 7b, ..., 7i, 8a, ..., 9i), tie-break by ruang.
 * INI DIPAKAI UNTUK REKAP ABSENSI sesuai permintaan:
 *   "rekap absensi tetap diurutkan berdasarkan nama kelas
 *    dari kelas 7a-7i, kelas 8a-8i, kelas 9a-9i"
 * Kelas multi-nilai "9A, 7A" diurutkan berdasarkan kelas terkecil (7A).
 */
function _sortByKelas_(rows) {
  rows.sort(function (a, b) {
    var ka = _kelasSortKey_(a && a.kelas);
    var kb = _kelasSortKey_(b && b.kelas);
    if (ka !== kb) return ka < kb ? -1 : 1;
    var na = _extractRuangNum_(a && a.ruang);
    var nb = _extractRuangNum_(b && b.ruang);
    if (na !== nb) return na - nb;
    return String(a && a.ruang || '').localeCompare(
      String(b && b.ruang || ''), undefined, { numeric: true, sensitivity: 'base' });
  });
  return rows;
}

/**
 * Urutkan baris by ruang natural (Ruang 1 -> Ruang 27).
 */
function _sortByRuang_(rows) {
  rows.sort(function (a, b) {
    var na = _extractRuangNum_(a && a.ruang);
    var nb = _extractRuangNum_(b && b.ruang);
    if (na !== nb) return na - nb;
    return String(a && a.ruang || '').localeCompare(
      String(b && b.ruang || ''), undefined, { numeric: true, sensitivity: 'base' });
  });
  return rows;
}

/**
 * Urutkan baris by mata pelajaran (alfabet), tiebreak by ruang.
 * Dipakai untuk rekap per mapel sesuai jadwal ujian.
 */
function _sortByMapel_(rows) {
  rows.sort(function (a, b) {
    var ma = String(a && a.mapel || '').toUpperCase();
    var mb = String(b && b.mapel || '').toUpperCase();
    if (ma !== mb) return ma < mb ? -1 : 1;
    var na = _extractRuangNum_(a && a.ruang);
    var nb = _extractRuangNum_(b && b.ruang);
    if (na !== nb) return na - nb;
    return String(a && a.ruang || '').localeCompare(
      String(b && b.ruang || ''), undefined, { numeric: true, sensitivity: 'base' });
  });
  return rows;
}

/**
 * Sort key untuk kelas: "7A" -> "07A", "9I" -> "09I".
 * Bila multi-kelas "9A, 7A" -> ambil kelas terkecil (7A).
 */
function _kelasSortKey_(kelas) {
  var list = _parseKelasList_(kelas);
  if (list.length === 0) return '99Z';
  var best = list[0];
  for (var i = 1; i < list.length; i++) {
    var t1 = parseInt((best.match(/^(\d)/) || [,'9'])[1], 10);
    var t2 = parseInt((list[i].match(/^(\d)/) || [,'9'])[1], 10);
    if (t2 < t1) best = list[i];
  }
  var m = best.match(/^(\d)([A-I])$/i);
  if (m) return '0' + m[1] + m[2].toUpperCase();
  return '99Z' + best;
}

function _extractRuangNum_(ruang) {
  if (!ruang) return 999999;
  var m = String(ruang).match(/\d+/);
  return m ? parseInt(m[0], 10) : 999999;
}

// ===========================================================================
//  HELPERS WAKTU (WIB / GMT+7)
// ===========================================================================

function _nowWIB_() {
  return new Date();
}

function _ymdWIB_(date) {
  return Utilities.formatDate(new Date(date), TIMEZONE, 'yyyy-MM-dd');
}

function _formatWIB_(date) {
  return Utilities.formatDate(new Date(date), TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
}

function _hhmmToMin_(hhmm) {
  var p = String(hhmm).split(':');
  if (p.length < 2) return 0;
  return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
}
