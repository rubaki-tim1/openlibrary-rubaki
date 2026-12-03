/* =========================================================
   RUBAKI · js/beranda.js (halaman Beranda)
   Isi: buku favorit, lanjut membaca, carousel hero.
   Fungsi umum (kartuBuku, kartuAgenda, state, dst.) ada di js/main.js.
   ========================================================= */

function renderBeranda() {
  $("#homeBooks").innerHTML = BUKU.filter((b) => b.favorit).slice(0, 3).map(kartuBuku).join("");
  
  renderLanjutBaca();
}

function renderLanjutBaca() {
  const b = cariBuku(state.terakhir);
  const teks = $("#resumeText"), tombol = $("#resumeBtn"), sampul = $("#resumeCover");
  if (!b) { sampul.innerHTML = sampulSVG("kancil", "Petualangan Si Kancil"); return; }
  const hal = Math.min(state.progres[b.id] ?? 0, b.halaman.length - 1);
  teks.textContent = `${b.judul}, halaman ${hal + 1} dari ${b.halaman.length}. Yuk lanjutkan!`;
  tombol.textContent = "Lanjut Membaca";
  tombol.href = linkBaca(b.id);
  sampul.innerHTML = sampulSVG(b.id, b.judul);
}

/* ---------- Carousel hero ---------- */
const carousel = (() => {
  const slides = $$(".slide");
  const dots = $$(".dot");
  const kurangiGerak = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let idx = 0, timer = null, ditahan = false;

  function ke(i) {
    idx = (i + slides.length) % slides.length;
    slides.forEach((s, n) => { s.hidden = n !== idx; s.classList.toggle("is-active", n === idx); });
    dots.forEach((d, n) => { d.classList.toggle("is-active", n === idx); d.setAttribute("aria-selected", n === idx); });
  }
  function jalan() {
    clearInterval(timer);
    if (!kurangiGerak && !ditahan) timer = setInterval(() => ke(idx + 1), 6000);
  }

  dots.forEach((d) => d.addEventListener("click", () => { ke(+d.dataset.go); jalan(); }));
  const hero = $("#hero");
  hero.addEventListener("mouseenter", () => { ditahan = true; jalan(); });
  hero.addEventListener("mouseleave", () => { ditahan = false; jalan(); });
  hero.addEventListener("focusin", () => { ditahan = true; jalan(); });
  hero.addEventListener("focusout", () => { ditahan = false; jalan(); });

  /* geser di layar sentuh */
  let x0 = null;
  hero.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  hero.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) { ke(idx + (dx < 0 ? 1 : -1)); jalan(); }
    x0 = null;
  }, { passive: true });

  return { mulai: jalan, henti: () => clearInterval(timer) };
})();

RUBAKI.saatFavoritBerubah = renderBeranda;
renderBeranda();
carousel.mulai();

/* ---------- Pengumuman ---------- */
document.addEventListener("DOMContentLoaded", function () {
  var wadah = document.getElementById("daftarPengumuman");
  if (!wadah) return;

  function el(tag, kelas, teks) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks) e.textContent = teks;
    return e;
  }

  function formatTanggal(t) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || ""));
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    if (isNaN(d) || d.getMonth() !== +m[2] - 1) return null;
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  }

  var data = (typeof PENGUMUMAN !== "undefined" && Array.isArray(PENGUMUMAN)) ? PENGUMUMAN : [];
  data = data.filter(function (p) { return p && p.judul; });

  var daftarEvent = (typeof EVENT !== "undefined" && Array.isArray(EVENT)) ? EVENT : [];

  if (data.length === 0 && daftarEvent.length === 0) {
    var kosong = el("div", "empty pengumuman-kosong");
        var pilihan = [
      { judul: "Belum ada kabar baru nih!", teks: "Rubah lagi sibuk nyari kabar seru buat kalian. Nanti kalau ada pengumuman, langsung muncul di sini." },
      { judul: "Pengumumannya lagi main petak umpet.", teks: "Sebentar lagi muncul, tunggu ya!" }
    ];
    var dipilih = pilihan[Math.floor(Math.random() * pilihan.length)];
    kosong.appendChild(el("p", "empty__title", dipilih.judul));
    kosong.appendChild(el("p", "empty__text", dipilih.teks));
    wadah.appendChild(kosong);
    return;
  }

  data.forEach(function (p, i) {
    var idIsi = "pengumuman-isi-" + i;
    var idJudul = "pengumuman-judul-" + i;

    var kartu = el("article", "pengumuman-kartu");
    var atas = el("div", "pengumuman-kartu__atas");
    var teks = el("div", "pengumuman-kartu__teks");

    var judul = el("h3", "pengumuman-kartu__judul", p.judul);
    judul.id = idJudul;
    teks.appendChild(judul);

    if (p.tanggal) {
      var tg = el("p", "pengumuman-kartu__tanggal");
      var fmt = formatTanggal(p.tanggal);
      if (fmt) {
        var waktu = document.createElement("time");
        waktu.dateTime = p.tanggal;
        waktu.textContent = fmt;
        tg.appendChild(waktu);
      } else {
        tg.textContent = p.tanggal;
      }
      teks.appendChild(tg);
    }
    if (p.ringkas) teks.appendChild(el("p", "pengumuman-kartu__ringkas", p.ringkas));

    var tombol = el("button", "pengumuman-info");
    tombol.type = "button";
    tombol.setAttribute("aria-label", "Info: " + p.judul);
    tombol.setAttribute("aria-expanded", "false");
    tombol.setAttribute("aria-controls", idIsi);
    tombol.innerHTML = '<svg aria-hidden="true"><use href="#i-info"/></svg>';

    var isi = el("div", "pengumuman-isi");
    isi.id = idIsi;
    isi.hidden = true;
    isi.setAttribute("role", "region");
    isi.setAttribute("aria-labelledby", idJudul);
    String(p.isi || p.ringkas || "").split(/\n{2,}/).forEach(function (para) {
      if (para.trim()) isi.appendChild(el("p", "", para.trim()));
    });

    tombol.addEventListener("click", function () {
      var buka = tombol.getAttribute("aria-expanded") !== "true";
      tombol.setAttribute("aria-expanded", String(buka));
      isi.hidden = !buka;
    });

    atas.appendChild(teks);
    atas.appendChild(tombol);
    kartu.appendChild(atas);
    kartu.appendChild(isi);
    wadah.appendChild(kartu);
  });

  /* Event: urut dari yang paling dekat, tiap kartu membuka event.html#id */
  if (daftarEvent.length === 0) return;
  var BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  var hariIni = new Date(); hariIni.setHours(0, 0, 0, 0);
  function berikutnya(ev) {
    var d = new Date(hariIni.getFullYear(), ev.bulan - 1, ev.hari);
    if (d < hariIni) d.setFullYear(d.getFullYear() + 1);
    return d;
  }
  var urut = daftarEvent.slice().sort(function (a, b) { return berikutnya(a) - berikutnya(b); });

  var daftar = el("ol", "event-mini-list");
  daftar.setAttribute("aria-label", "Event literasi terdekat");
  urut.forEach(function (ev, i) {
    var li = el("li");
    var a = el("a", "event-mini" + (i === 0 ? " event-mini--dekat" : ""));
    a.href = "event.html#" + ev.id;

    var tgl = el("span", "event-mini__tgl");
    tgl.setAttribute("aria-hidden", "true");
    tgl.appendChild(el("b", "", String(ev.hari)));
    tgl.appendChild(el("span", "", BULAN[ev.bulan - 1]));

    var teks = el("span", "event-mini__teks");
    if (i === 0) teks.appendChild(el("span", "event-mini__label", "Berikutnya"));
    teks.appendChild(el("span", "event-mini__nama", ev.nama));
    teks.appendChild(el("span", "event-mini__ringkas", ev.ringkas));

    var sr = el("span", "sr", ", " + ev.hari + " " + BULAN[ev.bulan - 1]);
    a.appendChild(tgl);
    a.appendChild(teks);
    a.appendChild(sr);
    a.insertAdjacentHTML("beforeend", '<svg class="event-mini__panah" aria-hidden="true"><use href="#i-arrow"/></svg>');
    li.appendChild(a);
    daftar.appendChild(li);
  });
  var gulir = el("div", "event-scroll");
  gulir.tabIndex = 0;
  gulir.setAttribute("role", "region");
  gulir.setAttribute("aria-label", "Daftar event, gulir untuk melihat semuanya");
  gulir.appendChild(daftar);
  wadah.appendChild(gulir);

  /* bayangan atas dan bawah hanya muncul kalau masih ada isi yang tersembunyi */
  function cekUjung() {
    gulir.classList.toggle("ada-atas", gulir.scrollTop > 4);
    gulir.classList.toggle("ada-bawah", gulir.scrollTop + gulir.clientHeight < gulir.scrollHeight - 4);
  }
  gulir.addEventListener("scroll", cekUjung, { passive: true });
  window.addEventListener("resize", cekUjung);
  cekUjung();
});

/* ---------- Rubah menyapa ----------
   Saat Beranda dibuka, rubah melambai, berkedip, dan balon "Halo!" muncul.
   Suara "Halo!" memakai suara bawaan perangkat (Web Speech), karena browser baru mengizinkan suara
   setelah pengunjung berinteraksi: suara ikut saat rubah diketuk, atau sekali pada sentuhan pertama
   di bagian atas Beranda. Tidak bersuara kalau pengunjung sudah mematikan musik latar. */
(function () {
  var rubah = document.getElementById("rubahSapa");
  if (!rubah) return;

  function suaraHalo() {
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      var ucap = new SpeechSynthesisUtterance("Halo!");
      ucap.lang = "id-ID";
      ucap.pitch = 1.7;
      ucap.rate = 1.05;
      ucap.volume = 0.9;
      var suaraId = window.speechSynthesis.getVoices().filter(function (v) { return /^id/i.test(v.lang); })[0];
      if (suaraId) ucap.voice = suaraId;
      window.speechSynthesis.speak(ucap);
    } catch (e) {}
  }

  function sapa(denganSuara) {
    rubah.classList.remove("menyapa");
    void rubah.offsetWidth;            /* mulai ulang animasi */
    rubah.classList.add("menyapa");
    if (denganSuara) setTimeout(suaraHalo, 450);
  }

  function bolehBersuaraOtomatis() {
    var musikMati = false;
    try { musikMati = localStorage.getItem("rubaki-musik") === "mati"; } catch (e) {}
    var sudah = false;
    try { sudah = sessionStorage.getItem("rubaki-rubah-halo") === "1"; } catch (e) {}
    return !musikMati && !sudah;
  }
  function tandaiSudah() { try { sessionStorage.setItem("rubaki-rubah-halo", "1"); } catch (e) {} }

  rubah.addEventListener("click", function () { tandaiSudah(); sapa(true); });

  var sudahAktif = navigator.userActivation ? navigator.userActivation.hasBeenActive : false;
  if (sudahAktif && bolehBersuaraOtomatis()) {
    tandaiSudah();
    sapa(true);
  } else {
    sapa(false);
    if (bolehBersuaraOtomatis()) {
      /* sentuhan pertama di bagian atas Beranda: sapa sekali lagi, kali ini dengan suara */
      var pertama = function (e) {
        document.removeEventListener("pointerdown", pertama, true);
        document.removeEventListener("keydown", pertama, true);
        if (e.target.closest && e.target.closest("#rubahSapa")) return;
        if (window.scrollY > 400 || !document.body.contains(rubah)) return;
        tandaiSudah();
        sapa(true);
      };
      document.addEventListener("pointerdown", pertama, true);
      document.addEventListener("keydown", pertama, true);
    }
  }
})();
