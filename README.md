# SMK Muhammadiyah 1 Simulator — Hybrid GAS + GitHub Pages

Prototype open-world sekolah 3D semi-realistic berbasis Three.js, TypeScript, dan Vite. Frontend statis di-host GitHub Pages; Google Apps Script + Google Sheets menjadi backend ringan untuk heartbeat/indikator jumlah pemain online.

## Isi paket
- `src/main.ts`: lingkungan sekolah tiga lantai, interior, avatar procedural, kamera third-person, kontrol PC/Android, NPC sederhana.
- `src/cloud.ts`: komunikasi heartbeat dan pembacaan jumlah pemain online.
- `public/config.js`: tempat menempel URL deployment GAS.
- `gas/Code.gs`: backend Apps Script.
- `gas/appsscript.json`: konfigurasi Apps Script.
- `.github/workflows/deploy.yml`: build dan deploy otomatis ke GitHub Pages saat push ke `main`.
- `avatar-reference.png`: referensi visual karakter dari foto yang diberikan.

## A. Menjalankan game lokal
1. Instal Node.js 22 LTS atau lebih baru.
2. Buka terminal di folder proyek (folder yang berisi `package.json`).
3. Jalankan `npm install`.
4. Jalankan `npm run dev`.
5. Buka URL localhost yang ditampilkan Vite.

Build lokal: `npm run build`. Hasil ada di folder `dist`.

## B. Menyiapkan backend GAS
1. Buka https://script.google.com/ lalu buat proyek baru.
2. Salin isi `gas/Code.gs` ke file `Code.gs` pada editor Apps Script.
3. Pada Project Settings aktifkan "Show appsscript.json manifest file" lalu ganti manifest dengan `gas/appsscript.json`.
4. Simpan proyek.
5. Pada dropdown fungsi pilih `setupGameDatabase`, lalu klik Run dan berikan izin akses Google Sheets. Fungsi ini membuat spreadsheet database dan tab `Players`.
6. Klik Deploy → New deployment → pilih type **Web app**.
7. Execute as: **Me**. Who has access: **Anyone** (endpoint hanya menerima guest heartbeat; jangan taruh data rahasia di dalamnya).
8. Klik Deploy dan salin URL berakhiran `/exec`.
9. Buka `public/config.js` pada repository GitHub dan isi:

```js
window.GAME_API_URL = 'https://script.google.com/macros/s/ID_DEPLOYMENT/exec';
```

10. Commit perubahan. Setelah GitHub Pages selesai deploy, refresh game.

## C. Menyiapkan GitHub Pages
1. Buat/pakai repository GitHub game yang sudah ada.
2. Upload isi folder proyek ini ke root repository (jangan upload folder pembungkus ZIP sebagai root jika ingin workflow langsung jalan).
3. Pastikan branch utama bernama `main`.
4. Buka Settings → Pages → Build and deployment → pilih **GitHub Actions**.
5. Push commit ke `main`. Workflow akan menjalankan `npm ci`, `npm run build`, lalu deploy folder `dist`.
6. URL game akan muncul di Settings → Pages atau tab Actions pada workflow deployment.

## Kontrol
- PC: WASD bergerak, Shift lari, Space lompat, mouse melihat, C ganti kamera, 1/2/3 fokus lantai, E interaksi.
- Android: tombol arah, LARI, LOMPAT, SERANG, AKSI E; geser layar untuk memutar kamera.

## Batasan penting versi ini
- Ini masih prototype single-player dengan koneksi backend guest-presence sederhana. Angka online adalah jumlah browser yang mengirim heartbeat dalam 5 menit terakhir; bukan multiplayer sinkronisasi posisi real-time.
- Belum ada login aman, chat real-time, PvP, penyimpanan progres terverifikasi, atau anti-cheat. Jangan gunakan skor/identitas dari client sebagai data tepercaya.
- Google Sheets bukan database realtime untuk ratusan pemain aktif. Jika ingin multiplayer real-time, tahap berikutnya memerlukan layanan WebSocket/realtime khusus (mis. server game terpisah). GAS tetap dapat dipakai untuk administrasi, konfigurasi misi, dan data non-realtime.
- Jangan simpan password, token rahasia, atau data pribadi siswa pada endpoint publik ini.
- Untuk update kode GAS, deploy ulang sebagai versi baru dari Manage deployments.
