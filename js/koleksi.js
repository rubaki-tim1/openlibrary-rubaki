/* =========================================================
   RUBAKI · js/koleksi.js (halaman Koleksi)
   Bisa dibuka dengan filter langsung, misalnya koleksi.html?kategori=dongeng&usia=B1
   ========================================================= */
/* Seluruh isi dibungkus fungsi supaya aman dijalankan ulang saat pindah halaman (js/navigasi.js). */
(function () {

const KATEGORI_KOLEKSI = {
  dongeng: { label: "Dongeng", cls: "chip--blue" },
  "cerita-rakyat": { label: "Cerita Rakyat", cls: "chip--gold" },
  "cerita-sehari-hari": { label: "Cerita Sehari-hari", cls: "chip--rose" },
  "sains-alam-pengetahuan": {
    label: "Sains, Alam, dan Pengetahuan",
    cls: "chip--green",
  },
};
Object.assign(KATEGORI, KATEGORI_KOLEKSI);

const USIA = {
  A: {
    label: "A",
    ket: "Usia 0–7 tahun",
    umur: 5,
    cek: (b) => b.jenjang === "A",
  },
  B1: {
    label: "B1",
    ket: "Usia 6–7 tahun",
    umur: 6,
    cek: (b) => b.jenjang === "B1",
  },
  B2: {
    label: "B2",
    ket: "Usia 7–8 tahun",
    umur: 7,
    cek: (b) => b.jenjang === "B2",
  },
  B3: {
    label: "B3",
    ket: "Usia 8–10 tahun",
    umur: 8,
    cek: (b) => b.jenjang === "B3",
  },
  C: {
    label: "C",
    ket: "Usia 10–13 tahun",
    umur: 10,
    cek: (b) => b.jenjang === "C",
  },
};

const CHIP_PALET = ["chip--blue", "chip--green", "chip--gold", "chip--rose"];

function sampulHTML(b) {
  if (b.sampul) {
    return `<img src="${esc(b.sampul)}" alt="Sampul ${esc(b.judul)}" loading="lazy" style="width:100%;height:100%;object-fit:cover">`;
  }
  return `<span style="display:grid;place-items:center;width:100%;height:100%;padding:12px;background:var(--sand);color:var(--ink);font:600 .95rem var(--font-head);text-align:center">${esc(b.judul)}</span>`;
}

function formatLabelKategori(slug) {
  return String(slug || "")
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function csvKeBuku(csvText) {
  const rows = parseCSV(csvText);
  if (!rows.length) return [];

  const keys = rows[0].map((k) => k.trim());
  const daftar = [];

  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r];
    if (!cells.some((c) => c.trim() !== "")) continue;

    const item = {};
    keys.forEach((k, idx) => {
      if (k) item[k] = (cells[idx] ?? "").trim();
    });
    saringLink(item);   // tautan/sampul hanya http(s), lihat main.js

    if (!item.id || !item.judul) continue;

    if (item.kategori && !KATEGORI_KOLEKSI[item.kategori]) {
      const idxWarna = Object.keys(KATEGORI_KOLEKSI).length % CHIP_PALET.length;
      const metaKat = {
        label: formatLabelKategori(item.kategori),
        cls: CHIP_PALET[idxWarna],
      };
      KATEGORI_KOLEKSI[item.kategori] = metaKat;
      KATEGORI[item.kategori] = metaKat;
    }

    item.jenjang = (item.jenjang || "").toUpperCase();
    const infoUsia = USIA[item.jenjang];
    item.umur = infoUsia ? infoUsia.umur : 99;
    item.sinopsis = item.abstrak || "";
    item.halaman = [];

    daftar.push(item);
  }
  return daftar;
}

/* ---------- State halaman Koleksi ---------- */
const params = new URLSearchParams(location.search);
const kol = {
  filter: params.get("kategori") || "semua",
  usia: (params.get("usia") || params.get("jenjang") || "semua").toUpperCase(),
  cari: "",
  urut: "judul",
  status: "loading",
  pesanError: "",
};
if (kol.usia === "SEMUA") kol.usia = "semua";
if (
  kol.filter !== "favorit" &&
  kol.filter !== "semua" &&
  !KATEGORI_KOLEKSI[kol.filter]
)
  kol.filter = "semua";
if (kol.usia !== "semua" && !USIA[kol.usia]) kol.usia = "semua";

function renderChips() {
  const daftarKat = [
    ["semua", "Semua"],
    ...Object.entries(KATEGORI_KOLEKSI).map(([k, v]) => [k, v.label]),
    ["favorit", "Favoritku"],
  ];
  $("#kolChips").innerHTML = daftarKat
    .map(
      ([k, label]) =>
        `<button type="button" data-cat="${esc(k)}" aria-pressed="${kol.filter === k}">${esc(label)}</button>`,
    )
    .join("");

  const daftarUsia = [
    ["semua", "Semua Jenjang", ""],
    ...Object.entries(USIA).map(([k, v]) => [k, v.label, v.ket]),
  ];
  $("#kolJenjang").innerHTML = daftarUsia
    .map(
      ([k, label, ket]) =>
        `<button type="button" data-usia="${esc(k)}" aria-pressed="${kol.usia === k}"${ket ? ` title="${esc(ket)}"` : ""}>${esc(label)}</button>`,
    )
    .join("");
}

/* Bar progres membaca, hanya untuk buku yang bisa dibaca di RUBAKI dan sudah pernah dibuka */
function barProgres(b) {
  const hal = state.progres[b.id];
  const total = b.halaman.length;
  if (!total || hal === undefined) return "";
  const selesai = hal >= total;
  const persen = selesai ? 100 : Math.round(((hal + 1) / total) * 100);
  const teks = selesai ? "Selesai dibaca" : `Halaman ${hal + 1} dari ${total}`;
  return `
      <div class="progres-baca${selesai ? " progres-baca--selesai" : ""}">
        <div class="progres-baca__teks"><span>${teks}</span><b>${persen}%</b></div>
        <div class="progres-baca__jalur" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${persen}" aria-label="Progres membaca ${esc(b.judul)}">
          <span style="width:${persen}%"></span>
        </div>
      </div>`;
}

function kartuKoleksi(b) {
  const kat = KATEGORI_KOLEKSI[b.kategori] || {
    label: b.kategori || "Lainnya",
    cls: "chip--blue",
  };
  const fav = state.favorit.has(b.id);
  /* jenjang tidak lagi di baris penulis, tapi lencana kecil di kanan kategori (seperti contoh di Panduan) */
  const infoMeta = b.penulis || "";
  return `
    <article class="book">
      <div class="book__media">
        <button type="button" class="book__cover" data-detail="${esc(b.id)}" aria-label="Lihat detail ${esc(b.judul)}">${sampulHTML(b)}</button>
        <button type="button" class="fav-btn" data-fav="${esc(b.id)}" aria-pressed="${fav}" aria-label="${fav ? "Hapus" : "Simpan"} ${esc(b.judul)} ${fav ? "dari" : "ke"} favorit">
          <svg aria-hidden="true"><use href="#i-heart"/></svg>
        </button>
      </div>
      <h3 class="book__title">${esc(b.judul)}</h3>
      ${infoMeta ? `<p class="book__meta">${esc(infoMeta)}</p>` : ""}
      ${barProgres(b)}
      <div class="book__foot">
        <span class="chip ${kat.cls}" title="${esc(kat.label)}">${esc(kat.label)}</span>
        ${b.jenjang ? `<span class="chip chip--usia" title="Jenjang ${esc(b.jenjang)}" aria-label="Jenjang ${esc(b.jenjang)}">${esc(b.jenjang)}</span>` : ""}
      </div>
    </article>`;
}

function renderKoleksi() {
  renderChips();
  segarkanFilter();

  if (kol.status === "loading") {
    $("#kolCount").textContent = "Memuat koleksi buku…";
    /* Ruba berlari mengambil buku selama koleksi dimuat. Kotaknya cukup tinggi supaya halaman tidak melompat. */
    $("#kolGrid").innerHTML = `
      <div class="muat-ruba" role="status">
        <div class="muat-ruba__jalur" aria-hidden="true">
          <span class="muat-ruba__debu"></span><span class="muat-ruba__debu"></span><span class="muat-ruba__debu"></span>
          <img class="muat-ruba__img" src="img/ruba/pose/lari.png" alt="">
          <svg class="muat-ruba__buku" viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="32" width="36" height="9" rx="3" fill="#F28C28"/><rect x="9" y="22" width="32" height="9" rx="3" fill="#2F63A8"/><rect x="7" y="12" width="30" height="9" rx="3" fill="#0EAC49"/><rect x="15" y="15" width="14" height="2.5" rx="1.2" fill="#fff" opacity=".7"/></svg>
        </div>
        <p class="muat-ruba__teks">Ruba sedang berlari mengambil buku dari rak…</p>
      </div>`;
    return;
  }

  if (kol.status === "error") {
    $("#kolCount").textContent = "";
    $("#kolGrid").innerHTML = `
      <div class="empty ruba-status" style="grid-column:1/-1">
        <img class="ruba-status__img ruba-status__img--tidur" src="img/ruba/pose/tidur.png" alt="">
        <p class="empty__title">Ruba ketiduran, koleksinya belum bisa dimuat</p>
        <p class="empty__text">${esc(kol.pesanError || "Periksa koneksi internet lalu coba muat ulang.")}</p>
        <button type="button" class="btn btn--soft" data-reload>Muat ulang</button>
      </div>`;
    return;
  }

  const q = kol.cari.trim().toLowerCase();
  const hasil = BUKU.filter((b) => {
    if (kol.filter === "favorit" && !state.favorit.has(b.id)) return false;
    if (!["semua", "favorit"].includes(kol.filter) && b.kategori !== kol.filter)
      return false;
    if (kol.usia !== "semua" && !USIA[kol.usia].cek(b)) return false;
    if (!q) return true;
    const katLabel = KATEGORI_KOLEKSI[b.kategori]
      ? KATEGORI_KOLEKSI[b.kategori].label
      : "";
    return [
      b.judul,
      b.penulis,
      b.abstrak,
      b.sumber,
      b.jenjang,
      b.bahasa,
      katLabel,
    ]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  hasil.sort((a, b) => {
    if (kol.urut === "umur")
      return a.umur - b.umur || a.judul.localeCompare(b.judul, "id");
    if (kol.urut === "fav") {
      return (
        state.favorit.has(b.id) - state.favorit.has(a.id) ||
        a.judul.localeCompare(b.judul, "id")
      );
    }
    return a.judul.localeCompare(b.judul, "id");
  });

  $("#kolCount").textContent = hasil.length
    ? `Menampilkan ${hasil.length} buku`
    : "";
  $("#kolGrid").innerHTML = hasil.length
    ? hasil.map(kartuKoleksi).join("")
    : `<div class="empty ruba-status" style="grid-column:1/-1">
         <img class="ruba-status__img ruba-status__img--pikir" src="img/ruba/pose/pikir.png" alt="">
         <p class="empty__title">Belum ada buku untuk pilihan ini~</p>
         <p class="empty__text">${
           kol.filter === "favorit" && kol.usia === "semua" && !q
             ? "Tekan tombol hati di pojok bawah sampul untuk menyimpan buku ke sini."
             : "Coba ubah kata kunci, filter kategori, atau filter jenjang."
         }</p>
         <button type="button" class="btn btn--soft" data-reset>Atur Ulang</button>
       </div>`;
  $("#kfSelesai").textContent = hasil.length ? `Tampilkan ${hasil.length} buku` : "Tidak ada buku";
  pasangReveal();
}

/* ---------- Kartu muncul saat digulir ----------
   Tiap kartu muncul sekali. Kartu yang sudah pernah tampil tidak dianimasikan lagi
   saat daftar digambar ulang (misalnya setelah menekan tombol hati atau mengganti filter). */
const sudahTampil = new Set();
const pengamatReveal = "IntersectionObserver" in window
  ? new IntersectionObserver((entri) => {
      entri
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
        .forEach((e, i) => {
          e.target.style.setProperty("--tunda", `${Math.min(i, 6) * 84}ms`);
          e.target.classList.add("is-terlihat");
          if (e.target.dataset.revealId) sudahTampil.add(e.target.dataset.revealId);
          pengamatReveal.unobserve(e.target);
        });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.15 })
  : null;

function pasangReveal() {
  if (!pengamatReveal) return;
  pengamatReveal.disconnect();
  document.querySelectorAll("#kolGrid .book").forEach((kartu) => {
    const tombol = kartu.querySelector("[data-detail]");
    const id = tombol ? tombol.dataset.detail : "";
    if (id && sudahTampil.has(id)) return;
    kartu.dataset.revealId = id;
    kartu.classList.add("reveal");
    pengamatReveal.observe(kartu);
  });
  const bar = document.querySelector(".kol-bar");
  if (bar && !bar.classList.contains("is-terlihat")) {
    bar.classList.add("reveal");
    pengamatReveal.observe(bar);
  }
}

/* Lengkapi isi modal detail buku (#bookModal) setelah main.js bukaDetail() berjalan */
function lengkapiModalBuku(id) {
  const b = BUKU.find((item) => item.id === id);
  if (!b) return;
  $("#bmCover").innerHTML = sampulHTML(b);

  /* Ringkasan */
  $("#bmSyn").textContent = b.abstrak || "Ringkasan buku belum tersedia.";

  /* Daftar info. Kolom yang kosong dari Sheet tidak ditampilkan. */
  const ketUsia = USIA[b.jenjang] ? USIA[b.jenjang].ket : "";
  const baris = [
    ["Penulis", b.penulis],
    ["Jenjang", b.jenjang ? (ketUsia ? `${b.jenjang} · ${ketUsia}` : b.jenjang) : ""],
    ["Bahasa", b.bahasa],
    ["Sumber", b.sumber],
    ["Lisensi", b.lisensi],
  ].filter(([, isi]) => isi && String(isi).trim() !== "");
  $("#bmInfo").innerHTML = baris
    .map(([label, isi]) => `<div class="bm__baris"><dt>${esc(label)}</dt><dd>${esc(String(isi).trim())}</dd></div>`)
    .join("");
  $("#bmInfoBagian").hidden = !baris.length;

  /* #bmMeta tidak dipakai lagi (diganti daftar di atas), dikosongkan supaya tidak dobel */
  $("#bmMeta").textContent = "";

  const btnBaca = $("#bmRead");
  if (b.halaman.length) {
    const hal = state.progres[b.id];
    btnBaca.removeAttribute("target");
    btnBaca.removeAttribute("rel");
    btnBaca.href = linkBaca(b.id);
    btnBaca.textContent = hal !== undefined && hal > 0 && hal < b.halaman.length ? `Lanjut Halaman ${hal + 1}` : "Baca Sekarang";
  } else if (b.tautan) {
    btnBaca.href = b.tautan;
    btnBaca.target = "_blank";
    btnBaca.rel = "noopener noreferrer";
    btnBaca.textContent = "Baca di Sumber Asli";
  } else {
    btnBaca.removeAttribute("target");
    btnBaca.removeAttribute("rel");
    btnBaca.href = linkBaca(b.id);
    btnBaca.textContent = "Baca Sekarang";
  }
  aturTombolSumber(b);
}

/* ---------- Panel Cari & Filter ---------- */
const LABEL_URUT = { judul: "Judul A–Z", umur: "Usia termuda", fav: "Favoritku dulu" };
let sebelumPanel = null;   // pilihan sebelum panel dibuka, untuk tombol Batal

function segarkanFilter() {
  document.querySelectorAll("#kolUrut [data-urut]").forEach((b) =>
    b.setAttribute("aria-pressed", String(kol.urut === b.dataset.urut)));
  const aktif = [];
  if (kol.cari.trim()) aktif.push(["cari", `“${kol.cari.trim()}”`]);
  if (kol.filter !== "semua")
    aktif.push(["filter", kol.filter === "favorit" ? "Favoritku" : (KATEGORI_KOLEKSI[kol.filter] || {}).label || kol.filter]);
  if (kol.usia !== "semua") aktif.push(["usia", `Jenjang ${kol.usia}`]);
  if (kol.urut !== "judul") aktif.push(["urut", LABEL_URUT[kol.urut]]);
  $("#kfBadge").textContent = aktif.length || "";
  $("#kfAktif").innerHTML = aktif
    .map(([k, label]) => `<span class="kf-pil">${esc(label)}<button type="button" data-hapus="${k}" aria-label="Hapus filter ${esc(label)}"><svg aria-hidden="true"><use href="#i-close"/></svg></button></span>`)
    .join("");
}

$("#kfBuka").addEventListener("click", () => {
  sebelumPanel = { filter: kol.filter, usia: kol.usia, cari: kol.cari, urut: kol.urut };
  $("#kfDialog").showModal();
});
$("#kfBatal").addEventListener("click", () => {
  if (sebelumPanel) {
    Object.assign(kol, sebelumPanel);
    $("#cari").value = kol.cari;
    renderKoleksi();
  }
  $("#kfDialog").close();
});
/* tombol (i) jenjang: buka/tutup bubble penjelasan; ekornya diarahkan tepat ke tombol */
function aturBalonJenjang(buka) {
  const tombol = $("#infoJenjang"), balon = $("#balonJenjang");
  balon.hidden = !buka;
  tombol.setAttribute("aria-expanded", String(buka));
  if (buka) {
    const t = tombol.getBoundingClientRect(), b = balon.getBoundingClientRect();
    balon.style.setProperty("--ekor", `${t.left - b.left + t.width / 2 - 9}px`);
  }
}
$("#infoJenjang").addEventListener("click", (e) => {
  e.stopPropagation();
  aturBalonJenjang($("#balonJenjang").hidden);
});
$("#kfDialog").addEventListener("click", (e) => {
  if (!$("#balonJenjang").hidden && !e.target.closest("#balonJenjang, #infoJenjang")) aturBalonJenjang(false);
});
$("#kfDialog").addEventListener("close", () => aturBalonJenjang(false));

/* klik di luar panel menutupnya */
$("#kfDialog").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) e.currentTarget.close();
});

/* ---------- Banner Sorotan Koleksi ---------- */
const sorotan = { pilihan: [], idx: 0, timer: null, ke: () => {} };

function slideSorotan(b, i, total) {
  const kat = KATEGORI_KOLEKSI[b.kategori] || { label: formatLabelKategori(b.kategori), cls: "chip--blue" };
  const usia = USIA[b.jenjang];
  const bisaDibaca = b.halaman && b.halaman.length;
  const hal = state.progres[b.id];
  const panah = `<svg aria-hidden="true"><use href="#i-arrow"/></svg>`;
  const tombolBaca = bisaDibaca
    ? `<a class="btn btn--primary" href="${linkBaca(b.id)}">${hal !== undefined && hal > 0 && hal < b.halaman.length ? `Lanjut Halaman ${hal + 1}` : "Baca Sekarang"}${panah}</a>`
    : b.tautan
      ? `<a class="btn btn--primary" href="${esc(b.tautan)}" target="_blank" rel="noopener noreferrer">Baca di Sumber Asli${panah}</a>`
      : "";
  const meta = [
    b.penulis,
    b.jenjang ? `Jenjang ${b.jenjang}${usia ? ` · ${usia.ket}` : ""}` : "",
    b.bahasa,
    b.sumber,
  ].filter(Boolean).map((m) => `<span>${esc(m)}</span>`).join("");
  return `
    <div class="sorotan__slide" role="group" aria-roledescription="slide" aria-label="${i + 1} dari ${total}: ${esc(b.judul)}"${i ? " hidden" : ""}>
      <button type="button" class="sorotan__sampul" data-detail="${esc(b.id)}" aria-label="Lihat detail ${esc(b.judul)}">${sampulHTML(b)}</button>
      <div class="sorotan__info">
        <span class="sorotan__label"><svg aria-hidden="true"><use href="#i-star"/></svg>Sorotan Koleksi</span>
        <div class="sorotan__tag">
          <span class="chip ${kat.cls}">${esc(kat.label)}</span>
          ${bisaDibaca ? `<span class="sorotan__badge">Bisa dibaca di RUBAKI · ${b.halaman.length} halaman</span>` : ""}
        </div>
        <h2 class="sorotan__judul">${esc(b.judul)}</h2>
        ${meta ? `<p class="sorotan__meta">${meta}</p>` : ""}
        ${b.abstrak ? `<p class="sorotan__desk">${esc(b.abstrak)}</p>` : ""}
        <div class="sorotan__aksi">${tombolBaca}<button type="button" class="btn btn--soft" data-detail="${esc(b.id)}">Lihat detail</button></div>
      </div>
    </div>`;
}

/* Isi banner: buku yang bisa dibaca di RUBAKI selalu duluan, sisanya dipilih acak, total 6 */
function renderSorotan() {
  const wadah = $("#sorotan");
  if (!wadah) return;
  const bisa = BUKU.filter((b) => b.halaman && b.halaman.length);
  const lain = BUKU.filter((b) => !(b.halaman && b.halaman.length) && b.sampul)
    .map((b) => [Math.random(), b]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const pilihan = [...bisa, ...lain].slice(0, 6);
  if (!pilihan.length) { wadah.hidden = true; return; }
  sorotan.pilihan = pilihan;

  wadah.innerHTML = `
    <div class="sorotan__latar" aria-hidden="true"></div>
    ${pilihan.map((b, i) => slideSorotan(b, i, pilihan.length)).join("")}
    <div class="sorotan__kontrol">
      <button type="button" class="sorotan__panah" data-sor="-1" aria-label="Buku sebelumnya"><svg aria-hidden="true"><use href="#i-back"/></svg></button>
      <div class="sorotan__dots">${pilihan.map((b, i) => `<button type="button" class="sorotan__dot" data-sor-ke="${i}" aria-label="Tampilkan ${esc(b.judul)}"></button>`).join("")}</div>
      <button type="button" class="sorotan__panah" data-sor="1" aria-label="Buku berikutnya"><svg aria-hidden="true"><use href="#i-arrow"/></svg></button>
    </div>`;
  wadah.hidden = false;

  const slides = [...wadah.querySelectorAll(".sorotan__slide")];
  const dots = [...wadah.querySelectorAll(".sorotan__dot")];
  const jalan = () => {
    clearInterval(sorotan.timer);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    sorotan.timer = setInterval(() => {
      /* banner sudah tidak ada (pindah halaman): hentikan */
      if (!document.body.contains(wadah)) { clearInterval(sorotan.timer); return; }
      sorotan.ke(sorotan.idx + 1);
    }, 7000);
  };
  sorotan.ke = (i, olehPengunjung) => {
    sorotan.idx = (i + slides.length) % slides.length;
    slides.forEach((s, n) => { s.hidden = n !== sorotan.idx; s.classList.toggle("is-active", n === sorotan.idx); });
    dots.forEach((d, n) => {
      d.classList.toggle("is-active", n === sorotan.idx);
      d.setAttribute("aria-current", n === sorotan.idx ? "true" : "false");
    });
    const b = pilihan[sorotan.idx];
    wadah.querySelector(".sorotan__latar").style.backgroundImage = b.sampul ? `url("${b.sampul.replace(/"/g, "%22")}")` : "none";
    if (olehPengunjung) jalan();
  };
  wadah.addEventListener("mouseenter", () => clearInterval(sorotan.timer));
  wadah.addEventListener("mouseleave", jalan);
  wadah.addEventListener("focusin", () => clearInterval(sorotan.timer));
  wadah.addEventListener("focusout", jalan);
  let x0 = null;
  wadah.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  wadah.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) sorotan.ke(sorotan.idx + (dx < 0 ? 1 : -1), true);
    x0 = null;
  }, { passive: true });
  sorotan.ke(0);
  jalan();
}

/* ---------- Navbar bening saat posisi paling atas ---------- */
const topbar = document.querySelector(".topbar");
function aturNavbar() {
  if (topbar) topbar.classList.toggle("topbar--bening", window.scrollY < 8 && !$("#sorotan").hidden);
}
window.addEventListener("scroll", aturNavbar, { passive: true });

async function muatDataBuku() {
  kol.status = "loading";
  kol.pesanError = "";
  renderKoleksi();
  try {
    const [res, halamanBuku] = await Promise.all([fetch(SHEET_CSV_URL), muatHalamanSheet()]);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const csvText = await res.text();
    const daftar = csvKeBuku(csvText);
    /* buku yang isinya sudah diketik di sheet "Halaman" dibaca langsung di RUBAKI */
    daftar.forEach((b) => { if (halamanBuku[b.id]) b.halaman = halamanBuku[b.id]; });
    /* pengunjung sudah pindah ke halaman lain sebelum data selesai dimuat */
    if (document.body.getAttribute("data-halaman") !== "koleksi") return;
    BUKU.length = 0;
    BUKU.push(...daftar);
    kol.status = "ready";
    renderSorotan();
    aturNavbar();
  } catch (err) {
    kol.status = "error";
    kol.pesanError =
      err && err.message ? `Gagal mengambil data (${err.message}).` : "";
  }
  renderKoleksi();
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;

  if (t.dataset.cat) {
    kol.filter =
      kol.filter === t.dataset.cat && t.dataset.cat !== "semua"
        ? "semua"
        : t.dataset.cat;
    renderKoleksi();
  } else if (t.dataset.usia) {
    kol.usia =
      kol.usia === t.dataset.usia && t.dataset.usia !== "semua"
        ? "semua"
        : t.dataset.usia;
    renderKoleksi();
  } else if (t.hasAttribute("data-reset")) {
    kol.filter = "semua";
    kol.usia = "semua";
    kol.cari = "";
    kol.urut = "judul";
    $("#cari").value = "";
    renderKoleksi();
  } else if (t.dataset.urut) {
    kol.urut = t.dataset.urut;
    renderKoleksi();
  } else if (t.dataset.hapus) {
    const k = t.dataset.hapus;
    if (k === "cari") { kol.cari = ""; $("#cari").value = ""; }
    else if (k === "urut") kol.urut = "judul";
    else kol[k] = "semua";
    renderKoleksi();
  } else if (t.hasAttribute("data-kf-tutup")) {
    $("#kfDialog").close();
  } else if (t.dataset.sor) {
    sorotan.ke(sorotan.idx + Number(t.dataset.sor), true);
  } else if (t.dataset.sorKe) {
    sorotan.ke(Number(t.dataset.sorKe), true);
  } else if (t.hasAttribute("data-reload")) {
    muatDataBuku();
  } else if (t.dataset.detail) {
    lengkapiModalBuku(t.dataset.detail);
  } else if (t.dataset.srBuku) {
    lengkapiModalBuku(t.dataset.srBuku);
  }
});

$("#cari").addEventListener("input", (e) => {
  kol.cari = e.target.value;
  renderKoleksi();
});

RUBAKI.saatFavoritBerubah = renderKoleksi;
muatDataBuku();
})();
