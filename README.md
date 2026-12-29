# SIGAP V2.0 - Portal publik

Folder ini **hanya frontend publik** untuk GitHub Pages. Tidak menyertakan
database, data siswa, login petugas, backend internal, atau fixture simulasi.

1. Perbarui proyek Apps Script PORTAL PUBLIK dengan backend V2.0 (bukan
   proyek INTERNAL). Pastikan hanya Script Property PUBLIC_DB yang diperlukan.
2. Uji URL deployment portal `/exec?api=health` di browser tanpa login.
   Respons harus memuat `"version":"2.0"` dan `"service":"SIGAP_PUBLIC"`.
3. Uji `/exec?api=portal`. Pastikan hanya konten yang disetujui, logo resmi
   dan statistik agregat publik; jika belum tersedia, terbitkan snapshot dari
   akun internal berwenang. Jangan menguji dengan data kesehatan asli.
4. Edit `config.js`: isi PUBLIC_API_URL dengan URL /exec proyek PORTAL
   PUBLIK. Jangan gunakan URL proyek INTERNAL, /dev, ID Sheet, token,
   kredensial atau data pribadi.
5. Buat repositori khusus frontend portal (contoh: sigap-portal).
   Unggah *isi* folder/ZIP frontend ke root repositori, termasuk assets.
   Jangan unggah ZIP lengkap, source internal, atau demo.
6. GitHub Settings > Pages > Build and deployment > Deploy from a branch
   > main > /(root) > Save. Jika branch utama bukan main, pilih branch aktual.
   Gunakan HTTPS. Tunggu deployment lalu buka URL yang ditampilkan GitHub.
7. Uji di desktop dan HP, berita, galeri, logo, chart, menu, gambar, serta
   ketidaktersediaan API. Pastikan tidak ada tautan Masuk Petugas.

API hanya GET dan hanya rute portal, image, health. Fetch JSON dicoba dahulu;
jika browser menolak CORS, opsi ENABLE_PUBLIC_JSONP=true memakai JSONP
yang dibatasi ke data publik. Opsi ini tidak mengirim kredensial.
Jika kebijakan jaringan/Workspace melarangnya, pertahankan portal Apps Script,
jangan melemahkan akses internal.

Status data: tidak ada angka atau berita contoh saat konfigurasi kosong atau
gagal. File UI statis dapat di-cache; data snapshot diminta ulang pada reload.
Gambar inline dimuat ketika terlihat (maksimum tiga permintaan paralel).

PENTING: GitHub Pages bisa diakses publik. SIGAP INTERNAL tetap pada
Apps Script HTML Service dengan autentikasi Workspace. Simpan kode internal
di repo privat berbeda jika diperlukan; jangan mengunggah database/Drive.
