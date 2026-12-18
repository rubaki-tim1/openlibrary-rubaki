/* RUBAKI · data/peta.js
   Isi Peta Petualangan Ruba (peta.html). Dipakai js/peta.js, js/peta-kembali.js, dan Dandani Ruba (js/permainan.js).

   Lima wilayah mengikuti jenjang baca RUBAKI. Tiap wilayah punya lima tahap; tahap terakhir adalah tahap bos.
   Satu tahap = satu permainan Arena di level tertentu (permainan.html?game=<game>&level=<level>&peta=<id>).
   Level 1-5 tiap permainan diatur js/level.js (window.RubaLevel). Tahap dianggap lulus kalau level itu sudah
   dapat minimal 1 bintang ("rubaki:level-<game>"), atau, kalau sistem level belum ada, kalau permainannya
   selesai setelah tahap dibuka dari peta ("rubaki:selesai-<game>").

   Gerbang wilayah: wilayah sebelumnya sudah lulus sampai tahap bos, DAN misi baca beres.
   baca = jumlah buku jenjang itu yang harus ditamatkan (halaman terakhir sudah dibuka, lihat "rubaki-progres").
   Kalau di Sheet belum ada buku jenjang itu, buku jenjang apa saja boleh dihitung.

   Hadiah: satu lencana (data/lencana.js, disimpan di "rubaki-lencana") dan satu barang Dandani Ruba
   ("rubaki:hadiah-dandan"). Barang di HADIAH_DANDAN terkunci di Dandani Ruba sampai wilayahnya tamat. */
var PETA = [
  {
    id: "padang", nama: "Padang Bunga", jenjang: "A", umur: "±0-7 tahun", baca: 0, baju: "santai",
    cerita: "Ruba baru berangkat. Padang bunganya ramah, cocok buat pemanasan.",
    tahap: [
      { id: "padang-1", game: "beda", level: 1 },
      { id: "padang-2", game: "pasang", level: 1 },
      { id: "padang-3", game: "eja", level: 1 },
      { id: "padang-4", game: "tangkap", level: 1 },
      { id: "padang-5", game: "labirin", level: 1, bos: true }
    ],
    lencana: "jelajah-padang", hadiah: { jenis: "aksesori", id: "headphone", nama: "Headphone" }
  },
  {
    id: "kebun", nama: "Kebun Sayur", jenjang: "B1", umur: "±6-7 tahun", baca: 1, baju: "anak-sekolah",
    cerita: "Gerbang kebun dikunci Pak Tani. Kuncinya: satu buku yang sudah kamu tamatkan.",
    tahap: [
      { id: "kebun-1", game: "bayangan", level: 1 },
      { id: "kebun-2", game: "rapikan", level: 1 },
      { id: "kebun-3", game: "ingat", level: 1 },
      { id: "kebun-4", game: "hari", level: 2 },
      { id: "kebun-5", game: "misi", level: 1, bos: true }
    ],
    lencana: "jelajah-kebun", hadiah: { jenis: "warna", id: "emas", nama: "Bulu Emas" }
  },
  {
    id: "hutan", nama: "Hutan Pinus", jenjang: "B2", umur: "±7-8 tahun", baca: 1, baju: "petualang",
    cerita: "Hutannya rimbun dan jalannya berkelok. Baca dulu supaya tidak tersesat!",
    tahap: [
      { id: "hutan-1", game: "pasang", level: 2 },
      { id: "hutan-2", game: "tangkap", level: 2 },
      { id: "hutan-3", game: "eja", level: 2 },
      { id: "hutan-4", game: "beda", level: 3 },
      { id: "hutan-5", game: "labirin", level: 3, bos: true }
    ],
    lencana: "jelajah-hutan", hadiah: { jenis: "outfit", id: "pesta-peluncuran", nama: "Baju Pesta" }
  },
  {
    id: "danau", nama: "Danau Biru", jenjang: "B3", umur: "±8-10 tahun", baca: 1, baju: "pramuka",
    cerita: "Perahu ke seberang danau cuma mau berangkat kalau kamu sudah membaca.",
    tahap: [
      { id: "danau-1", game: "ingat", level: 3 },
      { id: "danau-2", game: "rapikan", level: 3 },
      { id: "danau-3", game: "bayangan", level: 3 },
      { id: "danau-4", game: "hari", level: 3 },
      { id: "danau-5", game: "labirin", level: 4, bos: true }
    ],
    lencana: "jelajah-danau", hadiah: { jenis: "warna", id: "salju", nama: "Bulu Salju" }
  },
  {
    id: "bukit", nama: "Bukit Bintang", jenjang: "C", umur: "±10-13 tahun", baca: 2, baju: "pustakawan",
    cerita: "Wilayah terakhir. Di puncak bukit ada perpustakaan rahasia Ruba.",
    tahap: [
      { id: "bukit-1", game: "eja", level: 4 },
      { id: "bukit-2", game: "pasang", level: 4 },
      { id: "bukit-3", game: "tangkap", level: 4 },
      { id: "bukit-4", game: "misi", level: 4 },
      { id: "bukit-5", game: "labirin", level: 5, bos: true }
    ],
    lencana: "jelajah-bukit", hadiah: { jenis: "aksesori", id: "mahkota", nama: "Mahkota" }
  }
];

/* barang Dandani Ruba yang terkunci sampai wilayahnya tamat: "<jenis>:<id>" */
var HADIAH_DANDAN = PETA.map(function (w) { return w.hadiah.jenis + ":" + w.hadiah.id; });
