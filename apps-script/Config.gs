// Config.gs
// Pendampingan Penguatan Tata Kelola dan Kesiapan Penyaluran Dana BOSP SMA Tahun 2027.
// Proyek Apps Script mandiri. Deploy sebagai Web App: Execute as Me, Who has access: Anyone.
// Setiap perubahan kode harus di-deploy sebagai Versi baru (Deploy > Manage deployments > Edit > New version).
//
// Pengaturan opsional lewat Script Properties (Project Settings > Script properties):
//   ID_MASTER, ID_HASIL : menimpa ID spreadsheet di bawah
//   KODE_AKSES          : bila diisi, aplikasi meminta kode sekali per perangkat

var CFG = {
  NAMA_APLIKASI: 'Pendampingan Tata Kelola BOSP SMA 2027',
  PREFIX: 'BOSP27-',
  ID_MASTER: '1dPA92yhmOMLVV12NDT_IsJ1S7hxi7KCs-2Al1UUhrv0',
  ID_HASIL: '1wRH2tp-070qIoAlWn_vAMutMysRJcftHykPGuOHPAMg',
  TTL_CACHE_DETIK: 600,
  ZONA: 'Asia/Jakarta',
  SHEET: {
    LOKUS: 'Lokus', TIM: 'Tim', PETUGAS: 'Petugas', OPSI: 'Opsi', BANK: 'Bank Soal',
    ISIAN: { Sekolah: 'Isian Sekolah', Dinas: 'Isian Dinas', BPMP: 'Isian BPMP' },
    RESPONDEN: 'Responden', LAPORAN: 'Laporan Tim', ACUAN_LOKUS: 'Acuan Lokus', ACUAN_INSTRUMEN: 'Acuan Instrumen'
  },
  META_ISIAN: [
    'Kode Referensi', 'Status', 'Butir Terisi', 'Total Butir', 'Persen', 'Jenis', 'ID Tim', 'Provinsi', 'Kab/Kota',
    'ID Lokus', 'NPSN', 'Nama Lokus', 'Tanggal Pelaksanaan', 'Petugas Hadir', 'Pendamping Dinas', 'Instansi Pendamping',
    'Jumlah Responden', 'Dibuat', 'Diperbarui'
  ],
  KOLOM_RESPONDEN: ['Kode Referensi', 'Jenis', 'ID Lokus', 'Nama Lokus', 'No', 'Nama', 'Peran'],
  // Judul kolom -> kunci JSON. Kolom lain di spreadsheet diabaikan.
  KOLOM_LAPORAN: {
    'ID Tim': 'idTim', 'Kab/Kota': 'kabKota', 'Tahap Pelaksanaan': 'tahap', 'Waktu Pelaksanaan': 'waktu', 'Alamat': 'alamat',
    'Pendamping Dinas': 'pendampingNama', 'Instansi Pendamping': 'pendampingInstansi',
    'Temuan': 'temuan', 'Rekomendasi': 'rekomendasi', 'Diperbarui': 'diperbarui'
  },
  KOLOM_LOKUS: {
    'ID Tim': 'idTim', 'Jenis': 'jenis', 'Provinsi': 'provinsi', 'Kab/Kota': 'kabKota', 'ID Lokus': 'idLokus', 'NPSN': 'npsn',
    'Nama Lokus': 'nama', 'Penerima BOS Kinerja': 'penerimaKinerja', 'Pagu BOS Reguler': 'paguReguler',
    'Realisasi BOS Reguler': 'realisasiReguler', 'Pagu BOS Kinerja': 'paguKinerja', 'Realisasi BOS Kinerja': 'realisasiKinerja',
    'Status RKAS': 'statusRkas', 'Status BKU': 'statusBku', 'Kegiatan Sebelumnya': 'kegiatanSebelumnya'
  },
  KOLOM_TIM: { 'ID Tim': 'idTim', 'Provinsi': 'provinsi', 'Kab/Kota': 'kabKota', 'Tahap Pelaksanaan': 'tahap', 'Waktu Pelaksanaan': 'waktu' },
  KOLOM_PETUGAS: { 'Nama': 'nama', 'Instansi': 'instansi' },
  KOLOM_BANK: {
    'ID Butir': 'idButir', 'Instrumen': 'instrumen', 'Bagian': 'bagian', 'Sub Bagian': 'sub', 'Nomor': 'nomor',
    'Pertanyaan': 'pertanyaan', 'Tipe Jawaban': 'tipe', 'Opsi': 'opsi', 'Wajib': 'wajib', 'Khusus Penerima Kinerja': 'khususKinerja',
    'Pendalaman': 'pendalaman', 'Data Banten': 'dataBanten', 'Data Jawa Barat': 'dataJabar', 'Cermati': 'cermati', 'Keterangan': 'keterangan'
  }
};

function prop_(nama, bawaan) {
  var v = PropertiesService.getScriptProperties().getProperty(nama);
  return v !== null && v !== '' ? v : bawaan;
}
function idMaster_() { return prop_('ID_MASTER', CFG.ID_MASTER); }
function idHasil_() { return prop_('ID_HASIL', CFG.ID_HASIL); }
function kodeAkses_() { return prop_('KODE_AKSES', ''); }
