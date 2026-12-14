/* RUBAKI · data/lencana.js
   Semua lencana. Dipakai Rak Lencanaku di event.html (7 pertama) dan halaman lencana.html (semua).
   Kolom: id, nama, ikon (simbol SVG di halaman), event (event asalnya, sama dengan data/event.js),
          cara (cara mendapatkan), tautan (boleh kosong; kalau ada, lencana sudah bisa didapat)
   Lencana yang sudah didapat disimpan di localStorage "rubaki-lencana" (lihat js/event-hbn.js). */
var LENCANA = [
  { id: "sahabat-buku", nama: "Sahabat Buku", ikon: "#i-book", event: "Hari Buku Nasional", cara: "Tamatkan buku, jawab kuis, lalu main huruf berserakan di misi Pekan Hari Buku Nasional.", tautan: "event-hbn.html" },
  { id: "anak-hebat", nama: "Anak Hebat", ikon: "#i-star", event: "Hari Anak Nasional", cara: "Misinya dibuka saat Hari Anak Nasional." },
  { id: "pembaca-dunia", nama: "Pembaca Dunia", ikon: "#i-pin", event: "Hari Literasi Internasional", cara: "Misinya dibuka saat Hari Literasi Internasional." },
  { id: "penjelajah-rak", nama: "Penjelajah Rak", ikon: "#i-search", event: "Hari Kunjung Perpustakaan & Bulan Gemar Membaca", cara: "Misinya dibuka saat Hari Kunjung Perpustakaan." },
  { id: "pemuda-pembaca", nama: "Pemuda Pembaca", ikon: "#i-people", event: "Hari Sumpah Pemuda", cara: "Misinya dibuka saat Hari Sumpah Pemuda." },
  { id: "gemar-membaca", nama: "Gemar Membaca", ikon: "#i-heart", event: "Hari Gerakan Nasional Membaca", cara: "Misinya dibuka saat Hari Gerakan Nasional Membaca." },
  { id: "pendongeng-cilik", nama: "Pendongeng Cilik", ikon: "#i-moon", event: "Hari Dongeng Nasional", cara: "Misinya dibuka saat Hari Dongeng Nasional." },
  { id: "ruba-petualang", nama: "Ruba Petualang", ikon: "#i-sun", event: "Peluncuran RUBAKI", cara: "Segera hadir untuk para pendaki Puncak Petualangan." },
  { id: "murid-teladan", nama: "Murid Teladan", ikon: "#i-cal", event: "Hari Pendidikan Nasional", cara: "Misinya dibuka saat Hari Pendidikan Nasional." },
  { id: "kawan-pustakawan", nama: "Kawan Pustakawan", ikon: "#i-info", event: "Hari Pustakawan Indonesia", cara: "Misinya dibuka saat Hari Pustakawan Indonesia." },
  { id: "penjaga-perpustakaan", nama: "Penjaga Perpustakaan", ikon: "#i-home", event: "Gerakan Pemberdayaan Perpustakaan", cara: "Misinya dibuka saat Gerakan Pemberdayaan Perpustakaan." },
  { id: "ulang-tahun-ruba", nama: "Ulang Tahun Ruba", ikon: "#i-clock", event: "Hari Lahir RUBAKI", cara: "Misinya dibuka saat RUBAKI berulang tahun." }
];
