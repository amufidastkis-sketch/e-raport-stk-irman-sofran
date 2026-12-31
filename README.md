# E-Raport STK Irman Sofran

Aplikasi raport lokal berbasis React, Vite, Tailwind CSS, `localStorage`, dan `html2pdf.js`. Tidak memerlukan server atau database. TTD digital dapat digambar atau diunggah untuk wali kelas, kepala sekolah, dan koordinator Tahfidz. Keterangan kenaikan kelas/kelulusan ditampilkan pada semester 2.

Data raport disimpan hanya di `localStorage` browser/perangkat yang digunakan dan tidak disinkronkan ke server atau perangkat lain. Gunakan **Export JSON** untuk backup atau pindah perangkat. Beberapa file dapat diimpor berturut-turut dan datanya digabungkan; riwayat kontribusi tiap file dapat dilihat dan dibatalkan tanpa menghapus entri dari impor lain. Entri yang sudah diedit setelah impor dipertahankan saat pembatalan.

## Menjalankan aplikasi

Pastikan Node.js versi 18 atau lebih baru sudah terpasang, lalu jalankan dari folder proyek:

```bash
npm install
npm run dev
```

Buka alamat lokal yang ditampilkan Vite (biasanya `http://localhost:5173`).

Untuk menguji instalasi PWA dan cache offline versi produksi:

```bash
npm run build
npm run preview
```

Di browser yang mendukung, gunakan tombol **Install Aplikasi**. Jika prompt otomatis tidak tersedia, ikuti panduan menu browser yang ditampilkan aplikasi. PWA memerlukan origin aman (localhost atau HTTPS).

## Deploy ke GitHub Pages

1. Push proyek ke repository GitHub pada branch `main` atau `master`.
2. Di repository, buka **Settings → Pages**, lalu pilih **GitHub Actions** sebagai Build and deployment source.
3. Workflow [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml) otomatis menjalankan `npm ci`, membangun `dist` dengan `BASE_PATH=./`, lalu menerbitkan situs. Workflow juga dapat dijalankan manual dari tab **Actions**.
4. Setelah workflow selesai, buka URL Pages yang ditampilkan di tab **Actions** atau **Settings → Pages**.

Konfigurasi Vite memakai `BASE_PATH` bila diberikan dan default `./`, sehingga URL bundle, favicon, manifest, ikon, logo, dan service worker tetap relatif terhadap lokasi aplikasi—termasuk URL subpath GitHub Pages. Untuk membangun pada base kustom, jalankan `BASE_PATH=/nama-repository/ npm run build` (PowerShell: `$env:BASE_PATH='/nama-repository/'; npm run build`).

GitHub Pages hanya meng-host file aplikasi; data siswa tetap lokal pada browser/perangkat pengguna dan tidak diunggah ke repository maupun server. Data di `localhost` juga terpisah dari data pada domain GitHub Pages, jadi ekspor JSON sebelum berpindah dan impor di perangkat/browser tujuan.

## Fitur

- Tiga lembar raport terpisah: Umum & Kejuruan, Diniyah, dan Tahfidz.
- Lembar Identitas Siswa A4, foto siswa, dan opsi menyertakan identitas sebelum raport.
- Laporan Hasil TKA dan Ijazah Kelas XII pada lembar terpisah, dengan input per siswa, preview A4, PDF/cetak, serta TTD Kepala Sekolah global.
- Ijazah depan-belakang dengan pilihan K13/Merdeka dan daftar nilai yang dapat disunting; Transkrip Nilai memiliki lembar, data, serta daftar nilai tersendiri; dokumen UTS, UAS, dan SKL sementara tersedia pada lembar/PDF terpisah.
- Pilihan versi kurikulum, termasuk Kurikulum Merdeka sesuai Permendikdasmen No. 13 Tahun 2025 yang mengubah Permendikbudristek No. 12 Tahun 2024, versi sebelumnya, dan opsi kustom. [Peraturan resmi](https://peraturan.go.id/id/permendikdasmen-no-13-tahun-2025).
- Pengelolaan siswa dan filter nama/NIS/NISN, kelas, tahun ajaran, serta semester. Opsi tahun ajaran mengikuti kalender perangkat dan tetap dapat dipilih manual atau ditambah.
- Pilihan semester 1/2 dan keputusan kenaikan kelas yang hanya tampil di semester 2; siswa kelas XII mendapat keputusan awal **LULUS**.
- Lima kategori predikat Arab/Latin dengan batas nilai yang dapat disesuaikan.
- Mapel dan komponen nilai dapat ditambah, diubah, dihapus, dan diberi KKM/bobot.
- Perhitungan bobot dapat diaktifkan per jenis raport; saat nonaktif, kolom dan catatan bobot disembunyikan serta nilai akhir memakai rata-rata biasa. Bobot Tahfidz bawaan (60/20/20) aktif.
- Catatan per siswa dan template default per jenis raport, termasuk catatan kenaikan kelas dan keterangan bobot.
- Logo aplikasi dan favicon bersifat tetap; logo kop dokumen dapat diunggah/reset secara terpisah dari header dan favicon.
- Kop sekolah, tanggal, nama/jabatan penandatangan, serta tampilan peringkat dapat disesuaikan.
- TTD digital dapat digambar atau diunggah untuk wali kelas, kepala sekolah, dan koordinator Tahfidz.
- Blok TTD Diniyah menampilkan Orang Tua/Wali, Wali Kelas, dan Kepala Sekolah; kolom Orang Tua/Wali tidak tampil pada jenis raport lainnya.
- Ranking per kelas atau satu sekolah, per jenis raport atau gabungan; dapat difilter berdasarkan tahun ajaran/semester dan diunduh sebagai PDF A4.
- Preview A4 langsung, unduh PDF, dan cetak.
- PWA dengan ikon aplikasi tetap, tombol instalasi, panduan Add to Home Screen, dan cache aset lokal.
- Simpan otomatis ke browser, tombol simpan manual, serta backup Export/Import JSON yang mencakup data TKA, Ijazah, Transkrip Nilai, UTS, UAS, SKL, Pasca PKL, dan versi kurikulum. File diimpor bertahap, digabungkan, dan dapat dibatalkan per file; entri yang diedit setelah impor tetap dipertahankan.
- Tanda tangan Wali Kelas pada data siswa hasil impor dipertahankan sebagai override per siswa, sehingga backup dari kelas berbeda tidak saling menimpa.

Data tersimpan di browser yang digunakan dan tidak tersinkron ke perangkat lain. Gunakan Export JSON secara berkala sebagai backup.

## Struktur proyek

```text
sistem-input-raport/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── src/
    ├── App.jsx
    ├── main.jsx
    ├── index.css
    ├── components/
    │   ├── RankingPanel.jsx
    │   ├── RaportPreview.jsx
    │   ├── IdentityPreview.jsx
    │   ├── TkaPage.jsx
    │   ├── TkaPreview.jsx
    │   ├── IjazahPage.jsx
    │   ├── IjazahPreview.jsx
    │   ├── SchoolDocumentHeader.jsx
    │   └── SignaturePad.jsx
    ├── data/
    │   └── defaultData.js
    └── utils/
        ├── importBackup.js
        ├── importHistory.js
        ├── importBackup.test.js
        └── calculations.js
└── public/
    ├── logo-app.png
    ├── logo-kop-default.png
    ├── manifest.webmanifest
    ├── sw.js
    └── icons/
        ├── icon-192.png
        └── icon-512.png
```

`public/logo-app.png` dipakai tetap pada navbar/favicon. `public/logo-kop-default.png` adalah logo awal dokumen dan dapat diganti dari menu Kop/TTD tanpa memengaruhi logo aplikasi.
