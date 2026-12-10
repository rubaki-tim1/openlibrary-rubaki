/* RUBAKI · js/rubah-hidup.js
   Maskot rubah yang hidup: gambar resmi img/maskot.png dipotong per bagian tubuh (folder img/rubah/),
   lalu ditumpuk lagi di posisi aslinya. Saat diam, tumpukannya sama persis dengan gambar asli.

   Yang bergerak (semua memakai transform/opacity, jadi digerakkan GPU dan ringan di HP):
   - mata berkedip, melirik ke buku dan menyusuri baris, sesekali menatap pengunjung
   - alis terangkat saat menyapa dan sesekali saat membaca
   - telinga berkedut seperti telinga kucing, sesekali merebah ke belakang
   - ekor bergoyang, kaki depan mengetuk sampul, kaki kanan mengangkat saat membalik halaman
   - halaman buku terbalik dari kanan ke kiri
   - mulut membentuk vokal A, I, U, E, O mengikuti suara sapaan

   Dipakai oleh js/rubah.js (maskot yang menyapa) dan untuk maskot tanpa sapaan:
   <span class="..." data-maskot></span>  (Panduan, Pojok Orang Tua & Guru di Beranda) */
(function () {
  var D = "img/rubah/";
  /* posisi tiap bagian dalam persen terhadap gambar 482 x 615 piksel: [kiri, atas, lebar, tinggi] */
  var BAGIAN = [
    ["dasar", 0, 0, 100, 100],
    ["telinga-kiri", 16.598, 6.829, 23.444, 25.854],
    ["telinga-kanan", 60.996, 1.951, 27.386, 28.943],
    ["halaman"],
    ["sampul", 15.975, 55.772, 81.95, 41.626],
    ["ekor", 2.075, 66.016, 52.905, 33.008],
    ["kaki-kiri", 22.822, 49.919, 17.427, 9.268],
    ["kaki-kanan", 72.407, 49.268, 18.88, 9.593],
    ["mata-kiri", 37.137, 38.049, 9.336, 8.943],
    ["mata-kanan", 66.183, 36.26, 9.336, 8.943],
    ["alis-kiri", 35.062, 28.13, 6.846, 3.902],
    ["alis-kanan", 67.22, 26.016, 7.469, 3.415],
    ["mulut", 48.133, 49.431, 18.257, 8.78],
    ["vokal"]
  ];

  /* Bentuk mulut. lebar = setengah lebar bukaan, dalam = kedalaman bukaan (satuan gambar asli). */
  var VOKAL = {
    A: { lebar: 27, dalam: 33, gigi: true, lidah: true },
    E: { lebar: 26, dalam: 19, gigi: true, lidah: true },
    I: { lebar: 28, dalam: 10, gigi: true, lidah: false },
    O: { lebar: 15, dalam: 26, gigi: false, lidah: true },
    U: { lebar: 10, dalam: 15, gigi: false, lidah: true },
    M: { lebar: 22, dalam: 3, gigi: false, lidah: false }   // mulut nyaris tertutup (huruf mati dan jeda)
  };
  var CX = 276, TY = 321, WARNA = "#532F21";

  function mulutSvg() {
    var isi = "";
    Object.keys(VOKAL).forEach(function (k) {
      var v = VOKAL[k], l = CX - v.lebar, r = CX + v.lebar, b = TY + v.dalam * 1.33;
      var buka = "M" + l + " " + TY + " Q" + (CX - v.lebar / 2) + " " + (TY + 2) + " " + CX + " " + (TY - 4) +
                 " Q" + (CX + v.lebar / 2) + " " + (TY + 2) + " " + r + " " + TY +
                 " C" + r + " " + b + " " + l + " " + b + " " + l + " " + TY + "Z";
      isi += '<g class="rh-v rh-v--' + k + '">' +
        '<clipPath id="rhk-' + k + '"><path d="' + buka + '"/></clipPath>' +
        '<path d="M237 310 Q' + (l - 4) + ' ' + (TY + 2) + ' ' + l + ' ' + TY + ' M315 306 Q' + (r + 4) + ' ' + (TY + 2) + ' ' + r + ' ' + TY + '" fill="none" stroke="' + WARNA + '" stroke-width="4.2" stroke-linecap="round"/>' +
        '<path d="' + buka + '" fill="' + WARNA + '" stroke="' + WARNA + '" stroke-width="3.4" stroke-linejoin="round"/>' +
        '<g clip-path="url(#rhk-' + k + ')">' +
          (v.lidah ? '<ellipse cx="' + CX + '" cy="' + (TY + v.dalam * 0.86) + '" rx="' + (v.lebar * 0.62) + '" ry="' + Math.max(3, v.dalam * 0.36) + '" fill="#EC7A56"/>' : "") +
          (v.gigi ? '<rect x="' + (CX - v.lebar * 0.72) + '" y="' + (TY - 2) + '" width="' + (v.lebar * 1.44) + '" height="' + Math.min(6, v.dalam * 0.45 + 2) + '" rx="1.5" fill="#FFFDF6"/>' : "") +
        '</g></g>';
    });
    return '<svg class="rh-bagian rh-vokal" viewBox="228 300 100 66" style="left:47.303%;top:48.780%;width:20.747%;height:10.732%" aria-hidden="true">' +
      '<path d="M277 304 V317" stroke="' + WARNA + '" stroke-width="3.6" stroke-linecap="round"/>' + isi + '</svg>';
  }

  /* Halaman: lembar tipis yang muncul di atas tepi sampul kanan, terbalik ke kiri, lalu turun lagi.
     Kotaknya dibuat supaya punggung buku (x 275, y 410) tepat di tengah bawah, jadi cukup dibalik dengan scaleX. */
  function halamanSvg() {
    return '<svg class="rh-bagian rh-halaman" viewBox="85 320 380 95" style="left:17.635%;top:52.033%;width:78.838%;height:15.447%" aria-hidden="true">' +
      '<path d="M275 410 L456 346 L452 331 Q372 349 275 395 Z" fill="#FFFDF6" stroke="#D9C6A5" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M300 394 L430 349 M300 386 L420 346" stroke="#E9DCC4" stroke-width="2" stroke-linecap="round"/>' +
    '</svg>';
  }

  /* Kelopak mata: lembar warna wajah dengan garis bulu mata, dipotong mengikuti bentuk bola mata.
     Turun separuh saat membaca (terlihat melirik ke bawah), naik saat menatap pengunjung, turun penuh saat berkedip. */
  function mata(b) {
    var id = "rhm-" + b[0] + "-" + (++nomor);
    return '<span class="rh-bagian rh-mata rh-' + b[0] + '" style="left:' + b[1] + '%;top:' + b[2] + '%;width:' + b[3] + '%;height:' + b[4] + '%">' +
      '<img src="' + D + b[0] + '.png" alt="" draggable="false">' +
      '<svg class="rh-kelopak" viewBox="0 0 45 55" aria-hidden="true">' +
        '<clipPath id="' + id + '"><ellipse cx="22.4" cy="27" rx="21.8" ry="26.3"/></clipPath>' +
        '<g clip-path="url(#' + id + ')"><g class="rh-kelopak-baca"><g class="rh-kelopak-kedip">' +
          '<path d="M-3 -70 H48 V-1 Q22.5 6 -3 -1 Z" fill="#FBF4DA"/>' +
          '<path d="M-3 -1 Q22.5 6 48 -1" fill="none" stroke="#3B2418" stroke-width="2.8" stroke-linecap="round"/>' +
        '</g></g></g></svg></span>';
  }
  var nomor = 0;

  function html() {
    var s = '<span class="rh-kanvas">';
    BAGIAN.forEach(function (b) {
      if (b[0] === "halaman") { s += halamanSvg(); return; }
      if (b[0] === "vokal") { s += mulutSvg(); return; }
      if (b[0].indexOf("mata") === 0) { s += mata(b); return; }
      s += '<img class="rh-bagian rh-' + b[0] + '" src="' + D + b[0] + '.png" alt="" draggable="false" ' +
           'style="left:' + b[1] + '%;top:' + b[2] + '%;width:' + b[3] + '%;height:' + b[4] + '%">';
    });
    return s + "</span>";
  }

  /* Hemat tenaga: maskot di luar layar berhenti bergerak */
  var pengamat = "IntersectionObserver" in window ? new IntersectionObserver(function (isi) {
    isi.forEach(function (x) { x.target.classList.toggle("rh-jeda", !x.isIntersecting); });
  }) : null;
  function pasang(kanvas) { if (kanvas && pengamat) pengamat.observe(kanvas); }

  /* Garis waktu vokal tiap rekaman (detik sejak suara mulai), dicocokkan dengan naik-turun suaranya */
  var GARIS = {
    "rubah-halo": [[0.08, "A"], [0.24, "M"], [0.29, "O"], [0.64, "U"], [0.74, null]],
    "rubah-kenalan": [[0.11, "E"], [0.19, "A"], [0.31, "M"], [0.35, "A"], [0.45, "M"], [0.49, "I"], [0.58, "U"], [0.76, "M"], [0.82, null]],
    "rubah-event": [[0.02, "A"], [0.27, "O"], [0.46, "M"], [0.54, "I"], [0.61, "M"], [0.7, "U"], [0.85, "M"], [0.91, "E"], [1.02, "E"], [1.12, "M"], [1.22, null]]
  };
  var BAWAAN = [[0, "A"], [0.18, "M"], [0.24, "O"], [0.55, null]];
  function garisWaktu(src) {
    var m = /(rubah-[a-z]+)\.mp3/.exec(src || "");
    return (m && GARIS[m[1]]) || BAWAAN;
  }

  var kurangiGerak = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function bicara(kanvas, garis, audio) {
    if (!kanvas || kurangiGerak) return;
    var svg = kanvas.querySelector(".rh-vokal");
    var awal = performance.now();
    kanvas._bicara = (kanvas._bicara || 0) + 1;
    var giliran = kanvas._bicara;
    kanvas.classList.add("rh-bicara");
    (function langkah() {
      if (giliran !== kanvas._bicara) return;           // sudah diganti ucapan baru
      var t = audio && !audio.paused && audio.currentTime > 0 ? audio.currentTime : (performance.now() - awal) / 1000;
      var v = "M";
      for (var i = 0; i < garis.length; i++) { if (t >= garis[i][0]) v = garis[i][1]; }
      if (v === null || t > 4) { kanvas.classList.remove("rh-bicara"); svg.removeAttribute("data-v"); return; }
      if (svg.getAttribute("data-v") !== v) svg.setAttribute("data-v", v);
      requestAnimationFrame(langkah);
    })();
  }

  window.RubahHidup = { html: html, pasang: pasang, bicara: bicara, garisWaktu: garisWaktu };

  /* maskot tanpa sapaan */
  document.querySelectorAll("[data-maskot]").forEach(function (el) {
    if (el.querySelector(".rh-kanvas")) return;
    el.innerHTML = html();
    el.classList.add("rubah-hidup");
    pasang(el.querySelector(".rh-kanvas"));
  });
})();
