/* RUBAKI · js/musik.js
   Musik latar "Playful Hop". Menyala otomatis saat masuk Beranda, lalu berlanjut di halaman lain,
   KECUALI halaman baca buku (detail.html) dan halaman pembuka (pembuka.html, musik dijeda lalu dilanjutkan saat keluar),
   karena di sana suasananya mengikuti cerita.

   Cara kerjanya
   - Detik lagu disimpan di sessionStorage, jadi saat pindah halaman musik lanjut dari detik terakhir.
   - Browser tidak mengizinkan suara sebelum pengunjung berinteraksi. Kalau ditolak,
     musik mulai pada klik atau tombol keyboard pertama.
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
    clearInterval(fade);
    audio.volume = 0;
    var langkah = VOLUME / (lama / 50);
    fade = setInterval(function () {
      audio.volume = Math.min(VOLUME, audio.volume + langkah);
      if (audio.volume >= VOLUME) clearInterval(fade);
    }, 50);
  }

  function putar() {
    naikPelan(detikAwal > 0 ? 250 : 2000);
    tampil(true);
    var p = audio.play();
    if (p && p.catch) {
      return p.catch(function (e) { clearInterval(fade); tampil(false); throw e; });
    }
    return Promise.resolve();
  }
  function henti() {
    clearInterval(fade);
    audio.pause();
    tampil(false);
  }

  function pemicu(e) {
    if (e.target && e.target.closest && e.target.closest(".musik-btn")) return;
    if (diPembuka()) return; /* di pembuka musik tidak dimulai oleh ketukan */
    lepasPemicu();
    if (audio.paused) putar().catch(function () {});
  }
  /* dipasang lewat EventTarget.prototype supaya tidak ikut dicabut navigasi.js saat pindah halaman */
  function pasangPemicu() {
    EventTarget.prototype.addEventListener.call(document, "pointerdown", pemicu, true);
    EventTarget.prototype.addEventListener.call(document, "keydown", pemicu, true);
  }
  function lepasPemicu() {
    document.removeEventListener("pointerdown", pemicu, true);
    document.removeEventListener("keydown", pemicu, true);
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
  new MutationObserver(function () {
    var hal = document.body.getAttribute("data-halaman"), boleh = ambil(localStorage, KUNCI_PILIHAN) !== "mati";
    if (hal === "pembuka") {
      if (!audio.paused) { jedaPembuka = true; henti(); }
      lepasPemicu();
      return;
    }
    /* masuk atau keluar halaman permainan: ganti lagu, lagu Beranda lanjut dari detik terakhirnya */
    var mau = laguHalaman();
    if (audio.getAttribute("src") !== mau) {
      if (!laguGame() && audio.currentTime > 0) catat();
      audio.pause();
      audio.src = mau;
      if (mau === SUMBER) {
        var sm = (ambil(sessionStorage, KUNCI_DETIK) || "").split("|"), d = parseFloat(sm[0]);
        if (d > 0) audio.addEventListener("loadedmetadata", function () { audio.currentTime = d % audio.duration; }, { once: true });
      }
      if (boleh) { detikAwal = 0; putar().catch(pasangPemicu); }
      return;
    }
    if (audio.paused && boleh) { jedaPembuka = false; putar().catch(pasangPemicu); }
  }).observe(document.body, { attributes: true, attributeFilter: ["data-halaman"] });


  audio.addEventListener("error", function () {
    lepasPemicu();
    tampil(false);
    tombol.disabled = true;
    tombol.setAttribute("aria-label", "Musik latar tidak bisa dimuat");
    tombol.title = "Musik latar tidak bisa dimuat";
  });
})();
