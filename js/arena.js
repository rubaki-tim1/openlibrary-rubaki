/* =========================================================
   RUBAKI · js/arena.js
   Halaman Arena Ruba: masuk lomba dengan kode, daftar lomba yang sedang dibuka,
   kartu lomba layar besar (untuk panitia), dan kartu permainan main sendiri.
   ========================================================= */
(function () {
  const $ = (s) => document.querySelector(s);
  const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };
  const KODE_OK = /^[A-Z0-9]{4,12}$/;

  /* Lomba Puncak Petualangan jalan di lomba.html, sisanya mesin kuis di kuis.html */
  const LOMBA = [
    { id: "puncak", judul: "Puncak Petualangan", ikon: "img/ruba/badan/pesta-peluncuran-depan.png",
      ringkas: "Baca buku di HP. Tiap halaman yang selesai dibaca, Ruba-mu melompat satu batu menuju puncak bukit.", jenis: "Baca cepat" },
    ...Object.entries(PAKET_KUIS).map(([id, p]) => ({ id, judul: p.judul, ikon: p.ikon, ringkas: p.ringkas, jenis: `${p.soal.length} soal` }))
  ];
  const MAIN = [
    { id: "eja", judul: "Eja Bareng Ruba", ikon: "img/ruba/badan/anak-sekolah-depan.png", ringkas: "Huruf-hurufnya teracak. Susun jadi nama benda dari cerita." },
    { id: "hari", judul: "Susun Hari Lucu", ikon: "img/ruba/badan/santai-depan.png", ringkas: "Urutkan gambar cerita dari awal sampai akhir." },
    { id: "beda", judul: "Cari yang Beda", ikon: "img/ruba/badan/petualang-depan.png", ringkas: "Ada banyak Ruba kembar. Temukan satu yang berbeda!" },
    { id: "labirin", judul: "Jalan Ruba ke Rak Buku", ikon: "img/ruba/badan/pustakawan-depan.png", ringkas: "Bantu Ruba melewati labirin sampai ke rak buku." },
    { id: "pasang", judul: "Pasangkan Sampul", ikon: "img/ruba/badan/pendongeng-depan.png", ringkas: "Buka dua kartu sekaligus dan cari sampul buku yang kembar." },
    { id: "dandan", judul: "Dandani Ruba", ikon: "img/ruba/badan/batik-depan.png", ringkas: "Pilih baju, warna bulu, dan aksesori. Simpan gambarnya!" }
  ];

  /* kode acak untuk layar depan, tanpa huruf yang mirip angka (O, I, L) */
  const kodeBaru = () => { const h = "ABCDEFGHJKMNPQRSTUVWXYZ"; return "RB" + h[Math.floor(Math.random() * h.length)] + String(Math.floor(100 + Math.random() * 900)); };
  const urlLayar = (id) => (id === "puncak" ? "lomba.html?layar=" : `kuis.html?layar=${kodeBaru()}&paket=${id}`);
  const urlIkut = (x) => (x.jenis === "puncak" ? `lomba.html?kode=${x.kode}` : `kuis.html?kode=${x.kode}`);

  function kartu(item, aksi) {
    const li = el("li", "arena-k");
    const gbr = el("div", "arena-k__gambar"); const img = el("img"); img.src = item.ikon; img.alt = ""; img.loading = "lazy"; gbr.append(img);
    const badan = el("div", "arena-k__badan");
    if (item.jenis) badan.append(el("span", "chip arena-k__chip", item.jenis));
    badan.append(el("h3", "arena-k__judul", item.judul), el("p", "arena-k__isi", item.ringkas));
    const kaki = el("div", "arena-k__kaki"); aksi.forEach((a) => kaki.append(a)); badan.append(kaki);
    li.append(gbr, badan);
    return li;
  }
  const tautan = (teks, href, kelas) => { const a = el("a", "btn " + kelas, teks); a.href = href; return a; };

  LOMBA.forEach((l) => {
    const buka = tautan("Buka di layar depan", "#", "btn--ghost arena-k__tombol");
    buka.addEventListener("click", (e) => { e.preventDefault(); location.href = urlLayar(l.id); });
    $("#daftarLomba").append(kartu(l, [buka]));
  });
  MAIN.forEach((m) => $("#daftarMain").append(kartu(m, [tautan("Main", `permainan.html?game=${m.id}`, "btn--primary arena-k__tombol")])));

  /* masuk dengan kode: cek dulu lomba kuis, kalau tidak ada anggap lomba Puncak */
  $("#formKode").addEventListener("submit", async (e) => {
    e.preventDefault();
    const kode = $("#isiKode").value.trim().toUpperCase().replace(/\s+/g, "");
    if (!KODE_OK.test(kode)) { $("#errKode").textContent = "Kodenya 4 sampai 12 huruf atau angka, tanpa spasi."; return; }
    $("#errKode").textContent = "";
    let ke = `lomba.html?kode=${kode}`;
    try { if (await window.KuisServer.ambil(kode)) ke = `kuis.html?kode=${kode}`; } catch { /* tanpa internet: coba halaman lomba */ }
    location.href = ke;
  });

  /* lomba yang sedang dibuka, diperbarui tiap 20 detik */
  async function segarkan() {
    let daftar = [];
    try { daftar = await window.KuisServer.yangDibuka(); } catch { return; }
    $("#blokBuka").hidden = daftar.length === 0;
    const ul = $("#daftarBuka"); ul.innerHTML = "";
    daftar.slice(0, 8).forEach((x) => {
      const judul = x.jenis === "puncak" ? "Puncak Petualangan" : (PAKET_KUIS[x.paket] || {}).judul || "Lomba";
      const li = el("li", "arena-buka__item");
      const teks = el("div");
      teks.append(el("b", "", judul), el("span", "", `Kode ${x.kode} · ${x.status === "lobi" ? "menunggu pemain" : "sedang berlangsung"}`));
      li.append(el("span", "arena-buka__titik"), teks, tautan("Ikut", urlIkut(x), "btn--primary"));
      ul.append(li);
    });
  }
  segarkan();
  setInterval(() => { if (!document.hidden) segarkan(); }, 20000);
})();
