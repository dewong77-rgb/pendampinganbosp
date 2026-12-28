// Setup.gs
// Dijalankan manual dari editor Apps Script (pilih fungsi, lalu Run). Hasilnya di Execution log.
//
// Pemasangan:
// 1. Jalankan setupPeriksa. Setujui izin Spreadsheet. Pastikan log tidak memuat GAGAL.
// 2. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Salin URL /exec ke js/config.js.

function setupPeriksa() {
  var S = CFG.SHEET, master = bukaMaster_(), hasil = bukaHasil_();
  [S.LOKUS, S.TIM, S.PETUGAS, S.OPSI, S.BANK].forEach(function (n) { catat_('Master, sheet ' + n, !!master.getSheetByName(n)); });
  var m = bacaMaster_();
  sinkronKeHasil_(m, true);
  cacheSimpan_('master', m, CFG.TTL_CACHE_DETIK);
  [S.ISIAN.Sekolah, S.ISIAN.Dinas, S.ISIAN.BPMP, S.RESPONDEN, S.LAPORAN, S.ACUAN_LOKUS, S.ACUAN_INSTRUMEN].forEach(function (n) {
    catat_('Hasil, sheet ' + n, !!hasil.getSheetByName(n));
  });
  console.log('Lokus ' + m.lokus.length + ', tim ' + m.tim.length + ', petugas ' + m.petugas.length + ', butir ' + m.bank.length);
  catat_('ID Lokus tidak ganda', !ganda_(m.lokus.map(function (l) { return l.idLokus; })));
  catat_('ID Butir tidak ganda', !ganda_(m.bank.map(function (b) { return b.idButir; })));
  catat_('Semua lokus punya tim', m.lokus.every(function (l) { return timDariId_(m, l.idTim); }));
  catat_('Jenis lokus dikenal', m.lokus.every(function (l) { return S.ISIAN[l.jenis]; }));
  var nama = m.petugas.map(function (p) { return p.nama; });
  catat_('Petugas tim ada di sheet Petugas', m.tim.every(function (t) { return t.petugas.every(function (p) { return nama.indexOf(p) >= 0; }); }));
}
function catat_(label, baik) { console.log((baik ? 'OK     ' : 'GAGAL  ') + label); }
function ganda_(arr) { return arr.some(function (x, i) { return arr.indexOf(x) !== i; }); }
