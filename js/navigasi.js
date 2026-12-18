/* RUBAKI · js/navigasi.js
   Pindah halaman tanpa memuat ulang, supaya musik latar tidak terputus.

   Cara kerjanya
   - Klik tautan ke halaman RUBAKI (kecuali halaman baca buku dan layar Main Bareng kuis/lomba) diambil alih: halaman tujuan
     diambil dengan fetch, lalu hanya <main>, judul tab, CSS halaman, dan script halaman yang ditukar.
     Header, footer, dialog, dan musik tetap di tempatnya.
   - Script halaman dijalankan lagi dengan menyisipkan tag <script src> satu per satu, berurutan.
     Tidak memakai eval atau new Function, jadi Content-Security-Policy bisa tetap ketat
     (script-src 'self'). Karena itu setiap file script halaman membungkus isinya dalam
     (function () { ... })(); supaya aman dijalankan lebih dari sekali, dan halaman tidak
     boleh punya script inline (kalau ada, halaman dibuka dengan cara biasa).
   - Semua pendengar (listener) dan timer yang dipasang script halaman dicatat, lalu dicabut saat
     pengunjung pindah halaman, supaya tidak ada sisa yang berjalan di latar (misalnya carousel Beranda).
   - Kalau ada yang gagal, halaman dibuka dengan cara biasa (muat ulang).
   - Tombol kembali dan maju di browser tetap berfungsi. */
(function () {
  /* permainan.html ikut dibuka lewat fetch supaya musik tidak putus saat masuk dan keluar game, termasuk
     saat tombol Kembali di HP ditekan. Layar Main Bareng (kuis.html, lomba.html) dan halaman baca (detail.html)
     tetap dibuka biasa. */
  var HALAMAN = ["index.html", "koleksi.html", "event.html", "tentang.html", "pembuka.html", "arena.html", "lencana.html", "event-hbn.html", "permainan.html"];
  /* script yang dimuat sekali dan dipakai bersama semua halaman, tidak ikut ditukar */
  var SCRIPT_BERSAMA = ["js/tema.js", "js/musik.js", "data/buku.js", "js/main.js", "js/navigasi.js"];
  var CSS_BERSAMA = ["css/style.css"];

  var asli = {
    docTambah: document.addEventListener,
    winTambah: window.addEventListener,
    setInterval: window.setInterval,
    setTimeout: window.setTimeout
  };

  /* ---------- Pencatat listener dan timer milik script halaman ---------- */
  var catatan = null;
  function mulaiCatat(dokumenSudahSiap) {
    catatan = { listener: [], interval: [], timeout: [] };
    function pembungkus(target, tambahAsli) {
      return function (jenis, fn, opsi) {
        if (dokumenSudahSiap && (jenis === "DOMContentLoaded" || jenis === "load")) {
          Promise.resolve().then(function () { (typeof fn === "function" ? fn : fn.handleEvent).call(target, new Event(jenis)); });
          return;
        }
        if (catatan) catatan.listener.push([target, jenis, fn, opsi]);
        return tambahAsli.call(target, jenis, fn, opsi);
      };
    }
    document.addEventListener = pembungkus(document, asli.docTambah);
    window.addEventListener = pembungkus(window, asli.winTambah);
    window.setInterval = function () { var id = asli.setInterval.apply(window, arguments); if (catatan) catatan.interval.push(id); return id; };
    window.setTimeout = function () { var id = asli.setTimeout.apply(window, arguments); if (catatan) catatan.timeout.push(id); return id; };
  }
  function selesaiCatat() {
    document.addEventListener = asli.docTambah;
    window.addEventListener = asli.winTambah;
    window.setInterval = asli.setInterval;
    window.setTimeout = asli.setTimeout;
    var hasil = catatan;
    catatan = null;
    return hasil;
  }

  /* Salinan daftar buku bawaan (data/buku.js). Halaman Koleksi mengganti isi BUKU dengan data
     dari spreadsheet, jadi saat pindah halaman isinya dikembalikan ke semula. Tanpa ini,
     "Buku Favorit" dan "Lanjut Membaca" di Beranda kosong setelah membuka Koleksi. */
  var bukuAsli = (typeof BUKU !== "undefined" && Array.isArray(BUKU)) ? BUKU.slice() : null;
  function kembalikanBuku() {
    if (!bukuAsli || typeof BUKU === "undefined") return;
    BUKU.length = 0;
    Array.prototype.push.apply(BUKU, bukuAsli);
  }

  var milikHalaman = null;
  function bersihkanHalaman() {
    /* kabar ke script halaman (misalnya permainan.js) supaya menghentikan timer yang dibuatnya sendiri */
    try { document.dispatchEvent(new Event("rubaki:tinggalkan")); } catch (e) { /* abaikan */ }
    kembalikanBuku();
    /* navbar bening hanya untuk halaman yang punya banner di paling atas */
    var topbar = document.querySelector(".topbar");
    if (topbar) topbar.classList.remove("topbar--bening");
    if (milikHalaman) {
      milikHalaman.listener.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
      milikHalaman.interval.forEach(function (id) { clearInterval(id); });
      milikHalaman.timeout.forEach(function (id) { clearTimeout(id); });
    }
    milikHalaman = null;
    if (typeof RUBAKI !== "undefined") RUBAKI.saatFavoritBerubah = null;
  }

  /* Halaman pertama: script halaman berjalan biasa, tapi listener dan timernya tetap dicatat.
     Pencatatan berhenti setelah semua handler DOMContentLoaded selesai. */
  mulaiCatat(false);
  asli.docTambah.call(document, "DOMContentLoaded", function () {
    asli.setTimeout.call(window, function () { milikHalaman = selesaiCatat(); }, 0);
  });

  /* ---------- Penanda sedang memuat (garis tipis di atas layar) ---------- */
  var garis = document.createElement("div");
  garis.className = "pindah-garis";
  garis.setAttribute("aria-hidden", "true");
  document.body.appendChild(garis);
  var timerGaris = null;
  function tandaiMemuat(ya) {
    clearTimeout(timerGaris);
    if (ya) {
      document.body.setAttribute("aria-busy", "true");
      timerGaris = asli.setTimeout.call(window, function () { garis.classList.add("is-on"); }, 150);
    } else {
      document.body.removeAttribute("aria-busy");
      garis.classList.remove("is-on");
    }
  }

  /* ---------- Menentukan tautan mana yang diambil alih ---------- */
  function namaHalaman(url) {
    var nama = url.pathname.split("/").pop() || "index.html";
    return nama;
  }
  function bolehDiambilAlih(a, e) {
    if (!a || e.defaultPrevented || e.button !== 0) return false;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
    if (a.target && a.target !== "_self") return false;
    if (a.hasAttribute("download")) return false;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return false;
    if (HALAMAN.indexOf(namaHalaman(url)) === -1) return false;
    /* tautan ke bagian di halaman yang sama dibiarkan berjalan biasa */
    if (url.pathname === location.pathname && url.search === location.search && url.hash) return false;
    return true;
  }


  /* ---------- Pindah halaman ---------- */
  var nomorPindah = 0;
  function pindah(urlTujuan, tambahRiwayat) {
    var nomor = ++nomorPindah;
    var url = new URL(urlTujuan, location.href);
    tandaiMemuat(true);

    return fetch(url.href, { credentials: "same-origin" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var mainBaru = doc.querySelector("main#main");
        if (!mainBaru) throw new Error("main tidak ditemukan");

        /* CSS khusus halaman tujuan */
        var cssBaru = Array.prototype.slice.call(doc.querySelectorAll('head link[rel="stylesheet"]'))
          .map(function (l) { return l.getAttribute("href"); })
          .filter(function (h) { return h && h.indexOf("fonts.googleapis") === -1 && CSS_BERSAMA.indexOf(h) === -1; });

        /* script khusus halaman tujuan, urutannya dijaga */
        var srcBaru = Array.prototype.slice.call(doc.querySelectorAll("script[src]"))
          .map(function (s) { return s.getAttribute("src"); })
          .filter(function (src) { return SCRIPT_BERSAMA.indexOf(src.split("?")[0]) === -1; });

        /* script inline diblokir CSP, jadi halaman seperti itu dibuka dengan cara biasa */
        if (mainBaru.querySelector('script:not([src]):not([type="application/ld+json"])')) {
          throw new Error("halaman punya script inline");
        }
        var alamatScript = srcBaru.map(function (src) { return new URL(src, url.href).href; });

        /* ambil lebih dulu supaya tersimpan di cache browser dan ketahuan kalau ada yang gagal */
        var ambilScript = Promise.all(alamatScript.map(function (src) {
          return fetch(src).then(function (r) { if (!r.ok) throw new Error("script " + src); });
        }));
        return Promise.all([ambilScript, muatCss(cssBaru)]).then(function () {
          if (nomor !== nomorPindah) return;
          pasang(doc, mainBaru, cssBaru, alamatScript, url, tambahRiwayat, nomor);
        });
      })
      .catch(function (err) {
        if (nomor !== nomorPindah) return;
        console.warn("Navigasi tanpa muat ulang gagal, memuat halaman biasa:", err);
        location.href = url.href;
      });
  }

  function muatCss(daftar) {
    var adaSekarang = Array.prototype.slice.call(document.querySelectorAll('head link[rel="stylesheet"]'))
      .map(function (l) { return l.getAttribute("href"); });
    return Promise.all(daftar.filter(function (h) { return adaSekarang.indexOf(h) === -1; }).map(function (h) {
      return new Promise(function (selesai) {
        var l = document.createElement("link");
        l.rel = "stylesheet";
        l.href = h;
        l.setAttribute("data-css-halaman", "");
        l.onload = l.onerror = function () { selesai(); };
        document.head.appendChild(l);
        asli.setTimeout.call(window, selesai, 3000);
      });
    }));
  }

  /* isi lama memudar singkat ke isi baru kalau browser mendukung View Transitions */
  function pasang(doc, mainBaru, cssBaru, alamatScript, url, tambahRiwayat, nomor) {
    var jalankan = function () { pasangSekarang(doc, mainBaru, cssBaru, alamatScript, url, tambahRiwayat, nomor); };
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.startViewTransition(jalankan);
    } else {
      jalankan();
    }
  }

  /* Ikon (<symbol>) yang dipakai halaman tujuan tapi tidak ada di halaman sekarang ikut disalin,
     misalnya ikon perisai "Bebas Iklan dan Aman" yang hanya didefinisikan di Beranda. */
  function salinIkon(doc) {
    var wadah = document.querySelector("svg defs") || document.querySelector("svg");
    if (!wadah) return;
    doc.querySelectorAll("symbol[id]").forEach(function (sym) {
      if (!document.getElementById(sym.id)) wadah.appendChild(document.importNode(sym, true));
    });
  }

  /* Sisipkan <script src> satu per satu; yang berikutnya baru dipasang setelah yang sebelumnya selesai. */
  function jalankanBerurutan(daftar, nomor) {
    return daftar.reduce(function (rantai, src) {
      return rantai.then(function () {
        if (nomor !== nomorPindah) return;
        return new Promise(function (selesai, gagal) {
          var s = document.createElement("script");
          s.src = src;
          s.async = false;
          s.setAttribute("data-script-halaman", "");
          s.onload = function () { s.remove(); selesai(); };
          s.onerror = function () { s.remove(); gagal(new Error("script " + src)); };
          document.body.appendChild(s);
        });
      });
    }, Promise.resolve());
  }

  function pasangSekarang(doc, mainBaru, cssBaru, alamatScript, url, tambahRiwayat, nomor) {
    /* kalau script halaman sebelumnya masih dimuat, hentikan pencatatannya dulu */
    if (catatan) milikHalaman = selesaiCatat();
    bersihkanHalaman();
    salinIkon(doc);

    /* tukar isi */
    var mainLama = document.getElementById("main");
    mainLama.replaceWith(document.importNode(mainBaru, true));
    document.title = doc.title;
    document.body.setAttribute("data-halaman", doc.body.getAttribute("data-halaman") || "");
    var desk = doc.querySelector('meta[name="description"]');
    var deskSekarang = document.querySelector('meta[name="description"]');
    if (desk && deskSekarang) deskSekarang.setAttribute("content", desk.getAttribute("content"));

    /* tandai menu aktif sesuai halaman tujuan */
    var aktif = {};
    doc.querySelectorAll(".nav__link").forEach(function (a) { aktif[a.getAttribute("href")] = a.hasAttribute("aria-current"); });
    document.querySelectorAll(".nav__link").forEach(function (a) {
      if (aktif[a.getAttribute("href")]) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });

    /* buang CSS halaman lama yang tidak dipakai lagi */
    document.querySelectorAll('head link[rel="stylesheet"]').forEach(function (l) {
      var h = l.getAttribute("href");
      if (h && h.indexOf("fonts.googleapis") === -1 && CSS_BERSAMA.indexOf(h) === -1 && cssBaru.indexOf(h) === -1) l.remove();
    });

    if (tambahRiwayat) history.pushState({ rubaki: true }, "", url.href);
    halamanTampil = url.pathname + url.search;

    /* posisi gulir: ke atas, atau ke bagian yang dituju */
    if (url.hash) {
      var target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
    } else {
      window.scrollTo(0, 0);
    }

    /* jalankan script halaman tujuan; listener dan timer-nya dicatat supaya bisa dicabut nanti */
    mulaiCatat(true);
    jalankanBerurutan(alamatScript, nomor)
      .catch(function (err) { console.error("Script halaman gagal dijalankan:", err); })
      .then(function () {
        if (nomor !== nomorPindah) return;
        asli.setTimeout.call(window, function () {
          if (nomor === nomorPindah && catatan) milikHalaman = selesaiCatat();
        }, 0);
      });

    tandaiMemuat(false);
    /* pembaca layar: fokus pindah ke isi halaman baru tanpa menggeser layar */
    var mainSekarang = document.getElementById("main");
    if (mainSekarang && !url.hash) mainSekarang.focus({ preventScroll: true });
  }

  /* ---------- Pemicu ---------- */
  asli.docTambah.call(document, "click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!bolehDiambilAlih(a, e)) return;
    e.preventDefault();
    if (document.querySelector("dialog[open]")) document.querySelectorAll("dialog[open]").forEach(function (d) { d.close(); });
    pindah(a.href, true);
  });

  /* tombol kembali/maju: muat ulang isi hanya kalau halamannya berbeda (bukan sekadar pindah #bagian) */
  var halamanTampil = location.pathname + location.search;
  history.replaceState({ rubaki: true }, "", location.href);
  asli.winTambah.call(window, "popstate", function () {
    if (location.pathname + location.search === halamanTampil) return;
    if (HALAMAN.indexOf(namaHalaman(new URL(location.href))) === -1) { location.reload(); return; }
    pindah(location.href, false);
  });
})();
