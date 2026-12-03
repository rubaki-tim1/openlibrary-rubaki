/* RUBAKI · js/musik.js
   Musik latar "Playful Hop" untuk semua halaman, KECUALI halaman baca buku (detail.html),
   karena di sana suasananya mengikuti cerita.

   Cara kerjanya
   - Detik lagu disimpan di sessionStorage, jadi saat pindah halaman musik lanjut dari detik terakhir.
   - Browser tidak mengizinkan suara sebelum pengunjung berinteraksi. Kalau ditolak,
     musik mulai pada klik atau tombol keyboard pertama.
   - Pengunjung yang mematikan musik tidak diputarkan lagi (disimpan di localStorage).
   - Musik dijeda saat tab tidak dilihat, lalu lanjut saat kembali. */
(function () {
  var SUMBER = "audio/latar.mp3?v=2"; /* naikkan angka v setiap kali file lagu diganti, supaya browser tidak memakai versi lama */
  var VOLUME = 0.4;
  var KUNCI_PILIHAN = "rubaki-musik";       // "nyala" atau "mati"
  var KUNCI_DETIK = "rubaki-musik-detik";

  function ambil(store, k) { try { return store.getItem(k); } catch (e) { return null; } }
  function simpan(store, k, v) { try { store.setItem(k, v); } catch (e) {} }

  var IKON_NYALA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5.5l11-2.5v12.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="3" fill="currentColor"/><circle cx="17.5" cy="15.5" r="3" fill="currentColor"/></svg>';
  var IKON_MATI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5.5l11-2.5v12.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="3" fill="currentColor"/><circle cx="17.5" cy="15.5" r="3" fill="currentColor"/><path d="M3 3l18 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

  var audio = document.createElement("audio");
  audio.src = SUMBER;
  audio.loop = true;
  audio.preload = "auto";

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
  var detikAwal = parseFloat(ambil(sessionStorage, KUNCI_DETIK));
  audio.addEventListener("loadedmetadata", function () {
    if (detikAwal > 0 && detikAwal < audio.duration) audio.currentTime = detikAwal;
  }, { once: true });

  var terakhirSimpan = 0;
  audio.addEventListener("timeupdate", function () {
    var t = audio.currentTime;
    if (Math.abs(t - terakhirSimpan) >= 1) { terakhirSimpan = t; simpan(sessionStorage, KUNCI_DETIK, t.toFixed(2)); }
  });
  window.addEventListener("pagehide", function () {
    if (!audio.paused || audio.currentTime > 0) simpan(sessionStorage, KUNCI_DETIK, audio.currentTime.toFixed(2));
  });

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
    naikPelan(detikAwal > 0 ? 600 : 2000);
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
    lepasPemicu();
    if (audio.paused) putar().catch(function () {});
  }
  function pasangPemicu() {
    document.addEventListener("pointerdown", pemicu, true);
    document.addEventListener("keydown", pemicu, true);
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

  if (ambil(localStorage, KUNCI_PILIHAN) !== "mati") {
    putar().catch(pasangPemicu);
  }

  var jedaKarenaTab = false;
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && !audio.paused) { audio.pause(); jedaKarenaTab = true; }
    else if (!document.hidden && jedaKarenaTab) { jedaKarenaTab = false; putar().catch(function () {}); }
  });

  audio.addEventListener("error", function () {
    lepasPemicu();
    tampil(false);
    tombol.disabled = true;
    tombol.setAttribute("aria-label", "Musik latar tidak bisa dimuat");
    tombol.title = "Musik latar tidak bisa dimuat";
  });
})();
