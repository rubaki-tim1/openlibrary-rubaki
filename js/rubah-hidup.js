/* RUBAKI · js/rubah-hidup.js
   Maskot rubah yang hidup: gambar resmi img/maskot.png dipotong per bagian tubuh (folder img/rubah/),
   lalu ditumpuk lagi di posisi aslinya. Saat diam, tumpukannya sama persis dengan gambar asli.

   Yang bergerak (semua memakai transform/opacity, jadi digerakkan GPU dan ringan di HP):
   - mata berkedip, melirik ke buku dan menyusuri baris, sesekali menatap pengunjung
   - alis terangkat saat menyapa dan sesekali saat membaca
   - telinga berkedut seperti telinga kucing, sesekali merebah ke belakang
   - ekor bergoyang, kaki depan mengetuk sampul, kaki kanan mengangkat saat membalik halaman
   - halaman buku terbalik dari kanan ke kiri
   - mulut membentuk vokal A, I, U, E, O (dengan gigi dan lidah) mengikuti suara sapaan, berpindah bentuk dengan halus,
     dan mingkem sebentar saat serius membaca

   Dipakai oleh js/rubah.js (maskot yang menyapa) dan untuk maskot tanpa sapaan:
   <span class="..." data-maskot></span>  (Panduan, Pojok Orang Tua & Guru di Beranda) */
/* Seluruh isi dibungkus fungsi supaya aman dijalankan ulang saat pindah halaman (js/navigasi.js). */
(function () {
(function () {
  var D = "img/rubah/";
  /* posisi tiap bagian dalam persen terhadap gambar 482 x 615 (gambar bagian 2x lebih tajam):
     [nama, kiri, atas, lebar, tinggi, poros-x, poros-y]. Poros = titik putar dalam persen kotak bagiannya. */
  var BAGIAN = [
    ["dasar", 13.900, 11.545, 84.336, 85.691],
    ["telinga-kiri", 16.079, 6.341, 26.867, 24.309, 48.3, 84.2],
    ["telinga-kanan", 62.448, 1.463, 26.556, 26.098, 50.0, 81.7],
    ["halaman"],
    ["sampul", 15.353, 55.528, 83.091, 42.276],
    ["ekor", 1.141, 65.691, 53.008, 33.740, 31.5, 7.7],
    ["sampul-tepi", 16.494, 64.146, 5.083, 8.699],
    ["kaki-kiri", 22.614, 50.488, 16.390, 8.130, 51.9, 99.0],
    ["kaki-kanan", 75.104, 49.756, 16.598, 8.455, 41.3, 96.2],
    ["mata-kiri", 37.344, 38.211, 9.025, 8.699],
    ["mata-kanan", 66.286, 36.423, 9.025, 8.699],
    ["alis-kiri", 35.373, 28.537, 6.120, 3.089],
    ["alis-kanan", 67.739, 26.423, 6.432, 2.602],
    ["mulut", 50.415, 51.057, 13.693, 6.585],
    ["vokal"]
  ];

  /* Bentuk mulut saat bicara. Garis senyum (lengan, garis W, filtrum) selalu dari gambar dasar, jadi garisnya
     tidak pernah berubah; yang berganti hanya bukaan di bawah garis W. Warna dan tebal garis sama dengan gambar.
     lebar = setengah lebar bukaan, dalam = kedalaman bukaan (piksel gambar asli). */
  var VOKAL = {
    A: { lebar: 26, dalam: 32, gigi: true, lidah: true },
    E: { lebar: 25, dalam: 18, gigi: true, lidah: true },
    I: { lebar: 26, dalam: 9, gigi: true, lidah: false },
    O: { lebar: 14, dalam: 25, gigi: false, lidah: true },
    U: { lebar: 9, dalam: 14, gigi: false, lidah: true },
    M: null   // mulut tertutup: cukup garis senyum
  };
  /* garis tengah W (diukur dari gambar), dan tebal garisnya */
  var GARIS_W = [[238.0,316.0],[239.5,318.0],[241.0,319.0],[242.5,320.0],[244.0,321.0],[245.5,322.0],[247.0,322.0],[248.5,323.0],[250.0,323.0],[251.5,324.0],[253.0,324.0],[254.5,324.0],[256.0,324.0],[257.5,324.0],[259.0,324.0],[260.5,324.0],[262.0,324.0],[263.5,324.0],[265.0,323.0],[266.5,323.0],[268.0,322.0],[269.5,321.0],[271.0,321.0],[272.5,320.0],[274.0,318.0],[275.5,317.0],[277.0,317.0],[278.5,318.0],[280.0,319.0],[281.5,320.0],[283.0,320.0],[284.5,321.0],[286.0,321.0],[287.5,322.0],[289.0,322.0],[290.5,322.0],[292.0,322.0],[293.5,322.0],[295.0,322.0],[296.5,322.0],[298.0,321.0],[299.5,321.0],[301.0,321.0],[302.5,320.0],[304.0,319.0],[305.5,318.0],[307.0,317.0],[308.5,317.0],[310.0,315.0],[311.5,313.0],[313.0,312.0]], TEBAL = 5.6, CX = 276.0, TUA = "#4C2C1C";
  function yW(x) {
    for (var i = 1; i < GARIS_W.length; i++) {
      if (x <= GARIS_W[i][0]) {
        var a = GARIS_W[i - 1], b = GARIS_W[i], t = (x - a[0]) / (b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * t;
      }
    }
    return GARIS_W[GARIS_W.length - 1][1];
  }
  /* Satu bukaan mulut yang bentuknya dihitung ulang tiap frame (lihat bicara), jadi perpindahan vokal dan
     mingkem terlihat halus seperti kelopak mata. Tepi atas bukaan selalu garis W dari gambar, dan saat dalam = 0
     tepi bawahnya tepat di garis itu, jadi mulut menutup pas di bibir atas. */
  function bukaan(lebar, dalam) {
    var l = CX - lebar, r = CX + lebar, atas = "", x, langkah = Math.max(1, lebar / 12);
    for (x = l; x < r; x += langkah) atas += (x === l ? "M" : " L") + x.toFixed(1) + " " + yW(x).toFixed(2);
    atas += " L" + r.toFixed(1) + " " + yW(r).toFixed(2);
    var yl = yW(l), yr = yW(r), bawah = Math.max(yl, yr) + dalam * 1.33;
    return atas + " C" + r.toFixed(1) + " " + bawah.toFixed(1) + " " + l.toFixed(1) + " " + bawah.toFixed(1) + " " + l.toFixed(1) + " " + yl.toFixed(2) + "Z";
  }
  function mulutSvg() {
    var id = "rhk-" + (++nomor);
    return '<svg class="rh-bagian rh-vokal" viewBox="228 300 100 66" style="left:47.303%;top:48.780%;width:20.747%;height:10.732%" aria-hidden="true">' +
      '<clipPath id="' + id + '"><path class="rh-buka-klip" d=""/></clipPath>' +
      '<path class="rh-buka" d="" fill="' + TUA + '" stroke="' + TUA + '" stroke-width="' + TEBAL + '" stroke-linejoin="round"/>' +
      '<g clip-path="url(#' + id + ')">' +
        '<ellipse class="rh-lidah" cx="' + CX + '" cy="330" rx="10" ry="4" fill="#E67950" opacity="0"/>' +
        '<rect class="rh-gigi" x="' + (CX - 18) + '" y="' + (yW(CX) + TEBAL / 2 - 0.5) + '" width="36" height="5" rx="1.5" fill="#FFFDF6" opacity="0"/>' +
      '</g></svg>';
  }
  /* menggambar bukaan dari keadaan st = { lebar, dalam, gigi (0-1), lidah (0-1) } */
  function gambarMulut(svg, st) {
    var d = st.dalam > 0.15 ? bukaan(st.lebar, st.dalam) : "";
    svg.querySelector(".rh-buka").setAttribute("d", d);
    svg.querySelector(".rh-buka-klip").setAttribute("d", d);
    var lidah = svg.querySelector(".rh-lidah"), gigi = svg.querySelector(".rh-gigi");
    lidah.setAttribute("cy", (yW(CX) + st.dalam * 0.9).toFixed(1));
    lidah.setAttribute("rx", (st.lebar * 0.62).toFixed(1));
    lidah.setAttribute("ry", Math.max(2, st.dalam * 0.36).toFixed(1));
    lidah.setAttribute("opacity", st.lidah.toFixed(2));
    gigi.setAttribute("x", (CX - st.lebar * 0.7).toFixed(1));
    gigi.setAttribute("width", (st.lebar * 1.4).toFixed(1));
    gigi.setAttribute("height", Math.min(5.5, st.dalam * 0.4 + 1.5).toFixed(1));
    gigi.setAttribute("opacity", st.gigi.toFixed(2));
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
  /* Bola mata: elips untuk memotong kelopak, dalam satuan kotak mata (piksel gambar asli),
     dan kotak kilau putih (persen terhadap kotak mata). Kilau diam di tempat; saat kelopak turun, kilau tertutup sebagian. */
  var MATA = {
    "mata-kiri": { w: 43.5, h: 53.5, e: [21.75, 26.75, 21.65, 26.65], kilau: [33.33, 15.89, 40.23, 33.64] },
    "mata-kanan": { w: 43.5, h: 53.5, e: [21.75, 26.75, 21.65, 26.65], kilau: [32.18, 14.95, 39.08, 33.64] }
  };
  /* Kelopak mata: lembar warna wajah dengan garis bulu mata, dipotong mengikuti bentuk bola mata.
     Turun separuh saat membaca (terlihat melirik ke bawah), naik saat menatap pengunjung, turun penuh saat berkedip. */
  function mata(b) {
    var id = "rhm-" + b[0] + "-" + (++nomor), m = MATA[b[0]], e = m.e;
    return '<span class="rh-bagian rh-mata rh-' + b[0] + '" style="left:' + b[1] + '%;top:' + b[2] + '%;width:' + b[3] + '%;height:' + b[4] + '%">' +
      '<img class="rh-bola" src="' + D + b[0] + '.png?v=14" alt="" draggable="false">' +
      '<img class="rh-kilau" src="' + D + b[0].replace("mata", "kilau") + '.png?v=14" alt="" draggable="false" style="left:' + m.kilau[0] + '%;top:' + m.kilau[1] + '%;width:' + m.kilau[2] + '%;height:' + m.kilau[3] + '%">' +
      '<svg class="rh-kelopak" viewBox="0 0 ' + m.w + ' ' + m.h + '" aria-hidden="true">' +
        '<clipPath id="' + id + '"><ellipse cx="' + e[0] + '" cy="' + e[1] + '" rx="' + e[2] + '" ry="' + e[3] + '"/></clipPath>' +
        '<g clip-path="url(#' + id + ')"><g class="rh-kelopak-baca">' +
          '<path d="M-3 -80 H' + (m.w + 3) + ' V-1 Q' + (m.w / 2) + ' 6 -3 -1 Z" fill="#F9ECD2"/>' +
          '<path d="M-3 -1 Q' + (m.w / 2) + ' 6 ' + (m.w + 3) + ' -1" fill="none" stroke="#4C2C1C" stroke-width="2.6" stroke-linecap="round"/>' +
        '</g></g></svg></span>';
  }
  var nomor = 0;

  function html() {
    var s = '<span class="rh-kanvas">';
    BAGIAN.forEach(function (b) {
      if (b[0] === "halaman") { s += halamanSvg(); return; }
      if (b[0] === "vokal") { s += mulutSvg(); return; }
      if (b[0].indexOf("mata") === 0) { s += mata(b); return; }
      s += '<img class="rh-bagian rh-' + b[0] + '" src="' + D + b[0] + '.png?v=14" alt="" draggable="false" ' +
           'style="left:' + b[1] + '%;top:' + b[2] + '%;width:' + b[3] + '%;height:' + b[4] + '%' +
           (b[5] !== undefined ? ';transform-origin:' + b[5] + '% ' + b[6] + '%' : '') + '">';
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
    "rubah-kenalan": [[0.0, "M"], [0.06, "O"], [0.24, "A"], [0.36, "O"], [0.42, "E"], [0.54, "A"], [0.6, "M"], [1.02, "O"], [1.08, "M"], [1.2, "A"], [1.44, "O"], [1.5, "A"], [1.56, "O"], [1.68, "M"], [2.04, "O"], [2.22, "A"], [2.34, "O"], [2.4, "A"], [2.46, "O"], [2.52, "A"], [2.58, "O"], [2.64, "M"], [2.7, "O"], [2.76, "A"], [2.82, "O"], [3.12, "M"], [3.3, null]],
    "rubah-arena": [[0.03, "A"], [0.18, "O"], [0.36, "M"], [0.42, "A"], [0.56, "I"], [0.7, "M"], [0.76, "A"], [0.9, "E"], [1.05, "M"], [1.14, "A"], [1.3, "M"], [1.36, "U"], [1.55, "M"], [1.62, null]],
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
    if (!svg || !svg.querySelector(".rh-buka")) return;
    var awal = performance.now(), lalu = awal;
    kanvas._bicara = (kanvas._bicara || 0) + 1;
    var giliran = kanvas._bicara;
    /* keadaan mulut sekarang; mulai dari tertutup, atau lanjut dari ucapan sebelumnya */
    var st = kanvas._mulut || (kanvas._mulut = { lebar: 20, dalam: 0, gigi: 0, lidah: 0 });
    kanvas.classList.add("rh-bicara");
    (function langkah(kini) {
      if (giliran !== kanvas._bicara) return;           // sudah diganti ucapan baru
      kini = kini || performance.now();
      var dt = Math.min(0.05, Math.max(0, (kini - lalu) / 1000)); lalu = kini;
      var t = audio && !audio.paused && audio.currentTime > 0 ? audio.currentTime : (kini - awal) / 1000;
      var v = "M";
      for (var i = 0; i < garis.length; i++) { if (t >= garis[i][0]) v = garis[i][1]; }
      var habis = v === null || t > (audio && audio.duration ? audio.duration + 0.3 : 4);
      var tuju = !habis && VOKAL[v] ? VOKAL[v] : null;
      /* mendekati bentuk tujuan dengan cepat tapi tidak melompat (sekitar 60 ms), menutup sedikit lebih pelan */
      var k = 1 - Math.exp(-dt * (tuju ? 30 : 22));
      st.lebar += ((tuju ? tuju.lebar : st.lebar) - st.lebar) * k;
      st.dalam += ((tuju ? tuju.dalam : 0) - st.dalam) * k;
      st.gigi += ((tuju && tuju.gigi ? 1 : 0) - st.gigi) * k;
      st.lidah += ((tuju && tuju.lidah ? 1 : 0) - st.lidah) * k;
      gambarMulut(svg, st);
      if (habis && st.dalam < 0.2) {
        st.dalam = 0; gambarMulut(svg, st);
        kanvas.classList.remove("rh-bicara");
        return;
      }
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
})();
