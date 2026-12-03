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

  if (data.length === 0) {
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
});
