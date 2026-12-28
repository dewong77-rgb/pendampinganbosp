// Progres.gs
// Status pengisian per lokus untuk beranda dan tab Progres.

function ambilProgres_() {
  var m = ambilMaster_(false), ss = bukaHasil_(), peta = {};
  var kolom = {
    'Kode Referensi': 'kode', 'Status': 'status', 'Butir Terisi': 'butirTerisi', 'Total Butir': 'totalButir',
    'Tanggal Pelaksanaan': 'tanggal', 'Petugas Hadir': 'petugas', 'Diperbarui': 'diperbarui'
  };
  for (var jenis in CFG.SHEET.ISIAN) {
    var sh = ss.getSheetByName(CFG.SHEET.ISIAN[jenis]);
    if (!sh || sh.getLastRow() < 2) continue;
    var judul = sh.getRange(1, 1, 1, CFG.META_ISIAN.length).getValues()[0].map(teks_);
    sh.getRange(2, 1, sh.getLastRow() - 1, CFG.META_ISIAN.length).getValues().forEach(function (b) {
      var o = {};
      judul.forEach(function (j, i) { if (kolom[j]) o[kolom[j]] = b[i]; });
      if (teks_(o.kode)) peta[teks_(o.kode)] = o;
    });
  }
  return {
    diambil: waktuSekarang_(),
    lokus: m.lokus.map(function (l) {
      var s = peta[kodeRef_(l.idLokus)];
      return {
        idLokus: l.idLokus, status: !s ? 'belum' : /^selesai$/i.test(teks_(s.status)) ? 'selesai' : 'draft',
        butirTerisi: s ? Number(s.butirTerisi) || 0 : 0, totalButir: s ? Number(s.totalButir) || 0 : 0,
        tanggal: s ? normalTanggal_(s.tanggal) : '', petugas: s ? teks_(s.petugas) : '', diperbarui: s ? teks_(s.diperbarui) : ''
      };
    })
  };
}
