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
  const teks = $("#resumeText"), tombol = $("#resumeBtn"), sampul = $("#resumeCover");
  let b = cariBuku(state.terakhir);
  /* buku dari spreadsheet tidak ada di data/buku.js; ringkasannya disimpan saat dibaca */
  const info = simpan.ambil("terakhirInfo", null);
  if (!b && info && info.id === state.terakhir) {
    const hal = Math.min(state.progres[info.id] ?? 0, info.total);
    teks.textContent = hal >= info.total
      ? `${info.judul} sudah selesai dibaca. Mau baca lagi?`
      : `${info.judul}, halaman ${hal + 1} dari ${info.total}. Yuk lanjutkan!`;
    tombol.textContent = hal >= info.total ? "Baca Lagi" : "Lanjut Membaca";
    tombol.href = linkBaca(info.id);
    sampul.innerHTML = info.sampul
      ? `<img src="${esc(info.sampul)}" alt="" style="width:100%;height:100%;object-fit:cover">`
      : sampulSVG(info.id, info.judul);
    return;
  }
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


/* ---------- Navbar bening saat posisi paling atas, menyatu dengan banner ---------- */
const topbarBeranda = document.querySelector(".topbar");
function aturNavbarBeranda() {
  if (topbarBeranda) topbarBeranda.classList.toggle("topbar--bening", window.scrollY < 8 && !!document.querySelector("#hero"));
}
window.addEventListener("scroll", aturNavbarBeranda, { passive: true });
aturNavbarBeranda();

/* ---------- Banner 3 buku favorit ---------- */
function renderSorotanFavorit() {
  const wadah = $("#sorFavorit");
  if (!wadah) return;
  const fav = BUKU.filter((b) => b.favorit).slice(0, 3);
  if (!fav.length) { wadah.hidden = true; return; }
  const ikon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  const slide = (b, i) => {
    const kat = KATEGORI[b.kategori] || { label: b.kategori, cls: "chip--blue" };
    const n = b.halaman.length;
    const hal = state.progres[b.id];
    const status = hal === undefined ? "" : hal >= n ? "Sudah tamat ✓" : `Sedang dibaca · halaman ${hal + 1} dari ${n}`;
    const teksBaca = hal !== undefined && hal > 0 && hal < n ? `Lanjut Halaman ${hal + 1}` : hal >= n ? "Baca Lagi" : "Baca Sekarang";
    return `
      <div class="sorf__slide" role="group" aria-roledescription="slide" aria-label="${i + 1} dari ${fav.length}: ${esc(b.judul)}"${i ? " hidden" : ""}>
        <button type="button" class="sorf__sampul" data-detail="${esc(b.id)}" aria-label="Lihat detail ${esc(b.judul)}">${sampulSVG(b.id, b.judul)}</button>
        <div class="sorf__info">
          <span class="sorf__label">${ikon("i-heart")}Koleksi Buku Favorit</span>
          <div class="sorf__tag"><span class="chip ${kat.cls}">${esc(kat.label)}</span>${status ? `<span class="chip sorf__status">${status}</span>` : ""}</div>
          <h2 class="sorf__judul">${esc(b.judul)}</h2>
          <p class="sorf__meta"><span>Usia ${b.umur}+ tahun</span><span>${n} halaman</span><span>Bisa dibaca di RUBAKI</span></p>
          <p class="sorf__desk">${esc(b.sinopsis)}</p>
          <div class="sorf__aksi">
            <a class="btn btn--primary" href="${linkBaca(b.id)}">${teksBaca}${ikon("i-arrow")}</a>
            <button type="button" class="btn btn--soft" data-detail="${esc(b.id)}">Lihat detail</button>
          </div>
        </div>
      </div>`;
  };
  wadah.innerHTML = `
    <div class="sorf__latar" aria-hidden="true"></div>
    ${fav.map(slide).join("")}
    <div class="sorf__kontrol">
      <button type="button" class="sorf__panah" data-sorf="-1" aria-label="Buku sebelumnya">${ikon("i-back")}</button>
      <div class="sorf__dots">${fav.map((b, i) => `<button type="button" class="sorf__dot" data-sorf-ke="${i}" aria-label="Tampilkan ${esc(b.judul)}"></button>`).join("")}</div>
      <button type="button" class="sorf__panah" data-sorf="1" aria-label="Buku berikutnya">${ikon("i-arrow")}</button>
    </div>`;
  wadah.hidden = false;

  const slides = [...wadah.querySelectorAll(".sorf__slide")];
  const dots = [...wadah.querySelectorAll(".sorf__dot")];
  let idx = 0, timer = null;
  const latar = (b) => {
    let svg = sampulSVG(b.id, b.judul);
    if (!svg.includes("xmlns")) svg = svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  };
  const ke = (i) => {
    idx = (i + slides.length) % slides.length;
    slides.forEach((s, n) => { s.hidden = n !== idx; s.classList.toggle("is-active", n === idx); });
    dots.forEach((d, n) => { d.classList.toggle("is-active", n === idx); d.setAttribute("aria-current", n === idx ? "true" : "false"); });
    wadah.querySelector(".sorf__latar").style.backgroundImage = latar(fav[idx]);
  };
  const jalan = () => {
    clearInterval(timer);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timer = setInterval(() => ke(idx + 1), 7000);
  };
  wadah.addEventListener("click", (e) => {
    const t = e.target.closest("[data-sorf], [data-sorf-ke]");
    if (!t) return;
    ke(t.dataset.sorf ? idx + Number(t.dataset.sorf) : Number(t.dataset.sorfKe));
    jalan();
  });
  wadah.addEventListener("mouseenter", () => clearInterval(timer));
  wadah.addEventListener("mouseleave", jalan);
  wadah.addEventListener("focusin", () => clearInterval(timer));
  wadah.addEventListener("focusout", jalan);
  let x0 = null;
  wadah.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  wadah.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) { ke(idx + (dx < 0 ? 1 : -1)); jalan(); }
    x0 = null;
  }, { passive: true });
  ke(0);
  jalan();
}
renderSorotanFavorit();
