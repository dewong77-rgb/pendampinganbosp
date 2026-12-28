// Master.gs
// Membaca Data Master, menyimpannya di cache 10 menit, dan menyinkronkan acuan ke Hasil Isian bila master berubah.

function bukaMaster_() { return SpreadsheetApp.openById(idMaster_()); }
function bukaHasil_() { return SpreadsheetApp.openById(idHasil_()); }

function ambilMaster_(paksa) {
  if (!paksa) {
    var c = cacheBaca_('master');
    if (c && c.lokus) return c;
  }
  var m = bacaMaster_();
  cacheSimpan_('master', m, CFG.TTL_CACHE_DETIK);
  try { sinkronKeHasil_(m, false); } catch (e) { console.error('sinkronKeHasil', e); }
  return m;
}

function daftarGaris_(v) {
  return teks_(v).split('|').map(function (x) { return x.trim(); }).filter(function (x) { return x; });
}
function ya_(v) { return /^ya$/i.test(teks_(v)); }

function bacaMaster_() {
  var ss = bukaMaster_(), S = CFG.SHEET;

  var lokus = bacaObjek_(ss.getSheetByName(S.LOKUS), CFG.KOLOM_LOKUS).map(function (l) {
    var o = {};
    for (var judul in CFG.KOLOM_LOKUS) {
      var k = CFG.KOLOM_LOKUS[judul];
      o[k] = /^(pagu|realisasi)/.test(k) ? angkaAtauKosong_(l[k]) : teks_(l[k]);
    }
    o.penerimaKinerja = ya_(o.penerimaKinerja) ? 'Ya' : 'Tidak';
    return o;
  }).filter(function (l) { return l.idLokus; });

  var tim = [], shTim = ss.getSheetByName(S.TIM), mentah = shTim ? shTim.getDataRange().getValues() : [];
  if (mentah.length > 1) {
    var h = mentah[0].map(function (x) { return teks_(x); });
    for (var r = 1; r < mentah.length; r++) {
      var t = { petugas: [] };
      for (var c = 0; c < h.length; c++) {
        if (CFG.KOLOM_TIM[h[c]]) t[CFG.KOLOM_TIM[h[c]]] = teks_(mentah[r][c]);
        else if (/^Petugas\s*\d+$/i.test(h[c]) && !kosong_(mentah[r][c])) t.petugas.push(teks_(mentah[r][c]));
      }
      if (t.idTim) tim.push(t);
    }
  }

  var petugas = bacaObjek_(ss.getSheetByName(S.PETUGAS), CFG.KOLOM_PETUGAS)
    .map(function (p) { return { nama: teks_(p.nama), instansi: teks_(p.instansi) }; })
    .filter(function (p) { return p.nama; });

  var opsi = {};
  bacaObjek_(ss.getSheetByName(S.OPSI), { 'Daftar': 'daftar', 'Nilai': 'nilai', 'Urutan': 'urutan' }).forEach(function (o) {
    var d = teks_(o.daftar), n = teks_(o.nilai);
    if (d && n) (opsi[d] = opsi[d] || []).push({ nilai: n, urutan: Number(o.urutan) || 0 });
  });
  for (var d in opsi) opsi[d] = opsi[d].sort(function (a, b) { return a.urutan - b.urutan; }).map(function (o) { return o.nilai; });

  var bank = bacaObjek_(ss.getSheetByName(S.BANK), CFG.KOLOM_BANK).map(function (b) {
    return {
      idButir: teks_(b.idButir), instrumen: teks_(b.instrumen), bagian: teks_(b.bagian), sub: teks_(b.sub), nomor: Number(b.nomor) || 0,
      pertanyaan: teks_(b.pertanyaan), tipe: teks_(b.tipe) || 'Teks Panjang', opsi: teks_(b.opsi),
      wajib: ya_(b.wajib), khususKinerja: ya_(b.khususKinerja), pendalaman: daftarGaris_(b.pendalaman),
      data: { 'Banten': daftarGaris_(b.dataBanten), 'Jawa Barat': daftarGaris_(b.dataJabar) },
      cermati: teks_(b.cermati), keterangan: daftarGaris_(b.keterangan)
    };
  }).filter(function (b) { return b.idButir && CFG.SHEET.ISIAN[b.instrumen]; });
  bank.sort(function (a, b) { return a.instrumen === b.instrumen ? a.nomor - b.nomor : a.instrumen.localeCompare(b.instrumen); });

  return { lokus: lokus, tim: tim, petugas: petugas, opsi: opsi, bank: bank, dibaca: waktuSekarang_() };
}

function lokusDariId_(m, idLokus) {
  return m.lokus.filter(function (l) { return l.idLokus === idLokus; })[0] || null;
}
function timDariId_(m, idTim) {
  return m.tim.filter(function (t) { return t.idTim === idTim; })[0] || null;
}

// Tulis Acuan Lokus dan Acuan Instrumen, tambah kolom butir baru di Isian. Kolom lama tidak pernah dihapus.
function sinkronKeHasil_(m, paksa) {
  var tanda = md5_(JSON.stringify({ l: m.lokus, b: m.bank }));
  var props = PropertiesService.getScriptProperties();
  if (!paksa && props.getProperty('TANDA_SINKRON') === tanda) return false;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return false;
  try {
    var ss = bukaHasil_(), S = CFG.SHEET, judul = Object.keys(CFG.KOLOM_LOKUS);
    tulisUlangSheet_(ss, S.ACUAN_LOKUS, judul, m.lokus.map(function (l) {
      return judul.map(function (j) { return aman_(l[CFG.KOLOM_LOKUS[j]]); });
    }));
    tulisUlangSheet_(ss, S.ACUAN_INSTRUMEN,
      ['ID Butir', 'Instrumen', 'Bagian', 'Sub Bagian', 'Nomor', 'Pertanyaan', 'Khusus Penerima Kinerja'],
      m.bank.map(function (b) { return [b.idButir, b.instrumen, b.bagian, b.sub, String(b.nomor), aman_(b.pertanyaan), b.khususKinerja ? 'Ya' : 'Tidak']; }));
    for (var jenis in S.ISIAN) {
      pastikanKolom_(pastikanSheet_(ss, S.ISIAN[jenis], CFG.META_ISIAN),
        m.bank.filter(function (b) { return b.instrumen === jenis; }).map(function (b) { return b.idButir; }));
    }
    pastikanSheet_(ss, S.RESPONDEN, CFG.KOLOM_RESPONDEN);
    pastikanSheet_(ss, S.LAPORAN, Object.keys(CFG.KOLOM_LAPORAN));
    props.setProperty('TANDA_SINKRON', tanda);
    return true;
  } finally {
    lock.releaseLock();
  }
}

function pastikanSheet_(ss, nama, header) {
  var sh = ss.getSheetByName(nama) || ss.insertSheet(nama);
  if (sh.getLastRow() === 0) {
    pastikanUkuran_(sh, 1, header.length);
    sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function pastikanUkuran_(sh, baris, kolom) {
  if (sh.getMaxRows() < baris) sh.insertRowsAfter(sh.getMaxRows(), baris - sh.getMaxRows() + 20);
  if (sh.getMaxColumns() < kolom) sh.insertColumnsAfter(sh.getMaxColumns(), kolom - sh.getMaxColumns());
}

function tulisUlangSheet_(ss, nama, header, baris) {
  var sh = ss.getSheetByName(nama) || ss.insertSheet(nama);
  pastikanUkuran_(sh, baris.length + 1, header.length);
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).clearContent();
  sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
  if (baris.length) sh.getRange(2, 1, baris.length, header.length).setNumberFormat('@').setValues(baris);
  sh.setFrozenRows(1);
}

// Tambahkan kolom untuk ID yang belum ada di baris judul. Mengembalikan indeks judul terbaru.
function pastikanKolom_(sh, ids) {
  var h = indeksHeader_(sh), baru = ids.filter(function (id) { return h.peta[id] === undefined; });
  if (!baru.length) return h;
  var mulai = sh.getLastColumn() + 1;
  pastikanUkuran_(sh, 2, mulai + baru.length - 1);
  sh.getRange(1, mulai, sh.getMaxRows(), baru.length).setNumberFormat('@');
  sh.getRange(1, mulai, 1, baru.length).setValues([baru]).setFontWeight('bold');
  return indeksHeader_(sh);
}

function cariBaris_(sh, kunci) {
  var n = sh.getLastRow();
  if (n < 2) return -1;
  var kolomA = sh.getRange(2, 1, n - 1, 1).getValues();
  for (var i = 0; i < kolomA.length; i++) if (teks_(kolomA[i][0]) === kunci) return i + 2;
  return -1;
}
