function esc(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function tglIndo(iso) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return String(iso || '');
  return Number(m[3]) + ' ' + BULAN[Number(m[2]) - 1] + ' ' + m[1];
}
function hariIni() {
  var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

function ribuan(v) {
  return kosong(v) || isNaN(Number(v)) ? '-' : Math.round(Number(v)).toLocaleString('id-ID');
}
// Persen realisasi dua desimal, misalnya 38,21%. Kosong bila pagu tidak ada.
function persen(realisasi, pagu) {
  if (!Number(pagu) || kosong(realisasi)) return '';
  return (Number(realisasi) / Number(pagu) * 100).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
}

function debounce(fn, ms) {
  var t;
  return function () {
    var a = arguments, self = this;
    clearTimeout(t);
    t = setTimeout(function () { fn.apply(self, a); }, ms);
  };
}

var kosong = Aturan.kosong;
// Sekolah yang data realisasinya belum ada di Data Master. Status penerima BOS Kinerja-nya belum tentu "bukan penerima".
function kinerjaBelumPasti(l) { return l.jenis === 'Sekolah' && l.penerimaKinerja !== 'Ya' && kosong(l.paguReguler); }

var toastTimer;
function toast(pesan, jenis) {
  var el = document.getElementById('toast');
  if (!el) return;
  el.textContent = pesan;
  el.className = 'toast tampil ' + (jenis || '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.className = 'toast'; }, jenis === 'galat' ? 6000 : 2600);
}

function simpanLokal(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.error('simpanLokal', k, e); } }
function bacaLokal(k) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
function hapusLokal(k) { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } }
