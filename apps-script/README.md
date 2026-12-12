# Papan skor dan review "Selesai baca!"

Skor dan review dari bagian "Selesai baca!" di halaman Membaca disimpan di Google Sheet
lewat Apps Script. Kodenya ada di `skor.gs`.

Pakai **Google Sheet baru yang terpisah**, bukan sheet katalog. Sheet katalog di-publish ke web,
jadi kalau skor dan review ditaruh di sana, nama pemain dan kalimat review ikut terbuka.

## Cara pasang (sekali saja, sekitar 5 menit)

1. Buka Google Sheets, buat spreadsheet baru, beri nama misalnya **RUBAKI Skor**.
2. Menu **Ekstensi → Apps Script**.
3. Hapus isi `Code.gs`, lalu tempel seluruh isi `skor.gs`. Klik ikon simpan.
4. Klik **Terapkan → Deployment baru**.
   - Pilih jenis: **Aplikasi web**.
   - Jalankan sebagai: **Saya**.
   - Siapa yang memiliki akses: **Siapa saja**.
5. Klik **Terapkan**. Google akan minta izin akses ke spreadsheet itu; pilih akunmu lalu izinkan.
6. Salin **URL aplikasi web** (berakhiran `/exec`).
7. Tempel URL itu di `js/selesai.js`, di baris `const SKOR_URL = "";`.

Tab **Skor** dan **Review** dibuat otomatis saat skor pertama masuk.

## Cek cepat

Buka `URL/exec?buku=apakah-sudah-asin` di browser. Kalau muncul `{"ok":true,...}`, Apps Script-nya jalan.

## Kalau kodenya diubah

Setelah mengedit `skor.gs` di Apps Script, pilih **Terapkan → Kelola deployment → edit (ikon pensil)
→ Versi: Versi baru → Terapkan**. URL-nya tetap sama.

## Merawat data

- Kalimat review tidak tampil di situs. Baca di tab **Review**; yang tampil di situs cuma rata-rata
  bintang dan perasaan terbanyak.
- Nama yang tidak pantas: hapus barisnya di tab **Skor** (dan **Review**). Papan skor di situs ikut
  berubah dalam 20 detik.
- Tanpa login, skor selalu mungkin dicurangi. Yang dicegah: skor yang mustahil, kiriman beruntun dari
  nama yang sama, dan lebih dari 60 kiriman per menit.
