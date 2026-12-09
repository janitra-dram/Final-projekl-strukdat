Route FP Strukdat
Aplikasi web navigasi multi-tujuan sederhana dengan tampilan minimalis Hitam Putih yang terinspirasi dari fitur multi-stop pada Grab dan Gojek. Kamu bisa menentukan satu titik berangkat beserta beberapa lokasi tujuan langsung di peta OpenStreetMap, lalu membandingkan efisiensi rute berdasarkan urutan input dengan rute otomatis menggunakan Algoritma Greedy.

Fitur Utama
1. Tentukan Titik Langsung di Peta
- Titik Awal (S): Pilih satu titik keberangkatan dengan klik di area peta dan bisa dipindahkan kapan saja.
- Titik Tujuan (1, 2, 3, ...): Tambahkan beberapa titik pemberhentian sesuai kebutuhan, dan hapus satu per satu jika perlu.

2. Dua Mode Perhitungan Rute
- Sesuai Urutan (In-Order): Mengurutkan perjalanan persis seperti urutan titik yang kamu masukkan (S -> 1 -> 2 -> 3 ...).
- Otomatis (Greedy / Nearest Neighbor): Mengabaikan urutan input. Dari lokasi saat ini, sistem akan mencari titik terdekat yang belum dikunjungi, lalu mengulanginya terus sampai semua tujuan tercapai.

3. Detail Visual & Jarak Tempuh
- Menampilkan garis jalur (polyline) langsung di atas peta OpenStreetMap.
- Menampilkan urutan kunjungan titik dari awal hingga akhir.
- Menghitung rincian jarak antar titik beserta total jarak keseluruhan dalam satuan kilometer.

Teknologi yang Digunakan
- HTML5 & CSS3: Kerangka halaman dan antarmuka monokrom yang bersih.
- Vanilla JavaScript: Menangani interaksi DOM, manajemen titik, kalkulasi jarak Haversine, serta algoritma Greedy tanpa tambahan framework.
- Leaflet.js + OpenStreetMap: Library peta interaktif yang ringan dan terbuka.

Struktur File
- `index.html` — Struktur antarmuka (header, sidebar kontrol, hasil rute, dan kontainer peta).
- `style.css` — Styling tema hitam-putih termasuk filter *grayscale* pada peta dan marker kustom.
- `app.js` — Logika peta, manajemen titik, rumus Haversine, algoritma In-Order, dan algoritma Greedy.
- `README.md` — Dokumentasi proyek.

Cara Menjalankan
1. Buka folder proyek `final projek strukdat`.
2. Klik dua kali file `index.html` untuk membukanya langsung di browser (Chrome/Edge/Firefox)
3. Klik peta untuk menentukan Titik Awal (`S`), lalu klik beberapa lokasi untuk Titik Tujuan.
4. Pilih metode Sesuai Urutan atau Otomatis (Greedy), lalu klik hitung & Tampilkan Rute.
5. Anda juga dapat menekan tombol muat Contoh di kanan atas untuk langsung mencoba simulasi dengan 5 titik di Surabaya.

Penjelasan Algoritma
1. Perhitungan Jarak (Haversine)
Jarak antara dua koordinat `(lat1, lng1)` dan `(lat2, lng2)` dihitung menggunakan rumus **Haversine** pada fungsi `haversineDistance(p1, p2)` di `app.js` dengan radius bumi `R = 6371 km`.

2. Metode Sesuai Urutan
Fungsi `calculateInOrderRoute(start, dests)` langsung menggabungkan titik awal dan daftar tujuan sesuai urutan masuk: `[start, ...dests]`. Kompleksitas waktu: `O(n)`.

3. Metode Otomatis (Greedy / Nearest Neighbor)
Fungsi `calculateGreedyRoute(start, dests)`:
1. Mulai dari `current = start` dan salin semua tujuan ke daftar `unvisited`.
2. Selama `unvisited` belum kosong, cari titik dengan jarak `haversineDistance(current, titik)` paling kecil.
3. Pindahkan titik terdekat tersebut ke hasil rute, hapus dari `unvisited`, dan jadikan sebagai `current`.
4. Ulangi hingga semua titik tujuan dikunjungi. Kompleksitas waktu: `O(n^2)`.

Simulasi Video Interaktif
https://drive.google.com/drive/folders/1xurEYN_h3DSaZvy4RL47er2ZxrYoANzg?usp=sharing
