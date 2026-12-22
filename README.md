# SMK MUHAMMADIYAH 1 SIMULATOR — Prototype 3D

Prototype eksplorasi 3D berbasis browser untuk PC/laptop. Lingkungan dibangun menggunakan Three.js + TypeScript + Vite.

## Menjalankan di komputer
1. Install Node.js versi LTS.
2. Ekstrak ZIP ini.
3. Buka terminal di folder proyek.
4. Jalankan:
   ```bash
   npm install
   npm run dev
   ```
5. Buka alamat lokal yang ditampilkan Vite (umumnya `http://localhost:5173`).

Untuk membuat build produksi:
```bash
npm run build
```
Hasil build berada di folder `dist/`.

## Kontrol
- Klik area game untuk mengaktifkan kontrol mouse.
- W, A, S, D: bergerak.
- Shift: berlari.
- Mouse: melihat sekitar saat pointer lock aktif.
- C: ganti kamera orang pertama/orang ketiga.
- 1, 2, 3: fokus lantai 1, 2, atau 3.
- E: interaksi sederhana dengan penanda ruang terdekat.
- Esc: melepas kontrol mouse.

## Dasar denah yang dimasukkan
- Lantai 1: Masjid Annas Bin Malik, WC pria/wanita, jalan depan gerbang, lobby/tangga, ruang staf Tata Usaha.
- Lantai 2: Ruang 1–11, OSIS dan UKS, Wakasis dan BK, ruang kepala sekolah, ruang wakil kepala sekolah, ruang guru, WC, perpustakaan, kelas AKC dan AKI, serta tangga.
- Lantai 3: WC, Lab Bahasa, tangga, Lab AKL, lorong, Gudang, Ruang Server (gudang menempel dengan server), Lab AKC, Lab TJKT, Lab MPLB, dan Lab PPLG.

## Catatan akurasi
Ini adalah **blockout 3D awal**, bukan replika final berskala ukur. Diagram denah pengguna dipakai untuk mengatur keberadaan ruang dan hubungan area. Ukuran ruangan, orientasi bangunan, jumlah pintu/jendela, elevasi, fasad, dan detail interior masih perlu dicocokkan dengan foto serta pengukuran bangunan. Penempatan beberapa ruangan pada koordinat 3D merupakan interpretasi visual dari skema denah, bukan ukuran asli.

## Pengembangan berikutnya
- Cocokkan proporsi gedung dan fasad dengan foto asli.
- Detail pintu, jendela, railing, tangga, koridor, dan material.
- Interior tiap ruang berdasarkan foto.
- NPC siswa/guru, aktivitas, misi, dan sistem waktu.
- Optimasi dan deployment cloud/VPS.
- Multiplayer dikerjakan setelah single-player stabil.

Dibuat sebagai prototype proyek SMK Muhammadiyah 1 Simulator.


## Fase 3 — interior dan kehidupan sekolah
- Furnitur tambahan untuk TU, ruang kelas, ruang guru, dan perpustakaan.
- Perangkat komputer di laboratorium dan rak server di ruang server.
- Rak penyimpanan di gudang yang berdampingan dengan ruang server.
- Papan nama visual dan tiga NPC prototipe (siswa/guru) dengan gerak sederhana.
- Interaksi E memberi respons saat pemain dekat penanda ruang atau NPC.

NPC dan furnitur masih berupa placeholder 3D; bukan aset fotorealistis. Ukuran ruangan dan detail bangunan masih perlu pengukuran lapangan.
