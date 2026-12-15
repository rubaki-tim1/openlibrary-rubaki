/* =========================================================
   RUBAKI · js/detail.js (halaman Membaca)
   Dibuka lewat detail.html?id=<id buku>, misalnya detail.html?id=kancil
   Isi: buku flip (dua halaman di layar lebar, satu halaman di HP),
   simpan posisi baca, ukuran huruf. Setelah tamat muncul bagian
   "Selesai baca!" (game dan review), diatur js/selesai.js.

   Sumber buku
   - Buku bawaan di data/buku.js (halaman berupa teks saja).
   - Buku dari spreadsheet tim: data buku dari sheet "Koleksi",
     isi halamannya dari sheet "Halaman" (id_buku, nomor, teks, gambar).

   Posisi baca disimpan di state.progres[id] sebagai nomor halaman (mulai 0).
   Nilai yang sama dengan jumlah halaman berarti buku sudah tamat.
   ========================================================= */

const idBuku = new URLSearchParams(location.search).get("id");
/* mode lomba Hari Lahir RUBAKI: detail.html?id=...&lomba=KODE (lihat js/lomba-pemain.js) */
const modeLomba = /^[A-Za-z0-9]{4,12}$/.test(new URLSearchParams(location.search).get("lomba") || "");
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
    // halaman sambutan semua buku memakai banner RUBAKI (img/sambutan-baca-pc.jpg untuk laptop, versi tegak untuk HP)
    const isiSambut = `<div class="flip__gambar flip__sambut flip__sambut--banner"><picture><source media="(max-width: 760px), (orientation: portrait)" srcset="img/sambutan-baca-tegak.jpg"><img src="img/sambutan-baca-pc.jpg" alt="RUBAKI, Ruang Baca Kita. Ikuti ekornya, temukan ceritamu!"></picture></div>`;
    return { teksSaja: false, html: `
      ${isiSambut}
      <p class="flip__teks">Selamat membaca! Nikmati ceritanya, ya.<span class="flip__kecil">Setelah tamat, RUBA punya kuis kecil tentang cerita ini.</span></p>` };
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
          <button type="button" class="btn btn--primary" data-selesai>${modeLomba ? "Mulai kuis lomba" : "Main &amp; review"}</button>
          ${modeLomba ? "" : `<button type="button" class="btn btn--soft" data-ulang>Baca dari awal</button>
          <a class="btn btn--soft" href="koleksi.html">Pilih buku lain</a>`}
        </div></div></div>` };
  }
  if (item.jenis === "kosong") return { teksSaja: false, html: "" };
  const hal = item.hal;
  const teks = typeof hal === "string" ? hal : hal.teks;
  const gambar = typeof hal === "string" ? "" : hal.gambar;
  return { teksSaja: !gambar, html: `
    ${gambar ? (pakaiParallax() ? htmlParallax(gambar, item.nomor) : `<div class="flip__gambar"><img src="${esc(gambar)}" alt="Ilustrasi halaman ${item.nomor}"></div>`) : ""}
    ${teks ? `<p class="flip__teks">${esc(teks)}</p>` : ""}
    <div class="flip__nomor">${item.nomor}</div>` };
}

/* ---------- Mode baca Parallax (contoh di buku pilihan) ----------
   Gambar halaman disusun jadi tiga lapis: latar yang sedikit buram, bagian tengah gambar yang tajam,
   dan butiran cahaya di depan. Tiap lapis bergeser dengan jarak berbeda saat kursor bergerak
   (di HP saat perangkat dimiringkan), jadi gambarnya terasa punya kedalaman.
   Lapisannya dibuat dari gambar yang sama, belum dipotong per tokoh. */
const BUKU_PARALLAX = ["apakah-sudah-asin"];
const pakaiParallax = () => !!bukuIni && (BUKU_PARALLAX.includes(bukuIni.id) || /apakah sudah asin/i.test(bukuIni.judul || "")) && !matchMedia("(prefers-reduced-motion: reduce)").matches;
function htmlParallax(src, nomor) {
  const butir = Array.from({ length: 7 }, (_, i) => `<i style="--x:${(i * 37 + 11) % 92 + 4}%;--y:${(i * 53 + 7) % 80 + 8}%;--d:${(i % 4) * 0.9}s;--s:${6 + (i % 3) * 3}px"></i>`).join("");
  return `<div class="flip__gambar flip__parallax" aria-label="Ilustrasi halaman ${nomor}" role="img">
      <img class="plx plx--latar" src="${esc(src)}" alt="">
      <img class="plx plx--tengah" src="${esc(src)}" alt="">
      <span class="plx plx--butir" aria-hidden="true">${butir}</span>
      <span class="plx__label" aria-hidden="true">Parallax</span>
    </div>`;
}
(function gerakParallax() {
  let tx = 0, ty = 0, x = 0, y = 0, jalan = false;
  const pasang = () => {
    x += (tx - x) * 0.08; y += (ty - y) * 0.08;
    document.querySelectorAll(".flip__parallax").forEach((g) => { g.style.setProperty("--px", x.toFixed(3)); g.style.setProperty("--py", y.toFixed(3)); });
    if (Math.abs(tx - x) > 0.001 || Math.abs(ty - y) > 0.001) requestAnimationFrame(pasang); else jalan = false;
  };
  const arah = (nx, ny) => { tx = Math.max(-1, Math.min(1, nx)); ty = Math.max(-1, Math.min(1, ny)); if (!jalan) { jalan = true; requestAnimationFrame(pasang); } };
  addEventListener("pointermove", (e) => { if (!pakaiParallax()) return; arah((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });
  addEventListener("deviceorientation", (e) => { if (!pakaiParallax() || e.gamma == null) return; arah(e.gamma / 25, (e.beta - 40) / 25); }, { passive: true });
})();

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
/* isi satu wadah halaman (sisi buku atau muka lembaran yang dibalik) */
function isiWadah(wadah, item, kelas) {
  const hasil = item ? htmlIsi(item) : { teksSaja: false, html: "" };
  wadah.className = kelas + (hasil.teksSaja ? " flip__hal--teks-saja" : "");
  wadah.innerHTML = hasil.html;
}

/* tahan: "kiri" atau "kanan", sisi yang dibiarkan seperti semula selama lembaran masih dibalik */
function gambar(tahan) {
  const [kiri, kanan] = isiTampil();
  if (tahan !== "kiri") isiWadah($("#rdKiri"), kiri, "flip__hal flip__hal--kiri");
  if (tahan !== "kanan") isiWadah($("#rdKanan"), kanan, "flip__hal flip__hal--kanan");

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
  /* kabari mode lomba (js/lomba-pemain.js) halaman ke berapa yang sudah dicapai */
  document.dispatchEvent(new CustomEvent("rubaki:halaman", { detail: { hal: mulai ? -1 : hal, total } }));
  const tersimpan = state.progres[bukuIni.id];
  /* sampai di halaman Tamat: tampilkan bagian "Selesai baca!" (js/selesai.js) */
  if (tamat && window.SelesaiBaca) SelesaiBaca.tampilkan(false);
  $("#rdStatus").textContent = tersimpan === undefined ? ""
    : tersimpan >= total ? "Sudah tamat ✓"
    : `Progres tersimpan: halaman ${tersimpan + 1} dari ${total}`;
}

const LAMA_BALIK = 760;

/* suara kertas saat halaman dibalik: maju (ke kanan) audio/kertas-balik.mp3,
   mundur (ke kiri) audio/kertas-balik-kiri.mp3. Kalau file belum ada, buku tetap jalan tanpa suara. */
function buatSuara(src) {
  const a = new Audio(src);
  a.preload = "auto";
  a.volume = 0.8;
  return a;
}
const suaraBalik = { maju: buatSuara("audio/kertas-balik.mp3"), mundur: buatSuara("audio/kertas-balik-kiri.mp3") };
/* suara kertas selalu nyala saat halaman dibalik (tanpa tombol nyala/mati) */
function bunyiBalik(arah) {
  try {
    const a = arah < 0 ? suaraBalik.mundur : suaraBalik.maju;
    a.pause();
    a.currentTime = 0;
    const main = a.play();
    if (main && main.catch) main.catch(() => {});
  } catch {}
}
let antrean = 0;     // klik yang masuk saat lembaran masih dibalik, dijalankan sesudahnya

function lembaran(depan, belakang, kelasDaun) {
  const daun = document.createElement("div");
  daun.className = "flip__daun " + kelasDaun;
  const muka = document.createElement("div");
  const punggung = document.createElement("div");
  isiWadah(muka, depan, "flip__hal flip__muka");
  isiWadah(punggung, belakang, "flip__hal flip__punggung");
  daun.append(muka, punggung);
  $("#rdBuku").appendChild(daun);
  return daun;
}

function selesaiBalik(daun) {
  daun.remove();
  sedangBalik = false;
  gambar();
  if (antrean) { const arah = antrean; antrean = 0; geser(arah); }
}

function geser(arah) {
  const baru = posisi + arah;
  if (baru < 0 || baru > posisiTerakhir()) return;
  if (sedangBalik) { antrean = arah; return; }

  bunyiBalik(arah);
  const kurangiGerak = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (kurangiGerak) { posisi = baru; gambar(); return; }

  const [kiriLama, kananLama] = isiTampil();
  posisi = baru;
  const [kiriBaru, kananBaru] = isiTampil();
  sedangBalik = true;

  let daun, sudut;
  if (layarKecil.matches) {
    /* HP: satu halaman. Maju: halaman lama terangkat ke kiri. Mundur: halaman baru turun dari kiri. */
    if (arah > 0) {
      gambar();
      daun = lembaran(kananLama, null, "flip__daun--hp");
      sudut = "rotateY(-180deg)";
    } else {
      gambar("kanan");
      daun = lembaran(kananBaru, null, "flip__daun--hp flip__daun--masuk");
      sudut = "rotateY(0deg)";
    }
  } else if (arah > 0) {
    /* lembaran kanan dibalik ke kiri: depannya halaman kanan lama, belakangnya halaman kiri baru */
    gambar("kiri");
    daun = lembaran(kananLama, kiriBaru, "flip__daun--kanan");
    sudut = "rotateY(-180deg)";
  } else {
    /* lembaran kiri dibalik ke kanan: depannya halaman kiri lama, belakangnya halaman kanan baru */
    gambar("kanan");
    daun = lembaran(kiriLama, kananBaru, "flip__daun--kiri");
    sudut = "rotateY(180deg)";
  }

  daun.getBoundingClientRect();   // pastikan posisi awal tergambar dulu sebelum mulai berputar
  daun.classList.add("is-jalan");
  daun.style.transform = sudut;
  let beres = false;
  const akhiri = () => { if (!beres) { beres = true; selesaiBalik(daun); } };
  daun.addEventListener("transitionend", (e) => { if (e.propertyName === "transform") akhiri(); });
  setTimeout(akhiri, LAMA_BALIK + 150);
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

  /* muat semua gambar halaman lebih dulu supaya tidak muncul telat saat halaman dibalik */
  bukuIni.halaman.forEach((h) => { if (h && h.gambar) { const img = new Image(); img.src = h.gambar; } });
  if (bukuIni.sampul) { const img = new Image(); img.src = bukuIni.sampul; }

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

  if (window.SelesaiBaca) {
    SelesaiBaca.siapkan(bukuIni);
    if (!modeLomba && state.progres[bukuIni.id] >= totalHalaman()) SelesaiBaca.tampilkan(false);
  }

  /* saat lomba semua pemain mulai dari halaman pertama */
  if (modeLomba) delete state.progres[bukuIni.id];
  const tersimpan = state.progres[bukuIni.id];
  posisi = tersimpan !== undefined && tersimpan < totalHalaman() ? posisiDariHalaman(tersimpan) : 0;
  /* A+ A- cuma berguna kalau buku punya teks terpisah. Buku yang tulisannya menyatu
     dengan gambar (kolom teks kosong di sheet) tidak menampilkan tombolnya. */
  const adaTeks = bukuIni.halaman.some((h) => String(typeof h === "string" ? h : (h && h.teks) || "").trim() !== "");
  $(".reader__font").hidden = !adaTeks;
  aturUkuran(ukuranHuruf);
  gambar();
}

$("#rdPrev").addEventListener("click", () => geser(-1));
$("#rdNext").addEventListener("click", () => geser(1));
$("#fontDown").addEventListener("click", () => aturUkuran(ukuranHuruf - 0.1));
$("#fontUp").addEventListener("click", () => aturUkuran(ukuranHuruf + 0.1));
$("#rdBuku").addEventListener("click", (e) => {
  if (e.target.closest("[data-selesai]") && window.SelesaiBaca) SelesaiBaca.tampilkan(true);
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
