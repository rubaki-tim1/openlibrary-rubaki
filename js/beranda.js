/* =========================================================
   RUBAKI · js/beranda.js (halaman Beranda)
   Isi: buku favorit, lanjut membaca, carousel hero.
   Fungsi umum (kartuBuku, state, dst.) ada di js/main.js.
   ========================================================= */
/* Seluruh isi dibungkus fungsi supaya aman dijalankan ulang saat pindah halaman (js/navigasi.js). */
(function () {

/* ---------- Koleksi Buku Favorit: buku asli dari spreadsheet tim ----------
   Bagian ini hanya berisi buku yang disimpan pengunjung ke favorit (ikon hati), yang terakhir disimpan
   paling depan. Belum ada favorit: Ruba mengajak mencari buku di Koleksi. Buku yang dihapus dari favorit
   pamit dengan animasi, lalu kartu lain bergeser mengisi tempatnya.
   Banner sorotan di bawah hero tetap selalu berisi tiga buku: favorit dulu, lalu buku pilihan Ruba,
   dan labelnya membedakan keduanya.
   Kalau spreadsheet gagal dimuat, Beranda menampilkan pesan dan tidak memakai buku contoh. */
const JENJANG_BERANDA = {
  A: { umur: 5, ket: "Usia 0–7 tahun" }, B1: { umur: 6, ket: "Usia 6–7 tahun" }, B2: { umur: 7, ket: "Usia 7–8 tahun" },
  B3: { umur: 8, ket: "Usia 8–10 tahun" }, C: { umur: 10, ket: "Usia 10–13 tahun" },
};
const PALET_KATEGORI = ["chip--blue", "chip--green", "chip--gold", "chip--rose"];
let bukuSheet;  /* undefined = sedang dimuat, null = gagal, array = berhasil */

async function muatBukuBeranda() {
  try {
    const [res, halaman] = await Promise.all([fetch(SHEET_CSV_URL), muatHalamanSheet()]);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const daftar = csvKeObjek(await res.text()).filter((r) => r.id && r.judul).map((r) => {
      const jenjang = (r.jenjang || "").toUpperCase();
      return { ...r, jenjang, umur: (JENJANG_BERANDA[jenjang] || {}).umur ?? 99, sinopsis: r.abstrak || "", halaman: halaman[r.id] || [], dariSheet: true };
    });
    daftar.forEach((b) => {
      if (b.kategori && !KATEGORI[b.kategori]) {
        const label = b.kategori.split("-").filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
        KATEGORI[b.kategori] = { label, cls: PALET_KATEGORI[Object.keys(KATEGORI).length % PALET_KATEGORI.length] };
      }
      /* didaftarkan ke BUKU supaya tombol favorit dan pencarian mengenali buku ini */
      if (!cariBuku(b.id)) BUKU.push(b);
    });
    return daftar.length ? daftar : null;
  } catch {
    return null;
  }
}

const MAKS_FAVORIT_BERANDA = 3;
function bukuFavoritku() {
  if (!bukuSheet) return [];
  /* Set menyimpan urutan saat ditambah, jadi dibalik supaya yang terakhir disimpan tampil paling depan */
  return [...state.favorit].reverse().map((id) => bukuSheet.find((b) => b.id === id)).filter(Boolean);
}

/* tiga buku untuk banner sorotan: favorit, lalu yang bisa dibaca di RUBAKI, lalu yang bersampul */
function pilihSorotan() {
  if (!bukuSheet) return [];
  const skor = (b) => (state.favorit.has(b.id) ? 4 : 0) + (b.halaman.length ? 2 : 0) + (b.sampul ? 1 : 0);
  return bukuSheet.map((b, i) => [skor(b), i, b]).sort((x, y) => y[0] - x[0] || x[1] - y[1]).map((x) => x[2]).slice(0, 3);
}

/* Sampul: gambar dari spreadsheet kalau ada, kalau tidak sampul gambar bawaan berjudul */
function sampulBeranda(b) {
  return b.sampul
    ? `<img src="${esc(b.sampul)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover">`
    : sampulPolos(b);
}

/* Sampul pengganti untuk buku yang belum punya gambar sampul: warna dipilih dari id buku,
   jadi tiap buku punya warna tetap, dengan bukit, matahari kecil, dan judulnya. */
function sampulPolos(b) {
  const PALET = [
    ["#A9D8F5", "#8CC75A", "#6DAE45", "#1F3B66"], ["#F9D9CF", "#F2A65A", "#E2843A", "#5A2E14"],
    ["#D9ECC8", "#7DB653", "#5E9A3E", "#24451A"], ["#E4DAF5", "#9C86D6", "#7A63B8", "#2E2155"],
    ["#FFE7A8", "#F5B82E", "#E09A12", "#5A3B05"], ["#CDEFEA", "#5FC1B0", "#3E9E8E", "#123F38"],
  ];
  let h = 0;
  for (const c of String(b.id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [langit, bukit1, bukit2, tinta] = PALET[h % PALET.length];
  return `<svg viewBox="0 0 300 400" role="img" aria-label="Sampul ${esc(b.judul)}" preserveAspectRatio="xMidYMid slice">
    <rect width="300" height="400" fill="${langit}"/>
    <circle cx="232" cy="250" r="30" fill="#FFF6D6" opacity=".9"/>
    <path d="M0 300 C80 262 190 270 300 290 V400 H0Z" fill="${bukit1}"/>
    <path d="M0 345 C110 318 210 330 300 336 V400 H0Z" fill="${bukit2}"/>
    <rect x="0" y="0" width="14" height="400" fill="#000" opacity=".12"/>
    <text x="150" y="70" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="30" fill="${tinta}" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round" paint-order="stroke">${pecahJudul(b.judul)}</text>
  </svg>`;
}

/* Tujuan tombol baca: halaman baca RUBAKI, atau sumber asli kalau isinya belum diketik di spreadsheet */
function tujuanBaca(b) {
  if (b.halaman.length) return { href: linkBaca(b.id), luar: false };
  if (b.tautan) return { href: b.tautan, luar: true };
  return { href: "koleksi.html", luar: false };
}
const atributLuar = (t) => (t.luar ? ' target="_blank" rel="noopener noreferrer"' : "");

function kartuBeranda(b) {
  if (!b.dariSheet) return kartuBuku(b);
  const kat = KATEGORI[b.kategori] || { label: b.kategori || "Lainnya", cls: "chip--blue" };
  const fav = state.favorit.has(b.id);
  const t = tujuanBaca(b);
  const hal = state.progres[b.id];
  const total = b.halaman.length;
  let progres = "";
  if (hal !== undefined && total) {
    const selesai = hal >= total;
    const persen = selesai ? 100 : Math.round(((hal + 1) / total) * 100);
    progres = `
      <div class="progres-baca${selesai ? " progres-baca--selesai" : ""}">
        <div class="progres-baca__teks"><span>${selesai ? "Selesai dibaca" : `Halaman ${hal + 1} dari ${total}`}</span><b>${persen}%</b></div>
        <div class="progres-baca__jalur" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${persen}" aria-label="Progres membaca ${esc(b.judul)}"><span style="width:${persen}%"></span></div>
      </div>`;
  }
  /* jenjang jadi lencana kecil di kanan kategori, seperti contoh di Panduan */
  const meta = b.penulis || "";
  return `
    <article class="book" data-buku="${esc(b.id)}">
      <div class="book__media">
        <a class="book__cover" href="${esc(t.href)}"${atributLuar(t)} aria-label="Baca ${esc(b.judul)}">${sampulBeranda(b)}</a>
        <button type="button" class="fav-btn" data-fav="${esc(b.id)}" aria-pressed="${fav}" aria-label="${fav ? "Hapus" : "Simpan"} ${esc(b.judul)} ${fav ? "dari" : "ke"} favorit">
          <svg aria-hidden="true"><use href="#i-heart"/></svg>
        </button>
      </div>
      <h3 class="book__title">${esc(b.judul)}</h3>
      ${meta ? `<p class="book__meta">${esc(meta)}</p>` : ""}
      ${progres}
      <div class="book__foot">
        <span class="chip ${kat.cls}" title="${esc(kat.label)}">${esc(kat.label)}</span>
        ${b.jenjang ? `<span class="chip chip--usia" title="Jenjang ${esc(b.jenjang)}" aria-label="Jenjang ${esc(b.jenjang)}">${esc(b.jenjang)}</span>` : ""}
      </div>
    </article>`;
}

function renderBeranda() {
  const wadah = $("#homeBooks");
  wadah.innerHTML = bukuSheet === undefined
    ? `<div class="ruba-status" role="status"><img class="ruba-status__img ruba-status__img--lari" src="img/ruba/pose/lari.png" alt=""><p class="empty__text">Ruba sedang mengambil buku dari rak…</p></div>`
    : bukuSheet === null
      ? `<div class="empty ruba-status" style="grid-column:1/-1">
           <img class="ruba-status__img ruba-status__img--tidur" src="img/ruba/pose/tidur.png" alt="">
           <p class="empty__title">Ruba ketiduran, koleksinya belum bisa dimuat</p>
           <p class="empty__text">Periksa koneksi internet, lalu coba muat lagi.</p>
           <button type="button" class="btn btn--primary" id="muatUlangBeranda">Muat ulang</button>
         </div>`
      : isiFavorit();
  /* tombol Lihat Semua langsung membuka filter Favoritku kalau sudah ada favorit */
  const semua = wadah.closest(".panel")?.querySelector(".pill-link");
  if (semua) semua.setAttribute("href", bukuFavoritku().length ? "koleksi.html?kategori=favorit" : "koleksi.html");
  renderLanjutBaca();
}

function isiFavorit() {
  const fav = bukuFavoritku().slice(0, MAKS_FAVORIT_BERANDA);
  if (fav.length) return fav.map(kartuBeranda).join("");
  return `
    <div class="ruba-status fav-kosong">
      <img class="ruba-status__img" src="img/ruba/pose/baca.png" alt="">
      <p class="empty__title">Belum ada buku favorit</p>
      <p class="empty__text">Ketuk ikon hati di sampul buku yang kamu suka, nanti bukunya tersimpan di sini.</p>
      <a class="btn btn--primary" href="koleksi.html">Cari Buku di Koleksi</a>
    </div>`;
}

/* ---------- Favorit berubah: kartu pamit dengan animasi, kartu lain bergeser ----------
   Teknik FLIP: posisi kartu dicatat sebelum isi diganti, lalu setiap kartu digeser dari posisi lama
   ke posisi barunya. Kartu yang baru masuk (misalnya disimpan lewat jendela detail) muncul membesar. */
const kurangiGerakFav = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let kartuPamit = 0;

function renderBerandaHalus() {
  const wadah = $("#homeBooks");
  if (!wadah || kurangiGerakFav() || !wadah.animate) { renderBeranda(); return; }
  const lama = {};
  wadah.querySelectorAll(".book[data-buku]").forEach((k) => { lama[k.dataset.buku] = k.getBoundingClientRect(); });
  const kosongSebelumnya = !!wadah.querySelector(".fav-kosong");
  renderBeranda();
  wadah.querySelectorAll(".book[data-buku]").forEach((k) => {
    const r0 = lama[k.dataset.buku];
    if (r0) {
      const r1 = k.getBoundingClientRect();
      const dx = r0.left - r1.left, dy = r0.top - r1.top;
      if (dx || dy) k.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.2, .8, .2, 1)" });
    } else {
      k.animate([{ opacity: 0, transform: "scale(.7) translateY(12px)" }, { opacity: 1, transform: "scale(1.04)", offset: 0.7 }, { opacity: 1, transform: "none" }], { duration: 420, easing: "ease-out" });
    }
  });
  const kosong = wadah.querySelector(".fav-kosong");
  if (kosong && !kosongSebelumnya) kosong.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: "ease-out" });
}

/* hati kecil abu-abu yang melayang lepas dari tombol, tanda buku keluar dari favorit */
function hatiLepas(tombol) {
  const r = tombol.getBoundingClientRect();
  const h = document.createElement("span");
  h.className = "hati-lepas";
  h.setAttribute("aria-hidden", "true");
  h.innerHTML = '<svg><use href="#i-heart"/></svg>';
  h.style.left = r.left + r.width / 2 + "px";
  h.style.top = r.top + r.height / 2 + "px";
  document.body.appendChild(h);
  const a = h.animate([
    { opacity: 1, transform: "translate(-50%, -50%) scale(1)" },
    { opacity: 1, transform: "translate(-50%, -150%) scale(1.25) rotate(-12deg)", offset: 0.35 },
    { opacity: 0, transform: "translate(-30%, -320%) scale(.8) rotate(14deg)" },
  ], { duration: 700, easing: "ease-out" });
  a.onfinish = a.oncancel = () => h.remove();
}

function saatFavoritBeranda(id) {
  perbaruiLabelSorotan();
  const wadah = $("#homeBooks");
  const kartu = id && wadah ? [...wadah.querySelectorAll(".book[data-buku]")].find((k) => k.dataset.buku === id) : null;
  if (!kartu || state.favorit.has(id) || kurangiGerakFav() || !kartu.animate) { if (!kartuPamit) renderBerandaHalus(); return; }
  /* kartu ditahan di tempatnya sampai animasinya selesai, tombolnya tidak bisa diketuk lagi */
  kartu.classList.add("book--pamit");
  const tombol = kartu.querySelector(".fav-btn");
  if (tombol) { tombol.setAttribute("aria-pressed", "false"); hatiLepas(tombol); }
  kartuPamit++;
  const a = kartu.animate([
    { opacity: 1, transform: "none" },
    { opacity: 1, transform: "translateY(-10px) rotate(-3deg) scale(1.04)", offset: 0.25 },
    { opacity: 0, transform: "translateY(24px) rotate(5deg) scale(.55)", filter: "blur(2px)" },
  ], { duration: 520, easing: "cubic-bezier(.45, 0, .7, .2)", fill: "forwards" });
  a.onfinish = a.oncancel = () => {
    kartuPamit--;
    if (!kartuPamit) renderBerandaHalus();
  };
}

/* ---------- Slide "Lanjutkan ceritamu" di hero ----------
   Mengikuti buku terakhir yang dibuka pengunjung (disimpan js/detail.js):
   - belum pernah membaca: ajakan memilih buku, dengan saran buku
   - sedang membaca: judul buku, halaman terakhir, bar progres, tombol lanjut
   - sudah tamat: tetap menampilkan buku itu, dengan ucapan selamat, tombol baca lagi, dan saran buku berikutnya */
function infoBukuTerakhir() {
  const id = state.terakhir;
  if (!id) return null;
  const info = simpan.ambil("terakhirInfo", null);
  const b = (bukuSheet || []).find((x) => x.id === id) || cariBuku(id);
  const cocok = info && info.id === id ? info : null;
  if (!b && !cocok) return null;
  const total = (cocok && cocok.total) || (b ? b.halaman.length : 0);
  if (!total) return null;
  return {
    id, total,
    judul: (cocok && cocok.judul) || b.judul,
    sampul: (cocok && cocok.sampul) || (b && b.sampul) || "",
    kategori: b ? b.kategori : "",
    contoh: !!(b && !b.dariSheet),
  };
}

function sampulTerakhir(t) {
  if (t.sampul) return `<img src="${esc(t.sampul)}" alt="" style="width:100%;height:100%;object-fit:cover">`;
  return t.contoh ? sampulSVG(t.id, t.judul) : sampulPolos({ id: t.id, judul: t.judul });
}

/* Saran: buku yang bisa dibaca di RUBAKI dan belum tamat, kategori yang sama didahulukan */
function saranBuku(kecuali, kategori, n) {
  if (bukuSheet === undefined) return [];  /* tunggu data spreadsheet supaya saran tidak berganti tiba-tiba */
  const daftar = bukuSheet || BUKU.filter((b) => !b.dariSheet);
  const belumTamat = (b) => !(state.progres[b.id] >= b.halaman.length);
  /* yang bisa dibaca di RUBAKI paling didahulukan; buku dari sumber asli jadi cadangan */
  const skor = (b) => (b.halaman.length ? 4 : 0) + (b.kategori === kategori ? 2 : 0) + (belumTamat(b) ? 1 : 0) + (b.sampul ? 0.5 : 0);
  return daftar.filter((b) => b.id !== kecuali)
    .map((b, i) => [skor(b), i, b]).sort((x, y) => y[0] - x[0] || x[1] - y[1]).map((x) => x[2]).slice(0, n);
}

function kartuSaran(b) {
  const sampul = b.dariSheet ? sampulBeranda(b) : sampulSVG(b.id, b.judul);
  const t = b.dariSheet ? tujuanBaca(b) : { href: linkBaca(b.id), luar: false };
  return `<a class="saran" href="${esc(t.href)}"${atributLuar(t)}><span class="saran__sampul" aria-hidden="true">${sampul}</span><span class="saran__judul">${esc(b.judul)}</span></a>`;
}

function renderLanjutBaca() {
  const pre = $("#resumePre"), judul = $("#resumeTitle"), teks = $("#resumeText"), aksi = $("#resumeAksi"),
        saran = $("#resumeSaran"), bar = $("#resumeBar"), sampul = $("#resumeCover");
  if (!pre) return;
  const panah = `<svg aria-hidden="true"><use href="#i-arrow"/></svg>`;
  const t = infoBukuTerakhir();
  const tampilSaran = (daftar, label) => {
    saran.hidden = !daftar.length;
    saran.innerHTML = daftar.length ? `<p class="resume-saran__label">${label}</p><div class="resume-saran__isi">${daftar.map(kartuSaran).join("")}</div>` : "";
  };

  if (!t) {
    const usul = saranBuku(null, "", 3);
    pre.textContent = "Mulai petualangan baca";
    judul.textContent = "Belum ada buku yang dibuka";
    teks.textContent = "Pilih satu buku, nanti halaman terakhirmu diingat di sini.";
    bar.hidden = true;
    aksi.innerHTML = `<a class="btn btn--primary" href="koleksi.html">Pilih Buku${panah}</a>`;
    tampilSaran(usul.slice(0, 2), "Atau coba ini:");
    sampul.innerHTML = usul[0] ? (usul[0].dariSheet ? sampulBeranda(usul[0]) : sampulSVG(usul[0].id, usul[0].judul)) : "";
    return;
  }

  const hal = Math.min(state.progres[t.id] ?? 0, t.total);
  const tamat = hal >= t.total;
  const persen = tamat ? 100 : Math.round(((hal + 1) / t.total) * 100);
  judul.textContent = t.judul;
  sampul.innerHTML = sampulTerakhir(t);
  bar.hidden = false;
  bar.classList.toggle("resume-bar--tamat", tamat);
  bar.firstElementChild.style.width = persen + "%";
  bar.setAttribute("role", "progressbar");
  bar.setAttribute("aria-valuemin", "0"); bar.setAttribute("aria-valuemax", "100"); bar.setAttribute("aria-valuenow", String(persen));
  bar.setAttribute("aria-label", `Progres membaca ${t.judul}`);

  if (tamat) {
    pre.textContent = "Terakhir kamu membaca";
    teks.textContent = `Hebat, kamu sudah tamat ${t.total} halaman! Mau lanjut ke buku lain?`;
    aksi.innerHTML = `<a class="btn btn--primary" href="${linkBaca(t.id)}"><svg aria-hidden="true"><use href="#i-ulang"/></svg>Baca Lagi</a>`;
    tampilSaran(saranBuku(t.id, t.kategori, 3), "Saran buku berikutnya:");
  } else {
    pre.textContent = "Lanjutkan ceritamu";
    teks.textContent = hal === 0 ? `Kamu baru mulai buku ini. Ada ${t.total} halaman menunggumu.` : `Kamu berhenti di halaman ${hal + 1} dari ${t.total}. Yuk lanjutkan!`;
    aksi.innerHTML = `<a class="btn btn--primary" href="${linkBaca(t.id)}">${hal === 0 ? "Mulai Membaca" : `Lanjut Halaman ${hal + 1}`}${panah}</a>`;
    tampilSaran([], "");
  }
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

  /* hemat tenaga: animasi pemandangan dan carousel berhenti saat hero di luar layar */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => {
      hero.classList.toggle("is-jeda", !e.isIntersecting);
      if (e.isIntersecting) jalan(); else clearInterval(timer);
    }).observe(hero);
  }

  return { mulai: jalan, henti: () => clearInterval(timer) };
})();

/* ---------- Awan ringan untuk HP dan tablet (css/beranda.css, bagian "Hero versi ringan") ----------
   Sebagian awan dari pemandangan disalin ke lapisan HTML sendiri, lalu ditempatkan dan digeser
   persis seperti di dalam gambar SVG (preserveAspectRatio xMidYMax slice). */
(() => {
  const hero = $("#hero");
  const scene = hero && hero.querySelector(".hero__scene");
  if (!scene || hero.querySelector(".hero__awan")) return;
  const layarRingan = matchMedia("(max-width: 1024px), (hover: none) and (pointer: coarse)");
  const PILIHAN = [0, 2, 4, 6, 8];     // 5 dari 10 awan
  const lapisan = document.createElement("div");
  lapisan.className = "hero__awan";
  lapisan.setAttribute("aria-hidden", "true");

  const awan = PILIHAN.map((i) => scene.querySelectorAll(".awan")[i]).filter(Boolean).map((g) => {
    const isi = g.firstElementChild;                       // <g transform="translate(0 y)">
    const k = isi.getBBox();
    const m = isi.transform.baseVal.consolidate();
    const y = (m ? m.matrix.f : 0) + k.y;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `${k.x} ${k.y} ${k.width} ${k.height}`);
    svg.innerHTML = isi.innerHTML;
    lapisan.appendChild(svg);
    const lama = parseFloat(g.style.getPropertyValue("--lama")) || 80;
    const mulai = parseFloat(g.style.getPropertyValue("--mulai")) || 0;
    return { svg, k, y, lama, mulai, gerak: null };
  });
  scene.after(lapisan);
  const kurangiGerak = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let terlihat = true;

  function tata() {
    const ringan = layarRingan.matches;
    hero.classList.toggle("hero--ringan", ringan);
    if (!ringan) return;
    const W = scene.clientWidth || hero.clientWidth, H = scene.clientHeight || hero.clientHeight;
    const s = Math.max(W / 1200, H / 460);                 // skala gambar seperti "slice"
    const offX = (W - 1200 * s) / 2, offY = H - 460 * s;   // tengah mendatar, rata bawah
    awan.forEach(({ svg, k, y }) => {
      svg.style.setProperty("--w", k.width * s + "px");
      svg.style.setProperty("--y", offY + y * s + "px");
    });
    /* Digeser dengan Web Animations berangka pasti (bukan var CSS), supaya dikerjakan GPU.
       Jalurnya sama dengan @keyframes awan-jalan: dari -260 sampai 1460 satuan gambar. */
    awan.forEach((a) => {
      const waktu = a.gerak ? a.gerak.currentTime : null;
      if (a.gerak) a.gerak.cancel();
      a.gerak = a.svg.animate([
        { transform: `translateX(${offX + (a.k.x - 260) * s}px)` },
        { transform: `translateX(${offX + (a.k.x + 1460) * s}px)` },
      ], { duration: a.lama * 1000, delay: a.mulai * 1000, iterations: Infinity, easing: "linear" });
      if (waktu !== null) a.gerak.currentTime = waktu;
      if (kurangiGerak || !terlihat) a.gerak.pause();
    });
  }
  /* berhenti saat hero di luar layar, seperti animasi pemandangan lainnya */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => {
      terlihat = e.isIntersecting;
      awan.forEach((a) => { if (!a.gerak) return; if (terlihat && !kurangiGerak) a.gerak.play(); else a.gerak.pause(); });
    }).observe(hero);
  }
  let antre = 0;
  window.addEventListener("resize", () => { cancelAnimationFrame(antre); antre = requestAnimationFrame(tata); });
  tata();
})();

RUBAKI.saatFavoritBerubah = saatFavoritBeranda;
renderBeranda();
carousel.mulai();
function muatBeranda() {
  muatBukuBeranda().then((daftar) => {
    bukuSheet = daftar;
    renderBeranda();
    renderSorotanFavorit();
  });
}
muatBeranda();
/* tombol Muat ulang di kotak "Koleksi belum bisa dimuat" */
document.addEventListener("click", (e) => {
  if (!e.target.closest("#muatUlangBeranda")) return;
  bukuSheet = undefined; renderBeranda(); muatBeranda();
});

/* ---------- Ganti mode: pemandangan hero ikut berganti hari ----------
   - Matahari dan bulan: lintasannya berputar setengah lingkaran tiap ganti mode, selalu searah jarum jam,
     jadi gelap ke terang melanjutkan putaran (bukan berbalik).
   - Awan melesat ke kanan cukup jauh sampai isi langit berganti, kincir dan sinar matahari berputar kencang.
     Semuanya selesai bersamaan dengan putaran matahari-bulan (1,6 detik), lalu kembali ke kecepatan normal. */
(() => {
  const adegan = $(".hero__scene");
  const lintasan = adegan && adegan.querySelector(".lintasan");
  if (!adegan || !lintasan) return;
  const LAMA = 1600;
  let putaran = document.documentElement.dataset.tema === "gelap" ? 180 : 0;
  /* posisi awal dipasang tanpa transisi */
  lintasan.style.transition = "none";
  lintasan.style.transform = `rotate(${putaran}deg)`;
  requestAnimationFrame(() => requestAnimationFrame(() => { lintasan.style.transition = ""; }));

  const kurangiGerak = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  let jam = null;
  function melesat() {
    if (!adegan.getAnimations) return;
    /* puncak kecepatan: awan jauh lebih cepat supaya langit benar-benar berganti isi */
    const PUNCAK = { "awan-jalan": 120, spin: 45 };
    const anim = adegan.getAnimations({ subtree: true }).filter((a) => PUNCAK[a.animationName]);
    const mulai = performance.now();
    cancelAnimationFrame(jam);
    const langkah = (t) => {
      const p = Math.min(1, (t - mulai) / LAMA);
      const turun = Math.pow(1 - p, 3);
      anim.forEach((a) => { a.playbackRate = 1 + (PUNCAK[a.animationName] - 1) * turun; });
      if (p < 1) jam = requestAnimationFrame(langkah);
    };
    jam = requestAnimationFrame(langkah);
  }

  let temaLama = document.documentElement.dataset.tema;
  new MutationObserver(() => {
    const tema = document.documentElement.dataset.tema;
    if (tema === temaLama || !document.body.contains(adegan)) { temaLama = tema; return; }
    temaLama = tema;
    if (kurangiGerak()) {
      putaran = tema === "gelap" ? 180 : 0;
      lintasan.style.transform = `rotate(${putaran}deg)`;
      return;
    }
    putaran += 180;
    lintasan.style.transform = `rotate(${putaran}deg)`;
    melesat();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
})();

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
      { judul: "Belum ada kabar baru nih!", teks: "Ruba lagi sibuk nyari kabar seru buat kalian. Nanti kalau ada pengumuman, langsung muncul di sini." },
      { judul: "Pengumumannya lagi main petak umpet.", teks: "Sebentar lagi muncul, tunggu ya!" }
    ];
    var dipilih = pilihan[Math.floor(Math.random() * pilihan.length)];
    kosong.appendChild(el("p", "empty__title", dipilih.judul));
    kosong.appendChild(el("p", "empty__text", dipilih.teks));
    wadah.appendChild(kosong);
    return;
  }

  /* Bentuk seperti papan event sebelumnya: kartu mini dengan kotak tanggal, di dalam papan yang bisa digeser atas-bawah.
     Kartu tetap bisa diketuk untuk membuka isi lengkapnya. */
  var BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  var JENIS = { event: "Hari ini", baru: "Baru", segera: "Segera hadir" };
  /* Label "Hari ini" hanya dipakai pada tanggal event itu sendiri; setelah lewat, labelnya jadi "Event". */
  var kini = new Date();
  var hariIni = kini.getFullYear() + "-" + String(kini.getMonth() + 1).padStart(2, "0") + "-" + String(kini.getDate()).padStart(2, "0");
  function labelJenis(p) {
    if (p.jenis === "event" && p.tanggal && p.tanggal !== hariIni) return "Event";
    return JENIS[p.jenis];
  }
  var daftarP = el("ol", "event-mini-list");
  daftarP.setAttribute("aria-label", "Pengumuman terbaru");
  data.forEach(function (p, i) {
    var idIsi = "pengumuman-isi-" + i;
    var li = el("li", "pengumuman-mini");
    var kartu = el("button", "event-mini" + (p.jenis === "event" ? " event-mini--dekat" : ""));
    kartu.type = "button";
    kartu.setAttribute("aria-expanded", "false");
    kartu.setAttribute("aria-controls", idIsi);

    var tgl = el("span", "event-mini__tgl");
    tgl.setAttribute("aria-hidden", "true");
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(p.tanggal || ""));
    if (m) { tgl.appendChild(el("b", "", String(+m[3]))); tgl.appendChild(el("span", "", BLN[+m[2] - 1] || "")); }
    else { tgl.appendChild(el("b", "", "!")); }

    var teks = el("span", "event-mini__teks");
    if (p.jenis && JENIS[p.jenis]) teks.appendChild(el("span", "event-mini__label pengumuman-label--" + p.jenis, labelJenis(p)));
    teks.appendChild(el("span", "event-mini__nama", p.judul));
    if (p.ringkas) teks.appendChild(el("span", "event-mini__ringkas", p.ringkas));
    var fmt = formatTanggal(p.tanggal);
    if (fmt) teks.appendChild(el("span", "sr", ", " + fmt));

    kartu.appendChild(tgl);
    kartu.appendChild(teks);
    kartu.insertAdjacentHTML("beforeend", '<svg class="event-mini__panah" aria-hidden="true"><use href="#i-arrow"/></svg>');

    var isi = el("div", "pengumuman-isi");
    isi.id = idIsi;
    var dalam = el("div", "pengumuman-isi__dalam");
    String(p.isi || p.ringkas || "").split(/\n{2,}/).forEach(function (para) {
      if (para.trim()) dalam.appendChild(el("p", "", para.trim()));
    });
    if (p.tautan) { var ke = el("a", "btn btn--primary pengumuman-isi__aksi", p.tombol || "Buka"); ke.href = p.tautan; dalam.appendChild(ke); }
    isi.appendChild(dalam);

    kartu.addEventListener("click", function () {
      var buka = kartu.getAttribute("aria-expanded") !== "true";
      kartu.setAttribute("aria-expanded", String(buka));
      li.classList.toggle("buka", buka);
      setTimeout(cekUjungP, 420);
    });

    li.appendChild(kartu);
    li.appendChild(isi);
    daftarP.appendChild(li);
  });
  var gulirP = el("div", "event-scroll");
  gulirP.tabIndex = 0;
  gulirP.setAttribute("role", "region");
  gulirP.setAttribute("aria-label", "Daftar pengumuman, geser untuk melihat semuanya");
  gulirP.appendChild(daftarP);
  wadah.appendChild(gulirP);
  function cekUjungP() {
    gulirP.classList.toggle("ada-atas", gulirP.scrollTop > 4);
    gulirP.classList.toggle("ada-bawah", gulirP.scrollTop + gulirP.clientHeight < gulirP.scrollHeight - 4);
  }
  gulirP.addEventListener("scroll", cekUjungP, { passive: true });
  window.addEventListener("resize", cekUjungP);
  cekUjungP();

  /* Daftar event tidak lagi ditampilkan di Pengumuman Beranda; cukup event hari ini dari data/pengumuman.js */
  if (true) return;
  var BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  var hariIni = new Date(); hariIni.setHours(0, 0, 0, 0);
  function berikutnya(ev) {
    var d = new Date(hariIni.getFullYear(), ev.bulan - 1, ev.hari);
    if (d < hariIni) d.setFullYear(d.getFullYear() + 1);
    return d;
  }
  var urut = daftarEvent.filter(function (ev) { return !ev.tahun || new Date(ev.tahun, ev.bulan - 1, ev.hari) >= hariIni; }).sort(function (a, b) { return berikutnya(a) - berikutnya(b); });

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

/* ---------- Banner 3 buku favorit (tepat di bawah hero) ----------
   Ketiga slide ditumpuk di tempat yang sama. Saat berganti, slide lama memudar sambil sampulnya mengecil
   dan sedikit buram, slide baru muncul dari keadaan yang sama, jadi terlihat seperti satu buku berubah
   menjadi buku berikutnya (css/beranda.css). */
let sorfTimer = null;
/* buku yang disimpan pengunjung berlabel Favoritmu, sisanya Pilihan Ruba, supaya buku yang tidak
   difavoritkan tidak ikut disebut favorit */
function labelSorotan(id) {
  return state.favorit.has(id)
    ? `<svg aria-hidden="true"><use href="#i-heart"/></svg>Buku Favoritmu`
    : `<svg aria-hidden="true"><use href="#i-star"/></svg>Pilihan Ruba`;
}
function perbaruiLabelSorotan() {
  document.querySelectorAll("[data-sorf-label]").forEach((el) => { el.innerHTML = labelSorotan(el.dataset.sorfLabel); });
}
function renderSorotanFavorit() {
  const wadah = $("#sorFavorit");
  if (!wadah) return;
  const fav = pilihSorotan();
  clearInterval(sorfTimer);
  if (!fav.length) { wadah.hidden = true; return; }
  const ikon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  const slide = (b, i) => {
    const kat = KATEGORI[b.kategori] || { label: b.kategori || "Lainnya", cls: "chip--blue" };
    const n = b.halaman.length;
    const hal = state.progres[b.id];
    const status = !n || hal === undefined ? "" : hal >= n ? "Sudah tamat ✓" : `Sedang dibaca · halaman ${hal + 1} dari ${n}`;
    const t = b.dariSheet ? tujuanBaca(b) : { href: linkBaca(b.id), luar: false };
    const teksBaca = !n ? "Baca di Sumber Asli" : hal !== undefined && hal > 0 && hal < n ? `Lanjut Halaman ${hal + 1}` : hal >= n ? "Baca Lagi" : "Baca Sekarang";
    const jenjang = JENJANG_BERANDA[b.jenjang];
    const meta = [
      b.penulis,
      b.jenjang ? `Jenjang ${b.jenjang}${jenjang ? " · " + jenjang.ket : ""}` : `Usia ${b.umur}+ tahun`,
      n ? `${n} halaman` : "",
      n ? "Bisa dibaca di RUBAKI" : b.sumber ? `Sumber: ${b.sumber}` : "",
    ].filter(Boolean).map((m) => `<span>${esc(m)}</span>`).join("");
    const sampul = b.dariSheet
      ? `<a class="sorf__sampul" href="${esc(t.href)}"${atributLuar(t)} aria-label="Baca ${esc(b.judul)}">${sampulBeranda(b)}</a>`
      : `<button type="button" class="sorf__sampul" data-detail="${esc(b.id)}" aria-label="Lihat detail ${esc(b.judul)}">${sampulSVG(b.id, b.judul)}</button>`;
    const kedua = b.dariSheet
      ? `<a class="btn btn--soft" href="koleksi.html">Lihat Koleksi</a>`
      : `<button type="button" class="btn btn--soft" data-detail="${esc(b.id)}">Lihat detail</button>`;
    return `
      <div class="sorf__slide" role="group" aria-roledescription="slide" aria-label="${i + 1} dari ${fav.length}: ${esc(b.judul)}"${i ? " hidden" : ""}>
        ${sampul}
        <div class="sorf__info">
          <span class="sorf__label" data-sorf-label="${esc(b.id)}">${labelSorotan(b.id)}</span>
          <div class="sorf__tag"><span class="chip ${kat.cls}">${esc(kat.label)}</span>${status ? `<span class="chip sorf__status">${status}</span>` : ""}</div>
          <h2 class="sorf__judul">${esc(b.judul)}</h2>
          ${meta ? `<p class="sorf__meta">${meta}</p>` : ""}
          ${b.sinopsis ? `<p class="sorf__desk">${esc(b.sinopsis)}</p>` : ""}
          <div class="sorf__aksi">
            <a class="btn btn--primary" href="${esc(t.href)}"${atributLuar(t)}>${teksBaca}${ikon("i-arrow")}</a>
            ${kedua}
          </div>
        </div>
      </div>`;
  };
  const latarGambar = (b) => {
    if (b.sampul) return `url("${b.sampul.replace(/"/g, "%22")}")`;
    let svg = b.dariSheet ? sampulPolos(b) : sampulSVG(b.id, b.judul);
    if (!svg.includes("xmlns")) svg = svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  };
  /* tepi atas dan bawah banner: ombak krem tipis yang diam */
  const ombakAtas = `
    <div class="ombak ombak--atas" aria-hidden="true">
      <svg class="ombak__belakang" viewBox="0 0 2400 60" preserveAspectRatio="none"><path d="M0 26 Q400 4 800 26 T1600 26 T2400 26 V60 H0 Z"/></svg>
      <svg class="ombak__depan" viewBox="0 0 2400 60" preserveAspectRatio="none"><path d="M0 30 Q300 6 600 30 T1200 30 T1800 30 T2400 30 V60 H0 Z"/></svg>
    </div>`;
  const ombakBawah = `
    <div class="ombak ombak--bawah" aria-hidden="true">
      <svg class="ombak__belakang" viewBox="0 0 2400 60" preserveAspectRatio="none"><path d="M0 26 Q400 4 800 26 T1600 26 T2400 26 V60 H0 Z"/></svg>
      <svg class="ombak__depan" viewBox="0 0 2400 60" preserveAspectRatio="none"><path d="M0 30 Q300 6 600 30 T1200 30 T1800 30 T2400 30 V60 H0 Z"/></svg>
    </div>`;
  wadah.innerHTML = `
    ${ombakAtas}
    <div class="sorf__latar" aria-hidden="true"></div>
    <div class="sorf__latar" aria-hidden="true"></div>
    <div class="sorf__tumpuk">${fav.map(slide).join("")}</div>
    <div class="sorf__kontrol">
      <button type="button" class="sorf__panah" data-sorf="-1" aria-label="Buku sebelumnya">${ikon("i-back")}</button>
      <div class="sorf__dots">${fav.map((b, i) => `<button type="button" class="sorf__dot" data-sorf-ke="${i}" aria-label="Tampilkan ${esc(b.judul)}"></button>`).join("")}</div>
      <button type="button" class="sorf__panah" data-sorf="1" aria-label="Buku berikutnya">${ikon("i-arrow")}</button>
    </div>
    ${ombakBawah}`;
  wadah.hidden = false;

  const slides = [...wadah.querySelectorAll(".sorf__slide")];
  const dots = [...wadah.querySelectorAll(".sorf__dot")];
  const latar = [...wadah.querySelectorAll(".sorf__latar")];
  let idx = -1, lapis = 0;
  const ke = (i) => {
    const baru = (i + slides.length) % slides.length;
    if (baru === idx) return;
    idx = baru;
    slides.forEach((s, n) => { s.hidden = n !== idx; s.classList.toggle("is-active", n === idx); });
    dots.forEach((d, n) => { d.classList.toggle("is-active", n === idx); d.setAttribute("aria-current", n === idx ? "true" : "false"); });
    /* dua lapis latar bergantian supaya warna latarnya ikut bersilang pudar */
    lapis = 1 - lapis;
    latar[lapis].style.backgroundImage = latarGambar(fav[idx]);
    latar[lapis].classList.add("is-on");
    latar[1 - lapis].classList.remove("is-on");
  };
  const jalan = () => {
    clearInterval(sorfTimer);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || slides.length < 2) return;
    sorfTimer = setInterval(() => {
      if (!document.body.contains(wadah)) { clearInterval(sorfTimer); return; }
      ke(idx + 1);
    }, 7000);
  };
  if (!wadah.dataset.dipasang) {
    wadah.dataset.dipasang = "1";
    wadah.addEventListener("click", (e) => {
      const t = e.target.closest("[data-sorf], [data-sorf-ke]");
      if (!t || !wadah.sorf) return;
      wadah.sorf.ke(t.dataset.sorf ? wadah.sorf.idx() + Number(t.dataset.sorf) : Number(t.dataset.sorfKe));
      wadah.sorf.jalan();
    });
    wadah.addEventListener("mouseenter", () => clearInterval(sorfTimer));
    wadah.addEventListener("mouseleave", () => wadah.sorf && wadah.sorf.jalan());
    wadah.addEventListener("focusin", () => clearInterval(sorfTimer));
    wadah.addEventListener("focusout", () => wadah.sorf && wadah.sorf.jalan());
    let x0 = null;
    wadah.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    wadah.addEventListener("touchend", (e) => {
      if (x0 === null || !wadah.sorf) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) { wadah.sorf.ke(wadah.sorf.idx() + (dx < 0 ? 1 : -1)); wadah.sorf.jalan(); }
      x0 = null;
    }, { passive: true });
  }
  wadah.sorf = { ke, jalan, idx: () => idx };
  ke(0);
  jalan();
}

/* ---------- Tombol "Kenalan dengan RUBAKI": klik beranimasi sebelum pindah ke halaman pembuka ----------
   Tombol memantul, bintang dan buku kecil memancar keluar, lalu halaman pembuka dibuka. */
(function () {
  var kenal = document.querySelector(".slide__kenal");
  if (!kenal) return;
  kenal.addEventListener("click", function (e) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    e.stopPropagation();
    if (kenal.classList.contains("is-pergi")) return;
    kenal.classList.add("is-pergi");
    ["★", "📖", "★", "✨", "★", "📖"].forEach(function (isi, i) {
      var p = document.createElement("span");
      p.className = "slide__percik";
      p.textContent = isi;
      p.setAttribute("aria-hidden", "true");
      var sudut = (i / 6) * Math.PI * 2 - Math.PI / 2;
      p.style.setProperty("--x", Math.round(Math.cos(sudut) * 70) + "px");
      p.style.setProperty("--y", Math.round(Math.sin(sudut) * 44) + "px");
      kenal.appendChild(p);
    });
    var tujuan = kenal.href;
    /* pindah lewat tautan biasa supaya js/navigasi.js mengambil alih dan musik tidak terputus */
    setTimeout(function () { var a = document.createElement("a"); a.href = tujuan; document.body.appendChild(a); a.click(); a.remove(); }, 560);
  }, true);
})();
})();
