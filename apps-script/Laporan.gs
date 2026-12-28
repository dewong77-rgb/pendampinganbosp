// Laporan.gs
// Bahan laporan Word per tim: data sampul, temuan, rekomendasi, dan seluruh isian lokus tim itu.

function ambilLaporan_(idTim) {
  var m = ambilMaster_(false), t = timDariId_(m, idTim);
  if (!t) throw new Error('Tim ' + idTim + ' tidak ada di data master.');
  var ss = bukaHasil_(), isian = {};
  m.lokus.forEach(function (l) { if (l.idTim === idTim) isian[l.idLokus] = bacaIsian_(ss, l); });
  return { laporan: bacaLaporan_(ss, idTim), isian: isian };
}

function sheetLaporan_(ss) { return pastikanSheet_(ss, CFG.SHEET.LAPORAN, Object.keys(CFG.KOLOM_LAPORAN)); }

function bacaLaporan_(ss, idTim) {
  var l = bacaObjek_(sheetLaporan_(ss), CFG.KOLOM_LAPORAN).filter(function (x) { return teks_(x.idTim) === idTim; })[0];
  if (!l) return null;
  for (var k in l) l[k] = asli_(l[k]);
  return l;
}

// Sama seperti isian: hanya bagian yang dikirim yang ditimpa.
function simpanLaporan_(p) {
  var m = ambilMaster_(false), t = timDariId_(m, teks_(p.idTim));
  if (!t) return gagal_('Tim ' + teks_(p.idTim) + ' tidak ada di data master.');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return gagal_('Server sedang sibuk, coba lagi beberapa detik.');
  try {
    var ss = bukaHasil_(), nilai = {}, ubah = p.laporan || {};
    for (var judul in CFG.KOLOM_LAPORAN) if (ubah[CFG.KOLOM_LAPORAN[judul]] !== undefined) nilai[judul] = String(ubah[CFG.KOLOM_LAPORAN[judul]]);
    nilai['ID Tim'] = t.idTim; nilai['Kab/Kota'] = t.kabKota; nilai['Diperbarui'] = waktuSekarang_();
    tulisBaris_(sheetLaporan_(ss), t.idTim, nilai);
    SpreadsheetApp.flush();
    return ok_(bacaLaporan_(ss, t.idTim));
  } finally {
    lock.releaseLock();
  }
}
