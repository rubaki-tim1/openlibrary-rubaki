/* RUBAKI · data/event.js
   Satu objek = satu event. Dipakai di Beranda (section Pengumuman) dan halaman Event.
   Kolom:
     id       nama unik tanpa spasi, jadi alamat event.html#id
     bulan    1-12, hari 1-31 (diperingati tiap tahun)
     kategori Anak, Remaja, Pendidikan, Perpustakaan, Literasi, atau Internasional
     nama, ringkas (satu kalimat untuk kartu Beranda), isi (paragraf di halaman Event), dasar (dasar penetapan)
     tahun    (boleh kosong) isi untuk event sekali jalan, bukan peringatan tahunan
     tautan, tombol (boleh kosong) tombol ajakan di kartu, misalnya masuk ke lomba */
var EVENT = [
  {
    id: "peluncuran-rubaki",
    bulan: 12, hari: 15, tahun: 2026,
    kategori: "Lomba",
    nama: "Peluncuran RUBAKI: Puncak Petualangan",
    ringkas: "Lomba membaca bareng! Setiap halaman yang kamu baca membuat Ruba-mu naik satu batu.",
    isi: "Rayakan peluncuran RUBAKI dengan membaca Aku Sayang Ibu bersama teman-teman. Pilih pakaian dan warna Ruba-mu, lalu tunggu aba-aba dari kakak panitia. Setiap halaman yang kamu baca membuat Ruba-mu naik satu batu menuju puncak bukit. Setelah tamat, ada kuis kecil tentang ceritanya.",
    tautan: "lomba.html?kode=RUBAKI26",
    tombol: "Ikut lomba",
    misi: "event-hbn.html?event=peluncuran",
    misiTombol: "Misi Peluncuran"
  },
  {
    id: "hari-pendidikan-nasional",
    bulan: 5, hari: 2,
    kategori: "Pendidikan",
    nama: "Hari Pendidikan Nasional",
    ringkas: "Merayakan hari lahir Ki Hadjar Dewantara, Bapak Pendidikan Nasional.",
    isi: "Tanggal 2 Mei diambil dari hari lahir Ki Hadjar Dewantara. Peringatan ini mengingatkan bahwa setiap anak dan remaja berhak belajar, termasuk lewat buku, perpustakaan, dan sumber belajar digital.",
    dasar: "Keppres Nomor 316 Tahun 1959 tentang Hari-Hari Nasional yang Bukan Hari Libur (16 Desember 1959)"
  },
  {
    id: "hari-buku-nasional",
    bulan: 5, hari: 17,
    kategori: "Perpustakaan",
    nama: "Hari Buku Nasional & HUT Perpusnas RI",
    ringkas: "Ulang tahun Perpustakaan Nasional sekaligus hari untuk merayakan buku.",
    isi: "Hari Buku Nasional dicetuskan pada 2002 oleh Menteri Pendidikan Nasional Abdul Malik Fadjar. Tanggal 17 Mei dipilih karena Perpustakaan Nasional RI berdiri pada 17 Mei 1980 dan IKAPI berdiri pada 17 Mei 1950.",
    dasar: "Gagasan Menteri Pendidikan Nasional Abdul Malik Fadjar, 2002",
    tautan: "event-hbn.html",
    tombol: "Ikut Pekan Hari Buku"
  },
  {
    id: "gerakan-pemberdayaan-perpustakaan",
    bulan: 5, hari: 17,
    kategori: "Perpustakaan",
    nama: "Gerakan Pemberdayaan Perpustakaan",
    ringkas: "Ajakan memperbanyak dan merawat perpustakaan di sekitar kita.",
    isi: "Pada HUT ke-26 Perpustakaan Nasional tahun 2006, Presiden Susilo Bambang Yudhoyono mencanangkan Gerakan Pemberdayaan Perpustakaan dan Perbukuan. Salah satu wujudnya adalah memperluas taman bacaan di tempat umum.",
    dasar: "Pencanangan Presiden Susilo Bambang Yudhoyono di Perpustakaan Nasional, 2006"
  },
  {
    id: "hari-pustakawan-indonesia",
    bulan: 7, hari: 7,
    kategori: "Perpustakaan",
    nama: "Hari Pustakawan Indonesia",
    ringkas: "Hari terima kasih untuk para pustakawan yang menjaga dan membagikan ilmu.",
    isi: "Tanggal 7 Juli dipilih karena Ikatan Pustakawan Indonesia (IPI) dibentuk dalam Kongres Pustakawan di Ciawi, Bogor, pada 5–7 Juli 1973. Pemerintah kemudian mengukuhkannya sebagai hari resmi.",
    dasar: "Keputusan Menteri Pendidikan Dasar dan Menengah Nomor 81/M/2025 (25 Juni 2025)"
  },
  {
    id: "hari-anak-nasional",
    bulan: 7, hari: 23,
    kategori: "Anak",
    nama: "Hari Anak Nasional",
    ringkas: "Hari untuk merayakan hak anak, termasuk hak membaca dan bermain.",
    isi: "Tanggal 23 Juli merujuk pada pengesahan Undang-Undang tentang Kesejahteraan Anak pada 23 Juli 1979. Fokusnya pada pemenuhan hak dan perlindungan anak, juga menumbuhkan kebiasaan membaca sejak kecil.",
    dasar: "Keppres Nomor 44 Tahun 1984"
  },
  {
    id: "hari-literasi-internasional",
    bulan: 9, hari: 8,
    kategori: "Internasional",
    nama: "Hari Literasi Internasional",
    ringkas: "Hari literasi sedunia yang ditetapkan UNESCO.",
    isi: "UNESCO menetapkannya pada 1966 dan mulai diperingati tiap tahun sejak 1967. Pesannya, bisa membaca dan menulis adalah hak setiap orang dan dasar untuk hidup damai dan maju.",
    dasar: "Penetapan UNESCO, 1966"
  },
  {
    id: "hari-kunjung-perpustakaan",
    bulan: 9, hari: 14,
    kategori: "Perpustakaan",
    nama: "Hari Kunjung Perpustakaan & Bulan Gemar Membaca",
    ringkas: "Ayo mampir ke perpustakaan, yang di gedung maupun yang daring.",
    isi: "Diumumkan Presiden Soeharto pada 1995 atas usulan Kepala Perpustakaan Nasional, sehingga September dikenal sebagai Bulan Gemar Membaca. Anak dan pelajar diajak memakai layanan perpustakaan, termasuk koleksi digital.",
    dasar: "Pencanangan Presiden Soeharto, 14 September 1995"
  },
  {
    id: "hari-sumpah-pemuda",
    bulan: 10, hari: 28,
    kategori: "Remaja",
    nama: "Hari Sumpah Pemuda",
    ringkas: "Mengenang ikrar pemuda 1928 tentang satu tanah air, bangsa, dan bahasa.",
    isi: "Bagi remaja sekarang, semangat Sumpah Pemuda bisa diwujudkan dengan menjaga persatuan dan cermat memilah informasi di internet.",
    dasar: "Keppres Nomor 316 Tahun 1959"
  },
  {
    /* Tahun dan tokoh pencanangan (disebut 2003, masa Presiden Megawati) belum ketemu sumber resminya,
       jadi belum ditampilkan. Kalau Divisi Riset sudah menemukan sumbernya, tambahkan ke isi dan kolom dasar. */
    id: "hari-gerakan-nasional-membaca",
    bulan: 11, hari: 12,
    kategori: "Literasi",
    nama: "Hari Gerakan Nasional Membaca",
    ringkas: "Hari untuk mengajak semua orang lebih sering membaca.",
    isi: "Diperingati setiap 12 November sebagai ajakan bersama untuk menaikkan minat baca masyarakat Indonesia, dimulai dari rumah, sekolah, dan perpustakaan."
  },
  {
    id: "hari-dongeng-nasional",
    bulan: 11, hari: 28,
    kategori: "Anak",
    nama: "Hari Dongeng Nasional",
    ringkas: "Hari untuk bercerita dan mendengarkan dongeng bersama.",
    isi: "Diperingati sejak 2015 atas inisiatif komunitas pendongeng dan pegiat literasi. Tanggalnya diambil dari hari lahir Drs. Suyadi (Pak Raden), pendongeng dan pencipta Si Unyil.",
    dasar: "Deklarasi komunitas pendongeng dan pegiat literasi, 2015"
  },
  {
    id: "hari-lahir-rubaki",
    bulan: 12, hari: 15,
    kategori: "Perpustakaan",
    nama: "Hari Lahir RUBAKI",
    ringkas: "Hari RUBAKI · Ruang Baca Kita pertama kali diperkenalkan.",
    isi: "Pada 15 Desember 2026 RUBAKI diperkenalkan untuk pertama kalinya di depan dosen dan mahasiswa Ilmu Perpustakaan. Setiap tahun tanggal ini dirayakan sebagai hari lahir ruang baca online untuk anak ini.",
    dasar: "Peluncuran RUBAKI oleh Tim 1, 15 Desember 2026"
  }
];
