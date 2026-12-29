var $app = document.getElementById('app');
var F = null; // isian lokus yang sedang dibuka
var K = { draft: 'bosp27_draft_', laporan: 'bosp27_laporan_', last: 'bosp27_last', hadir: 'bosp27_hadir', ringkas: 'bosp27_ringkas' };
var JENIS = { Sekolah: 'Satuan pendidikan', Dinas: 'Dinas pendidikan', BPMP: 'BPMP/BBPMP' };

// ------------------------------------------------------------ router
var tiketRute = 0; // hasil muat yang terlambat tidak boleh menimpa halaman yang sudah berganti
function rute() {
  var p = location.hash.replace(/^#\/?/, '').split('/'), arg = p[1] ? decodeURIComponent(p[1]) : '';
  tiketRute++;
  if (F && F.kotor) { simpanDraftLokal(F); kirimOtomatis(F); }
  F = null;
  window.scrollTo(0, 0);
  $app.oninput = $app.onchange = $app.onclick = null;
  var tab = ['laporan', 'progres', 'panduan'].indexOf(p[0]) >= 0 ? p[0] : 'isi';
  document.querySelectorAll('[data-nav]').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-nav') === tab); });
  if (p[0] === 'isi' && arg) return tampilForm(arg);
  if (p[0] === 'selesai' && arg) return tampilSelesai(arg);
  if (p[0] === 'laporan') return arg ? tampilLaporan(arg) : tampilDaftarLaporan();
  if (p[0] === 'progres') return tampilProgres();
  if (p[0] === 'panduan') return tampilPanduan();
  return tampilBeranda();
}
function muat(teks) { $app.innerHTML = '<div class="muat"><div class="putar"></div><p>' + esc(teks) + '</p></div>'; }
function galat(pesan, ulang) {
  var perluUrl = /Alamat server belum diatur/.test(String(pesan));
  $app.innerHTML = '<div class="kartu galat-kotak"><h2>Belum bisa dimuat</h2><p>' + esc(pesan) + '</p>' +
    (perluUrl ? '<label class="lbl">Untuk koordinator: URL Web App Apps Script (sementara, hanya di perangkat ini)</label>' +
      '<input class="input" id="urlSementara" placeholder="https://script.google.com/macros/s/.../exec">' : '') +
    '<button class="btn utama" id="btnUlang">' + (perluUrl ? 'Simpan dan coba lagi' : 'Coba lagi') + '</button></div>';
  document.getElementById('btnUlang').onclick = function () {
    var inp = document.getElementById('urlSementara');
    if (inp && inp.value.trim()) { try { localStorage.setItem('bosp27_base_url', inp.value.trim()); } catch (e) { /* abaikan */ } }
    ulang();
  };
}
// Jalankan pemuatan data; null bila gagal atau pengguna sudah pindah halaman.
async function ambilUntukHalaman(teks, janji, ulang) {
  var tiket = tiketRute;
  muat(teks);
  try {
    var hasil = await janji();
    return tiket === tiketRute ? hasil : null;
  } catch (e) {
    if (tiket === tiketRute) galat(e.message, ulang);
    return null;
  }
}
window.addEventListener('hashchange', rute);

function lokusDari(m, id) { return m.lokus.filter(function (x) { return x.idLokus === id; })[0] || null; }
function timDari(m, id) { return m.tim.filter(function (t) { return t.idTim === id; })[0] || null; }
function lokusTim(m, id) { return m.lokus.filter(function (x) { return x.idTim === id; }); }
function unikUrut(arr) { return Array.from(new Set(arr)).sort(function (x, y) { return x.localeCompare(y); }); }
function lencana(s) {
  if (!s) return '';
  if (s.status === 'selesai') return '<span class="lencana ok">Selesai</span>';
  if (s.status === 'draft') return '<span class="lencana sedang">Draft ' + s.butirTerisi + ' dari ' + s.totalButir + '</span>';
  return '<span class="lencana">Belum mulai</span>';
}

// ------------------------------------------------------------ beranda
async function tampilBeranda() {
  var m = await ambilUntukHalaman('Memuat daftar lokus...', ambilMaster, tampilBeranda);
  if (!m) return;
  var tiket = tiketRute, status = {}, last = bacaLokal(K.last) || {}, prov = last.prov || '', kab = last.kab || '';
  var provList = Array.from(new Set(m.lokus.map(function (s) { return s.provinsi; })));

  function gambar() {
    if (provList.indexOf(prov) < 0) prov = provList[0];
    var lokProv = m.lokus.filter(function (s) { return s.provinsi === prov; });
    var kabList = unikUrut(lokProv.map(function (s) { return s.kabKota; }));
    if (kabList.indexOf(kab) < 0) kab = '';
    simpanLokal(K.last, { prov: prov, kab: kab });
    var daftar = lokProv.filter(function (s) { return s.kabKota === kab; }), t = daftar.length ? timDari(m, daftar[0].idTim) : null;
    var pilih = '<div class="kartu"><h2>Pilih tim Anda</h2><p class="kecil">Cukup sekali. HP ini akan mengingatnya. Baru pertama kali? <a href="#/panduan">Baca panduan singkat</a>.</p><div class="seg">' +
      provList.map(function (p) { return '<button class="' + (p === prov ? 'aktif' : '') + '" data-prov="' + esc(p) + '"><b>' + esc(p) + '</b></button>'; }).join('') + '</div>' +
      kabList.map(function (x) {
        var arr = lokProv.filter(function (s) { return s.kabKota === x; }), tm = timDari(m, arr[0].idTim);
        return '<button class="pilih-tim" data-kab="' + esc(x) + '"><b>' + esc(x) + '</b><span>' + arr.length + ' lokus</span><small>' + esc(tm ? tm.petugas.join(', ') : '') + '</small></button>';
      }).join('') + '</div>';
    var terpilih = '<div class="kartu tim-aktif"><div><b>' + esc(kab) + '</b><div class="kecil">' + esc(prov) + (t ? '<br>' + esc(t.petugas.join(', ')) : '') + '</div></div><button class="btn" id="gantiTim">Ganti</button></div>' +
      '<h2 class="judul-luar">Pilih lokus yang dikunjungi</h2>';
    $app.innerHTML = (daftar.length ? terpilih : pilih) +
      daftar.map(function (s) {
        return '<a class="kartu lokus" href="#/isi/' + encodeURIComponent(s.idLokus) + '"><div><b>' + esc(s.nama) + '</b><div class="kecil">' +
          (s.jenis === 'Sekolah' ? 'NPSN ' + esc(s.npsn) + (s.penerimaKinerja === 'Ya' ? ' · Penerima BOS Kinerja' : kinerjaBelumPasti(s) ? ' · Data realisasi belum tersedia' : '') : '<span class="lencana upt">' + esc(JENIS[s.jenis]) + '</span>') +
          '</div></div><div class="kanan">' + lencana(status[s.idLokus]) + (bacaLokal(K.draft + s.idLokus) ? ' <span class="lencana info">Belum terkirim</span>' : '') + '</div></a>';
      }).join('') +
      (t ? '<a class="btn besar" href="#/laporan/' + encodeURIComponent(t.idTim) + '">Laporan Word tim ini</a>' : '') +
      '<p class="kecil tengah"><a href="#" id="muatUlang">Muat ulang data lokus dan petugas</a></p>';
    $app.querySelectorAll('[data-prov]').forEach(function (b) { b.onclick = function () { prov = b.getAttribute('data-prov'); kab = ''; gambar(); }; });
    $app.querySelectorAll('[data-kab]').forEach(function (b) { b.onclick = function () { kab = b.getAttribute('data-kab'); gambar(); window.scrollTo(0, 0); }; });
    if (daftar.length) document.getElementById('gantiTim').onclick = function () { kab = ''; gambar(); };
    document.getElementById('muatUlang').onclick = async function (e) {
      e.preventDefault(); muat('Memuat ulang...');
      try { await apiGet('bersihkanCache'); await ambilMaster(true); toast('Data diperbarui'); } catch (er) { toast(er.message, 'galat'); }
      if (tiket === tiketRute) tampilBeranda();
    };
  }
  gambar();
  // Lokus bisa diganti koordinator sewaktu-waktu. Daftar tampil dulu dari simpanan HP, lalu dicocokkan dengan server.
  ambilMaster(true).then(function (baru) {
    if (JSON.stringify(baru.lokus) === JSON.stringify(m.lokus) && JSON.stringify(baru.tim) === JSON.stringify(m.tim)) return;
    m = baru; provList = Array.from(new Set(m.lokus.map(function (s) { return s.provinsi; })));
    if (tiket === tiketRute) { gambar(); toast('Daftar lokus diperbarui'); }
  }).catch(function (e) { console.warn('segarkan daftar lokus', e); });
  // Tunggu kiriman yang masih berjalan supaya status lokus yang baru ditinggalkan sudah benar.
  antrean.then(apiGetProgress).then(function (p) {
    p.lokus.forEach(function (s) { status[s.idLokus] = s; });
    if (tiket === tiketRute) gambar();
  }).catch(function (e) { console.error('progres beranda', e); });
}

// ------------------------------------------------------------ isian: data
// F.isi: seluruh isian. F.ubah: kunci yang berubah dan belum diterima server ('responden', 'j:S-01', ...).
// Hanya F.ubah yang dikirim, supaya dua petugas di lokus yang sama tidak saling menimpa.
var BIDANG = ['tanggalPelaksanaan', 'petugasHadir', 'pendampingNama', 'pendampingInstansi', 'responden'];
function isiKosong() { return { tanggalPelaksanaan: '', petugasHadir: [], pendampingNama: '', pendampingInstansi: '', responden: [], jawaban: {} }; }
function ambilNilai(isi, k) { return k.indexOf('j:') === 0 ? isi.jawaban[k.slice(2)] || '' : isi[k]; }
function setNilai(isi, k, v) { if (k.indexOf('j:') === 0) isi.jawaban[k.slice(2)] = v; else isi[k] = v; }
function salin(x) { return JSON.parse(JSON.stringify(x)); }

// Terapkan isian server, kecuali bagian yang masih berubah di perangkat ini.
// `dikirim`: kunci yang baru saja dikirim dari sini. Nilainya tetap yang di layar, karena server merapikan baris kosong.
function terapkanServer(f, server, dikirim) {
  function lewati(k) { return f.ubah[k] || (dikirim || []).indexOf(k) >= 0; }
  f.status = server.status; f.adaServer = true;
  BIDANG.forEach(function (k) { if (!lewati(k)) f.isi[k] = salin(server[k] === undefined ? f.isi[k] : server[k]); });
  for (var id in server.jawaban) if (!lewati('j:' + id)) f.isi.jawaban[id] = server.jawaban[id];
}

async function tampilForm(id) {
  var kabar = '', server = null;
  var m = await ambilUntukHalaman('Membuka isian...', async function () {
    var x = await ambilMaster();
    if (!lokusDari(x, id)) throw new Error('Lokus ' + id + ' tidak ditemukan. Muat ulang data lokus di beranda.');
    try { server = await apiGetIsian(id); } catch (e) { kabar = 'Isian di server belum bisa dibaca. Yang tampil dari perangkat ini. (' + e.message + ')'; }
    return x;
  }, function () { tampilForm(id); });
  if (!m) return;
  var s = lokusDari(m, id), tim = timDari(m, s.idTim), lokal = bacaLokal(K.draft + id);
  F = { id: id, s: s, m: m, tim: tim, isi: isiKosong(), ubah: {}, kotor: false, status: 'baru', adaServer: false, step: 0, petugasLain: false, kabar: kabar, langkah: susunLangkah(m, s) };
  if (lokal) {
    F.isi = lokal.isi; F.ubah = lokal.ubah; F.kotor = true;
    F.kabar = (kabar ? kabar + ' ' : '') + 'Isian yang belum terkirim dari perangkat ini dimuat kembali.';
  }
  if (server) terapkanServer(F, server);
  else if (!lokal) {
    var lalu = bacaLokal(K.hadir) || {}, setim = lalu.idTim === s.idTim;
    F.isi.tanggalPelaksanaan = hariIni(); F.ubah.tanggalPelaksanaan = 1;
    if (setim) {
      F.isi.petugasHadir = lalu.petugas; F.isi.pendampingNama = lalu.nama; F.isi.pendampingInstansi = lalu.instansi;
      F.ubah.petugasHadir = F.ubah.pendampingNama = F.ubah.pendampingInstansi = 1;
      F.kabar = (kabar ? kabar + ' ' : '') + 'Petugas dan pendamping disalin dari lokus sebelumnya. Periksa lagi.';
    }
  }
  // Tempat wawancara diisi awal dengan nama kantornya, petugas tinggal mengganti bila berbeda.
  F.langkah[0].butir.forEach(function (b) {
    if (b.sub === 'Tempat wawancara' && kosong(F.isi.jawaban[b.idButir])) { F.isi.jawaban[b.idButir] = s.nama; F.ubah['j:' + b.idButir] = 1; }
  });
  // Isian yang pernah dibuka dilanjutkan dari bagian pertama yang belum lengkap.
  if (server || lokal) {
    while (F.step < F.langkah.length - 1 && langkahLengkap(F.langkah[F.step])) F.step++;
    if (F.step && !F.kabar && F.status !== 'selesai') F.kabar = 'Dilanjutkan dari bagian yang belum lengkap.';
  }
  gambarForm();
}

function susunLangkah(m, s) {
  // Satu langkah per bagian instrumen, sama dengan urutan dokumen. Bagian Kehadiran menyatu dengan langkah pertama.
  var l = [{ id: 'hadir', judul: 'Kehadiran', butir: [] }];
  var butir = Aturan.butirLokus(m.bank, s);
  // Status penerima belum diketahui: pertanyaan BOS Kinerja tetap bisa diisi, tetapi tidak wajib.
  if (kinerjaBelumPasti(s)) butir = butir.concat(m.bank.filter(function (b) { return b.instrumen === s.jenis && b.khususKinerja; }).map(function (b) { return Object.assign({}, b, { wajib: false }); }));
  butir.forEach(function (b) {
    if (b.bagian === 'Kehadiran') return l[0].butir.push(b);
    var akhir = l[l.length - 1];
    if (akhir.id !== b.bagian) { akhir = { id: b.bagian, judul: b.bagian.replace(/^[A-Z]\s+/, ''), butir: [] }; l.push(akhir); }
    akhir.butir.push(b);
  });
  l.push({ id: 'periksa', judul: 'Periksa dan kirim' });
  return l;
}
function hitungF() { return Aturan.hitung(F.m.bank, F.s, F.isi.jawaban); }
function kurangHadir() {
  var k = [], i = F.isi;
  if (!i.tanggalPelaksanaan) k.push('Tanggal pelaksanaan');
  if (!i.petugasHadir.length) k.push('Petugas yang hadir');
  if (!i.responden.length) k.push('Minimal satu responden');
  i.responden.forEach(function (r, n) { if (kosong(r.nama) || kosong(r.peran)) k.push('Responden ke-' + (n + 1) + ': nama dan peran'); });
  return k;
}
// Hijau hanya bila ada isinya. Bagian yang seluruhnya tidak wajib tidak ditandai lengkap selama masih kosong.
function langkahHijau(l) { return langkahLengkap(l) && (l.id === 'hadir' || l.butir.some(function (b) { return !kosong(F.isi.jawaban[b.idButir]); })); }
function kekurangan() {
  var k = kurangHadir().map(function (x) { return { label: x, langkah: 0 }; });
  hitungF().kurang.forEach(function (x) {
    for (var i = 0; i < F.langkah.length; i++)
      if ((F.langkah[i].butir || []).some(function (b) { return b.idButir === x.id; })) k.push({ label: x.label, langkah: i, butir: x.id, nomor: F.langkah[i].id === 'hadir' ? 0 : F.langkah[i].butir.filter(function (b) { return b.idButir === x.id; })[0].nomor });
  });
  return k;
}
function langkahLengkap(l) {
  if (l.id === 'hadir' && kurangHadir().length) return false;
  return !!l.butir && l.butir.every(function (b) { return !b.wajib || !kosong(F.isi.jawaban[b.idButir]); });
}

function labelLangkah(l) {
  if (l.id === 'periksa') return 'Kirim';
  if (l.id === 'hadir') return 'Kehadiran';
  return l.judul + ' <small>' + l.butir.filter(function (b) { return !kosong(F.isi.jawaban[b.idButir]); }).length + '/' + l.butir.length + '</small>';
}

// ------------------------------------------------------------ isian: tampilan
function htmlPegangan(jenis) {
  var p = PEGANGAN[jenis];
  return '<p><b>' + esc(p.judul) + '</b></p>' + (p.dasar ? '<p class="kecil">' + esc(p.dasar) + '</p>' : '') +
    '<ul class="pegangan">' + p.butir.map(function (x) { return '<li><b>' + esc(x[0]) + '.</b> ' + esc(x[1]) + '</li>'; }).join('') + '</ul>';
}
function htmlProfil() {
  var s = F.s, h = '<details class="kartu profil"><summary>';
  if (s.jenis !== 'Sekolah') {
    return h + 'Pegangan petugas</summary><div class="profil-isi"><p>Untuk setiap pertanyaan: sampaikan data, minta konfirmasi, lalu tanyakan tindak lanjutnya.</p>' +
      '<p class="kecil">Data yang tampil hanya untuk ' + esc(s.provinsi) + ', posisi 23 Desember 2026 kecuali disebut lain. Minta angka terbaru bila narasumber memilikinya. Tulis semua jawaban, termasuk angka yang perlu diperbaiki dan tindak lanjut yang disebutkan. Panduan ini tidak dibagikan kepada narasumber.</p>' + htmlPegangan(s.jenis) + '</div></details>';
  }
  function baris(nama, pagu, real) {
    return '<tr><td>' + nama + '</td><td>' + esc(ribuan(pagu)) + '</td><td>' + esc(ribuan(real)) + '</td><td><b>' + esc(persen(real, pagu)) + '</b></td></tr>';
  }
  function status(v) { return kosong(v) ? '' : '<span class="lencana ' + (/sudah/i.test(v) ? 'ok' : 'sedang') + '">' + esc(v) + '</span>'; }
  var kin = s.penerimaKinerja === 'Ya';
  if (kosong(s.paguReguler)) {
    return h + 'Profil sekolah <span class="kecil">Data realisasi belum tersedia</span></summary><div class="profil-isi"><p>Pagu, realisasi, status RKAS, dan status BKU sekolah ini belum ada di data. Tanyakan langsung ke sekolah, lalu catat di jawaban.</p>' + htmlPegangan('Sekolah') + '</div></details>';
  }
  return h + 'Profil sekolah <span class="kecil">Realisasi Reguler ' + esc(persen(s.realisasiReguler, s.paguReguler) || '-') + (kin ? ', Kinerja ' + esc(persen(s.realisasiKinerja, s.paguKinerja) || '-') : '') + '</span></summary><div class="profil-isi"><table class="tabel-kecil"><thead><tr><th></th><th>Pagu (Rp)</th><th>Realisasi (Rp)</th><th>%</th></tr></thead><tbody>' +
    baris('BOS Reguler', s.paguReguler, s.realisasiReguler) + (kin ? baris('BOS Kinerja', s.paguKinerja, s.realisasiKinerja) : '') + '</tbody></table>' +
    '<div class="chips-profil">' + (kin ? status(s.statusRkas) + status(s.statusBku) : '<span class="lencana">Bukan penerima BOS Kinerja</span>') + '</div>' +
    (s.kegiatanSebelumnya ? '<p class="kecil">Pernah dikunjungi: ' + esc(s.kegiatanSebelumnya) + '</p>' : '') +
    '<p class="kecil">Sumber: Dapomart, 23 Desember 2026. Pakai sebagai bahan konfirmasi, bukan jawaban.</p>' + htmlPegangan('Sekolah') + '</div></details>';
}

function teksTerisi(hit) {
  return hit.terisi + ' dari ' + hit.total + ' isian terisi' + (F.status === 'selesai' ? ' · sudah dikirim selesai' : '');
}
function gambarForm() {
  var hit = hitungF(), l = F.langkah[F.step], n = F.langkah.length, s = F.s;
  $app.innerHTML = '<div class="kepala-form"><a href="#/" class="kembali">Ganti lokus</a><div class="nama-lokus">' + esc(s.nama) + '</div>' +
    '<div class="kecil">' + (s.npsn ? 'NPSN ' + esc(s.npsn) : esc(JENIS[s.jenis])) + ' · ' + esc(s.kabKota) + ' · ' + esc(s.provinsi) + '</div>' +
    '<div class="bar"><div style="width:' + (hit.total ? hit.terisi / hit.total * 100 : 0) + '%"></div></div><div class="kecil" id="infoTerisi">' + teksTerisi(hit) + '</div>' +
    '<div class="titik">' + F.langkah.map(function (x, i) {
      return '<button class="' + (i === F.step ? 'aktif ' : '') + (langkahHijau(x) ? 'lengkap' : '') + '" data-ke="' + i + '"' + (i === F.step ? ' aria-current="step"' : '') + '>' + labelLangkah(x) + '</button>';
    }).join('') + '</div></div>' + htmlProfil() + (F.kabar ? '<div class="info">' + esc(F.kabar) + '</div>' : '') +
    '<div class="kartu" id="kartuIsi"><div class="kecil">Langkah ' + (F.step + 1) + ' dari ' + n + '</div><h2>' + esc(l.judul) + '</h2>' +
    (l.id === 'hadir' ? htmlHadir() : l.id === 'periksa' ? htmlPeriksa(hit) : htmlBagian(l)) + '</div>' +
    '<div class="navbawah"><div class="status-simpan" id="statusSimpan" role="status"></div><button class="btn" data-aksi="mundur"' + (F.step ? '' : ' disabled') + '>Kembali</button><button class="btn" data-aksi="draft">Simpan</button>' +
    (F.step < n - 1 ? '<button class="btn utama" data-aksi="maju">Lanjut</button>' : '') + '</div>';
  pasangForm();
  document.querySelectorAll('textarea').forEach(tinggiOtomatis);
  tampilStatus();
}
function tampilStatus() {
  var el = document.getElementById('statusSimpan');
  if (!el || !F) return;
  var x = F.mengirim ? ['Menyimpan...', ''] : F.gagal ? ['Belum terkirim, aman di HP ini. Dicoba lagi otomatis.', 'gagal'] :
    F.kotor ? ['Perubahan tersimpan di HP, segera dikirim', ''] : F.jamSimpan ? ['Tersimpan di server pukul ' + F.jamSimpan, 'ok'] : ['Isian tersimpan otomatis', ''];
  el.textContent = x[0]; el.className = 'status-simpan ' + x[1];
}
function tinggiOtomatis(t) { t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight + 2, 96) + 'px'; }

// Pertanyaan satu bagian, dengan judul sub bagian seperti di dokumen instrumen.
function htmlBagian(l) {
  var ringkas = !!bacaLokal(K.ringkas), sub = '';
  var opsional = l.butir.every(function (b) { return b.khususKinerja && !b.wajib; });
  return (opsional ? '<div class="info">Status penerima BOS Kinerja sekolah ini belum diketahui. Isi bagian ini bila sekolah menerima BOS Kinerja 2026. Bila tidak, lewati saja.</div>' : '') +
    '<div class="mode"><span>Pendalaman</span><button data-ringkas="" class="' + (ringkas ? '' : 'aktif') + '">Tampilkan</button><button data-ringkas="1" class="' + (ringkas ? 'aktif' : '') + '">Ringkas</button></div>' +
    l.butir.map(function (b) {
      var judul = b.sub !== sub ? '<h3 class="sub">' + esc(b.sub.replace(/^\d+\.([A-Z])\s+/, '$1. ')) + '</h3>' : '';
      sub = b.sub;
      return judul + htmlButir(b, ringkas);
    }).join('');
}

function htmlHadir() {
  var i = F.isi, tim = F.tim ? F.tim.petugas : [];
  var daftar = tim.concat(i.petugasHadir.filter(function (p) { return tim.indexOf(p) < 0; }));
  var sisa = F.m.petugas.filter(function (p) { return daftar.indexOf(p.nama) < 0; });
  return '<label class="lbl" for="tgl">Tanggal pelaksanaan</label><input type="date" id="tgl" class="input" data-f="tanggalPelaksanaan" value="' + esc(i.tanggalPelaksanaan) + '">' +
    F.langkah[0].butir.map(function (b) { return '<label class="lbl" for="b_' + esc(b.idButir) + '">' + esc(b.pertanyaan) + '</label>' + inputButir(b); }).join('') +
    '<div class="lbl">Petugas yang hadir</div>' + (tim.length > 1 && tim.some(function (p) { return i.petugasHadir.indexOf(p) < 0; }) ? '<button class="chip" data-aksi="semuaHadir">Semua anggota tim hadir</button>' : '') + '<div class="cek-daftar">' + daftar.map(function (p) {
      return '<label class="cek"><input type="checkbox" data-petugas="' + esc(p) + '"' + (i.petugasHadir.indexOf(p) >= 0 ? ' checked' : '') + '><span>' + esc(p) + '</span></label>';
    }).join('') + '</div><select class="input" data-pilpetugas aria-label="Tambah petugas"><option value="">+ Tambah petugas dari tim lain...</option>' +
    sisa.map(function (p) { return '<option>' + esc(p.nama) + '</option>'; }).join('') + '<option value="__lain">Petugas lain (ketik sendiri)</option></select>' +
    (F.petugasLain ? '<div class="baris"><input class="input" id="petugasBaru" placeholder="Nama petugas"><button class="btn" data-aksi="tambahPetugas">Tambah</button></div>' : '') +
    '<div class="lbl">Pendamping dari Dinas atau Cabang Dinas</div><input class="input" data-f="pendampingNama" aria-label="Nama pendamping" placeholder="Nama (kosongkan bila tidak ada)" value="' + esc(i.pendampingNama) + '">' +
    '<input class="input" data-f="pendampingInstansi" aria-label="Instansi pendamping" placeholder="Instansi, misalnya KCD Wilayah II" value="' + esc(i.pendampingInstansi) + '">' +
    '<div class="lbl">' + (F.s.jenis === 'Sekolah' ? 'Responden' : 'Narasumber') + '</div><p class="kecil">Ketuk peran, lalu ketik namanya.</p><div class="chips">' +
    peranBaku().map(function (o) { return '<button class="chip" data-aksi="tambahPeran" data-peran="' + esc(o) + '">+ ' + esc(o) + '</button>'; }).join('') +
    '<button class="chip" data-aksi="tambahPeran" data-peran="">+ Peran lain</button></div><div id="daftarResponden">' + htmlResponden() + '</div>';
}
function peranBaku() { return F.m.opsi['Peran Responden ' + F.s.jenis] || []; }
function htmlResponden() {
  if (!F.isi.responden.length) return '<p class="kosong-info">Belum ada yang dicatat.</p>';
  return F.isi.responden.map(function (r, i) {
    return '<div class="resp"><div class="resp-no">' + (i + 1) + '</div><div class="resp-isi"><input class="input" data-r="' + i + '" data-rf="nama" aria-label="Nama" placeholder="Nama" value="' + esc(r.nama) + '">' +
      '<input class="input" data-r="' + i + '" data-rf="peran" aria-label="Jabatan" placeholder="Jabatan" value="' + esc(r.peran) + '"></div>' +
      '<button class="hapus" data-aksi="hapusResp" data-i="' + i + '" aria-label="Hapus responden ' + (i + 1) + '">Hapus</button></div>';
  }).join('');
}

function daftarHtml(kelas, judul, arr) {
  return arr.length ? '<div class="' + kelas + '">' + (judul ? '<span>' + esc(judul) + '</span>' : '') + '<ul>' + arr.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div>' : '';
}
function htmlButir(b, ringkas) {
  var data = (b.data[F.s.provinsi] || []).slice(), sumber = /^\(.*\)$/.test(data[0] || '') ? ' ' + data.shift() : '';
  var bantu = daftarHtml('pendalaman', '', b.pendalaman) + daftarHtml('pendalaman', b.keterangan[0] || '', b.keterangan.slice(1));
  return '<div class="butir' + (kosong(F.isi.jawaban[b.idButir]) ? '' : ' terisi') + '"><label class="butir-teks" for="b_' + esc(b.idButir) + '"><span class="nomor">' + b.nomor + '</span><span>' + esc(b.pertanyaan) + (b.wajib ? '' : ' <i>(boleh dikosongkan)</i>') + '</span></label>' +
    daftarHtml('data-prov', 'Data ' + F.s.provinsi + sumber, data) + (b.cermati ? '<p class="cermati"><b>Cermati:</b> ' + esc(b.cermati) + '</p>' : '') +
    (bantu ? '<details class="bantu"' + (ringkas ? '' : ' open') + '><summary>' + (F.s.jenis === 'Sekolah' ? 'Pendalaman bila jawaban belum lengkap' : 'Gali lebih lanjut') + '</summary>' + bantu + '</details>' : '') +
    inputButir(b) + '</div>';
}
function inputButir(b) {
  var id = esc(b.idButir), v = F.isi.jawaban[b.idButir] || '', dasar = ' id="b_' + id + '" class="input" data-j="' + id + '"';
  if (b.tipe === 'Pilihan') return '<select' + dasar + '><option value="">Pilih...</option>' + (F.m.opsi[b.opsi] || []).map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
  if (b.tipe === 'Tanggal') return '<input type="date"' + dasar + ' value="' + esc(v) + '">';
  if (b.tipe === 'Angka') return '<input inputmode="decimal"' + dasar + ' value="' + esc(v) + '">';
  if (b.tipe === 'Teks Singkat') return '<input' + dasar + ' value="' + esc(v) + '">';
  return '<textarea' + dasar + ' placeholder="Tulis kesimpulan jawaban">' + esc(v) + '</textarea>' +
    '<button class="chip kecil-chip" data-aksi="tidakAda" data-id="' + id + '">' + (F.s.jenis === 'Sekolah' ? 'Responden' : 'Narasumber') + ' tidak punya jawaban</button>';
}

// Kehadiran disebut satu per satu, pertanyaan cukup nomornya per bagian supaya daftar tetap pendek.
function htmlKurang(k) {
  function tautan(x, teks) { return '<a href="#" data-ke="' + x.langkah + '" data-butir="' + esc(x.butir || '') + '">' + esc(teks) + '</a>'; }
  return F.langkah.map(function (l, i) {
    var arr = k.filter(function (x) { return x.langkah === i; });
    if (!arr.length) return '';
    if (!i) return arr.map(function (x) { return '<li>' + tautan(x, x.label) + '</li>'; }).join('');
    return '<li>' + esc(l.judul) + ', nomor:<div class="nomor-kurang">' + arr.map(function (x) { return tautan(x, x.nomor); }).join('') + '</div></li>';
  }).join('');
}
function htmlPeriksa(hit) {
  var k = kekurangan();
  return '<p>' + hit.terisi + ' dari ' + hit.total + ' isian terisi. Responden: ' + F.isi.responden.length + '. Petugas hadir: ' + F.isi.petugasHadir.length + '.</p>' +
    (k.length ? '<div class="peringatan"><b>' + k.length + ' bagian belum lengkap:</b><ul>' + htmlKurang(k) + '</ul></div>'
      : '<div class="info ok">Semua bagian wajib terisi. Periksa sekali lagi, lalu kirim.</div>') +
    '<button class="btn utama besar" data-aksi="kirim"' + (k.length ? ' disabled' : '') + '>' + (F.status === 'selesai' ? 'Simpan perubahan' : 'Kirim sebagai selesai') + '</button>' +
    (k.length ? '<p class="kecil">Belum lengkap? Tidak apa-apa, isian sudah tersimpan. Lanjutkan kapan saja, juga dari HP lain.</p>' : '');
}

// ------------------------------------------------------------ isian: interaksi
function simpanDraftLokal(f) {
  if (Object.keys(f.ubah).length && f.kotor) simpanLokal(K.draft + f.id, { isi: f.isi, ubah: f.ubah });
  else hapusLokal(K.draft + f.id);
}
var draftTunda = debounce(simpanDraftLokal, 400);
// Simpan otomatis ke server setelah petugas berhenti mengetik. Bila gagal, dicoba lagi sampai terkirim.
function kirimOtomatis(f) {
  if (F !== f || !f.kotor) return;
  simpanServer(f, 'draft').catch(function (er) { console.error('simpan otomatis', er); ulangTunda(f); });
}
var kirimTunda = debounce(kirimOtomatis, 12000), ulangTunda = debounce(kirimOtomatis, 30000);
window.addEventListener('online', function () { if (F) kirimOtomatis(F); });
document.addEventListener('visibilitychange', function () { if (document.hidden && F) { simpanDraftLokal(F); kirimOtomatis(F); } });
function ubah(k, v) {
  setNilai(F.isi, k, v); F.ubah[k] = 1; F.kotor = true;
  draftTunda(F); kirimTunda(F); tampilStatus();
  if (/^(petugasHadir|pendamping)/.test(k)) simpanLokal(K.hadir, { idTim: F.s.idTim, petugas: F.isi.petugasHadir, nama: F.isi.pendampingNama, instansi: F.isi.pendampingInstansi });
  var hit = hitungF();
  document.getElementById('infoTerisi').textContent = teksTerisi(hit);
  document.querySelector('.bar > div').style.width = (hit.total ? hit.terisi / hit.total * 100 : 0) + '%';
  document.querySelectorAll('.titik button').forEach(function (el, i) { el.classList.toggle('lengkap', langkahHijau(F.langkah[i])); el.innerHTML = labelLangkah(F.langkah[i]); });
}

function tandaiTerisi(el) { var b = el.closest('.butir'); if (b) b.classList.toggle('terisi', !kosong(el.value)); }
function pasangForm() {
  $app.oninput = function (e) {
    var el = e.target;
    if (el.hasAttribute('data-j')) { ubah('j:' + el.getAttribute('data-j'), el.value); tandaiTerisi(el); if (el.tagName === 'TEXTAREA') tinggiOtomatis(el); }
    else if (el.hasAttribute('data-f')) ubah(el.getAttribute('data-f'), el.value);
    else if (el.hasAttribute('data-r')) { F.isi.responden[Number(el.getAttribute('data-r'))][el.getAttribute('data-rf')] = el.value; ubah('responden', F.isi.responden); }
  };
  $app.onchange = function (e) {
    var el = e.target, p = F.isi.petugasHadir;
    if (el.hasAttribute('data-petugas')) {
      var n = el.getAttribute('data-petugas');
      ubah('petugasHadir', el.checked ? p.concat(n) : p.filter(function (x) { return x !== n; }));
    } else if (el.hasAttribute('data-pilpetugas') && el.value) {
      if (el.value === '__lain') F.petugasLain = true; else ubah('petugasHadir', p.concat(el.value));
      gambarForm();
      if (F.petugasLain) document.getElementById('petugasBaru').focus();
    }
  };
  $app.onclick = function (e) {
    var t = e.target.closest('[data-aksi],[data-ke],[data-ringkas]');
    if (!t) return;
    if (t.hasAttribute('data-ringkas')) {
      var ringkas = !!t.getAttribute('data-ringkas'); simpanLokal(K.ringkas, ringkas);
      document.querySelectorAll('.bantu').forEach(function (d) { d.open = !ringkas; });
      document.querySelectorAll('[data-ringkas]').forEach(function (x) { x.classList.toggle('aktif', x === t); });
      return;
    }
    if (t.hasAttribute('data-ke')) { e.preventDefault(); return pindah(Number(t.getAttribute('data-ke')), t.getAttribute('data-butir')); }
    var a = t.getAttribute('data-aksi'), r = F.isi.responden;
    if (a === 'maju') return pindah(F.step + 1);
    if (a === 'mundur') return pindah(F.step - 1);
    if (a === 'draft') return kirim('draft', t);
    if (a === 'kirim') return kirim('selesai', t);
    if (a === 'semuaHadir') {
      ubah('petugasHadir', F.tim.petugas.concat(F.isi.petugasHadir.filter(function (p) { return F.tim.petugas.indexOf(p) < 0; })));
      document.querySelectorAll('[data-petugas]').forEach(function (c) { c.checked = F.isi.petugasHadir.indexOf(c.getAttribute('data-petugas')) >= 0; });
      t.remove();
    } else if (a === 'tambahPetugas') {
      var nm = document.getElementById('petugasBaru').value.trim();
      if (nm && F.isi.petugasHadir.indexOf(nm) < 0) { F.petugasLain = false; ubah('petugasHadir', F.isi.petugasHadir.concat(nm)); gambarForm(); }
    } else if (a === 'tambahPeran' || a === 'hapusResp') {
      var tambah = a === 'tambahPeran', hapus = Number(t.getAttribute('data-i'));
      ubah('responden', tambah ? r.concat({ nama: '', peran: t.getAttribute('data-peran') }) : r.filter(function (x, i) { return i !== hapus; }));
      document.getElementById('daftarResponden').innerHTML = htmlResponden();
      var nama = document.querySelectorAll('[data-rf="nama"]');
      if (tambah) nama[nama.length - 1].focus();
    } else if (a === 'tidakAda') {
      var ta = document.getElementById('b_' + t.getAttribute('data-id'));
      if (!kosong(ta.value)) return toast('Jawaban sudah terisi. Kosongkan dulu bila ingin menggantinya.');
      ta.value = (F.s.jenis === 'Sekolah' ? 'Responden' : 'Narasumber') + ' tidak memiliki jawaban.'; ubah('j:' + t.getAttribute('data-id'), ta.value); tandaiTerisi(ta);
    }
  };
}

function pindah(ke, butir) {
  if (ke < 0 || ke >= F.langkah.length) return;
  kirimOtomatis(F);
  F.step = ke; F.kabar = ''; gambarForm(); window.scrollTo(0, 0);
  if (ke) document.getElementById('kartuIsi').scrollIntoView();
  var el = butir && document.getElementById('b_' + butir);
  if (el) { el.closest('.butir,.kartu').scrollIntoView(); el.focus({ preventScroll: true }); }
}

// Kirim bagian yang berubah. Permintaan diantre agar tidak saling mendahului.
// Yang menunggu cukup satu per lokus: saat gilirannya tiba, semua perubahan terbaru ikut terkirim.
var antrean = Promise.resolve(), menunggu = null;
function simpanServer(f, status) {
  if (menunggu && menunggu.f === f) {
    if (status === 'selesai') menunggu.status = status;
    return menunggu.kerja;
  }
  var giliran = menunggu = { f: f, status: status };
  var kerja = giliran.kerja = antrean.then(async function () {
    if (menunggu === giliran) menunggu = null;
    status = giliran.status;
    var kunci = Object.keys(f.ubah), body = { idLokus: f.id, status: status, jawaban: {} }, terkirim = {};
    kunci.forEach(function (k) { terkirim[k] = JSON.stringify(ambilNilai(f.isi, k)); setNilai(body, k, ambilNilai(f.isi, k)); });
    function terima(server) {
      kunci.forEach(function (k) { if (JSON.stringify(ambilNilai(f.isi, k)) === terkirim[k]) delete f.ubah[k]; });
      f.kotor = Object.keys(f.ubah).length > 0;
      terapkanServer(f, server, kunci);
      simpanDraftLokal(f);
      f.jamSimpan = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      if (F === f) segarkanLayar();
    }
    simpanLokal(K.draft + f.id, { isi: f.isi, ubah: f.ubah });
    f.mengirim = true; f.gagal = false; tampilStatus();
    try { var r = await apiSimpanIsian(body); terima(r); return r; } catch (e) { if (e.isian) terima(e.isian); else f.gagal = true; throw e; } finally { f.mengirim = false; tampilStatus(); }
  });
  antrean = kerja.catch(function () { /* antrean tetap jalan */ });
  return kerja;
}

// Tampilkan jawaban rekan setim yang baru masuk, tanpa mengganggu kolom yang sedang diketik.
function segarkanLayar() {
  var aktif = document.activeElement;
  $app.querySelectorAll('[data-j],[data-f]').forEach(function (el) {
    var k = el.hasAttribute('data-j') ? 'j:' + el.getAttribute('data-j') : el.getAttribute('data-f'), v = ambilNilai(F.isi, k) || '';
    if (el === aktif || el.value === v) return;
    el.value = v; tandaiTerisi(el);
    if (el.tagName === 'TEXTAREA') tinggiOtomatis(el);
  });
  $app.querySelectorAll('[data-petugas]').forEach(function (c) { c.checked = F.isi.petugasHadir.indexOf(c.getAttribute('data-petugas')) >= 0; });
  var d = document.getElementById('daftarResponden');
  if (d && !d.contains(aktif)) d.innerHTML = htmlResponden();
  document.getElementById('infoTerisi').textContent = teksTerisi(hitungF());
  document.querySelectorAll('.titik button').forEach(function (el, i) { el.classList.toggle('lengkap', langkahHijau(F.langkah[i])); el.innerHTML = labelLangkah(F.langkah[i]); });
}

async function kirim(status, tombol) {
  var f = F, teks = tombol.textContent;
  tombol.disabled = true; tombol.textContent = 'Menyimpan...';
  try {
    var r = await simpanServer(f, status);
    if (status === 'selesai' && F === f) { location.hash = '#/selesai/' + encodeURIComponent(f.id); return; }
    toast('Tersimpan: ' + r.butirTerisi + ' dari ' + r.totalButir + ' isian');
  } catch (e) { toast(e.message, 'galat'); if (e.isian && F === f) gambarForm(); }
  tombol.disabled = false; tombol.textContent = teks;
}

async function tampilSelesai(id) {
  var m = await ambilUntukHalaman('Memuat...', ambilMaster, function () { tampilSelesai(id); });
  if (!m) return;
  var s = lokusDari(m, id);
  $app.innerHTML = '<div class="kartu tengah"><div class="centang">✓</div><h2>Isian terkirim</h2><p>' + esc(s ? s.nama : id) + ' tercatat selesai.</p>' +
    (s ? '<a class="btn utama besar" href="#/laporan/' + encodeURIComponent(s.idTim) + '">Buka laporan tim</a>' +
      lokusTim(m, s.idTim).filter(function (x) { return x.idLokus !== id; }).map(function (x) { return '<a class="btn besar" href="#/isi/' + encodeURIComponent(x.idLokus) + '">Lanjut ke ' + esc(x.nama) + '</a>'; }).join('') : '') +
    '<a class="btn besar" href="#/">Kembali ke daftar lokus</a></div>';
}

// ------------------------------------------------------------ laporan Word per tim
async function tampilDaftarLaporan() {
  var m = await ambilUntukHalaman('Memuat daftar tim...', ambilMaster, tampilDaftarLaporan);
  if (!m) return;
  $app.innerHTML = '<h2 class="judul-luar">Pilih tim</h2>' + m.tim.map(function (t) {
    return '<a class="kartu lokus" href="#/laporan/' + encodeURIComponent(t.idTim) + '"><div><b>' + esc(t.kabKota) + '</b><div class="kecil">' + esc(t.provinsi) + ' · ' + lokusTim(m, t.idTim).length + ' lokus<br>' + esc(t.petugas.join(', ')) + '</div></div></a>';
  }).join('');
}

async function tampilLaporan(idTim) {
  var tiket = tiketRute;
  var d = await ambilUntukHalaman('Memuat isian tim...', async function () {
    var m = await ambilMaster();
    if (!timDari(m, idTim)) throw new Error('Tim ' + idTim + ' tidak ditemukan.');
    return { m: m, server: await apiGetLaporan(idTim) };
  }, function () { tampilLaporan(idTim); });
  if (!d) return;
  var m = d.m, tim = timDari(m, idTim), lokus = lokusTim(m, idTim), isian = d.server.isian, ubahan = bacaLokal(K.laporan + idTim) || {};
  var dariHadir = lokus.map(function (l) { return isian[l.idLokus]; }).filter(function (x) { return x && x.pendampingNama; })[0] || {};
  var nilai = { tahap: tim.tahap, waktu: tim.waktu, alamat: '', pendampingNama: dariHadir.pendampingNama || '', pendampingInstansi: dariHadir.pendampingInstansi || '', temuan: '', rekomendasi: '' };
  var tersimpan = d.server.laporan || {};
  for (var k in nilai) if (!kosong(tersimpan[k])) nilai[k] = tersimpan[k];
  Object.assign(nilai, ubahan);

  function bidang(kunci, label, bantu, panjang) {
    var a = ' class="input" id="l_' + kunci + '" data-l="' + kunci + '"';
    return '<label class="lbl" for="l_' + kunci + '">' + label + '</label>' + (bantu ? '<p class="kecil">' + bantu + '</p>' : '') +
      (panjang ? '<textarea' + a + '>' + esc(nilai[kunci]) + '</textarea>' : '<input' + a + ' value="' + esc(nilai[kunci]) + '">');
  }
  var belum = lokus.filter(function (l) { return (isian[l.idLokus] || {}).status !== 'selesai'; }).length;
  $app.innerHTML = '<div class="kepala-form"><a href="#/laporan" class="kembali">Tim lain</a><div class="nama-lokus">Laporan ' + esc(tim.kabKota) + '</div><div class="kecil">' + esc(tim.petugas.join(', ')) + '</div></div>' +
    '<div class="kartu"><h2>1. Hasil kunjungan</h2>' + (belum ? '<div class="peringatan">' + belum + ' dari ' + lokus.length + ' lokus belum selesai diisi. Bagian yang kosong tampil sebagai titik-titik di Word.</div>' : '') +
    '<p class="kecil">Lokus yang dicentang masuk ke laporan.</p><div class="cek-daftar">' + lokus.map(function (l) {
      return '<div class="cek"><input type="checkbox" checked id="c_' + esc(l.idLokus) + '" data-lok="' + esc(l.idLokus) + '"><label for="c_' + esc(l.idLokus) + '">' + esc(l.nama) + '</label>' + lencana(isian[l.idLokus] || { status: 'belum' }) + '<a href="#/isi/' + encodeURIComponent(l.idLokus) + '">Buka</a></div>';
    }).join('') + '</div></div>' +
    '<div class="kartu"><h2>2. Kesimpulan tim</h2><p class="kecil">Diisi petugas, bukan responden.</p>' +
    bidang('temuan', 'Temuan', 'Satu temuan per baris, dari semua lokus yang dikunjungi.', true) + bidang('rekomendasi', 'Rekomendasi', 'Satu rekomendasi per baris.', true) + '</div>' +
    '<div class="kartu"><h2>3. Data sampul dan koordinasi</h2>' + bidang('tahap', 'Tahap pelaksanaan') + bidang('waktu', 'Waktu pelaksanaan') + bidang('alamat', 'Alamat') +
    bidang('pendampingNama', 'Nama petugas pendamping dinas') + bidang('pendampingInstansi', 'Instansi pendamping') + '</div>' +
    '<p class="kecil">Setelah diunduh, periksa isinya dan tempel foto di bagian Dokumentasi Kegiatan.</p>' +
    '<div class="navbawah"><button class="btn" id="simpanLap">Simpan</button><button class="btn utama" id="unduhLap">Unduh laporan Word</button></div>';
  $app.querySelectorAll('textarea').forEach(tinggiOtomatis);
  $app.oninput = function (e) {
    var kunci = e.target.getAttribute('data-l');
    if (!kunci) return;
    nilai[kunci] = ubahan[kunci] = e.target.value; simpanLokal(K.laporan + idTim, ubahan);
    if (e.target.tagName === 'TEXTAREA') tinggiOtomatis(e.target);
  };
  async function simpan() {
    if (!Object.keys(ubahan).length) return;
    var kirimLap = Object.assign({}, ubahan);
    await apiSimpanLaporan({ idTim: idTim, laporan: kirimLap });
    for (var k in kirimLap) if (ubahan[k] === kirimLap[k]) delete ubahan[k];
    if (Object.keys(ubahan).length) simpanLokal(K.laporan + idTim, ubahan); else hapusLokal(K.laporan + idTim);
  }
  async function jalankan(tombol, teks, kerja) {
    var awal = tombol.textContent; tombol.disabled = true; tombol.textContent = teks;
    try { await kerja(); } catch (e) { console.error(e); toast(e.message, 'galat'); }
    tombol.disabled = false; tombol.textContent = awal;
  }
  document.getElementById('simpanLap').onclick = function () { jalankan(this, 'Menyimpan...', async function () { await simpan(); toast('Tersimpan'); }); };
  document.getElementById('unduhLap').onclick = function () {
    jalankan(this, 'Menyusun...', async function () {
      var pilih = lokus.filter(function (l) { return document.querySelector('[data-lok="' + l.idLokus + '"]').checked; });
      if (!pilih.length) throw new Error('Centang minimal satu lokus.');
      await simpan();
      var segar = await apiGetLaporan(idTim); // isian terbaru, termasuk yang dikirim rekan setim setelah halaman ini dibuka
      await muatPustakaWord();
      var res = await fetch('templat/laporan.docx');
      if (!res.ok) throw new Error('Templat laporan tidak bisa diunduh. Coba lagi.');
      var blob = Laporan.word(await res.arrayBuffer(), Laporan.data(m, tim, nilai, segar.isian, pilih));
      if (tiket !== tiketRute) return;
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'Laporan Pendampingan BOSP - ' + (pilih.length === 1 ? pilih[0].nama : tim.kabKota) + '.docx';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
      toast('Laporan diunduh. Periksa isinya, lalu tempel foto.');
    });
  };
}
var pustakaWord = null;
function muatPustakaWord() {
  function skrip(src) {
    return new Promise(function (ok, gagal) {
      var s = document.createElement('script'); s.src = src; s.onload = ok;
      s.onerror = function () { gagal(new Error('Penyusun Word tidak termuat. Periksa sinyal, lalu coba lagi.')); };
      document.head.appendChild(s);
    });
  }
  if (!pustakaWord) pustakaWord = skrip('js/vendor/pizzip.min.js').then(function () { return skrip('js/vendor/docxtemplater.min.js'); }).catch(function (e) { pustakaWord = null; throw e; });
  return pustakaWord;
}

// ------------------------------------------------------------ progres
async function tampilProgres() {
  var d = await ambilUntukHalaman('Memuat progres...', async function () { return { p: await apiGetProgress(), m: await ambilMaster() }; }, tampilProgres);
  if (!d) return;
  var st = {}, fProv = '', fBelum = false;
  d.p.lokus.forEach(function (x) { st[x.idLokus] = x; });
  function nilaiStatus(l) { return st[l.idLokus] || { status: 'belum', butirTerisi: 0, totalButir: 0 }; }
  function gambar() {
    var data = d.m.lokus.filter(function (l) { return !fProv || l.provinsi === fProv; }), r = { selesai: 0, draft: 0, belum: 0 };
    data.forEach(function (l) { r[nilaiStatus(l).status]++; });
    var pr = data.length ? Math.round(r.selesai / data.length * 100) : 0;
    $app.innerHTML = '<div class="kartu"><div class="filter"><select id="fProv" class="input" aria-label="Provinsi"><option value="">Semua provinsi</option>' +
      unikUrut(d.m.lokus.map(function (l) { return l.provinsi; })).map(function (p) { return '<option' + (p === fProv ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select>' +
      '<label class="cek"><input type="checkbox" id="fBelum"' + (fBelum ? ' checked' : '') + '>Belum selesai saja</label></div>' +
      '<div class="angka"><div><b>' + r.selesai + '</b><span>Selesai</span></div><div><b>' + r.draft + '</b><span>Draft</span></div><div><b>' + r.belum + '</b><span>Belum mulai</span></div><div><b>' + pr + '%</b><span>dari ' + data.length + ' lokus</span></div></div>' +
      '<div class="bar"><div style="width:' + pr + '%"></div></div><p class="kecil">Diperbarui ' + esc(d.p.diambil) + ' · <a href="#" id="segarkan">Segarkan</a></p></div>' +
      d.m.tim.map(function (t) {
        var arr = data.filter(function (l) { return l.idTim === t.idTim; }), sd = arr.filter(function (l) { return nilaiStatus(l).status === 'selesai'; }).length;
        var tampil = arr.filter(function (l) { return !fBelum || nilaiStatus(l).status !== 'selesai'; });
        if (!tampil.length) return '';
        return '<div class="kartu"><div class="kab"><b>' + esc(t.kabKota) + '</b><span class="lencana ' + (sd === arr.length ? 'ok' : sd ? 'sedang' : '') + '">' + sd + ' dari ' + arr.length + ' selesai</span>' +
          '<div class="kecil">' + esc(t.petugas.join(', ')) + ' · <a href="#/laporan/' + encodeURIComponent(t.idTim) + '">Laporan</a></div></div>' +
          tampil.map(function (l) {
            var s = nilaiStatus(l);
            return '<a class="baris-lok" href="#/isi/' + encodeURIComponent(l.idLokus) + '"><div class="lok-isi"><div class="lok-nama">' + esc(l.nama) + '</div>' +
              (s.diperbarui ? '<div class="kecil">Diperbarui ' + esc(s.diperbarui) + '</div>' : '') + '</div>' + lencana(s) + '</a>';
          }).join('') + '</div>';
      }).join('');
    document.getElementById('fProv').onchange = function (e) { fProv = e.target.value; gambar(); };
    document.getElementById('fBelum').onchange = function (e) { fBelum = e.target.checked; gambar(); };
    document.getElementById('segarkan').onclick = function (e) { e.preventDefault(); tampilProgres(); };
  }
  gambar();
}

// ------------------------------------------------------------ panduan
function tampilPanduan() {
  $app.innerHTML = '<div class="kartu panduan"><h2>Panduan petugas</h2><ol>' +
    '<li><b>Pilih lokus.</b> Di <a href="#/">Isian</a>, ketuk nama tim, lalu sekolah, dinas, atau BPMP yang dikunjungi. Tim cukup dipilih sekali.</li>' +
    '<li><b>Catat kehadiran.</b> Isi tanggal, petugas, pendamping dinas, dan responden.</li>' +
    '<li><b>Isi jawaban.</b> Bacakan pertanyaan utama. Pakai pendalaman bila jawaban belum lengkap. Sudah hafal? Ketuk <i>Ringkas</i> untuk menyembunyikannya. Malas mengetik? Ketuk ikon mikrofon di keyboard HP dan ucapkan kesimpulannya. Pertanyaan BOS Kinerja hanya muncul untuk sekolah penerima.</li>' +
    '<li><b>Kirim.</b> Langkah terakhir menampilkan bagian yang belum lengkap. Setelah lengkap, ketuk <i>Kirim sebagai selesai</i>.</li>' +
    '<li><b>Buat laporan.</b> Di <a href="#/laporan">Laporan</a>, pilih tim, tulis temuan dan rekomendasi, lalu unduh Word. Jawaban masuk apa adanya.</li>' +
    '<li><b>Periksa Word.</b> Cek ulang isinya, lengkapi titik-titik, tempel foto di Dokumentasi Kegiatan, lalu unggah lewat tautan di microsite kegiatan.</li></ol></div>' +
    '<div class="kartu panduan"><h2>Bila sinyal putus</h2><ul><li>Lanjut mengetik. Isian tersimpan di HP dan dikirim otomatis saat sinyal kembali. Statusnya tampil di atas tombol bawah.</li>' +
    '<li>Lokus berlabel <i>Belum terkirim</i> perlu dibuka lagi saat ada sinyal. Jangan hapus data browser sebelum itu.</li>' +
    '<li>Satu lokus boleh diisi dari beberapa HP. Bila pertanyaan yang sama diubah dua orang, yang tersimpan adalah kiriman terakhir.</li></ul></div>' +
    '<details class="kartu panduan"><summary>Untuk koordinator</summary><ul><li>Lokus, tim, petugas, dan pertanyaan diubah di spreadsheet <b>BOSP2027_Data_Master</b>. Setelah itu ketuk <i>Muat ulang data</i> di beranda.</li>' +
    '<li>Hasil ada di <b>BOSP2027_Hasil_Isian</b>. Sheet Rekap terhitung otomatis.</li><li>Jangan mengubah ID Butir, ID Lokus, atau ID Tim yang sudah ada isiannya.</li></ul></details>';
}

window.addEventListener('beforeunload', function (e) { if (F && F.kotor) { simpanDraftLokal(F); e.preventDefault(); e.returnValue = ''; } });
rute();
