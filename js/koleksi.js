/* =========================================================
   RUBAKI · js/koleksi.js (halaman Koleksi)
   Bisa dibuka dengan filter langsung, misalnya koleksi.html?kategori=dongeng&usia=B1
   ========================================================= */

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
  const infoMeta = [b.penulis, b.jenjang ? `Jenjang ${b.jenjang}` : ""]
    .filter(Boolean)
    .join(" · ");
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
        <button type="button" class="book__open" data-detail="${esc(b.id)}" aria-label="Buka detail ${esc(b.judul)}">
          <svg aria-hidden="true"><use href="#i-arrow"/></svg>
        </button>
      </div>
    </article>`;
}

function renderKoleksi() {
  renderChips();

  if (kol.status === "loading") {
    $("#kolCount").textContent = "Memuat koleksi buku…";
    $("#kolGrid").innerHTML = "";
    return;
  }

  if (kol.status === "error") {
    $("#kolCount").textContent = "";
    $("#kolGrid").innerHTML = `
      <div class="empty" style="grid-column:1/-1">
        <p class="empty__title">Gagal memuat koleksi buku</p>
        <p class="empty__text">${esc(kol.pesanError || "Periksa koneksi internet lalu coba muat ulang.")}</p>
        <button type="button" class="btn btn--soft" data-reload>Coba Lagi</button>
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
    : `<div class="empty" style="grid-column:1/-1">
         <p class="empty__title">Belum ada buku untuk pilihan ini~</p>
         <p class="empty__text">${
           kol.filter === "favorit" && kol.usia === "semua" && !q
             ? "Tekan tombol hati di pojok bawah sampul untuk menyimpan buku ke sini."
             : "Coba ubah kata kunci, filter kategori, atau filter jenjang."
         }</p>
         <button type="button" class="btn btn--soft" data-reset>Atur Ulang</button>
       </div>`;
}

/* Lengkapi isi modal detail buku (#bookModal) setelah main.js bukaDetail() berjalan */
function lengkapiModalBuku(id) {
  const b = BUKU.find((item) => item.id === id);
  if (!b) return;
  $("#bmCover").innerHTML = sampulHTML(b);

  const ketUsia = USIA[b.jenjang] ? USIA[b.jenjang].ket : "";
  const info = [
    b.penulis ? `Penulis: ${b.penulis}` : "",
    b.jenjang ? `Jenjang ${b.jenjang}${ketUsia ? ` (${ketUsia})` : ""}` : "",
    b.bahasa || "",
    b.sumber
      ? `Sumber: ${b.sumber}${b.lisensi ? ` (${b.lisensi})` : ""}`
      : b.lisensi,
  ].filter(Boolean);
  $("#bmMeta").textContent = info.join(" · ");
  $("#bmSyn").textContent = b.abstrak || "Ringkasan buku belum tersedia.";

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
}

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
    $("#kolSort").value = "judul";
    renderKoleksi();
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
$("#kolSort").addEventListener("change", (e) => {
  kol.urut = e.target.value;
  renderKoleksi();
});

RUBAKI.saatFavoritBerubah = renderKoleksi;
muatDataBuku();
