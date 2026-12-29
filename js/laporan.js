// Menyusun laporan Word per tim dari isian yang tersimpan. Jawaban masuk apa adanya, tanpa diringkas.
var Laporan = (function () {
  var KOSONG = '......';
  function isi(v) { return Aturan.kosong(v) ? KOSONG : String(v).trim(); }
  function baris(v) {
    var b = String(v || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(function (x) { return x; });
    return b.length ? b : [KOSONG];
  }
  function unik(arr) { return arr.filter(function (x, i) { return x && arr.indexOf(x) === i; }); }
  function tanpaKode(s) { return String(s || '').replace(/^(\d+\.[A-Z]|[A-Z])\s+/, ''); }

  function tanggalPanjang(iso) {
    var bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    return m ? Number(m[3]) + ' ' + bulan[Number(m[2]) - 1] + ' ' + m[1] : isi(iso);
  }

  function susunBagian(bank, l, jawaban) {
    var bagian = [], peta = {}, belumPasti = kinerjaBelumPasti(l);
    var adaKinerja = bank.some(function (b) { return b.khususKinerja && !Aturan.kosong(jawaban[b.idButir]); });
    bank.filter(function (b) { return b.instrumen === l.jenis && b.bagian !== 'Kehadiran'; }).forEach(function (b) {
      var g = peta[b.bagian];
      if (!g) { g = peta[b.bagian] = { huruf: String.fromCharCode(65 + bagian.length), nama: tanpaKode(b.bagian), catatan: '', sub: [] }; bagian.push(g); }
      if (b.khususKinerja && l.penerimaKinerja !== 'Ya' && !(belumPasti && adaKinerja)) {
        g.catatan = belumPasti ? 'Status penerima BOS Kinerja 2026 sekolah ini belum diketahui.' : 'Sekolah ini bukan penerima BOS Kinerja 2026.';
        return;
      }
      var s = g.sub[g.sub.length - 1];
      if (!s || s.kunci !== b.sub) { s = { kunci: b.sub, no: g.sub.length + 1, nama: tanpaKode(b.sub), butir: [] }; g.sub.push(s); }
      s.butir.push({ pertanyaan: b.pertanyaan, jawaban: baris(jawaban[b.idButir]) });
    });
    return bagian;
  }

  // master: hasil getMaster; tim: objek tim; laporan: isian halaman laporan; isian: {idLokus: isian|null}; lokus: daftar lokus yang dimuat
  function data(master, tim, laporan, isian, lokus) {
    var instansi = {}, hadir = tim.petugas.slice(), noSekolah = 0;
    master.petugas.forEach(function (p) { instansi[p.nama] = p.instansi; });
    lokus.forEach(function (l) { ((isian[l.idLokus] || {}).petugasHadir || []).forEach(function (p) { hadir.push(p); }); });
    return {
      petugas: unik(hadir).map(function (n) { return { nama: n, instansi: isi(instansi[n]) }; }),
      tahap: isi(laporan.tahap), waktu: isi(laporan.waktu), alamat: isi(laporan.alamat),
      tempat: lokus.map(function (l) { return l.nama; }).join(', '),
      kota: unik(lokus.map(function (l) { return l.kabKota; })).join(', '), provinsi: unik(lokus.map(function (l) { return l.provinsi; })).join(', '),
      pendampingNama: isi(laporan.pendampingNama), pendampingInstansi: isi(laporan.pendampingInstansi),
      lokasi: lokus.map(function (l) {
        return { label: l.jenis === 'Sekolah' ? 'Pendampingan Sekolah ' + (++noSekolah) : 'Wawancara ' + (l.jenis === 'Dinas' ? 'Dinas' : 'BPMP/BBPMP'), nama: l.nama };
      }),
      lokus: lokus.map(function (l) {
        var x = isian[l.idLokus] || { jawaban: {}, responden: [] };
        var tempat = master.bank.filter(function (b) { return b.instrumen === l.jenis && b.sub === 'Tempat wawancara'; }).map(function (b) { return x.jawaban[b.idButir]; })[0];
        return {
          judul: (l.jenis === 'Sekolah' ? 'Hasil Kegiatan FGD ' : 'Hasil Wawancara ') + l.nama,
          lokasi: (Aturan.kosong(tempat) || tempat === l.nama ? '' : String(tempat).trim() + ', ') + l.kabKota + ', ' + l.provinsi + (l.npsn ? ' (NPSN ' + l.npsn + ')' : ''),
          tanggal: tanggalPanjang(x.tanggalPelaksanaan),
          responden: x.responden.length ? x.responden.map(function (r) { return r.nama + ' (' + r.peran + ')'; }).join(', ') : KOSONG,
          bagian: susunBagian(master.bank, l, x.jawaban)
        };
      }),
      temuan: baris(laporan.temuan), rekomendasi: baris(laporan.rekomendasi)
    };
  }

  // templat: ArrayBuffer templat/laporan.docx. Mengembalikan Blob (atau tipe lain untuk uji).
  function word(templat, isiData, tipe) {
    var doc = new window.docxtemplater(new window.PizZip(templat), { paragraphLoop: true, linebreaks: true });
    doc.render(isiData);
    return doc.getZip().generate({ type: tipe || 'blob', compression: 'DEFLATE',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  return { data: data, word: word };
})();
