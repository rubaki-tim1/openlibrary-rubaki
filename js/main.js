/* =========================================================
   RUBAKI · js/main.js (dipakai semua halaman, punya CSS Global)
   Isi: penyimpanan lokal, toast, kartu buku, favorit,
   dialog detail buku, pencarian, tombol ke atas.
   Script halaman (beranda.js, koleksi.js, dst.) dimuat sesudah file ini,
   jadi semua fungsi di sini bisa langsung dipakai di sana.
   ========================================================= */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------- Penyimpanan lokal (aman kalau browser menolak) ---------- */
const simpan = {
  ambil(key, cadangan) {
    try {
      const v = localStorage.getItem("rubaki-" + key);
      return v === null ? cadangan : JSON.parse(v);
    } catch { return cadangan; }
  },
  taruh(key, nilai) {
    try { localStorage.setItem("rubaki-" + key, JSON.stringify(nilai)); } catch { /* mode privat, abaikan */ }
  }
};

const state = {
  favorit: new Set(simpan.ambil("favorit", [])),
  progres: simpan.ambil("progres", {}),        // { idBuku: indeksHalaman }
  terakhir: simpan.ambil("terakhir", null)     // id buku terakhir dibaca
};
const cariBuku = (id) => BUKU.find((b) => b.id === id);
const hariIni = () => tanggalLokal(new Date());
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const linkBaca = (id) => "detail.html?id=" + encodeURIComponent(id);

/* ---------- Data dari spreadsheet tim (dipakai Koleksi dan halaman baca) ---------- */
const SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vSih-gN1_tyxEibNbF837uvWVHGIBsfRPh4Xv-FMPWe9ZrEYRTTuRoU2-CWdvCNuUT43cQvWWHT4EYm/pub?output=csv";
/* Sheet "Halaman": satu baris per halaman buku (id_buku, nomor, teks, gambar). */
const HALAMAN_CSV_URL = SHEET_CSV_URL.replace("output=csv", "gid=1846203517&single=true&output=csv");

/* ---------- Parser CSV murni JavaScript vanilla (RFC 4180) ---------- */
function parseCSV(text) {
  const bersih = String(text || "").replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let cur = "";
  let inQuotes = false;

  for (let i = 0; i < bersih.length; i++) {
    const ch = bersih[i];
    if (inQuotes) {
      if (ch === '"' && bersih[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cur);
        cur = "";
      } else if (ch === "\r" || ch === "\n") {
        if (ch === "\r" && bersih[i + 1] === "\n") i++;
        row.push(cur);
        rows.push(row);
        row = [];
        cur = "";
      } else {
        cur += ch;
      }
    }
  }
  if (cur.length > 0 || row.length > 0) {
    row.push(cur);
    rows.push(row);
  }
  return rows;
}

/* ---------- Penyaring link dari spreadsheet ----------
   Kolom berisi alamat (tautan, sampul, gambar) hanya dipakai kalau alamatnya http/https
   atau path di situs ini. Isian lain, misalnya "javascript:...", dikosongkan supaya
   tidak pernah jadi link yang menjalankan skrip saat diklik. */
const KOLOM_LINK = ["tautan", "sampul", "gambar"];
function urlAman(alamat) {
  const s = String(alamat || "").trim();
  if (!s) return "";
  try {
    const protokol = new URL(s, location.href).protocol;
    return protokol === "https:" || protokol === "http:" ? s : "";
  } catch { return ""; }
}
function saringLink(baris) {
  KOLOM_LINK.forEach((k) => { if (k in baris) baris[k] = urlAman(baris[k]); });
  return baris;
}

/* Ubah teks CSV jadi daftar objek berdasarkan baris judul kolom (kolom link ikut disaring). */
function csvKeObjek(teks) {
  const rows = parseCSV(teks);
  if (!rows.length) return [];
  const keys = rows[0].map((k) => k.trim());
  return rows.slice(1)
    .filter((r) => r.some((c) => c.trim() !== ""))
    .map((r) => saringLink(Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()]))));
}

/* Ambil isi halaman semua buku dari sheet "Halaman".
   Hasilnya { idBuku: [{ teks, gambar }, ...] } urut sesuai kolom nomor.
   Kalau gagal dimuat, hasilnya kosong dan buku tetap memakai tautan sumber asli. */
async function muatHalamanSheet() {
  try {
    const res = await fetch(HALAMAN_CSV_URL);
    if (!res.ok) return {};
    const peta = {};
    csvKeObjek(await res.text()).forEach((r) => {
      if (!r.id_buku || (!r.teks && !r.gambar)) return;
      (peta[r.id_buku] = peta[r.id_buku] || []).push({ nomor: parseFloat(r.nomor) || 0, teks: r.teks || "", gambar: r.gambar || "" });
    });
    Object.values(peta).forEach((d) => d.sort((a, b) => a.nomor - b.nomor));
    return peta;
  } catch {
    return {};
  }
}

/* Data dari Google Sheet: dicoba sampai 3 kali, dan salinan terakhir yang berhasil disimpan di browser.
   Kalau Sheet gagal dimuat (internet putus sebentar, jaringan kampus memblokir), koleksi tetap tampil dari salinan itu. */
if (!window.__fetchSheet) {
  window.__fetchSheet = true;
  const fetchAsli = window.fetch.bind(window);
  const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
  window.fetch = async function (url, opsi) {
    const u = typeof url === "string" ? url : (url && url.url) || "";
    if (!/docs\.google\.com\/spreadsheets/.test(u)) return fetchAsli(url, opsi);
    const kunci = "rubaki-sheet:" + u;
    for (let coba = 0; coba < 3; coba++) {
      try {
        const res = await fetchAsli(url, opsi);
        if (res.ok) {
          const teks = await res.clone().text();
          try { localStorage.setItem(kunci, teks); } catch (e) { /* penyimpanan penuh, abaikan */ }
          return res;
        }
      } catch (e) { /* coba lagi */ }
      await tunggu(600 * (coba + 1));
    }
    let cadangan = null;
    try { cadangan = localStorage.getItem(kunci); } catch (e) { /* mode privat */ }
    if (cadangan) return new Response(cadangan, { status: 200, headers: { "Content-Type": "text/csv" } });
    throw new Error("Sheet tidak bisa dimuat");
  };
}

/* Seluruh koleksi dari spreadsheet, dimuat sekali lalu disimpan selama tab terbuka.
   Dipakai pencarian di navbar, jadi halaman yang tidak memuat Sheet sendiri (Event, Panduan,
   Tentang, Kontributor) tetap bisa mencari buku asli. */
let janjiKoleksi = null;
let koleksiSheet = null;
function muatKoleksiSheet() {
  if (!janjiKoleksi) {
    janjiKoleksi = Promise.all([fetch(SHEET_CSV_URL), muatHalamanSheet()])
      .then(async ([res, halaman]) => {
        if (!res.ok) throw new Error("HTTP " + res.status);
        koleksiSheet = csvKeObjek(await res.text()).filter((r) => r.id && r.judul).map((r) => ({
          ...r,
          jenjang: (r.jenjang || "").toUpperCase(),
          sinopsis: r.abstrak || "",
          halaman: halaman[r.id] || [],
          dariSheet: true
        }));
        return koleksiSheet;
      })
      .catch((err) => { janjiKoleksi = null; throw err; });
  }
  return janjiKoleksi;
}

/* Label kategori untuk slug dari Sheet yang belum terdaftar di KATEGORI, misalnya "cerita-rakyat" jadi "Cerita Rakyat" */
function infoKategori(slug) {
  if (KATEGORI[slug]) return KATEGORI[slug];
  const label = String(slug || "Lainnya").split("-").filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
  return { label, cls: "chip--blue" };
}

/* Sampul dari link di Sheet, atau gambar cadangan kalau kolom sampul kosong */
function sampulBuku(b) {
  return b.sampul
    ? `<img src="${esc(b.sampul)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover">`
    : sampulSVG(b.id, b.judul);
}

/* Halaman bisa mendaftarkan fungsi gambar ulang di sini.
   Dipanggil setiap kali favorit berubah, misalnya supaya ikon hati di grid ikut berganti. */
const RUBAKI = { saatFavoritBerubah: null };

/* ---------- Toast ---------- */
let toastTimer;
function toast(pesan) {
  const el = $("#toast");
  el.textContent = pesan;
  el.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-on"), 2600);
}

/* =========================================================
   Kartu buku (dipakai Beranda dan Koleksi)
   ========================================================= */
function kartuBuku(b) {
  const kat = infoKategori(b.kategori);
  const fav = state.favorit.has(b.id);
  const hal = state.progres[b.id];
  /* bar progres membaca: halaman terakhir yang dibuka dibagi jumlah halaman.
     Buku yang belum pernah dibuka tidak menampilkan bar. */
  let progres = "";
  if (hal !== undefined) {
    const total = b.halaman.length;
    const selesai = hal >= total;
    const persen = selesai ? 100 : Math.round(((hal + 1) / total) * 100);
    const teks = selesai ? "Selesai dibaca" : `Halaman ${hal + 1} dari ${total}`;
    progres = `
      <div class="progres-baca${selesai ? " progres-baca--selesai" : ""}">
        <div class="progres-baca__teks"><span>${teks}</span><b>${persen}%</b></div>
        <div class="progres-baca__jalur" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${persen}" aria-label="Progres membaca ${esc(b.judul)}">
          <span style="width:${persen}%"></span>
        </div>
      </div>`;
  }
  return `
    <article class="book">
      <div class="book__media">
        <button type="button" class="book__cover" data-detail="${esc(b.id)}" aria-label="Lihat detail ${esc(b.judul)}">${sampulSVG(b.id, b.judul)}</button>
        <button type="button" class="fav-btn" data-fav="${esc(b.id)}" aria-pressed="${fav}" aria-label="${fav ? "Hapus" : "Simpan"} ${esc(b.judul)} ${fav ? "dari" : "ke"} favorit">
          <svg aria-hidden="true"><use href="#i-heart"/></svg>
        </button>
      </div>
      <h3 class="book__title">${esc(b.judul)}</h3>
      ${progres}
      <div class="book__foot">
        <span class="chip ${kat.cls}" title="${esc(kat.label)}">${esc(kat.label)}</span>
      </div>
    </article>`;
}

function toggleFavorit(id) {
  const b = cariBuku(id);
  /* baca ulang dulu dari penyimpanan, supaya perubahan dari tab lain atau halaman baca tidak tertimpa */
  state.favorit = new Set(simpan.ambil("favorit", [...state.favorit]));
  if (state.favorit.has(id)) { state.favorit.delete(id); toast(`${b.judul} dihapus dari favorit`); }
  else { state.favorit.add(id); toast(`${b.judul} disimpan ke favorit`); }
  simpan.taruh("favorit", [...state.favorit]);
  if (RUBAKI.saatFavoritBerubah) RUBAKI.saatFavoritBerubah(id);
  sinkronTombolFavModal(id);
}

/* Favorit diubah di tab lain, atau halaman dibuka lagi lewat tombol kembali (browser memakai salinan lama
   dari cache): daftar dibaca ulang supaya buku yang sudah dihapus tidak muncul lagi di daftar favorit. */
function segarkanFavorit() {
  const baru = simpan.ambil("favorit", []);
  if (baru.length === state.favorit.size && baru.every((id) => state.favorit.has(id))) return;
  state.favorit = new Set(baru);
  if (RUBAKI.saatFavoritBerubah) RUBAKI.saatFavoritBerubah();
}
window.addEventListener("storage", (e) => { if (e.key === "rubaki-favorit") segarkanFavorit(); });
window.addEventListener("pageshow", (e) => { if (e.persisted) segarkanFavorit(); });

/* ---------- Detail buku (dialog) ---------- */
const modalBuku = $("#bookModal");
let bukuDibuka = null;

/* Tombol kedua "Baca di Sumber Asli" di jendela detail buku.
   Hanya muncul kalau isi buku sudah ada di RUBAKI (sheet Halaman) DAN ada link sumbernya.
   Buku yang belum diisi halamannya cukup satu tombol: tombol utama sudah mengarah ke sumber asli. */
function aturTombolSumber(b) {
  const baca = document.getElementById("bmRead");
  if (!baca) return;
  let sumber = document.getElementById("bmSumber");
  if (!sumber) {
    sumber = document.createElement("a");
    sumber.id = "bmSumber";
    sumber.className = "btn btn--ghost";
    sumber.target = "_blank";
    sumber.rel = "noopener noreferrer";
    sumber.innerHTML = 'Baca di Sumber Asli <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:16px;height:16px"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
    baca.after(sumber);
  }
  const ada = !!(b && b.halaman && b.halaman.length && b.tautan);
  sumber.hidden = !ada;
  sumber.style.display = ada ? "" : "none"; // .btn memakai display:inline-flex, jadi hidden saja tidak cukup
  if (ada) {
    sumber.href = b.tautan;
    sumber.setAttribute("aria-label", `Baca ${b.judul} di situs sumber aslinya (tab baru)`);
  } else {
    sumber.removeAttribute("href");
  }
}

function bukaDetail(id) {
  const b = cariBuku(id);
  if (!b) return;
  bukuDibuka = id;
  const kat = infoKategori(b.kategori);
  const jumlahHal = (b.halaman || []).length;
  $("#bmCover").innerHTML = sampulBuku(b);
  $("#bmCat").className = "chip " + kat.cls;
  $("#bmCat").textContent = kat.label;
  $("#bmTitle").textContent = b.judul;
  $("#bmMeta").textContent = [b.jenjang ? `Jenjang ${b.jenjang}` : "", b.penulis || "", jumlahHal ? `${jumlahHal} halaman` : ""].filter(Boolean).join(" · ");
  $("#bmSyn").textContent = b.sinopsis || b.abstrak || "";
  const baca = $("#bmRead");
  if (!jumlahHal && b.tautan) {
    /* buku yang belum diketik di sheet Halaman dibaca di situs sumber aslinya */
    baca.href = b.tautan;
    baca.target = "_blank";
    baca.rel = "noopener noreferrer";
    baca.textContent = "Baca di Sumber Asli";
  } else {
    const hal = state.progres[id];
    baca.removeAttribute("target");
    baca.removeAttribute("rel");
    baca.href = linkBaca(id);
    baca.textContent = hal !== undefined && hal > 0 && hal < jumlahHal ? `Lanjut Halaman ${hal + 1}` : "Baca Sekarang";
  }
  aturTombolSumber(b);
  sinkronTombolFavModal(id);
  modalBuku.showModal();
}

function sinkronTombolFavModal(id) {
  if (bukuDibuka !== id) return;
  const fav = state.favorit.has(id);
  const btn = $("#bmFav");
  btn.setAttribute("aria-pressed", fav);
  btn.querySelector("span").textContent = fav ? "Tersimpan di favorit" : "Simpan ke favorit";
}

$("#bmFav").addEventListener("click", () => bukuDibuka && toggleFavorit(bukuDibuka));

/* Nama bulan singkat, dipakai Beranda dan Event */
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/* =========================================================
   Pencarian cepat (tombol kaca pembesar atau tombol /)
   ========================================================= */
const modalCari = $("#searchModal");
const inputCari = $("#globalSearch");

function tandai(teks, q) {
  const t = esc(teks);
  if (!q) return t;
  const i = teks.toLowerCase().indexOf(q);
  if (i < 0) return t;
  return esc(teks.slice(0, i)) + "<mark>" + esc(teks.slice(i, i + q.length)) + "</mark>" + esc(teks.slice(i + q.length));
}

function renderCari() {
  const q = inputCari.value.trim().toLowerCase();
  const box = $("#searchResults");
  if (!q) {
    box.innerHTML = `<p class="sr-empty">Ketik judul buku, penulis, atau kategori seperti <strong>dongeng</strong>.</p>`;
    return;
  }
  if (!koleksiSheet) {
    box.innerHTML = janjiKoleksi
      ? `<p class="sr-empty">Sedang memuat koleksi…</p>`
      : `<p class="sr-empty">Koleksi belum bisa dimuat. Periksa koneksi internet, lalu coba lagi.</p>`;
    return;
  }
  const buku = koleksiSheet.filter((b) =>
    [b.judul, b.penulis, b.sinopsis, infoKategori(b.kategori).label].join(" ").toLowerCase().includes(q));

  if (!buku.length) {
    box.innerHTML = `<p class="sr-empty">Tidak ada hasil untuk "<strong>${esc(q)}</strong>". Coba kata yang lebih pendek.</p>`;
    return;
  }
  box.innerHTML = `<h3>Buku</h3>` + buku.map((b) => `
      <button type="button" class="sr-item" data-sr-buku="${esc(b.id)}">
        <span class="sr-item__thumb" aria-hidden="true">${sampulBuku(b)}</span>
        <span><span class="sr-item__title">${tandai(b.judul, q)}</span><br><span class="sr-item__sub">${esc(infoKategori(b.kategori).label)}${b.jenjang ? " · Jenjang " + esc(b.jenjang) : ""}</span></span>
      </button>`).join("");
}

function bukaCari() {
  inputCari.value = "";
  renderCari();
  if (!koleksiSheet) muatKoleksiSheet().then(renderCari, renderCari);
  modalCari.showModal();
  inputCari.focus();
}

$("#openSearch").addEventListener("click", bukaCari);
inputCari.addEventListener("input", renderCari);
inputCari.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { const first = $(".sr-item", modalCari); if (first) first.click(); }
  if (e.key === "Escape") { e.preventDefault(); modalCari.close(); }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && !document.querySelector("dialog[open]") && !["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) {
    e.preventDefault();
    bukaCari();
  }
});

/* =========================================================
   Klik umum (delegasi), berlaku di semua halaman
   ========================================================= */
document.addEventListener("click", (e) => {
  const t = e.target.closest("button, a");
  if (!t) return;

  if (t.dataset.fav) toggleFavorit(t.dataset.fav);
  else if (t.dataset.detail) bukaDetail(t.dataset.detail);
  else if (t.hasAttribute("data-close")) t.closest("dialog").close();
  else if (t.dataset.srBuku) {
    const id = t.dataset.srBuku;
    const dariSheet = (koleksiSheet || []).find((b) => b.id === id);
    if (dariSheet && !cariBuku(id)) BUKU.push(dariSheet);
    modalCari.close();
    bukaDetail(id);
  }
});

/* Klik di luar kotak dialog menutup dialog */
$$("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));

/* Lewati ke konten */
$(".skip").addEventListener("click", (e) => { e.preventDefault(); $("#main").focus(); });

/* Tombol kembali ke atas */
const keAtas = $("#toTop");
window.addEventListener("scroll", () => keAtas.classList.toggle("is-visible", window.scrollY > 500), { passive: true });
keAtas.addEventListener("click", () => window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));

/* =========================================================
   Mode terang dan gelap
   Pilihan disimpan di browser. Kalau belum pernah memilih,
   ikut setelan perangkat (tema awalnya dipasang di <head>).
   ========================================================= */
const tombolTema = $("#toggleTema");

function pasangTema(tema) {
  document.documentElement.dataset.tema = tema;
  const gelap = tema === "gelap";
  tombolTema.setAttribute("aria-pressed", gelap);
  tombolTema.setAttribute("aria-label", gelap ? "Ganti ke mode terang" : "Ganti ke mode gelap");
  tombolTema.innerHTML = `<svg aria-hidden="true"><use href="#i-${gelap ? "sun" : "moon"}"/></svg>`;
}

pasangTema(document.documentElement.dataset.tema || "terang");

/* Bingkai animasi ganti tema: lingkaran bertepi ombak yang meluas dari tombol tema.
   Tepinya bergelombang dan ombaknya ikut berputar selama meluas, lalu merata menutup layar. */
function gelombangTema(x, y, jari) {
  const TITIK = 90, BINGKAI = 18, LEKUK = 9;
  const akhir = jari * 1.15 + 40;
  const bingkai = [];
  for (let f = 0; f <= BINGKAI; f++) {
    const t = f / BINGKAI;
    const mulus = 1 - Math.pow(1 - t, 3);              /* cepat di awal, melambat di akhir */
    const R = akhir * mulus;
    const tinggi = Math.min(26, R * 0.12) * (1 - t * 0.6);
    const fase = t * Math.PI * 3;
    const titik = [];
    for (let i = 0; i < TITIK; i++) {
      const sudut = (i / TITIK) * Math.PI * 2;
      const r = Math.max(0, R + tinggi * Math.sin(LEKUK * sudut + fase));
      titik.push(`${(x + r * Math.cos(sudut)).toFixed(1)}px ${(y + r * Math.sin(sudut)).toFixed(1)}px`);
    }
    bingkai.push(`polygon(${titik.join(", ")})`);
  }
  return bingkai;
}

tombolTema.addEventListener("click", () => {
  const baru = document.documentElement.dataset.tema === "gelap" ? "terang" : "gelap";
  const akar = document.documentElement;
  const ubah = () => { pasangTema(baru); simpan.taruh("tema", baru); };
  const kurangiGerak = matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (document.startViewTransition && !kurangiGerak) {
    /* tema baru meluas seperti ombak dari tombol tema */
    const r = tombolTema.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const jari = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    akar.classList.add("tema-transisi");
    const transisi = document.startViewTransition(ubah);
    transisi.ready.then(() => {
      akar.animate(
        { clipPath: gelombangTema(x, y, jari) },
        { duration: 750, easing: "linear", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(() => {});
    transisi.finished.finally(() => akar.classList.remove("tema-transisi"));
  } else if (!kurangiGerak) {
    akar.classList.add("tema-halus");
    ubah();
    setTimeout(() => akar.classList.remove("tema-halus"), 400);
  } else {
    ubah();
  }
  toast(baru === "gelap" ? "Mode gelap aktif" : "Mode terang aktif");
});

/* Ikuti perubahan setelan perangkat selama pengguna belum memilih sendiri */
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
  if (simpan.ambil("tema", null) === null) pasangTema(e.matches ? "gelap" : "terang");
});

/* Kartu buku: klik di mana saja pada kartu (selain tombol hati) sama dengan klik sampulnya.
   Sampul tetap jadi tombol/tautan utamanya, jadi pembaca layar dan keyboard tetap bisa memakainya. */
document.addEventListener("click", (e) => {
  const kartu = e.target.closest && e.target.closest(".book");
  if (!kartu || e.target.closest("button, a, input, label, select")) return;
  const sampul = kartu.querySelector(".book__cover");
  if (sampul) sampul.click();
});

/* bunyi klik kayu yang pelan saat menuju halaman Kenalan dengan RUBAKI */
document.addEventListener("click", (e) => {
  const a = e.target.closest && e.target.closest('a[href="pembuka.html"]');
  if (!a) return;
  try { const s = new Audio("audio/sfx/ketuk-2.mp3"); s.volume = 0.4; s.play().catch(() => {}); } catch (err) { /* tanpa suara */ }
});
