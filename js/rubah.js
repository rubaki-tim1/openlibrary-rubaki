/* RUBAKI · js/rubah.js
   Maskot rubah yang menyapa. Dipakai di Beranda (melambai, "Halo!"), Event (menunjuk, "Ayo ikut event!"), dan Tentang (melambai, "Kenalan yuk!").
   Pasang dengan: <button class="rubah-sapa" data-rubah="lambai|tunjuk" data-balon="kiri|atas" data-ucapan="Halo!" data-suara="audio/rubah-halo.mp3" aria-label="Sapa si rubah"></button>

   - Saat halaman dibuka, rubah langsung beraksi: melompat kecil (atau mengangguk di Event) dan balon ucapan muncul.
   - Rubah bisa diketuk untuk menyapa lagi.
   - Suara ucapan diambil dari rekaman di data-suara (folder audio/). Browser baru mengizinkan suara setelah pengunjung
     berinteraksi, jadi kalau saat dibuka belum boleh, suara menyusul pada sentuhan atau tombol pertama. */
(function () {
  var daftar = document.querySelectorAll("[data-rubah]");
  if (!daftar.length) return;

  /* Gambar maskot resmi (img/maskot.png) dengan balon ucapan.
     "kiri"  balon di samping kiri kepala (Beranda).
     "atas"  balon di atas kepala (Event dan Tentang). */
  function gambar(posisi) {
    return '<span class="rs-wadah">' +
      '<img class="rs-gambar" src="img/maskot.png" alt="" width="482" height="615" draggable="false">' +
      '<span class="rs-balon rs-balon--' + (posisi === "atas" ? "atas" : "kiri") + '" aria-hidden="true"></span>' +
    '</span>';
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

    rubah.innerHTML = gambar(rubah.getAttribute("data-balon") || "kiri");
    rubah.querySelector(".rs-balon").textContent = ucapan;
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
