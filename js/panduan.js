/* RUBAKI · js/panduan.js. Script khusus halaman ini, fungsi umum ada di js/main.js. */
(function () {
  function satu(id, aksi) {
    var g = document.getElementById(id);
    if (!g) return;
    g.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      g.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      aksi(b.dataset.k);
    });
  }

  var usia = {
    "A": "A · Pembaca Dini (±0–7 tahun): masih perlu didampingi saat membaca.",
    "B1": "B1 · Pembaca Awal (±6–7 tahun): mulai membaca kata dan kalimat pendek.",
    "B2": "B2 · Pembaca Awal (±7–8 tahun): kalimatnya lebih panjang.",
    "B3": "B3 · Pembaca Awal (±8–10 tahun): mulai membaca beberapa paragraf.",
    "C": "C · Pembaca Semenjana (±10–13 tahun): sudah lancar membaca paragraf."
  };
  satu("usia-baris", function (k) { document.getElementById("penjelas").textContent = usia[k]; });

  var pk = "", pu = "";
  var items = document.querySelectorAll("#daftar .mini");
  var kosong = document.getElementById("kosong");
  function tampil() {
    var n = 0;
    items.forEach(function (it) {
      var ok = (!pk || it.dataset.kat === pk) && (!pu || it.dataset.jenjang === pu);
      it.hidden = !ok; if (ok) n++;
    });
    kosong.style.display = n ? "none" : "block";
  }
  function toggle(id, set) {
    var g = document.getElementById(id);
    g.addEventListener("click", function (e) {
      var c = e.target.closest(".chip"); if (!c) return;
      var aktif = c.getAttribute("aria-pressed") === "true";
      g.querySelectorAll(".chip").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      if (!aktif) c.setAttribute("aria-pressed", "true");
      set(aktif ? "" : c.dataset.k); tampil();
    });
  }
  toggle("g-kat", function (v) { pk = v; });
  toggle("g-usia", function (v) { pu = v; });
  document.getElementById("reset").addEventListener("click", function () {
    pk = ""; pu = "";
    document.querySelectorAll("#g-kat .chip, #g-usia .chip").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
    tampil();
  });

  var bag = {
    sampul: "Sampul: gambar depan buku, sekaligus membantu anak mengenali bukunya.",
    info: "Info buku: judul, penulis, ilustrator (kalau ada), jenjang, bahasa, sumber, dan lisensi.",
    isi: "Isi cerita: dibaca halaman demi halaman, tinggal geser ke halaman berikutnya.",
    sumber: "Sumber asli: tombol ini membuka cerita di situs aslinya pada tab baru."
  };
  satu("g-bag", function (k) {
    document.querySelectorAll(".panduan .mock .bag").forEach(function (x) { x.classList.toggle("on", x.dataset.b === k); });
    document.getElementById("pen-bag").textContent = bag[k];
  });

  var lis = {
    BY: "BY: boleh dibaca dan dibagikan, asal menyebut nama penulisnya.",
    NC: "NC: hanya untuk non-komersial, jadi tidak boleh dijual atau dipakai cari untung.",
    ND: "ND: tidak boleh diubah atau diadaptasi. Hanya ada di beberapa buku."
  };
  satu("g-lis", function (k) { document.getElementById("pen-lis").textContent = lis[k]; });
})();
