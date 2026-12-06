/* RUBAKI · js/panduan.js. Script khusus halaman ini, fungsi umum ada di js/main.js. */
(function () {
  /* ---------- Gerak: boleh atau tidak ---------- */
  var hemat = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  // Dicek tiap klik, jadi kalau pengunjung mengubah pengaturan, halaman langsung ikut.
  function gerak() { return !(hemat && hemat.matches) && typeof document.body.animate === "function"; }
  var LEMBUT = "cubic-bezier(.2, .7, .3, 1)";

  function hentikan(el) {
    if (el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); });
  }

  // Supaya efek tekan (:active) juga terasa di Safari iPhone.
  document.addEventListener("touchstart", function () {}, { passive: true });

  /* ---------- Teks penjelas: memudar keluar, lalu memudar masuk sambil naik sedikit (±250 ms) ---------- */
  function ganti(id, teks) {
    var p = document.getElementById(id);
    var s = p.querySelector(".pj");
    var tujuan = p._tujuan === undefined ? s.textContent : p._tujuan;
    if (tujuan === teks) return;
    p._tujuan = teks;

    if (!gerak()) { s.textContent = teks; return; }
    // Kalau teks lama sedang memudar keluar, cukup ganti tujuannya: teks terakhir yang akan masuk.
    if (p._keluar) return;

    var op = parseFloat(getComputedStyle(s).opacity);
    hentikan(s); hentikan(p);
    p._keluar = s.animate(
      [{ opacity: op, transform: "none" }, { opacity: 0, transform: "translateY(-2px)" }],
      { duration: Math.max(40, 110 * op), easing: "ease-in", fill: "forwards" }
    );
    p._keluar.onfinish = function () {
      var t0 = p.getBoundingClientRect().height;
      s.textContent = p._tujuan;
      // pasang animasi masuk dulu, baru lepas animasi keluar, supaya tidak ada kedipan
      s.animate(
        [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
        { duration: 140, easing: LEMBUT }
      );
      p._keluar.cancel(); p._keluar = null;
      // tinggi kotak ikut menyesuaikan dengan halus kalau jumlah baris teksnya berubah
      var t1 = p.getBoundingClientRect().height;
      if (Math.abs(t1 - t0) > 1) {
        p.animate([{ height: t0 + "px" }, { height: t1 + "px" }], { duration: 200, easing: LEMBUT });
      }
    };
  }

  /* ---------- Grup tombol yang selalu ada satu pilihan ---------- */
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
  satu("usia-baris", function (k) { ganti("penjelas", usia[k]); });

  /* ---------- Filter contoh ---------- */
  var pk = "", pu = "";
  var daftar = document.getElementById("daftar");
  var items = Array.prototype.slice.call(daftar.querySelectorAll(".mini"));
  var kosong = document.getElementById("kosong");

  function lepasKeluar(it) {
    it.classList.remove("keluar");
    it.removeAttribute("aria-hidden");
    it.style.left = it.style.top = it.style.width = it.style.height = "";
  }

  function tampil() {
    var cocok = items.map(function (it) {
      return (!pk || it.dataset.kat === pk) && (!pu || it.dataset.jenjang === pu);
    });
    var n = cocok.filter(Boolean).length;

    if (!gerak()) {
      items.forEach(function (it, i) { hentikan(it); lepasKeluar(it); it.hidden = !cocok[i]; });
      hentikan(daftar); hentikan(kosong);
      kosong.style.display = n ? "none" : "block";
      return;
    }

    // 1. Catat yang sedang terlihat sekarang (posisi dan kepekatan), termasuk yang masih bergerak,
    //    supaya klik beruntun melanjutkan gerakan dari posisi terakhir, bukan meloncat.
    var kotak = daftar.getBoundingClientRect();
    var awal = items.map(function (it) {
      if (it.hidden) return null;
      var r = it.getBoundingClientRect();
      return { x: r.left, y: r.top, w: it.offsetWidth, h: it.offsetHeight, op: parseFloat(getComputedStyle(it).opacity) };
    });
    var opKosong = kosong.style.display === "block" ? parseFloat(getComputedStyle(kosong).opacity) : 0;

    // 2. Pasang keadaan akhir (sama persis dengan versi tanpa animasi).
    hentikan(daftar); hentikan(kosong);
    items.forEach(function (it, i) {
      // buku yang sedang memudar keluar dan tetap keluar dibiarkan menyelesaikan gerakannya
      if (it.classList.contains("keluar") && !cocok[i]) return;
      hentikan(it); lepasKeluar(it);
      it.hidden = !cocok[i];
    });
    kosong.style.display = n ? "none" : "block";
    var tinggiAkhir = daftar.getBoundingClientRect().height;

    // 3. Gerakkan dari keadaan lama ke keadaan akhir.
    items.forEach(function (it, i) {
      var a = awal[i];
      if (cocok[i] && a) {
        // tetap tampil: bergeser halus ke tempat barunya
        var r = it.getBoundingClientRect();
        var dx = a.x - r.left, dy = a.y - r.top;
        if (dx || dy || a.op < 1) {
          it.animate(
            [{ transform: "translate(" + dx + "px," + dy + "px)", opacity: a.op }, { transform: "none", opacity: 1 }],
            { duration: 260, easing: LEMBUT }
          );
        }
      } else if (cocok[i]) {
        // masuk: memudar dan muncul dari sedikit lebih kecil
        it.animate(
          [{ opacity: 0, transform: "scale(.9)" }, { opacity: 1, transform: "none" }],
          { duration: 240, delay: 70, easing: LEMBUT, fill: "backwards" }
        );
      } else if (a) {
        // keluar: tetap di tempatnya, memudar dan mengecil, lalu disembunyikan
        it.hidden = false;
        it.classList.add("keluar");
        it.setAttribute("aria-hidden", "true");
        it.style.left = (a.x - kotak.left) + "px";
        it.style.top = (a.y - kotak.top) + "px";
        it.style.width = a.w + "px"; it.style.height = a.h + "px";
        var anim = it.animate(
          [{ opacity: a.op, transform: "scale(1)" }, { opacity: 0, transform: "scale(.85)" }],
          { duration: Math.max(60, 180 * a.op), easing: "ease-in", fill: "forwards" }
        );
        anim.onfinish = function () { anim.cancel(); lepasKeluar(it); it.hidden = true; };
      }
    });

    // tinggi daftar ikut berubah halus
    if (Math.abs(kotak.height - tinggiAkhir) > 1) {
      daftar.animate(
        [{ height: kotak.height + "px" }, { height: tinggiAkhir + "px" }],
        { duration: 260, easing: LEMBUT }
      );
    }
    // tulisan "Belum ada buku..." muncul memudar setelah buku yang keluar hampir hilang
    if (!n && opKosong < 1) {
      kosong.animate(
        [{ opacity: opKosong, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
        { duration: 240, delay: opKosong ? 0 : 120, easing: LEMBUT, fill: "backwards" }
      );
    }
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

  /* ---------- Anatomi buku ---------- */
  var bag = {
    sampul: "Sampul: gambar depan buku, sekaligus membantu anak mengenali bukunya.",
    info: "Info buku: judul, penulis, ilustrator (kalau ada), jenjang, bahasa, sumber, dan lisensi.",
    isi: "Isi cerita: dibaca halaman demi halaman, tinggal geser ke halaman berikutnya.",
    sumber: "Sumber asli: tombol ini membuka cerita di situs aslinya pada tab baru."
  };
  document.querySelectorAll(".panduan .mock .bag").forEach(function (x) {
    x.addEventListener("animationend", function () { x.classList.remove("denyut"); });
  });
  satu("g-bag", function (k) {
    document.querySelectorAll(".panduan .mock .bag").forEach(function (x) {
      var pilih = x.dataset.b === k;
      // denyut sekali hanya untuk bagian yang baru dipilih
      if (pilih && !x.classList.contains("on") && gerak()) {
        x.classList.remove("denyut"); void x.offsetWidth; x.classList.add("denyut");
      }
      if (!pilih) x.classList.remove("denyut");
      x.classList.toggle("on", pilih);
    });
    ganti("pen-bag", bag[k]);
  });

  /* ---------- Lisensi ---------- */
  var lis = {
    BY: "BY: boleh dibaca dan dibagikan, asal menyebut nama penulisnya.",
    NC: "NC: hanya untuk non-komersial, jadi tidak boleh dijual atau dipakai cari untung.",
    ND: "ND: tidak boleh diubah atau diadaptasi. Hanya ada di beberapa buku."
  };
  satu("g-lis", function (k) { ganti("pen-lis", lis[k]); });
})();

/* ---------- Navbar bening saat posisi paling atas (sama seperti Beranda dan Koleksi) ---------- */
(function () {
  const topbar = document.querySelector(".topbar");
  function aturNavbar() { if (topbar) topbar.classList.toggle("topbar--bening", window.scrollY < 8); }
  window.addEventListener("scroll", aturNavbar, { passive: true });
  aturNavbar();
})();
