# Pendampingan Tata Kelola BOSP SMA 2027

Aplikasi isian lapangan dan penyusun laporan Word untuk kegiatan Pendampingan Penguatan Tata Kelola dan Kesiapan Penyaluran Dana BOSP SMA Tahun 2027 (Direktorat SMA, 28 s.d. 31 Desember 2026).

Data lokus, petugas, dan hasil ada di spreadsheet, tidak di repo ini.

## Susunan

- `index.html`, `css/`, `js/`: frontend statis tanpa build, di-deploy Vercel. `js/config.js` berisi URL Web App.
- `js/laporan.js` dan `templat/laporan.docx`: penyusun laporan Word per tim. Templat berasal dari Format Laporan, dengan penanda `{...}` untuk docxtemplater.
- `js/vendor/`: docxtemplater dan PizZip (lisensi MIT), dimuat hanya saat mengunduh laporan.
- `apps-script/`: backend. `Aturan.gs` harus sama persis dengan `js/aturan.js`.

## Alur data

1. **BOSP2027_Data_Master** (diubah tim): Lokus, Tim, Petugas, Opsi, Bank Soal.
2. **BOSP2027_Hasil_Isian** (diisi aplikasi): Isian Sekolah, Isian Dinas, Isian BPMP, Responden, Laporan Tim, dan rekap berumus.
3. Apps Script Web App (Execute as Me, Access Anyone). POST memakai `text/plain`. Respons `{ok, data | error, perluKode?, kurang?, isian?}`.

Kunci isian: `BOSP27-<ID Lokus>`. Aplikasi hanya mengirim bagian yang diubah dan server menggabungkannya, sehingga satu lokus bisa diisi dari beberapa HP.

| Aksi | Metode | Isi |
| --- | --- | --- |
| `ping`, `getMaster`, `getProgress`, `bersihkanCache` | GET | |
| `getIsian` | GET | `idLokus` |
| `getLaporan` | GET | `idTim`; data sampul, temuan, rekomendasi, dan isian semua lokus tim |
| `saveIsian` | POST | `idLokus`, `status`, bagian yang berubah |
| `saveLaporan` | POST | `idTim`, `laporan` berisi bidang yang berubah |

## Pemasangan

1. Buka proyek Apps Script, jalankan `setupPeriksa`, setujui izin Spreadsheet.
2. Deploy > New deployment > Web app. Execute as Me, access Anyone.
3. Isi URL `/exec` ke `js/config.js`, lalu push.

Setiap perubahan kode Apps Script perlu di-deploy sebagai versi baru. Kode akses opsional lewat Script Property `KODE_AKSES`.
