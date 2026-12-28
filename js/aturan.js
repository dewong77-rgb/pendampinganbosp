// Aturan instrumen. Isi file ini sama persis di browser (js/aturan.js) dan Apps Script (apps-script/Aturan.gs),
// supaya hitungan butir terisi dan butir wajib identik di dua sisi. Ubah keduanya bersamaan.
var Aturan = (function () {
  function kosong(v) { return v === undefined || v === null || String(v).trim() === ''; }

  // Butir yang berlaku untuk satu lokus. Butir khusus BOS Kinerja hanya untuk sekolah penerima.
  function butirLokus(bank, lokus) {
    return bank.filter(function (b) {
      return b.instrumen === lokus.jenis && (!b.khususKinerja || lokus.penerimaKinerja === 'Ya');
    });
  }

  function hitung(bank, lokus, jawaban) {
    var butir = butirLokus(bank, lokus), terisi = 0, kurang = [];
    butir.forEach(function (b) {
      if (!kosong((jawaban || {})[b.idButir])) terisi++;
      else if (b.wajib) kurang.push({ id: b.idButir, label: b.pertanyaan });
    });
    return { butir: butir, terisi: terisi, total: butir.length, kurang: kurang };
  }

  // Langkah pengisian: sekolah per sub bagian (1.A, 1.B, ...), dinas dan BPMP per bagian (A, B, ...).
  function langkah(b) {
    var m = /^(\d+\.[A-Z])\s+(.*)$/.exec(b.sub) || /^([A-Z])\s+(.*)$/.exec(b.bagian);
    return m ? { kode: m[1], judul: m[2] } : { kode: '', judul: b.sub || b.bagian };
  }

  return { kosong: kosong, butirLokus: butirLokus, hitung: hitung, langkah: langkah };
})();
