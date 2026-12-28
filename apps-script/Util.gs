// Util.gs
// Fungsi bantu umum.

function jsonKeluar_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function ok_(data) { return { ok: true, data: data }; }
function gagal_(pesan, tambahan) {
  var r = { ok: false, error: String(pesan) };
  if (tambahan) for (var k in tambahan) r[k] = tambahan[k];
  return r;
}

function kosong_(v) { return v === undefined || v === null || String(v).trim() === ''; }
function teks_(v) { return kosong_(v) ? '' : String(v).trim(); }

// Nilai yang berawalan = + - @ diberi awalan spasi agar tidak dibaca sebagai rumus.
function aman_(v) {
  if (v === undefined || v === null) return '';
  if (v instanceof Date) return tanggalIso_(v);
  var s = String(v);
  return /^[=+\-@]/.test(s) ? ' ' + s : s;
}

// Kebalikan aman_: buang satu spasi pengaman saat nilai dibaca kembali.
function asli_(v) { return kosong_(v) ? '' : String(v).replace(/^ (?=[=+\-@])/, ''); }

function pad2_(n) { return (n < 10 ? '0' : '') + n; }
function tanggalIso_(d) { return Utilities.formatDate(d, CFG.ZONA, 'yyyy-MM-dd'); }
function waktuSekarang_() { return Utilities.formatDate(new Date(), CFG.ZONA, 'dd/MM/yyyy HH:mm'); }

// Normalkan tanggal dari Date, dd/MM/yyyy, yyyy-MM-dd, atau d/M/yyyy menjadi yyyy-MM-dd. Lainnya dikembalikan apa adanya.
function normalTanggal_(v) {
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : tanggalIso_(v);
  var s = teks_(v), m;
  if (!s) return '';
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) return m[1] + '-' + pad2_(Number(m[2])) + '-' + pad2_(Number(m[3]));
  if ((m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/.exec(s))) return m[3] + '-' + pad2_(Number(m[2])) + '-' + pad2_(Number(m[1]));
  return s;
}

function angkaAtauKosong_(v) {
  if (v === undefined || v === null || v === '') return '';
  if (typeof v === 'number') return v;
  var n = Number(String(v).replace(/[^0-9.-]/g, ''));
  return isNaN(n) ? teks_(v) : n;
}

// Baca sheet menjadi array objek. peta: {JudulKolom: kunci}. Kolom yang tidak ada di peta diabaikan.
function bacaObjek_(sheet, peta) {
  if (!sheet) return [];
  var nilai = sheet.getDataRange().getValues();
  if (nilai.length < 2) return [];
  var header = nilai[0].map(function (h) { return teks_(h); }), kolom = [];
  for (var c = 0; c < header.length; c++) if (peta[header[c]]) kolom.push({ c: c, k: peta[header[c]] });
  var hasil = [];
  for (var r = 1; r < nilai.length; r++) {
    var baris = nilai[r], semuaKosong = true, o = {};
    for (var i = 0; i < kolom.length; i++) {
      var v = baris[kolom[i].c];
      if (!kosong_(v)) semuaKosong = false;
      o[kolom[i].k] = v;
    }
    if (!semuaKosong) hasil.push(o);
  }
  return hasil;
}

function indeksHeader_(sheet) {
  var lebar = sheet.getLastColumn();
  if (lebar < 1) return { daftar: [], peta: {} };
  var h = sheet.getRange(1, 1, 1, lebar).getValues()[0].map(function (x) { return teks_(x); }), peta = {};
  for (var i = 0; i < h.length; i++) if (h[i] && peta[h[i]] === undefined) peta[h[i]] = i;
  return { daftar: h, peta: peta };
}

// Cache dengan gzip agar muat di batas 100 KB CacheService.
function cacheSimpan_(kunci, obj, detik) {
  try {
    var teks = JSON.stringify(obj);
    var blob = Utilities.gzip(Utilities.newBlob(teks, 'application/json'));
    var b64 = Utilities.base64Encode(blob.getBytes());
    if (b64.length > 95000) return false;
    CacheService.getScriptCache().put(kunci, b64, detik);
    return true;
  } catch (e) { console.error('cacheSimpan', e); return false; }
}
function cacheBaca_(kunci) {
  try {
    var b64 = CacheService.getScriptCache().get(kunci);
    if (!b64) return null;
    var blob = Utilities.newBlob(Utilities.base64Decode(b64), 'application/x-gzip');
    return JSON.parse(Utilities.ungzip(blob).getDataAsString('UTF-8'));
  } catch (e) { console.error('cacheBaca', e); return null; }
}
function cacheHapus_(kunci) { try { CacheService.getScriptCache().remove(kunci); } catch (e) { /* abaikan */ } }

function md5_(teks) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, teks, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
