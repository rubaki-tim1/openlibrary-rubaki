/* =========================================================
   RUBAKI · js/detail.js (halaman Membaca)
   Dibuka lewat detail.html?id=<id buku>, misalnya detail.html?id=kancil
   Isi: buku flip (dua halaman di layar lebar, satu halaman di HP),
   simpan posisi baca, ukuran huruf.

   Sumber buku
   - Buku bawaan di data/buku.js (halaman berupa teks saja).
   - Buku dari spreadsheet tim: data buku dari sheet "Koleksi",
     isi halamannya dari sheet "Halaman" (id_buku, nomor, teks, gambar).

   Posisi baca disimpan di state.progres[id] sebagai nomor halaman (mulai 0).
   Nilai yang sama dengan jumlah halaman berarti buku sudah tamat.
   ========================================================= */

const idBuku = new URLSearchParams(location.search).get("id");
const layarKecil = matchMedia("(max-width: 760px)");
let ukuranHuruf = simpan.ambil("ukuran", 1.3);
let bukuIni = null;
let isi = [];        // urutan tampilan: sambutan, sampul, halaman 1..n, tamat
let posisi = 0;      // layar lebar: nomor bentangan (2 isi per bentangan); HP: nomor isi
let sedangBalik = false;

/* ---------- Mengambil buku ---------- */
async function ambilBuku(id) {
  const lokal = cariBuku(id);
  if (lokal) return lokal;
  try {
    const [res, halamanBuku] = await Promise.all([fetch(SHEET_CSV_URL), muatHalamanSheet()]);
    if (!res.ok) return null;
    const baris = csvKeObjek(await res.text()).find((b) => b.id === id);
    if (!baris || !halamanBuku[id]) return null;
    return { ...baris, halaman: halamanBuku[id] };
  } catch {
    return null;
  }
}

function labelKategori(slug) {
  if (KATEGORI[slug]) return KATEGORI[slug].label;
  const label = { "cerita-sehari-hari": "Cerita Sehari-hari", "cerita-rakyat": "Cerita Rakyat", "sains-alam-pengetahuan": "Sains, Alam, dan Pengetahuan" }[slug];
  return label || String(slug || "").split("-").filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
}

/* ---------- Isi tiap halaman ---------- */
function gambarSampul(b) {
  return b.sampul
    ? `<img src="${esc(b.sampul)}" alt="Sampul ${esc(b.judul)}">`
    : sampulSVG(b.id, b.judul).replace('preserveAspectRatio="xMidYMid slice"', 'preserveAspectRatio="xMidYMid meet"');
}

function htmlIsi(item) {
  const b = bukuIni;
  if (item.jenis === "sambutan") {
    return { teksSaja: false, html: `
      <div class="flip__gambar flip__sambut">RUBAKI<br>Ruang Baca Kita</div>
      <p class="flip__teks">Selamat membaca!</p>` };
  }
  if (item.jenis === "sampul") {
    const ket = [b.penulis, b.sumber].filter(Boolean).join(" · ");
    return { teksSaja: false, html: `
      <div class="flip__gambar">${gambarSampul(b)}</div>
      <p class="flip__teks"><b>${esc(b.judul)}</b>${ket ? `<span class="flip__kecil">${esc(ket)}</span>` : ""}</p>` };
  }
  if (item.jenis === "tamat") {
    return { teksSaja: false, html: `
      <div class="flip__gambar flip__tamat"><div>Tamat!<br>Kamu sudah membaca ${esc(b.judul)} sampai habis.
        <div class="bm__actions">
          <button type="button" class="btn btn--soft" data-ulang>Baca dari awal</button>
          <a class="btn btn--primary" href="koleksi.html">Pilih buku lain</a>
        </div></div></div>` };
  }
  if (item.jenis === "kosong") return { teksSaja: false, html: "" };
  const hal = item.hal;
  const teks = typeof hal === "string" ? hal : hal.teks;
  const gambar = typeof hal === "string" ? "" : hal.gambar;
  return { teksSaja: !gambar, html: `
    ${gambar ? `<div class="flip__gambar"><img src="${esc(gambar)}" alt="Ilustrasi halaman ${item.nomor}"></div>` : ""}
    ${teks ? `<p class="flip__teks">${esc(teks)}</p>` : ""}
    <div class="flip__nomor">${item.nomor}</div>` };
}

/* ---------- Posisi ---------- */
const totalHalaman = () => bukuIni.halaman.length;
const posisiTerakhir = () => (layarKecil.matches ? isi.length - 1 : Math.ceil(isi.length / 2) - 1);

function isiTampil() {
  if (layarKecil.matches) return [null, isi[posisi]];
  return [isi[posisi * 2], isi[posisi * 2 + 1] || { jenis: "kosong" }];
}

/* nomor halaman (mulai 0) yang sedang dibaca, atau totalHalaman() kalau sudah tamat */
function halamanSekarang() {
  const terjauh = layarKecil.matches ? posisi : posisi * 2 + 1;
  if (terjauh >= isi.length - 1) return totalHalaman();
  return Math.max(0, terjauh - 2);
}

function posisiDariHalaman(hal) {
  const indeks = hal + 2;
  return layarKecil.matches ? indeks : Math.floor(indeks / 2);
}

/* ---------- Menggambar ---------- */
function gambar() {
  const [kiri, kanan] = isiTampil();
  [["#rdKiri", kiri, "flip__hal flip__hal--kiri"], ["#rdKanan", kanan, "flip__hal flip__hal--kanan"]].forEach(([sel, item, kelas]) => {
    const wadah = $(sel);
    const hasil = item ? htmlIsi(item) : { teksSaja: false, html: "" };
    wadah.className = kelas + (hasil.teksSaja ? " flip__hal--teks-saja" : "");
    wadah.innerHTML = hasil.html;
  });

  const total = totalHalaman();
  const hal = halamanSekarang();
  const mulai = posisi === 0;
  const tamat = hal >= total;
  const terlihat = Math.min(hal + 1, total);

  $("#rdPage").textContent = tamat ? `Selesai · ${total} halaman` : mulai ? `${total} halaman` : `Halaman ${terlihat} dari ${total}`;
  $("#rdBar").style.width = `${mulai ? 0 : (terlihat / total) * 100}%`;
  $("#rdPrev").disabled = mulai;
  $("#rdNext").disabled = posisi >= posisiTerakhir();

  if (!mulai) {
    state.progres[bukuIni.id] = hal;
    simpan.taruh("progres", state.progres);
  }
  const tersimpan = state.progres[bukuIni.id];
  $("#rdStatus").textContent = tersimpan === undefined ? ""
    : tersimpan >= total ? "Sudah tamat ✓"
    : `Progres tersimpan: halaman ${tersimpan + 1} dari ${total}`;
}

function geser(arah) {
  const baru = posisi + arah;
  if (sedangBalik || baru < 0 || baru > posisiTerakhir()) return;

  const kurangiGerak = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!kurangiGerak) {
    /* lembaran yang dibalik: salinan halaman yang sedang terlihat di sisi yang bergerak */
    const asal = arah > 0 || layarKecil.matches ? $("#rdKanan") : $("#rdKiri");
    const daun = document.createElement("div");
    daun.className = "flip__daun";
    const keKanan = arah > 0;
    daun.style.left = layarKecil.matches ? "0" : keKanan ? "50%" : "0";
    daun.style.transformOrigin = layarKecil.matches ? "left center" : keKanan ? "left center" : "right center";
    const salinan = asal.cloneNode(true);
    salinan.removeAttribute("id");
    daun.appendChild(salinan);
    $("#rdBuku").appendChild(daun);
    sedangBalik = true;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      daun.style.transform = `rotateY(${keKanan ? -180 : 180}deg)`;
    }));
    setTimeout(() => { daun.remove(); sedangBalik = false; }, 720);
  }
  posisi = baru;
  gambar();
}

function aturUkuran(n) {
  ukuranHuruf = Math.min(1.9, Math.max(1, Math.round(n * 10) / 10));
  simpan.taruh("ukuran", ukuranHuruf);
  $("#rdBuku").style.setProperty("--reader-size", ukuranHuruf + "rem");
  $("#fontDown").disabled = ukuranHuruf <= 1;
  $("#fontUp").disabled = ukuranHuruf >= 1.9;
}

/* ---------- Mulai ---------- */
async function mulai() {
  bukuIni = await ambilBuku(idBuku);
  if (!bukuIni || !bukuIni.halaman || !bukuIni.halaman.length) {
    location.replace("koleksi.html");
    return;
  }
  isi = [
    { jenis: "sambutan" },
    { jenis: "sampul" },
    ...bukuIni.halaman.map((hal, i) => ({ jenis: "halaman", hal, nomor: i + 1 })),
    { jenis: "tamat" },
  ];

  state.terakhir = bukuIni.id;
  simpan.taruh("terakhir", bukuIni.id);
  /* ringkasan untuk "Lanjut Membaca" di Beranda, karena buku dari spreadsheet tidak ada di data/buku.js */
  simpan.taruh("terakhirInfo", { id: bukuIni.id, judul: bukuIni.judul, sampul: bukuIni.sampul || "", total: totalHalaman() });

  document.title = bukuIni.judul + " · RUBAKI";
  $("#rdMeta").textContent = labelKategori(bukuIni.kategori);
  $("#rd-title").textContent = bukuIni.judul;
  if (bukuIni.sumber) {
    $("#rdSumber").textContent = `Sumber: ${bukuIni.sumber}${bukuIni.lisensi ? ` (${bukuIni.lisensi})` : ""}${bukuIni.penulis ? ` · Penulis: ${bukuIni.penulis}` : ""}`;
  }

  const tersimpan = state.progres[bukuIni.id];
  posisi = tersimpan !== undefined && tersimpan < totalHalaman() ? posisiDariHalaman(tersimpan) : 0;
  aturUkuran(ukuranHuruf);
  gambar();
}

$("#rdPrev").addEventListener("click", () => geser(-1));
$("#rdNext").addEventListener("click", () => geser(1));
$("#fontDown").addEventListener("click", () => aturUkuran(ukuranHuruf - 0.1));
$("#fontUp").addEventListener("click", () => aturUkuran(ukuranHuruf + 0.1));
$("#rdBuku").addEventListener("click", (e) => {
  if (e.target.closest("[data-ulang]")) {
    delete state.progres[bukuIni.id];
    simpan.taruh("progres", state.progres);
    posisi = 0;
    gambar();
  }
});

/* ganti antara tampilan dua halaman dan satu halaman tanpa kehilangan posisi */
layarKecil.addEventListener("change", () => {
  if (!bukuIni) return;
  const hal = state.progres[bukuIni.id];
  posisi = hal === undefined ? 0 : hal >= totalHalaman() ? posisiTerakhir() : posisiDariHalaman(hal);
  gambar();
});

document.addEventListener("keydown", (e) => {
  if (!bukuIni || document.querySelector("dialog[open]")) return;
  if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
  if (e.key === "ArrowRight") geser(1);
  if (e.key === "ArrowLeft") geser(-1);
});

/* geser di layar sentuh */
let x0 = null;
$("#rdBuku").addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
$("#rdBuku").addEventListener("touchend", (e) => {
  if (x0 === null) return;
  const dx = e.changedTouches[0].clientX - x0;
  if (Math.abs(dx) > 50) geser(dx < 0 ? 1 : -1);
  x0 = null;
}, { passive: true });

mulai();
