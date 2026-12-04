/* RUBAKI · js/rubah.js
   Maskot rubah yang menyapa. Dipakai di Beranda (melambai, "Halo!"), Event (menunjuk, "Ayo ikut event!"), dan Tentang (melambai, "Kenalan yuk!").
   Pasang dengan: <button class="rubah-sapa" data-rubah="lambai|tunjuk" data-balon="kiri|atas" data-ucapan="Halo!" data-suara="audio/rubah-halo.mp3" aria-label="Sapa si rubah"></button>

   - Saat halaman dibuka, rubah langsung beraksi: kepala miring, tangan bergerak, mata berkedip, balon ucapan muncul.
   - Rubah bisa diketuk untuk menyapa lagi.
   - Suara ucapan diambil dari rekaman di data-suara (folder audio/). Browser baru mengizinkan suara setelah pengunjung
     berinteraksi, jadi kalau saat dibuka belum boleh, suara menyusul pada sentuhan atau tombol pertama. */
(function () {
  var daftar = document.querySelectorAll("[data-rubah]");
  if (!daftar.length) return;

  /* Balon ucapan dibuat sebagai satu path supaya garis tepinya menyambung ke ekor.
     "kiri"  balon di samping kiri kepala, ekornya menunjuk ke pipi (Beranda).
     "atas"  balon tepat di atas kepala, ekornya menunjuk ke ubun-ubun (Event dan Tentang). */
  function balon(ucapan, posisi) {
    /* Di Event dan Tentang rubahnya lebih kecil, jadi huruf balonnya dibuat lebih besar supaya tetap terbaca di HP. */
    var atas = posisi === "atas", huruf = atas ? 24 : 19;
    var w = Math.max(76, ucapan.length * huruf * 0.55 + 30), h = atas ? 48 : 42, r = 12, x, y, ekorX, ujung;
    if (atas) {
      x = 110 - w / 2; y = -46; ekorX = 104; ujung = [114, 16];
    } else {
      x = 36 - w; y = 38; ekorX = x + w - 22; ujung = [46, 90];
    }
    var bawah = y + h;
    var d = "M" + (x + r) + " " + y + " H" + (x + w - r) + " A" + r + " " + r + " 0 0 1 " + (x + w) + " " + (y + r) +
      " V" + (bawah - r) + " A" + r + " " + r + " 0 0 1 " + (x + w - r) + " " + bawah +
      " H" + (ekorX + 9) + " L" + ujung[0] + " " + ujung[1] + " L" + (ekorX - 6) + " " + bawah +
      " H" + (x + r) + " A" + r + " " + r + " 0 0 1 " + x + " " + (bawah - r) +
      " V" + (y + r) + " A" + r + " " + r + " 0 0 1 " + (x + r) + " " + y + "Z";
    return '<g class="rs-balon" style="transform-origin:' + ujung[0] + 'px ' + ujung[1] + 'px">' +
      '<path d="' + d + '" fill="#FFFFFF" stroke="#3B2A1A" stroke-width="3" stroke-linejoin="round"/>' +
      '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + huruf * 0.35) + '" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="700" font-size="' + huruf + '" fill="#B8540A"></text>' +
    '</g>';
  }

  function gambar(ucapan, posisi) {
    return '' +
      '<svg viewBox="0 0 220 220" aria-hidden="true" focusable="false">' +
        '<path d="M150 196 C204 190 218 140 192 112 C186 150 166 162 138 168Z" fill="#E9761A"/>' +
        '<path d="M192 112 C208 134 204 162 186 176 C182 152 186 132 192 112Z" fill="#FFF3E2"/>' +
        '<ellipse cx="110" cy="176" rx="56" ry="44" fill="#E9761A"/>' +
        '<ellipse cx="110" cy="184" rx="32" ry="30" fill="#FFF3E2"/>' +
        '<g class="rs-lengan"><ellipse cx="166" cy="168" rx="9" ry="22" fill="#E9761A"/></g>' +
        '<g class="rs-kepala">' +
          '<path d="M50 74 L40 10 L98 46Z" fill="#E9761A"/>' +
          '<path d="M56 60 L51 26 L84 47Z" fill="#FFDDBC"/>' +
          '<g class="rs-telinga"><path d="M170 74 L180 10 L122 46Z" fill="#E9761A"/><path d="M164 60 L169 26 L136 47Z" fill="#FFDDBC"/></g>' +
          '<path d="M110 30 C162 30 188 60 188 96 C188 130 152 148 110 148 C68 148 32 130 32 96 C32 60 58 30 110 30Z" fill="#F28C28"/>' +
          '<path d="M32 96 C52 102 72 108 86 120 C96 130 100 142 110 148 C78 149 42 136 32 96Z" fill="#FFF3E2"/>' +
          '<path d="M188 96 C168 102 148 108 134 120 C124 130 120 142 110 148 C142 149 178 136 188 96Z" fill="#FFF3E2"/>' +
          '<ellipse cx="110" cy="124" rx="26" ry="20" fill="#FFF3E2"/>' +
          '<g class="rs-mata-tutup">' +
            '<path d="M70 94 q11 -13 22 0" stroke="#3B2A1A" stroke-width="5.5" fill="none" stroke-linecap="round"/>' +
            '<path d="M128 94 q11 -13 22 0" stroke="#3B2A1A" stroke-width="5.5" fill="none" stroke-linecap="round"/>' +
          '</g>' +
          '<g class="rs-mata-buka">' +
            '<ellipse cx="81" cy="90" rx="7" ry="9" fill="#3B2A1A"/><circle cx="83.5" cy="86.5" r="2.6" fill="#fff"/>' +
            '<ellipse cx="139" cy="90" rx="7" ry="9" fill="#3B2A1A"/><circle cx="141.5" cy="86.5" r="2.6" fill="#fff"/>' +
          '</g>' +
          '<circle cx="64" cy="114" r="10" fill="#F4A08C" opacity=".7"/>' +
          '<circle cx="156" cy="114" r="10" fill="#F4A08C" opacity=".7"/>' +
          '<ellipse cx="110" cy="112" rx="8" ry="6" fill="#3B2A1A"/>' +
          '<path d="M98 122 q12 16 24 0" stroke="#3B2A1A" stroke-width="4" fill="#C9483A" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</g>' +
        '<path d="M58 150 L108 162 L108 216 L58 204Z" fill="#4A86C8"/>' +
        '<path d="M162 150 L112 162 L112 216 L162 204Z" fill="#3B74B4"/>' +
        '<path d="M106 162 L110 158 L114 162 L114 216 L106 216Z" fill="#FFFFFF"/>' +
        '<path d="M137 180 c-4 -7 -15 -4 -13 5 c1 5 13 13 13 13 s12 -8 13 -13 c2 -9 -9 -12 -13 -5z" fill="#FFFFFF"/>' +
        '<ellipse cx="60" cy="178" rx="11" ry="13" fill="#7A4A26"/>' +
        '<g class="rs-tangan"><ellipse cx="160" cy="178" rx="11" ry="13" fill="#7A4A26"/></g>' +
        balon(ucapan, posisi) +
      '</svg>';
  }

  /* Suara rubah. Kalau data-suara berisi file rekaman, rekaman itu yang diputar.
     Kalau tidak ada atau gagal dimuat, dipakai suara bawaan perangkat. */
  function suaraBawaan(teks) {
    if (!("speechSynthesis" in window) || !teks) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(teks);
      u.lang = "id-ID"; u.pitch = 1.5; u.rate = 1;
      var suaraId = window.speechSynthesis.getVoices().filter(function (v) { return /^id/i.test(v.lang); })[0];
      if (suaraId) u.voice = suaraId;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  daftar.forEach(function (rubah) {
    var ucapan = rubah.getAttribute("data-ucapan") || "Halo!";
    var rekaman = rubah.getAttribute("data-suara");
    var audio = rekaman ? new Audio(rekaman) : null;
    if (audio) audio.preload = "auto";

    rubah.innerHTML = gambar(ucapan, rubah.getAttribute("data-balon") || "kiri");
    rubah.querySelector(".rs-balon text").textContent = ucapan;
    rubah.classList.add("rubah-sapa", "rubah--" + (rubah.getAttribute("data-rubah") || "lambai"));

    function bersuara() {
      if (!audio) { suaraBawaan(ucapan); return; }
      audio.currentTime = 0;
      var main = audio.play();
      if (main && main.catch) main.catch(function () { suaraBawaan(ucapan); });
    }

    /* Satu sapaan berlangsung 2,8 detik dan selalu berakhir di pose diam yang sama dengan pose awal.
       Kalau rubah diketuk saat masih menyapa, gerakannya tidak dipotong. Suaranya langsung diputar lagi,
       lalu sapaan berikutnya menyambung tepat setelah sapaan ini selesai, jadi tidak ada gerakan yang patah. */
    var LAMA = 2800, sedang = false, antre = false, jamSelesai;

    function mulai() {
      rubah.classList.remove("menyapa");
      void rubah.offsetWidth;
      rubah.classList.add("menyapa");
      sedang = true;
      clearTimeout(jamSelesai);
      jamSelesai = setTimeout(function () {
        sedang = false;
        if (antre) { antre = false; mulai(); }
      }, LAMA);
    }

    function sapa(denganSuara) {
      if (sedang) {
        antre = true;
        if (denganSuara) bersuara();
        return;
      }
      mulai();
      if (denganSuara) setTimeout(bersuara, 350);
    }

    rubah.addEventListener("click", function () { sapa(true); });

    var bolehBersuara = navigator.userActivation ? navigator.userActivation.hasBeenActive : false;
    sapa(bolehBersuara);
    if (!bolehBersuara) {
      /* belum boleh bersuara: sapa lagi dengan suara pada sentuhan atau tombol pertama */
      var pertama = function (e) {
        document.removeEventListener("pointerdown", pertama, true);
        document.removeEventListener("keydown", pertama, true);
        if (e.target.closest && e.target.closest("[data-rubah]")) return;
        if (!document.body.contains(rubah)) return;
        sapa(true);
      };
      document.addEventListener("pointerdown", pertama, true);
      document.addEventListener("keydown", pertama, true);
    }
  });
})();
