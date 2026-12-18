/* =========================================================
   RUBAKI · js/arena.js
   Halaman Arena Ruba, dua cara bermain:
   - Main Sendiri: semua permainan (7 kuis, Puncak, 6 permainan mini) dimainkan sendiri,
     skor terbaik masuk papan peringkat (permainan.html).
   - Main Bareng: siapa saja (orang tua, guru, panitia) bisa jadi host tanpa PIN. Host mencentang
     beberapa permainan jadi satu rangkaian lalu membuka layar depan (kuis.html?layar=KODE&paket=id1,id2,...).
     Kode lomba dibuat acak dan perangkat yang membukanya tercatat sebagai host di Firestore.
     Puncak punya layar depannya sendiri.
   arena.html?mode=bareng langsung membuka tab Main Bareng.
   ========================================================= */
(function () {
  const $ = (s) => document.querySelector(s);
  const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };
  const KODE_OK = /^[A-Z0-9]{4,12}$/;
  /* pindah ke layar kuis/lomba: musik latar diredupkan dulu (js/musik.js), tidak putus mendadak */
  const pindahHalaman = (alamat) => { if (window.RubakiMusik) window.RubakiMusik.redupLaluPindah(alamat); else location.href = alamat; };
  const terbaik = (id) => { try { return JSON.parse(localStorage.getItem("rubaki:terbaik-" + id)) || 0; } catch { return 0; } };

  /* gambar Ruba untuk kartu permainan mini */
  const IKON_GAME = { eja: "anak-sekolah", hari: "santai", beda: "petualang", labirin: "pustakawan", pasang: "pendongeng", dandan: "batik", tangkap: "santai", ingat: "batik", rapikan: "pustakawan", bayangan: "petualang", misi: "pramuka" };
  const RINGKAS_GAME = {
    eja: "Huruf-hurufnya teracak. Susun jadi nama benda dari cerita.",
    hari: "Urutkan gambar cerita dari awal sampai akhir.",
    beda: "Ada banyak Ruba kembar. Temukan satu yang berbeda!",
    labirin: "Bantu Ruba melewati labirin sampai ke rak buku.",
    pasang: "Buka dua kartu sekaligus dan cari sampul buku yang kembar.",
    dandan: "Pilih baju, warna bulu, dan aksesori. Di event, Ruba-mu ikut parade!",
    tangkap: "Buku berjatuhan dari langit. Tangkap 15 buku, tapi hindari batunya!",
    ingat: "Tombol menyala berurutan. Ingat dan ulangi, makin lama makin panjang.",
    rapikan: "Buku berantakan di meja. Masukkan ke rak dari nomor terkecil.",
    bayangan: "Ada bayangan Ruba. Tebak Ruba yang mana pemiliknya.",
    misi: "Buku perpustakaan hilang! Ikuti jejaknya di taman, rapikan rak, lalu layani teman yang mau pinjam."
  };
  const KUIS = Object.entries(PAKET_KUIS).map(([id, p]) => ({ id, judul: p.judul, ikon: p.ikon, ringkas: p.ringkas, jenis: `Kuis · ${p.soal.length} soal` }));
  const GAME = Object.keys(IKON_GAME).map((id) => ({ id, judul: RubaMain.GAME[id].judul, ikon: `img/ruba/badan/${IKON_GAME[id]}-depan.png`, ringkas: RINGKAS_GAME[id], jenis: "Permainan" }));
  const PUNCAK = { id: "puncak", judul: "Puncak Petualangan", ikon: "img/ruba/badan/pesta-peluncuran-depan.png", ringkas: "Baca satu buku sampai tamat dan jawab kuisnya. Ruba-mu naik batu demi batu ke puncak.", jenis: "Baca" };

  /* Thumbnail adegan: potongan isi permainan (huruf, buku jatuh, rak, labirin, dan seterusnya)
     dengan gambar Ruba dari aset Gemini. Ukurannya ikut wadah (container query), jadi bisa kecil di daftar pilih. */
  const R_IMG = (baju, kelas, siluet) => { const i = el("img", "adg__ruba " + (kelas || "")); i.src = `img/ruba/badan/${baju}-depan.png`; i.alt = ""; if (siluet) i.classList.add("adg__siluet"); return i; };
  /* isi berupa emoji diganti ikon vektor buatan sendiri (js/ikon-arena.js) */
  const potong = (kelas, isi, gaya) => { const ik = window.IKON_ARENA && window.IKON_ARENA[isi]; const e = el("span", kelas, ik ? "" : isi); if (ik) e.innerHTML = ik; if (gaya) Object.entries(gaya).forEach(([k, v]) => e.style.setProperty(k, v)); return e; };
  const ADEGAN = {
    eja: (a) => { const b = el("div", "adg__baris"); ["K", "U", "B", "U"].forEach((h, i) => b.append(potong("adg__huruf", h, { "--r": (i % 2 ? 6 : -6) + "deg" }))); a.append(R_IMG("anak-sekolah", "adg__ruba--kiri"), b); },
    hari: (a) => { const b = el("div", "adg__baris"); [["🌅", 2], ["🏫", 3], ["🌙", 1]].forEach(([e, n]) => { const k = potong("adg__kartu", e); k.append(potong("adg__no", String(n))); b.append(k); }); a.append(b); },
    beda: (a) => { const g = el("div", "adg__kisi"); ["petualang", "petualang", "santai", "petualang"].forEach((o) => g.append(R_IMG(o))); a.append(g, potong("adg__lup", "🔍")); },
    labirin: (a) => {
      const m = el("div", "adg__labirin");
      "1101 0001 0111 0100".split(" ").forEach((baris) => [...baris].forEach((c) => m.append(potong("adg__sel" + (c === "1" ? " adg__sel--dinding" : "")))));
      a.append(m, R_IMG("pustakawan", "adg__ruba--pojok"), potong("adg__tujuan", "📚"));
    },
    pasang: (a) => { const b = el("div", "adg__baris"); ["📕", "", "📕", ""].forEach((e) => b.append(potong("adg__kartu" + (e ? "" : " adg__kartu--tutup"), e || "?"))); a.append(b); },
    dandan: (a) => { const w = el("div", "adg__warna"); ["#E9761A", "#8E9AAF", "#B9763A", "#F2E6D0"].forEach((c) => w.append(potong("adg__bulat", "", { "--w": c }))); a.append(R_IMG("batik"), w, potong("adg__topi", "🎀")); },
    tangkap: (a) => { a.classList.add("adg--langit"); [["📘", "18%", "12%"], ["📕", "52%", "34%"], ["🪨", "80%", "8%"]].forEach(([e, x, y]) => a.append(potong("adg__jatuh", e, { left: x, top: y }))); a.append(R_IMG("santai", "adg__ruba--bawah")); },
    ingat: (a) => { const g = el("div", "adg__simon"); ["📚", "🌙", "⭐", "🍎"].forEach((e, i) => g.append(potong("adg__tombol adg__tombol--" + i + (i === 2 ? " nyala" : ""), e))); a.append(g); },
    rapikan: (a) => { const r = el("div", "adg__rak"); [1, 2, 3, 4, 5].forEach((n, i) => r.append(potong("adg__punggung", String(n), { "--w": ["#2F63A8", "#D2691E", "#2E8B57", "#B03A48", "#7A5AA6"][i], "--t": 60 + ((n * 37) % 30) + "%" }))); a.append(r); },
    bayangan: (a) => { a.append(R_IMG("petualang", "", true), potong("adg__tanya", "?")); },
    misi: (a) => { const b = el("div", "adg__baris adg__baris--misi"); [["🌳", "1"], ["📚", "2"], ["🧒", "3"]].forEach(([e, n]) => { const k = potong("adg__langkah", e); k.append(potong("adg__no", n)); b.append(k); }); a.append(R_IMG("pramuka", "adg__ruba--kiri"), b); },
    /* Ruba tanpa ekor di kiri, satu ekor PNG di kanan dengan tanda tanya di atasnya */
    "tebak-ekor": (a) => {
      const r = el("img", "adg__ruba adg__ruba--tanpaekor"); r.src = "img/lomba/ruba-tanpa-ekor.png"; r.alt = "";
      /* ekornya tidak diperlihatkan: bentuknya diisi pola kotak-kotak transparan, jadi jawabannya tetap rahasia */
      const e = el("span", "adg__ekor adg__ekor--kosong");
      a.append(r, e, potong("adg__tanya adg__tanya--ekor", "?"));
    },
    "kuis-kilat": (a) => { const g = el("div", "adg__abcd"); "ABCD".split("").forEach((h, i) => g.append(potong("adg__tombol adg__tombol--" + i, h))); a.append(potong("adg__gelembung", "?"), g, potong("adg__kilat", "⚡")); },
    "benar-salah": (a) => { a.append(R_IMG("pendongeng", "adg__ruba--kiri"), potong("adg__gelembung adg__gelembung--kanan", "…")); const b = el("div", "adg__bs"); b.append(potong("adg__bs-k adg__bs-k--b", "✔"), potong("adg__bs-k adg__bs-k--s", "✘")); a.append(b); },
    "susun-cerita": (a) => { const b = el("div", "adg__baris"); [["🐢", 2], ["🌱", 3], ["🏪", 1]].forEach(([e, n]) => { const k = potong("adg__kartu", e); k.append(potong("adg__no", String(n))); b.append(k); }); a.append(b); },
    "siapa-bilang": (a) => { a.append(potong("adg__gelembung adg__gelembung--atas", "“…”")); const b = el("div", "adg__baris adg__baris--bawah"); ["🐢", "🐰", "🦆"].forEach((e) => b.append(potong("adg__tokoh", e))); a.append(b); },
    "kata-hilang": (a) => { const k = el("div", "adg__kalimat"); k.append(potong("", "Kura-kura ke "), potong("adg__kosong", "____")); const c = el("div", "adg__baris"); ["pasar", "laut"].forEach((t) => c.append(potong("adg__chip", t))); a.append(k, c); a.classList.add("adg--kolom"); },
    "tebak-sampul": (a) => { const b = potong("adg__sampul"); b.append(potong("adg__sampul-isi", "📕")); a.append(b, potong("adg__tanya", "?")); },
    puncak: (a) => { a.classList.add("adg--langit"); a.append(potong("adg__gunung"), potong("adg__bendera", "🚩")); [[14, 82], [28, 70], [42, 60], [56, 48], [68, 36]].forEach(([x, y]) => a.append(potong("adg__batu", "", { left: x + "%", top: y + "%" }))); a.append(R_IMG("pesta-peluncuran", "adg__ruba--naik")); }
  };
  function adegan(id) {
    if (!ADEGAN[id]) return null;
    const a = el("div", "adg adg--" + id); a.setAttribute("aria-hidden", "true");
    ADEGAN[id](a);
    return a;
  }

  function kartu(item, aksi) {
    const li = el("li", "arena-k");
    const gbr = el("div", "arena-k__gambar");
    const adg = adegan(item.id);
    if (adg) gbr.append(adg);
    else {
      const img = el("img"); img.src = item.ikon; img.alt = ""; img.loading = "lazy"; gbr.append(img);
      if (item.id === "tebak-ekor") img.classList.add("arena-k__rahasia"); /* jawabannya ekor, jadi ikonnya disamarkan */
    }
    const badan = el("div", "arena-k__badan");
    if (item.jenis) badan.append(el("span", "chip arena-k__chip", item.jenis));
    badan.append(el("h3", "arena-k__judul", item.judul), el("p", "arena-k__isi", item.ringkas));
    const skor = terbaik(item.id);
    if (skor) badan.append(el("p", "arena-k__terbaik", `Terbaikmu ${skor}`));
    /* level dan bintang yang sudah dikumpulkan (js/level.js) */
    if (window.RubaLevel && RubaMain.BERLEVEL && RubaMain.BERLEVEL.includes(item.id)) {
      const lv = RubaLevel.levelTerbuka(item.id), bin = RubaLevel.totalBintang(item.id);
      const p = el("p", "arena-k__level");
      p.setAttribute("aria-label", `Level ${lv} terbuka, ${bin} dari ${RubaLevel.MAKS * 3} bintang`);
      p.append(el("span", "arena-k__lv", `Level ${lv}`));
      const b = el("span", "arena-k__bin");
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.5 2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="currentColor"/></svg>';
      b.append(document.createTextNode(`${bin}/${RubaLevel.MAKS * 3}`));
      p.append(b);
      badan.append(p);
    }
    const kaki = el("div", "arena-k__kaki"); aksi.forEach((a) => kaki.append(a)); badan.append(kaki);
    li.append(gbr, badan);
    return li;
  }
  const tautan = (teks, href, kelas, ikon) => {
    const a = el("a", "btn " + kelas); a.href = href;
    if (ikon) a.innerHTML = `<svg aria-hidden="true" width="18" height="18"><use href="${ikon}"/></svg>`;
    a.append(document.createTextNode(teks)); return a;
  };

  /* ---------- Main Sendiri ---------- */
  [PUNCAK, ...KUIS, ...GAME].forEach((x) => {
    const href = x.id === "puncak" ? "detail.html?id=aku-sayang-ibu&lomba=SOLO" : `permainan.html?game=${x.id}`;
    const aksi = [tautan("Main", href, "btn--primary arena-k__tombol")];
    if (x.id !== "dandan") aksi.push(tautan("Papan peringkat", `permainan.html?game=${x.id === "puncak" ? "puncak" : x.id}&papan=1`, "btn--ghost arena-k__tombol arena-k__tombol--kecil", "#i-sinyal"));
    $("#daftarSendiri").append(kartu(x, aksi));
  });

  /* ---------- Main Bareng: pilih rangkaian ---------- */
  const dipilih = [];
  const SEMUA_PILIH = [...KUIS, PUNCAK, ...GAME];
  const judulPilih = (id) => (SEMUA_PILIH.find((x) => x.id === id) || { judul: id }).judul;
  SEMUA_PILIH.forEach((x) => {
    const li = el("li", "arena-pilih__item");
    const label = el("label");
    const cek = el("input"); cek.type = "checkbox"; cek.value = x.id;
    const no = el("span", "arena-pilih__no");
    let img = adegan(x.id);
    if (img) { const w = el("span", "arena-pilih__adg"); w.append(img); img = w; }
    else { img = el("img"); img.src = x.ikon; img.alt = ""; if (x.id === "tebak-ekor") img.classList.add("arena-k__rahasia"); }
    const teks = el("span", "arena-pilih__teks"); teks.append(el("b", "", x.judul), el("small", "", x.jenis));
    label.append(cek, no, img, teks); li.append(label);
    cek.addEventListener("change", () => {
      const i = dipilih.indexOf(x.id);
      if (cek.checked && i < 0) dipilih.push(x.id); else if (!cek.checked && i >= 0) dipilih.splice(i, 1);
      segarPilihan();
    });
    $("#daftarPilih").append(li);
  });
  function segarPilihan() {
    document.querySelectorAll(".arena-pilih__item").forEach((li) => {
      const id = li.querySelector("input").value, k = dipilih.indexOf(id);
      li.querySelector(".arena-pilih__no").textContent = k >= 0 ? k + 1 : "";
      li.classList.toggle("dipilih", k >= 0);
    });
    const nama = dipilih.map(judulPilih);
    $("#urutanPilih").textContent = nama.length ? "Urutan " + nama.join(", lalu ") + "." : "Belum ada permainan yang dipilih.";
    $("#bukaRangkaian").disabled = !dipilih.length;
    $("#pilihSemua").textContent = dipilih.length === SEMUA_PILIH.length ? "Kosongkan pilihan" : "Pilih semua";
  }
  /* centang semua sekaligus (urutan mengikuti daftar), atau kosongkan kalau semua sudah tercentang */
  $("#pilihSemua").addEventListener("click", () => {
    const semua = dipilih.length === SEMUA_PILIH.length;
    dipilih.length = 0;
    if (!semua) SEMUA_PILIH.forEach((x) => dipilih.push(x.id));
    document.querySelectorAll(".arena-pilih__item input").forEach((c) => { c.checked = !semua; });
    segarPilihan();
  });
  /* kode acak untuk layar depan, tanpa huruf yang mirip angka (O, I, L) */
  const kodeBaru = () => { const h = "ABCDEFGHJKMNPQRSTUVWXYZ"; return "RB" + h[Math.floor(Math.random() * h.length)] + String(Math.floor(100 + Math.random() * 900)); };
  /* pengaturan lomba dikemas pendek, misalnya n5.w15.a1.b12345, lalu disimpan di sesi oleh layar depan */
  const aturTeks = () => {
    const v = (nama) => +(document.querySelector(`input[name="${nama}"]:checked`) || {}).value || 0;
    const bagian = [];
    if (v("aturJumlah")) bagian.push("n" + v("aturJumlah"));
    if (v("aturWaktu")) bagian.push("w" + v("aturWaktu"));
    if (v("aturGame")) bagian.push("g" + v("aturGame"));
    if ($("#aturAcak").checked) bagian.push("a1");
    if ($("#aturAcakJawab").checked) bagian.push("j1");
    if (bagian.some((x) => x[0] === "a" || x[0] === "j")) bagian.push("b" + (1 + Math.floor(Math.random() * 2e9)));
    return bagian.join(".");
  };
  /* pilihan pil di Pengaturan lomba: sorotan oranye meluncur ke pilihan yang diketuk.
     Posisinya dihitung ulang saat ukuran berubah (panel baru terlihat, layar diputar, teks membungkus). */
  document.querySelectorAll(".pil").forEach((pil) => {
    const sorot = pil.querySelector(".pil__sorot");
    const geser = () => {
      const c = pil.querySelector("input:checked"); if (!c) return;
      const o = c.parentElement;
      sorot.style.width = o.offsetWidth + "px"; sorot.style.height = o.offsetHeight + "px";
      sorot.style.transform = `translate(${o.offsetLeft}px, ${o.offsetTop}px)`;
    };
    pil.addEventListener("change", (e) => {
      geser();
      const o = e.target.parentElement; o.classList.remove("pil__opsi--pop"); void o.offsetWidth; o.classList.add("pil__opsi--pop");
    });
    if ("ResizeObserver" in window) new ResizeObserver(geser).observe(pil);
    geser();
    requestAnimationFrame(() => pil.classList.add("pil--siap")); /* posisi awal tanpa animasi meluncur */
  });
  $("#bukaRangkaian").addEventListener("click", () => {
    if (!dipilih.length) return;
    const atur = aturTeks();
    pindahHalaman(`kuis.html?layar=${kodeBaru()}&paket=${dipilih.join(",")}${atur ? "&atur=" + atur : ""}`);
  });

  /* ---------- host: wajib masuk dengan Google (js/akun.js) ---------- */
  const A = window.RubakiAkun;
  function segarHost() {
    if (!document.getElementById("hostMasuk")) return; /* sudah pindah halaman */
    const ok = A.host();
    $("#hostMasuk").hidden = ok;
    $("#hostPilih").hidden = !ok; $("#hostPuncak").hidden = !ok; $("#hostAkun").hidden = !ok;
    if (ok) $("#hostNama").textContent = A.nama();
    else if (!$("#hostMasukIsi .masuk-host")) $("#hostMasukIsi").replaceChildren(A.kotakMasuk({ berhasil: segarHost }));
    segarkan();
  }
  A.siap().then(() => { segarHost(); A.pantau(segarHost); })
    .catch(() => { $("#hostMasukIsi").replaceChildren(el("p", "arena-blok__sub", "Belum tersambung ke internet. Cek koneksi, lalu muat ulang halaman ini.")); });
  $("#hostKeluar").addEventListener("click", async () => {
    $("#hostKeluar").disabled = true;
    try { await A.keluar(); } catch { /* abaikan */ }
    $("#hostKeluar").disabled = false;
  });

  /* ---------- tab ---------- */
  const tab = [$("#tabSendiri"), $("#tabBareng")], panel = [$("#panelSendiri"), $("#panelBareng")];
  function pilihTab(i, fokus) {
    tab.forEach((t, k) => { t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; panel[k].hidden = k !== i; });
    if (fokus) tab[i].focus();
    try { history.replaceState(null, "", i ? "?mode=bareng" : location.pathname); } catch { /* abaikan */ }
  }
  tab.forEach((t, i) => {
    t.addEventListener("click", () => pilihTab(i));
    t.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); pilihTab(1 - i, true); } });
  });
  if (new URLSearchParams(location.search).get("mode") === "bareng") pilihTab(1);

  /* masuk dengan kode: cek dulu lomba kuis, kalau tidak ada anggap lomba Puncak */
  $("#formKode").addEventListener("submit", async (e) => {
    e.preventDefault();
    const kode = $("#isiKode").value.trim().toUpperCase().replace(/\s+/g, "");
    if (!KODE_OK.test(kode)) { $("#errKode").textContent = "Kodenya 4 sampai 12 huruf atau angka, tanpa spasi."; return; }
    $("#errKode").textContent = "";
    let ke = `lomba.html?kode=${kode}`;
    try { if (await window.KuisServer.ambil(kode)) ke = `kuis.html?kode=${kode}`; } catch { /* tanpa internet: coba halaman lomba */ }
    pindahHalaman(ke);
  });

  /* lomba yang dibuka dari perangkat ini, diperbarui tiap 20 detik. Lomba host lain tidak ditampilkan,
     supaya kelas atau keluarga lain tidak kedatangan pemain asing; pemain masuk lewat QR atau kode. */
  const judulSesi = (x) => {
    if (x.jenis === "puncak") return "Puncak Petualangan";
    const ids = String(x.paket || "").split(",");
    return ids.length > 1 ? "Main Bareng RUBAKI" : judulPilih(ids[0]);
  };
  async function segarkan() {
    let daftar = [];
    try { daftar = (await window.KuisServer.yangDibuka()).filter((x) => x.host && x.host === window.KuisServer.uid); } catch { return; }
    $("#blokBuka").hidden = daftar.length === 0;
    const ul = $("#daftarBuka"); ul.innerHTML = "";
    daftar.slice(0, 8).forEach((x) => {
      const li = el("li", "arena-buka__item");
      const teks = el("div");
      teks.append(el("b", "", judulSesi(x)), el("span", "", `Kode ${x.kode} · ${x.status === "lobi" ? "menunggu pemain" : "sedang berlangsung"}`));
      const aksi = el("div", "arena-buka__aksi");
      aksi.append(tautan("Kembali ke layar depan", x.jenis === "puncak" ? `lomba.html?layar=${x.kode}` : `kuis.html?layar=${x.kode}&paket=${x.paket || ""}`, "btn--primary"));
      const tutup = el("button", "btn btn--ghost arena-buka__tutup", "Tutup lomba"); tutup.type = "button";
      tutup.addEventListener("click", async () => {
        if (!confirm(`Tutup lomba ${x.kode}? Pemain tidak bisa ikut lagi dan lombanya hilang dari daftar ini.`)) return;
        tutup.disabled = true; tutup.textContent = "Menutup…";
        try { await window.KuisServer.tutup(x.kode); li.classList.add("is-tutup"); setTimeout(segarkan, 350); }
        catch { tutup.disabled = false; tutup.textContent = "Tutup lomba"; alert("Belum bisa menutup. Cek internet, lalu coba lagi."); }
      });
      aksi.append(tutup);
      li.append(el("span", "arena-buka__titik"), teks, aksi);
      ul.append(li);
    });
  }
  segarkan();
  setInterval(() => { if (!document.hidden) segarkan(); }, 20000);
})();
