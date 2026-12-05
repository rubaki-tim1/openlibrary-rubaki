# Panduan Tim RUBAKI

Catatan kerja untuk anggota Tim 1 yang ikut mengubah isi repo ini. Pengunjung umum cukup membaca [README](README.md).

## Pembagian file

Satu orang cuma mengubah file bagiannya sendiri, biar nggak saling timpa.

| Bagian | File yang boleh diubah |
|---|---|
| Beranda | `index.html`, `css/beranda.css`, `js/beranda.js` |
| Katalog dan Pencarian | `koleksi.html`, `css/koleksi.css`, `js/koleksi.js` |
| Detail Koleksi (halaman baca) | `detail.html`, `css/detail.css`, `js/detail.js` |
| Panduan, Kontributor, Event, Tentang | `panduan.html`, `kontributor.html`, `event.html`, `tentang.html` beserta CSS dan JS-nya |
| Data Buku, Pengumuman, dan Event | `data/buku.js`, `data/pengumuman.js`, `data/event.js` |
| CSS Global (Hanifa) | `css/style.css`, `js/main.js`, `DESIGN.md` |

Navbar, footer, dialog detail buku, dan dialog pencarian di tiap halaman udah jadi, jangan diubah. Bagian yang boleh kamu ubah ada di dalam `<main>`, ditandai komentar `ISI HALAMAN`.

Fungsi umum (kartu buku, favorit, dialog detail, pencarian, toast) ada di `js/main.js`. Script halaman kamu tinggal memakainya. Halaman baca dibuka lewat `detail.html?id=<id buku>`, misalnya `detail.html?id=kancil`.

## Cara ngerjain

1. Buka file halaman kamu di repo ini, salin isinya
2. Buka chat AI, lampirin `css/style.css` dan `js/main.js`, tempel isi file halaman kamu (warna dan komponen terbaru ada di `css/style.css`)
3. Minta AI ngisi bagian `<main>` sesuai tugas kamu, tanpa ngubah navbar, footer, dan bagian `<head>`
4. Download hasilnya, terus upload ke repo ini (Add file, Upload files) dengan nama file yang sama persis

## Cara ngetes di laptop

Download repo (Code, Download ZIP), ekstrak, lalu buka `index.html` di browser.

## Menambah isi buku supaya bisa dibaca di RUBAKI (buku flip)

Buku di Koleksi defaultnya membuka tautan sumber asli. Kalau isi halamannya diketik di sheet **Halaman** (spreadsheet "open_library_final_diperbaiki"), buku itu dibaca langsung di RUBAKI sebagai buku flip dan progres bacanya tersimpan.

Satu baris = satu halaman buku:

| Kolom | Isi |
|---|---|
| `id_buku` | sama persis dengan kolom `id` di sheet Koleksi, misalnya `aku-sayang-ibu` |
| `nomor` | urutan halaman: 1, 2, 3, … |
| `teks` | teks cerita di halaman itu |
| `gambar` | alamat gambar lengkap (`https://…`), boleh dikosongkan |

Catatan:
- Tulis alamat lengkap sebagai teks biasa, jangan pakai hyperlink di atas judul, karena hyperlink tidak terbaca situs.
- Cantumkan sumber dan lisensi buku di sheet Koleksi. Buku CC BY-NC boleh dipakai di RUBAKI karena nonkomersial.
- Perubahan di spreadsheet muncul di situs setelah beberapa menit.
