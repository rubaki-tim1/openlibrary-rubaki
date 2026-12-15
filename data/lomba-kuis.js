/* RUBAKI · data/lomba-kuis.js
   Isi lomba kuis live (kuis.html). Satu paket = satu lomba.
   Jenis soal
     pilih : pilihan ganda. pilihan berisi teks atau gambar. benar = nomor pilihan yang benar (mulai 0).
     urut  : susun urutan. item ditulis dalam urutan yang BENAR, di HP diacak.
   gambar soal (boleh kosong) tampil besar di layar depan. kabur: true membuat gambar pelan-pelan jelas.
   waktu = detik untuk menjawab (bawaan 20, urut 35). */
var GBR_BUKU = {
  kelinci: "https://storage.googleapis.com/lets-read-asia/bc70b8c3-b2ef-452b-b0f3-a01286f4e564/Images/",
  kura: "https://storage.googleapis.com/lets-read-asia/aaa1a617-5c8d-43a2-aaa7-28a33cbb2732/Images/",
  hari: "https://storage.googleapis.com/lets-read-asia/f7bbe6c5-13c3-4892-89ee-e485c59bd2f1/Images/"
};
var SAMPUL = {
  tiga: "https://lh3.googleusercontent.com/vh8no2BRz3vezLIhWFryj22c99SlL9NbvJFEsv6DkscP7V5BfQHXUYNOplWzDpA2B2ClthinKuz5qacX4HLQABHkPA=s1024",
  kelinci: "https://lh3.googleusercontent.com/FHlnhj4h5XCsoJ1qZZz5TrEptFA2nokb6g55oje-8Y4tQvnEUv0na4vxpLxJ__uoL5mRX3AQtvORzRW29B1tWpUDz2hKm961OH3oig=s1024",
  lebah: "https://lh3.googleusercontent.com/Aeha0e6vl5akC4OxuFhwyM7Z_iBgpbCVRPHeeiPoStQeWqykOWlk8TXdDuHAJFp_oHp02OhHD9tVnjxotNDxgKQ=s1024",
  iko: "https://lh3.googleusercontent.com/JiLKIKifU8oIWzD5lQD-PEU9msj44LhlK3_T9QsmotwTFivxFD8atOLIuNOKe0CidM_jWPScv7Z-OJDJYJ2CC60=s1024",
  bebek: "https://lh3.googleusercontent.com/EbMOqhNCAoI-UjPkUITeS1mjn0ZkNVNARIT8yZ310kf50MATWMrmp7NfqeHbDkoDAlKkiM_l6WD9qpTxfO-j2Vf3lb5PQfXY9YAn9w=s1024",
  kura: "https://lh3.googleusercontent.com/bqu-ANJNlmqiKCBTdwLnUu8H1a5KRDUHCd4ZlCx1puE2Mnweg_IaKM1R36c1G-JER-qgdm1KkViFczlmvL5emQ9P0mxJmvdSEhN_YH0=s1024",
  pluto: "https://lh3.googleusercontent.com/fgye2ipvf3kvt9vkI2vBBuxp6hPIY-aZY_eFtl4SQUtLFSWUFzIiEhQgLsqx8TrfUd7B34aarmtrEHwSi4ZN4nTT=s1024",
  kunang: "https://lh3.googleusercontent.com/FJ5jAfz85VVzvi_DAXrdiYNu9Z-acrj30JX5dP0kArY-V8Lcinw53Ug8Eo1XlXuYLw7bXqt_rcZojRB_kUSuhxs9QLuJKb2FiaBy=s1024"
};

var PAKET_KUIS = {
  "tebak-ekor": {
    judul: "Detail Kecil Ruba",
    ikon: "img/lomba/ekor-benar.png",
    ringkas: "Seberapa teliti kamu mengenal Ruba? Perhatikan detail kecilnya, dari ekor sampai bukunya.",
    soal: [
      { jenis: "pilih", tanya: "Ruba kehilangan ekornya! Mana ekor Ruba yang benar?", gambar: "img/lomba/ruba-tanpa-ekor.png",
        pilihan: [{ gambar: "img/lomba/ekor-benar.png" }, { gambar: "img/lomba/ekor-kebalik.png" }, { gambar: "img/lomba/ekor-oranye.png" }, { gambar: "img/lomba/ekor-abu.png" }], benar: 0 },
      { jenis: "pilih", tanya: "Mana warna bulu Ruba yang asli?", rubaWarna: true,
        pilihan: [{ warna: "merah", teks: "Merah" }, { warna: "oranye", teks: "Oranye" }, { warna: "cokelat", teks: "Cokelat" }, { warna: "abu", teks: "Abu-abu" }], benar: 1 },
      { jenis: "pilih", tanya: "Gambar apa yang ada di sampul buku yang selalu dibaca Ruba?",
        pilihan: [{ teks: "Bintang" }, { teks: "Bulan" }, { teks: "Hati" }, { teks: "Bunga" }], benar: 2 },
      { jenis: "pilih", tanya: "Nama Ruba diambil dari apa?",
        pilihan: [{ teks: "Rumah Baca" }, { teks: "RUBAKI" }, { teks: "Ruang Bahasa" }, { teks: "Rubah Baik" }], benar: 1 },
      { jenis: "pilih", tanya: "Bagian tubuh Ruba yang mana yang ujungnya berwarna krem?",
        pilihan: [{ teks: "Telinga" }, { teks: "Hidung" }, { teks: "Ekor" }, { teks: "Kaki" }], benar: 2 }
    ]
  },

  "kuis-kilat": {
    judul: "Kuis Kilat Cerita",
    ikon: "img/ruba/piala/emas.png",
    ringkas: "Pertanyaan cepat dari buku-buku di rak RUBAKI. Makin cepat benar, makin besar poinnya.",
    soal: [
      { jenis: "pilih", buku: "Tiga Rumah Ajaib", tanya: "Rumah apa yang dipilih putri bungsu?", gambar: SAMPUL.tiga,
        pilihan: [{ teks: "Rumah penuh emas" }, { teks: "Rumah penghasil makanan" }, { teks: "Rumah penuh buku" }, { teks: "Rumah penuh mainan" }], benar: 2 },
      { jenis: "pilih", buku: "Kelinci Cokelat yang Cerdik", tanya: "Apa yang diberikan Kelinci Cokelat kepada bawahan Raja Harimau?", gambar: GBR_BUKU.kelinci + "p-7.jpg",
        pilihan: [{ teks: "Kumis harimau" }, { teks: "Duri landak" }, { teks: "Bulu burung" }, { teks: "Batu kali" }], benar: 1 },
      { jenis: "pilih", buku: "Kawan Pertama Iko", tanya: "Siapa yang memberi Iko sepotong roti di toko roti?", gambar: SAMPUL.iko,
        pilihan: [{ teks: "Kiko" }, { teks: "Ayah Kiko" }, { teks: "Penjual roti" }, { teks: "Anak-anak di jalan" }], benar: 0 },
      { jenis: "pilih", buku: "Kawan Pertama Iko", tanya: "Iko menyelamatkan Kiko dari apa?",
        pilihan: [{ teks: "Anjing galak" }, { teks: "Hujan deras" }, { teks: "Ular" }, { teks: "Api" }], benar: 2 },
      { jenis: "pilih", buku: "Mengapa Lebah Berdengung?", tanya: "Dari mana suara dengung lebah berasal?", gambar: SAMPUL.lebah,
        pilihan: [{ teks: "Kepakan sayapnya" }, { teks: "Mulutnya" }, { teks: "Sengatnya" }, { teks: "Kakinya" }], benar: 0 },
      { jenis: "pilih", buku: "Petualangan Kura-Kura ke Pasar", tanya: "Apa yang dibeli Kura-kura di pasar?", gambar: GBR_BUKU.kura + "p-2.jpg",
        pilihan: [{ teks: "Layang-layang" }, { teks: "Benih" }, { teks: "Roti" }, { teks: "Vas bunga" }], benar: 1 },
      { jenis: "pilih", buku: "Hari-Hariku", tanya: "Ke mana mereka semua pergi pada Minggu pagi?", gambar: GBR_BUKU.hari + "p-7.png",
        pilihan: [{ teks: "Sawah" }, { teks: "Kebun" }, { teks: "Pasar" }, { teks: "Pantai" }], benar: 3 },
      { jenis: "pilih", buku: "Bisakah Bebek Melompat?", tanya: "Bebek bisa berenang, tetapi tidak bisa ...", gambar: SAMPUL.bebek,
        pilihan: [{ teks: "Berjalan" }, { teks: "Melompat" }, { teks: "Makan" }, { teks: "Bersuara" }], benar: 1 }
    ]
  },

  "benar-salah": {
    judul: "Benar atau Salah, Ruba?",
    ikon: "img/ruba/badan/pendongeng-depan.png",
    ringkas: "Ruba bercerita, tapi kadang ia keliru. Tebak, ucapannya benar atau salah?",
    soal: [
      { jenis: "pilih", buku: "Bisakah Bebek Melompat?", tanya: "Kata Ruba: “Kodok bisa melompat, tetapi tidak bisa terbang.”", pilihan: [{ teks: "Benar" }, { teks: "Salah" }], benar: 0 },
      { jenis: "pilih", buku: "Tiga Rumah Ajaib", tanya: "Kata Ruba: “Putri pertama memilih rumah yang penuh emas.”", pilihan: [{ teks: "Benar" }, { teks: "Salah" }], benar: 1 },
      { jenis: "pilih", buku: "Mengapa Lebah Berdengung?", tanya: "Kata Ruba: “Lebah bisa mengenali wajah, seperti manusia.”", pilihan: [{ teks: "Benar" }, { teks: "Salah" }], benar: 0 },
      { jenis: "pilih", buku: "Kawan Pertama Iko", tanya: "Kata Ruba: “Iko adalah seekor anjing jalanan.”", pilihan: [{ teks: "Benar" }, { teks: "Salah" }], benar: 1 },
      { jenis: "pilih", buku: "Kelinci Cokelat yang Cerdik", tanya: "Kata Ruba: “Raja Harimau menjauh dari Hutan Hijau setelah melihat duri landak.”", pilihan: [{ teks: "Benar" }, { teks: "Salah" }], benar: 0 },
      { jenis: "pilih", buku: "Petualangan Kura-Kura ke Pasar", tanya: "Kata Ruba: “Kura-kura akhirnya pulang saat musim panas.”", pilihan: [{ teks: "Benar" }, { teks: "Salah" }], benar: 1 },
      { jenis: "pilih", buku: "Hari-Hariku", tanya: "Kata Ruba: “Senin sore aku mencari kepiting bersama kakak perempuanku.”", pilihan: [{ teks: "Benar" }, { teks: "Salah" }], benar: 0 },
      { jenis: "pilih", buku: "Petualangan Kura-Kura ke Pasar", tanya: "Kata Ruba: “Ibu Kura-kura menaruh bunga dari anaknya di dalam vas.”", pilihan: [{ teks: "Benar" }, { teks: "Salah" }], benar: 0 }
    ]
  },

  "susun-cerita": {
    judul: "Susun Cerita",
    ikon: "img/ruba/badan/pustakawan-depan.png",
    ringkas: "Gambar-gambar cerita teracak. Ketuk sesuai urutan kejadiannya.",
    soal: [
      { jenis: "urut", buku: "Kelinci Cokelat yang Cerdik", tanya: "Urutkan kejadian di Hutan Hijau!",
        item: [{ gambar: GBR_BUKU.kelinci + "p-2.jpg", teks: "Utusan Harimau datang" }, { gambar: GBR_BUKU.kelinci + "p-6.jpg", teks: "Kelinci menemui Landak" }, { gambar: GBR_BUKU.kelinci + "p-9.jpg", teks: "Raja Harimau melihat duri" }, { gambar: GBR_BUKU.kelinci + "p-10.jpg", teks: "Hutan Hijau damai" }] },
      { jenis: "urut", buku: "Petualangan Kura-Kura ke Pasar", tanya: "Urutkan perjalanan Kura-kura!",
        item: [{ gambar: GBR_BUKU.kura + "p-1.jpg", teks: "Pergi ke pasar" }, { gambar: GBR_BUKU.kura + "p-2.jpg", teks: "Membeli benih" }, { gambar: GBR_BUKU.kura + "p-4.jpg", teks: "Pulang saat musim dingin" }, { gambar: GBR_BUKU.kura + "p-6.jpg", teks: "Disambut Ibu" }] },
      { jenis: "urut", buku: "Hari-Hariku", tanya: "Urutkan hari-harinya, dari Senin sampai Minggu!",
        item: [{ gambar: GBR_BUKU.hari + "p-1.png", teks: "Mencari kepiting" }, { gambar: GBR_BUKU.hari + "p-3.png", teks: "Pergi ke sawah" }, { gambar: GBR_BUKU.hari + "p-5.png", teks: "Belajar menari" }, { gambar: GBR_BUKU.hari + "p-7.png", teks: "Pergi ke pantai" }] }
    ]
  },

  "siapa-bilang": {
    judul: "Siapa yang Bilang?",
    ikon: "img/ruba/badan/anak-sekolah-depan.png",
    ringkas: "Ada kutipan dari buku. Tebak tokoh mana yang mengucapkannya.",
    soal: [
      { jenis: "pilih", buku: "Tiga Rumah Ajaib", tanya: "“Ayah, aku mau rumah penghasil makanan!”", pilihan: [{ teks: "Putri pertama" }, { teks: "Putri kedua" }, { teks: "Putri bungsu" }, { teks: "Sang kakek" }], benar: 0 },
      { jenis: "pilih", buku: "Kelinci Cokelat yang Cerdik", tanya: "“Bisakah kamu memberiku salah satu dari duri-durimu?”", pilihan: [{ teks: "Landak" }, { teks: "Raja Harimau" }, { teks: "Kelinci Cokelat" }, { teks: "Bawahan Harimau" }], benar: 2 },
      { jenis: "pilih", buku: "Kelinci Cokelat yang Cerdik", tanya: "“Pemimpin Hutan Hijau pastilah sangat besar dan kejam.”", pilihan: [{ teks: "Kelinci Cokelat" }, { teks: "Raja Harimau" }, { teks: "Landak" }, { teks: "Kura-kura" }], benar: 1 },
      { jenis: "pilih", buku: "Kawan Pertama Iko", tanya: "“Aku tidak akan membiarkanmu menyakiti Kiko!”", pilihan: [{ teks: "Ayah Kiko" }, { teks: "Ular" }, { teks: "Iko" }, { teks: "Kiko" }], benar: 2 },
      { jenis: "pilih", buku: "Kawan Pertama Iko", tanya: "“Papa, cepat ke sini! Ada ular di halaman rumah kita!”", pilihan: [{ teks: "Iko" }, { teks: "Kiko" }, { teks: "Ibu Kiko" }, { teks: "Tetangga" }], benar: 1 },
      { jenis: "pilih", buku: "Petualangan Kura-Kura ke Pasar", tanya: "“Anakku sayang, kamu sungguh anak yang tekun.”", pilihan: [{ teks: "Penjual di pasar" }, { teks: "Kura-kura" }, { teks: "Ibu Kura-kura" }, { teks: "Layang-layang" }], benar: 2 }
    ]
  },

  "kata-hilang": {
    judul: "Kata yang Hilang",
    ikon: "img/ruba/badan/santai-depan.png",
    ringkas: "Satu kata di kalimat cerita hilang. Pilih kata yang tepat!",
    soal: [
      { jenis: "pilih", buku: "Bisakah Bebek Melompat?", tanya: "“Bebek bisa ____, tetapi tak bisa melompat.”", pilihan: [{ teks: "terbang" }, { teks: "berenang" }, { teks: "berlari" }, { teks: "merayap" }], benar: 1 },
      { jenis: "pilih", buku: "Bisakah Bebek Melompat?", tanya: "“Kupu-kupu bisa terbang, tetapi tak bisa ____.”", pilihan: [{ teks: "berlari" }, { teks: "hinggap" }, { teks: "melihat" }, { teks: "makan" }], benar: 0 },
      { jenis: "pilih", buku: "Mengapa Lebah Berdengung?", tanya: "“Lebah membawa serbuk sari seperti tukang ____ mengantarkan surat.”", pilihan: [{ teks: "roti" }, { teks: "kebun" }, { teks: "pos" }, { teks: "sayur" }], benar: 2 },
      { jenis: "pilih", buku: "Tiga Rumah Ajaib", tanya: "“Di rumah itu, kalian selalu menemukan ____ baru yang belum pernah kalian baca.”", pilihan: [{ teks: "mainan" }, { teks: "emas" }, { teks: "kue" }, { teks: "buku" }], benar: 3 },
      { jenis: "pilih", buku: "Hari-Hariku", tanya: "“Rabu pagi aku belajar ____.”", pilihan: [{ teks: "berpuisi" }, { teks: "berenang" }, { teks: "memasak" }, { teks: "menggambar" }], benar: 0 },
      { jenis: "pilih", buku: "Kelinci Cokelat yang Cerdik", tanya: "“Di Hutan ____, semua penghuni hidup rukun dan damai.”", pilihan: [{ teks: "Tua" }, { teks: "Gelap" }, { teks: "Hijau" }, { teks: "Biru" }], benar: 2 }
    ]
  },

  "tebak-sampul": {
    judul: "Tebak Sampul",
    ikon: "img/ruba/badan/petualang-depan.png",
    ringkas: "Sampul buku muncul samar-samar lalu makin jelas. Tebak judulnya secepat mungkin!",
    soal: [
      { jenis: "pilih", tanya: "Buku apa ini?", gambar: SAMPUL.tiga, kabur: true, pilihan: [{ teks: "Tiga Rumah Ajaib" }, { teks: "Kunang-kunang" }, { teks: "Mencari Pluto" }, { teks: "Kawan Pertama Iko" }], benar: 0 },
      { jenis: "pilih", tanya: "Buku apa ini?", gambar: SAMPUL.kelinci, kabur: true, pilihan: [{ teks: "Bisakah Bebek Melompat?" }, { teks: "Kelinci Cokelat yang Cerdik" }, { teks: "Pernikahan Rubah" }, { teks: "Hari-Hariku" }], benar: 1 },
      { jenis: "pilih", tanya: "Buku apa ini?", gambar: SAMPUL.lebah, kabur: true, pilihan: [{ teks: "Kunang-kunang" }, { teks: "Tiga Rumah Ajaib" }, { teks: "Mengapa Lebah Berdengung?" }, { teks: "Benih Istimewa" }], benar: 2 },
      { jenis: "pilih", tanya: "Buku apa ini?", gambar: SAMPUL.iko, kabur: true, pilihan: [{ teks: "Kucing di Pegunungan Ghat" }, { teks: "Kawan Pertama Iko" }, { teks: "Aku Sayang Ibu" }, { teks: "Mencari Pluto" }], benar: 1 },
      { jenis: "pilih", tanya: "Buku apa ini?", gambar: SAMPUL.kura, kabur: true, pilihan: [{ teks: "Petualangan Kura-Kura ke Pasar" }, { teks: "Petualangan Bena dan Mima" }, { teks: "Kepiting untuk Makan Malam" }, { teks: "Bisakah Bebek Melompat?" }], benar: 0 },
      { jenis: "pilih", tanya: "Buku apa ini?", gambar: SAMPUL.pluto, kabur: true, pilihan: [{ teks: "Kunang-kunang" }, { teks: "Terumbu Karang yang Memanas" }, { teks: "Hari yang Mengesankan" }, { teks: "Mencari Pluto" }], benar: 3 }
    ]
  }
};
