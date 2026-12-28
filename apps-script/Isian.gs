// Isian.gs
// Membaca dan menyimpan isian per lokus. Satu lokus satu baris, kunci Kode Referensi = PREFIX + ID Lokus.
//
// Penyimpanan bersifat menggabung: aplikasi hanya mengirim bagian yang diubah petugas, server menimpakannya ke baris
// yang ada. Dua petugas satu tim yang mengisi lokus sama dari dua HP tidak saling menghapus jawaban.

function kodeRef_(idLokus) { return CFG.PREFIX + idLokus; }

function sheetIsian_(ss, jenis) {
  if (!CFG.SHEET.ISIAN[jenis]) throw new Error('Jenis lokus tidak dikenal: ' + jenis);
  return pastikanSheet_(ss, CFG.SHEET.ISIAN[jenis], CFG.META_ISIAN);
}

function ambilIsian_(idLokus) {
  var l = lokusDariId_(ambilMaster_(false), idLokus);
  if (!l) throw new Error('Lokus ' + idLokus + ' tidak ada di data master.');
  return bacaIsian_(bukaHasil_(), l);
}

function bacaIsian_(ss, l) {
  var sh = sheetIsian_(ss, l.jenis), kode = kodeRef_(l.idLokus), r = cariBaris_(sh, kode);
  if (r < 0) return null;
  var h = indeksHeader_(sh), baris = sh.getRange(r, 1, 1, h.daftar.length).getValues()[0], meta = {}, jawaban = {};
  h.daftar.forEach(function (judul, i) {
    if (!judul) return;
    var v = baris[i] instanceof Date ? normalTanggal_(baris[i]) : asli_(baris[i]);
    if (CFG.META_ISIAN.indexOf(judul) >= 0) meta[judul] = v; else jawaban[judul] = v;
  });
  return {
    idLokus: l.idLokus, kodeReferensi: kode, status: /^selesai$/i.test(meta['Status']) ? 'selesai' : 'draft',
    butirTerisi: Number(meta['Butir Terisi']) || 0, totalButir: Number(meta['Total Butir']) || 0,
    tanggalPelaksanaan: normalTanggal_(meta['Tanggal Pelaksanaan']),
    petugasHadir: teks_(meta['Petugas Hadir']).split(';').map(function (x) { return x.trim(); }).filter(function (x) { return x; }),
    pendampingNama: teks_(meta['Pendamping Dinas']), pendampingInstansi: teks_(meta['Instansi Pendamping']),
    jawaban: jawaban, responden: bacaResponden_(ss, kode), dibuat: teks_(meta['Dibuat']), diperbarui: teks_(meta['Diperbarui'])
  };
}

function bacaResponden_(ss, kode) {
  var sh = ss.getSheetByName(CFG.SHEET.RESPONDEN);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, CFG.KOLOM_RESPONDEN.length).getValues()
    .filter(function (b) { return teks_(b[0]) === kode; })
    .sort(function (a, b) { return Number(a[4]) - Number(b[4]); })
    .map(function (b) { return { nama: teks_(asli_(b[5])), peran: teks_(asli_(b[6])) }; });
}

// payload: {idLokus, status: 'draft'|'selesai', tanggalPelaksanaan?, petugasHadir?[], pendampingNama?, pendampingInstansi?, responden?[], jawaban{}}
// Kunci yang tidak dikirim berarti tidak diubah.
function simpanIsian_(p) {
  var m = ambilMaster_(false), l = lokusDariId_(m, teks_(p.idLokus));
  if (!l) return gagal_('Lokus ' + teks_(p.idLokus) + ' tidak ada di data master. Muat ulang data di beranda.');
  var bankJenis = m.bank.filter(function (b) { return b.instrumen === l.jenis; });

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return gagal_('Server sedang sibuk, coba lagi beberapa detik.');
  try {
    var ss = bukaHasil_(), sh = sheetIsian_(ss, l.jenis), lama = bacaIsian_(ss, l) || { status: 'draft', jawaban: {}, responden: [], petugasHadir: [] };
    var pilih = function (k) { return p[k] === undefined ? lama[k] : p[k]; };

    var jawaban = {}, kiriman = p.jawaban || {};
    bankJenis.forEach(function (b) {
      var v = kiriman[b.idButir] === undefined ? lama.jawaban[b.idButir] : kiriman[b.idButir];
      jawaban[b.idButir] = kosong_(v) ? '' : String(v);
    });
    var hit = Aturan.hitung(m.bank, l, jawaban);
    var tanggal = normalTanggal_(pilih('tanggalPelaksanaan'));
    var petugas = (pilih('petugasHadir') || []).map(teks_).filter(function (x) { return x; });
    var responden = (pilih('responden') || []).map(function (r) { return { nama: teks_(r.nama), peran: teks_(r.peran) }; })
      .filter(function (r) { return r.nama || r.peran; });

    var kurang = hit.kurang.map(function (k) { return k.label; });
    if (!responden.length || responden.some(function (r) { return !r.nama || !r.peran; })) kurang.unshift('Responden: nama dan peran');
    if (!petugas.length) kurang.unshift('Petugas yang hadir');
    if (!tanggal) kurang.unshift('Tanggal pelaksanaan');

    // Isian yang sudah selesai tidak turun menjadi draft oleh simpan otomatis, kecuali ada bagian wajib yang dikosongkan.
    var mintaSelesai = teks_(p.status) === 'selesai';
    var status = !kurang.length && (mintaSelesai || lama.status === 'selesai') ? 'selesai' : 'draft';

    var sekarang = waktuSekarang_(), kode = kodeRef_(l.idLokus);
    var nilai = {
      'Kode Referensi': kode, 'Status': status === 'selesai' ? 'Selesai' : 'Draft', 'Butir Terisi': String(hit.terisi), 'Total Butir': String(hit.total),
      'Persen': String(hit.total ? Math.round(hit.terisi / hit.total * 100) : 0), 'Jenis': l.jenis, 'ID Tim': l.idTim, 'Provinsi': l.provinsi,
      'Kab/Kota': l.kabKota, 'ID Lokus': l.idLokus, 'NPSN': l.npsn, 'Nama Lokus': l.nama, 'Tanggal Pelaksanaan': tanggal,
      'Petugas Hadir': petugas.join('; '), 'Pendamping Dinas': teks_(pilih('pendampingNama')), 'Instansi Pendamping': teks_(pilih('pendampingInstansi')),
      'Jumlah Responden': String(responden.length), 'Dibuat': lama.dibuat || sekarang, 'Diperbarui': sekarang
    };
    for (var id in jawaban) nilai[id] = jawaban[id];
    pastikanKolom_(sh, bankJenis.map(function (b) { return b.idButir; }));
    tulisBaris_(sh, kode, nilai);
    if (p.responden !== undefined) tulisResponden_(ss, kode, l, responden);
    SpreadsheetApp.flush();

    var hasil = bacaIsian_(ss, l);
    // Isian tetap tersimpan sebagai draft walau belum bisa diselesaikan.
    if (mintaSelesai && kurang.length) return gagal_('Tersimpan sebagai draft. Masih ada ' + kurang.length + ' bagian yang belum lengkap.', { kurang: kurang, isian: hasil });
    return ok_(hasil);
  } finally {
    lock.releaseLock();
  }
}

// Tulis satu baris berdasarkan judul kolom. Kolom yang tidak ada di `nilai` dibiarkan.
function tulisBaris_(sh, kunci, nilai) {
  var h = indeksHeader_(sh), r = cariBaris_(sh, kunci), ada = r > 0;
  if (!ada) { r = sh.getLastRow() + 1; pastikanUkuran_(sh, r, h.daftar.length); }
  var rentang = sh.getRange(r, 1, 1, h.daftar.length), lama = ada ? rentang.getValues()[0] : [];
  rentang.setNumberFormat('@').setValues([h.daftar.map(function (judul, i) {
    return nilai[judul] !== undefined ? aman_(nilai[judul]) : (ada ? lama[i] : '');
  })]);
}

function tulisResponden_(ss, kode, l, responden) {
  var sh = pastikanSheet_(ss, CFG.SHEET.RESPONDEN, CFG.KOLOM_RESPONDEN), n = sh.getLastRow(), lebar = CFG.KOLOM_RESPONDEN.length;
  var lain = n < 2 ? [] : sh.getRange(2, 1, n - 1, lebar).getValues().filter(function (b) { return teks_(b[0]) && teks_(b[0]) !== kode; });
  var semua = lain.concat(responden.map(function (r, i) {
    return [kode, l.jenis, l.idLokus, l.nama, String(i + 1), aman_(r.nama), aman_(r.peran)];
  }));
  pastikanUkuran_(sh, Math.max(semua.length + 1, n), lebar);
  // Ditulis sekali jalan, sisa baris lama dikosongkan, agar data responden lain tidak sempat hilang bila proses terputus.
  while (semua.length < n - 1) semua.push(CFG.KOLOM_RESPONDEN.map(function () { return ''; }));
  if (semua.length) sh.getRange(2, 1, semua.length, lebar).setNumberFormat('@').setValues(semua);
}
