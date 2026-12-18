/* RUBAKI · js/musik.js
   Musik latar "Playful Hop". Menyala otomatis saat masuk Beranda, lalu berlanjut di halaman lain,
   KECUALI halaman baca buku (detail.html) dan halaman pembuka (pembuka.html, musik dijeda lalu dilanjutkan saat keluar),
   karena di sana suasananya mengikuti cerita.

   Cara kerjanya
   - Detik lagu disimpan di sessionStorage, jadi saat pindah halaman musik lanjut dari detik terakhir.
   - Browser tidak mengizinkan suara sebelum pengunjung berinteraksi. Kalau ditolak,
     musik mulai pada ketukan, klik, atau tombol keyboard berikutnya. Pemicu baru dilepas setelah musik
     benar-benar berbunyi: di HP, sentuhan pertama sering berupa geser layar, dan browser HP (terutama Safari)
     hanya mengizinkan suara saat jari diangkat, bukan saat layar mulai disentuh.
   - Kalau musik terhenti bukan karena tombol (HP masuk latar, suara lain mengambil alih, jaringan putus),
     tombol ikut menunjukkan mati dan musik dicoba lagi saat pengunjung kembali atau menyentuh layar.
   - Pengunjung yang mematikan musik tidak diputarkan lagi (disimpan di localStorage).
   - Musik tetap berjalan saat pindah tab browser, tanpa jeda dan tanpa mulai ulang. */
(function () {
  var SUMBER = "audio/latar.mp3?v=4"; /* naikkan angka v setiap kali file lagu diganti, supaya browser tidak memakai versi lama */
  /* file lagu sudah dilembutkan (nada tinggi diredam, kekerasan diratakan), volume ini menjaganya tetap di belakang */
  var VOLUME = 0.5;
  /* halaman permainan memakai lagu sendiri yang lebih cepat dan memacu, dibuat dari sintesis marimba, bass, dan ketukan */
  var SUMBER_GAME = "audio/game.mp3?v=1";
  function laguHalaman() { return document.body.getAttribute("data-halaman") === "permainan" ? SUMBER_GAME : SUMBER; }
  function laguGame() { return audio.getAttribute("src") === SUMBER_GAME; }
  var KUNCI_PILIHAN = "rubaki-musik";       // "nyala" atau "mati"
  var KUNCI_DETIK = "rubaki-musik-detik";

  /* timer asli disimpan sebelum js/navigasi.js membungkusnya. Tanpa ini, timer naik-volume yang dibuat
     saat pindah halaman ikut dicabut navigasi.js, dan musik bisa tertahan di volume hampir nol. */
  var aturInterval = window.setInterval.bind(window);
  var hentiInterval = window.clearInterval.bind(window);
  var aturTunda = window.setTimeout.bind(window);

  function ambil(store, k) { try { return store.getItem(k); } catch (e) { return null; } }
  function simpan(store, k, v) { try { store.setItem(k, v); } catch (e) {} }

  var IKON_NYALA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5.5l11-2.5v12.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="3" fill="currentColor"/><circle cx="17.5" cy="15.5" r="3" fill="currentColor"/></svg>';
  var IKON_MATI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5.5l11-2.5v12.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="3" fill="currentColor"/><circle cx="17.5" cy="15.5" r="3" fill="currentColor"/><path d="M3 3l18 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

  var audio = document.createElement("audio");
  audio.src = laguHalaman();
  audio.loop = true;
  /* lagu baru diunduh kalau memang akan diputar, jadi pengunjung yang mematikan musik tidak menghabiskan kuota */
  audio.preload = ambil(localStorage, KUNCI_PILIHAN) === "mati" ? "none" : "auto";

  var tombol = document.createElement("button");
  tombol.type = "button";
  tombol.className = "musik-btn";
  document.body.appendChild(tombol);
  document.body.appendChild(audio);

  function tampil(nyala) {
    var label = nyala ? "Matikan musik latar" : "Putar musik latar";
    tombol.setAttribute("aria-pressed", String(nyala));
    tombol.setAttribute("aria-label", label);
    tombol.title = label;
    tombol.innerHTML = nyala ? IKON_NYALA : IKON_MATI;
  }
  tampil(false);

  /* lanjut dari detik terakhir di halaman sebelumnya */
  /* disimpan sebagai "detik|waktu", jadi saat lanjut, lama perpindahan halaman ikut dihitung
     dan lagu terdengar terus berjalan, bukan mundur sedikit */
  var simpanan = (ambil(sessionStorage, KUNCI_DETIK) || "").split("|");
  var detikAwal = parseFloat(simpanan[0]);
  var waktuSimpan = parseFloat(simpanan[1]);
  var sedangMain = simpanan[2] === "1";
  if (laguGame()) detikAwal = 0; /* lagu permainan selalu mulai dari awal */
  audio.addEventListener("loadedmetadata", function () {
    if (!(detikAwal > 0)) return;
    var t = detikAwal;
    var selisih = (Date.now() - waktuSimpan) / 1000;
    if (sedangMain && selisih > 0 && selisih < 10) t += selisih;
    audio.currentTime = t % audio.duration;
  }, { once: true });

  function catat() {
    if (laguGame()) return; /* posisi lagu Beranda tidak ditimpa oleh lagu permainan */
    simpan(sessionStorage, KUNCI_DETIK, audio.currentTime.toFixed(2) + "|" + Date.now() + "|" + (audio.paused ? "0" : "1"));
  }
  var terakhirSimpan = 0;
  audio.addEventListener("timeupdate", function () {
    if (Math.abs(audio.currentTime - terakhirSimpan) >= 1) { terakhirSimpan = audio.currentTime; catat(); }
  });
  window.addEventListener("pagehide", function () { if (audio.currentTime > 0) catat(); });

  var fade = null;
  function naikPelan(lama) {
    hentiInterval(fade);
    audio.volume = 0;
    var langkah = VOLUME / (lama / 50);
    fade = aturInterval(function () {
      audio.volume = Math.min(VOLUME, audio.volume + langkah);
      if (audio.volume >= VOLUME) hentiInterval(fade);
    }, 50);
  }

  var sedangDiminta = false; /* menahan play() ganda saat satu ketukan memicu beberapa event sekaligus */
  var sengajaJeda = false;   /* true kalau musik dijeda oleh kode ini sendiri, bukan oleh browser atau HP */
  function putar() {
    if (gagalMuat) muatUlang();
    /* lanjut dari detik terakhir: naik dalam 0,8 detik (dulu 0,25 detik, terdengar menyentak setelah
       musik diredupkan di halaman sebelumnya). Lagu dari awal, termasuk lagu permainan: 2 detik. */
    naikPelan(detikAwal > 0 ? 800 : 2000);
    tampil(true);
    sedangDiminta = true;
    var p;
    try { p = audio.play(); } catch (e) { p = Promise.reject(e); }
    if (!p || !p.then) p = Promise.resolve();
    return p.then(function () {
      sedangDiminta = false;
      lepasPemicu();
    }, function (e) {
      sedangDiminta = false;
      hentiInterval(fade);
      audio.volume = VOLUME; /* jangan sampai tertinggal di volume 0 kalau nanti diputar tanpa naik pelan */
      tampil(false);
      throw e;
    });
  }
  function henti() {
    hentiInterval(fade);
    sengajaJeda = true;
    audio.pause();
    tampil(false);
  }

  /* dipakai pemicu dan saat kembali ke tab: putar kalau pengunjung tidak mematikan musik */
  function cobaPutar() {
    if (!audio.paused || sedangDiminta || !bolehMulai()) return;
    putar().catch(pasangPemicu);
  }

  function pemicu(e) {
    if (e.target && e.target.closest && e.target.closest(".musik-btn")) return;
    if (diPembuka()) return; /* di pembuka musik tidak dimulai oleh ketukan */
    if (!bolehMulai()) { lepasPemicu(); return; }
    cobaPutar();
  }
  /* Semua jenis sentuhan ikut didengar, karena tiap browser mengizinkan suara di event yang berbeda:
     laptop di pointerdown dan keydown, Chrome HP di pointerup, Safari iPhone di touchend dan click.
     Dipasang lewat EventTarget.prototype supaya tidak ikut dicabut navigasi.js saat pindah halaman. */
  var EVENT_PEMICU = ["pointerdown", "pointerup", "touchend", "click", "keydown"];
  function pasangPemicu() {
    EVENT_PEMICU.forEach(function (j) { EventTarget.prototype.addEventListener.call(document, j, pemicu, true); });
  }
  function lepasPemicu() {
    EVENT_PEMICU.forEach(function (j) { document.removeEventListener(j, pemicu, true); });
  }

  tombol.addEventListener("click", function () {
    lepasPemicu();
    if (audio.paused) { simpan(localStorage, KUNCI_PILIHAN, "nyala"); putar().catch(function () {}); }
    else { simpan(localStorage, KUNCI_PILIHAN, "mati"); henti(); }
  });

  /* Musik menyala otomatis di semua halaman web (Beranda, Koleksi, Event, Arena, Tentang), kecuali pembuka
     dan halaman baca. Kalau browser menolak putar otomatis, musik mulai pada ketukan pertama. */
  /* Halaman pembuka (preview) selalu tanpa musik: musik dijeda saat masuk dan dilanjutkan saat keluar. */
  var diPembuka = function () { return document.body.getAttribute("data-halaman") === "pembuka"; };
  var jedaPembuka = false;
  function bolehMulai() {
    if (ambil(localStorage, KUNCI_PILIHAN) === "mati" || diPembuka()) return false;
    return true;
  }
  if (diPembuka() && sedangMain) jedaPembuka = true;
  /* Keluar dari pembuka (tombol Masuk ke RUBAKI, logo, atau menu): musik dinyalakan tepat di klik itu,
     jadi browser mengizinkannya, dan pilihan "mati" lama dari uji coba ikut dihapus. */
  EventTarget.prototype.addEventListener.call(document, "click", function (e) {
    if (!diPembuka()) return;
    var a = e.target && e.target.closest && e.target.closest("a[href]");
    if (!a || /pembuka\.html|detail\.html|^#/.test(a.getAttribute("href"))) return;
    simpan(localStorage, KUNCI_PILIHAN, "nyala");
    jedaPembuka = false;
    if (audio.paused) putar().catch(pasangPemicu);
  }, true);
  if (bolehMulai()) putar().catch(pasangPemicu);
  /* pindah halaman tanpa muat ulang (navigasi.js): jeda di pembuka, mulai di Beranda, lanjut setelah keluar pembuka */
  var nomorGanti = 0;
  new MutationObserver(function () {
    var hal = document.body.getAttribute("data-halaman"), boleh = ambil(localStorage, KUNCI_PILIHAN) !== "mati";
    if (hal === "pembuka") {
      if (!audio.paused) { jedaPembuka = true; henti(); }
      if (!sedangDiminta) audio.volume = VOLUME;
      lepasPemicu();
      return;
    }
    /* masuk atau keluar halaman permainan: lagu lama diredupkan dulu (0,35 detik), lalu ganti lagu dan
       naik pelan. Lagu Beranda lanjut dari detik terakhirnya. */
    var mau = laguHalaman();
    if (audio.getAttribute("src") !== mau) {
      var nomor = ++nomorGanti;
      var ganti = function () {
        if (nomor !== nomorGanti) return;
        if (!audio.paused) { sengajaJeda = true; audio.pause(); }
        audio.src = mau;
        detikAwal = 0;
        if (mau === SUMBER) {
          var sm = (ambil(sessionStorage, KUNCI_DETIK) || "").split("|"), d = parseFloat(sm[0]);
          if (d > 0) { detikAwal = d; audio.addEventListener("loadedmetadata", function () { audio.currentTime = d % audio.duration; }, { once: true }); }
        }
        if (boleh) putar().catch(pasangPemicu);
      };
      if (!laguGame() && audio.currentTime > 0) catat();
      if (audio.paused) { ganti(); return; }
      hentiInterval(fade);
      var awal = audio.volume, mulai = Date.now();
      fade = aturInterval(function () {
        var p = Math.min(1, (Date.now() - mulai) / 350);
        audio.volume = Math.max(0, awal * (1 - p));
        if (p >= 1) { hentiInterval(fade); ganti(); }
      }, 30);
      return;
    }
    if (audio.paused && boleh) { jedaPembuka = false; putar().catch(pasangPemicu); }
  }).observe(document.body, { attributes: true, attributeFilter: ["data-halaman"] });

  /* ---------- Redup dulu sebelum pindah halaman yang dimuat ulang ----------
     Halaman Beranda, Koleksi, Event, Arena, Tentang, dan Lencana berpindah lewat fetch (navigasi.js),
     jadi musik tidak terputus. Halaman permainan (permainan.html, kuis.html, lomba.html) dan halaman
     baca (detail.html) dibuka dengan muat ulang, dan dulu musik langsung putus di tengah. Sekarang musik
     diredupkan dulu (0,45 detik), baru halaman berganti; di halaman baru musik naik pelan lagi. */
  var LAMA_REDUP = 450;
  var sedangRedup = false;
  function redupLaluPindah(alamat) {
    if (sedangRedup) return;
    if (audio.paused) { location.href = alamat; return; }
    sedangRedup = true;
    catat();
    hentiInterval(fade);
    var awal = audio.volume, mulai = Date.now();
    fade = aturInterval(function () {
      var p = Math.min(1, (Date.now() - mulai) / LAMA_REDUP);
      audio.volume = Math.max(0, awal * (1 - p) * (1 - p)); /* turun cepat di awal, halus di ujung */
      if (p >= 1) { hentiInterval(fade); location.href = alamat; }
    }, 30);
    /* jaga-jaga kalau timer tertahan (tab di latar): tetap pindah */
    aturTunda(function () { location.href = alamat; }, LAMA_REDUP + 300);
  }
  /* didengar di window (fase gelembung), jadi berjalan SETELAH navigasi.js memutuskan. Tautan yang
     sudah diambil alih navigasi.js (defaultPrevented) tidak disentuh. */
  EventTarget.prototype.addEventListener.call(window, "click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest && e.target.closest("a[href]");
    if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return; /* cuma pindah #bagian */
    if (audio.paused) return;
    e.preventDefault();
    redupLaluPindah(url.href);
  });
  /* dipakai script lain yang pindah halaman lewat kode, misalnya Arena saat membuka layar kuis */
  window.RubakiMusik = { redupLaluPindah: redupLaluPindah };
  /* kembali lewat tombol Back setelah diredupkan: halaman dari bfcache masih bervolume 0 */
  EventTarget.prototype.addEventListener.call(window, "pageshow", function (e) {
    if (!e.persisted || !sedangRedup) return;
    sedangRedup = false;
    if (!audio.paused) naikPelan(800);
  });

  /* Musik berhenti tanpa lewat tombol: HP masuk latar, panggilan masuk, atau suara lain mengambil alih.
     Tombol ikut menunjukkan mati (sebelumnya tetap terlihat menyala padahal sunyi), lalu musik dicoba lagi
     saat pengunjung kembali ke halaman atau menyentuh layar. Musik yang memang selesai atau dijeda kode ini tidak disentuh. */
  audio.addEventListener("play", function () { sengajaJeda = false; });
  audio.addEventListener("playing", function () { tampil(true); });
  audio.addEventListener("pause", function () {
    if (sengajaJeda) { sengajaJeda = false; return; }
    hentiInterval(fade);
    tampil(false);
    if (bolehMulai()) pasangPemicu();
  });
  EventTarget.prototype.addEventListener.call(document, "visibilitychange", function () {
    if (document.visibilityState === "visible" && !diPembuka()) cobaPutar();
  });
  EventTarget.prototype.addEventListener.call(window, "pageshow", function (e) {
    if (e.persisted && !diPembuka()) cobaPutar();
  });

  /* Lagu gagal dimuat (misalnya sinyal HP putus sebentar). Dulu tombol langsung dimatikan untuk seterusnya.
     Sekarang tombol tetap bisa diketuk, dan lagu dimuat ulang pada ketukan berikutnya atau saat diketuk. */
  var gagalMuat = false, cobaUlang = 0;
  function muatUlang() {
    gagalMuat = false;
    audio.src = laguHalaman();
    audio.load();
  }
  audio.addEventListener("error", function () {
    hentiInterval(fade);
    tampil(false);
    gagalMuat = true;
    tombol.setAttribute("aria-label", "Musik latar belum bisa dimuat. Ketuk untuk mencoba lagi");
    tombol.title = "Musik latar belum bisa dimuat. Ketuk untuk mencoba lagi";
    /* satu kali coba otomatis setelah jeda singkat, lalu menunggu ketukan */
    if (cobaUlang++ < 1 && bolehMulai()) aturTunda(function () { if (gagalMuat) putar().catch(pasangPemicu); }, 3000);
    else if (bolehMulai()) pasangPemicu();
  });
  audio.addEventListener("canplay", function () { cobaUlang = 0; });
})();
