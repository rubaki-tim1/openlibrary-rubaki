/* =========================================================
   RUBAKI · js/arena.js
   Halaman Arena Ruba, dua cara bermain:
   - Main Sendiri: semua permainan (7 kuis, Puncak, 6 permainan mini) dimainkan sendiri,
     skor terbaik masuk papan peringkat (permainan.html).
   - Main Bareng di Event: host mencentang beberapa permainan jadi satu rangkaian lalu membuka
     layar depan (kuis.html?layar=KODE&paket=id1,id2,...). Puncak punya layar depannya sendiri.
   arena.html?mode=bareng langsung membuka tab Main Bareng.
   ========================================================= */
(function () {
  const $ = (s) => document.querySelector(s);
  const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };
  const KODE_OK = /^[A-Z0-9]{4,12}$/;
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
    misi: "Quest tiga tahap: cari buku hilang, antar ke rak, lalu hitung pengunjung."
  };
  const KUIS = Object.entries(PAKET_KUIS).map(([id, p]) => ({ id, judul: p.judul, ikon: p.ikon, ringkas: p.ringkas, jenis: `Kuis · ${p.soal.length} soal` }));
  const GAME = Object.keys(IKON_GAME).map((id) => ({ id, judul: RubaMain.GAME[id].judul, ikon: `img/ruba/badan/${IKON_GAME[id]}-depan.png`, ringkas: RINGKAS_GAME[id], jenis: "Permainan" }));
  const PUNCAK = { id: "puncak", judul: "Puncak Petualangan", ikon: "img/ruba/badan/pesta-peluncuran-depan.png", ringkas: "Baca satu buku sampai tamat dan jawab kuisnya. Ruba-mu naik batu demi batu ke puncak.", jenis: "Baca" };

  function kartu(item, aksi) {
    const li = el("li", "arena-k");
    const gbr = el("div", "arena-k__gambar"); const img = el("img"); img.src = item.ikon; img.alt = ""; img.loading = "lazy"; gbr.append(img);
    if (item.id === "tebak-ekor") img.classList.add("arena-k__rahasia"); /* jawabannya ekor, jadi ikonnya disamarkan */
    const badan = el("div", "arena-k__badan");
    if (item.jenis) badan.append(el("span", "chip arena-k__chip", item.jenis));
    badan.append(el("h3", "arena-k__judul", item.judul), el("p", "arena-k__isi", item.ringkas));
    const skor = terbaik(item.id);
    if (skor) badan.append(el("p", "arena-k__terbaik", `Terbaikmu ${skor}`));
    const kaki = el("div", "arena-k__kaki"); aksi.forEach((a) => kaki.append(a)); badan.append(kaki);
    li.append(gbr, badan);
    return li;
  }
  const tautan = (teks, href, kelas) => { const a = el("a", "btn " + kelas, teks); a.href = href; return a; };

  /* ---------- Main Sendiri ---------- */
  [PUNCAK, ...KUIS, ...GAME].forEach((x) => {
    const href = x.id === "puncak" ? "detail.html?id=aku-sayang-ibu&lomba=SOLO" : `permainan.html?game=${x.id}`;
    const aksi = [tautan("Main", href, "btn--primary arena-k__tombol")];
    if (x.id !== "dandan") aksi.push(tautan("Papan peringkat", `permainan.html?game=${x.id === "puncak" ? "puncak" : x.id}&papan=1`, "btn--ghost arena-k__tombol arena-k__tombol--kecil"));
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
    const img = el("img"); img.src = x.ikon; img.alt = "";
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
    const v = (id) => +$("#" + id).value || 0;
    const bagian = [];
    if (v("aturJumlah")) bagian.push("n" + v("aturJumlah"));
    if (v("aturWaktu")) bagian.push("w" + v("aturWaktu"));
    if (v("aturGame")) bagian.push("g" + v("aturGame"));
    if ($("#aturAcak").checked) bagian.push("a1");
    if ($("#aturAcakJawab").checked) bagian.push("j1");
    if (bagian.some((x) => x[0] === "a" || x[0] === "j")) bagian.push("b" + (1 + Math.floor(Math.random() * 2e9)));
    return bagian.join(".");
  };
  $("#bukaRangkaian").addEventListener("click", () => {
    if (!dipilih.length) return;
    const atur = aturTeks();
    location.href = `kuis.html?layar=${kodeBaru()}&paket=${dipilih.join(",")}${atur ? "&atur=" + atur : ""}`;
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
    location.href = ke;
  });

  /* lomba yang sedang dibuka, diperbarui tiap 20 detik */
  const judulSesi = (x) => {
    if (x.jenis === "puncak") return "Puncak Petualangan";
    const ids = String(x.paket || "").split(",");
    return ids.length > 1 ? "Main Bareng RUBAKI" : judulPilih(ids[0]);
  };
  async function segarkan() {
    let daftar = [];
    try { daftar = await window.KuisServer.yangDibuka(); } catch { return; }
    $("#blokBuka").hidden = daftar.length === 0;
    const ul = $("#daftarBuka"); ul.innerHTML = "";
    daftar.slice(0, 8).forEach((x) => {
      const li = el("li", "arena-buka__item");
      const teks = el("div");
      teks.append(el("b", "", judulSesi(x)), el("span", "", `Kode ${x.kode} · ${x.status === "lobi" ? "menunggu pemain" : "sedang berlangsung"}`));
      li.append(el("span", "arena-buka__titik"), teks, tautan("Ikut", x.jenis === "puncak" ? `lomba.html?kode=${x.kode}` : `kuis.html?kode=${x.kode}`, "btn--primary"));
      ul.append(li);
    });
  }
  segarkan();
  setInterval(() => { if (!document.hidden) segarkan(); }, 20000);
})();

/* ---------- Main Sendiri terkunci sampai event Peluncuran RUBAKI selesai; host (sudah isi PIN) tetap bisa mencoba ---------- */
(function () {
  const BUKA = new Date("2026-12-14T21:00:00+07:00");
  const terkunci = () => Date.now() < BUKA.getTime() && !(window.KunciHost && KunciHost.sudah());
  function terapkan() {
    const kunci = terkunci();
    document.getElementById("panelSendiri").classList.toggle("is-terkunci", kunci);
    let info = document.getElementById("infoKunci");
    if (kunci && !info) {
      info = document.createElement("p"); info.id = "infoKunci"; info.className = "arena-kunci";
      info.textContent = "Permainan dibuka setelah event malam ini, Senin 14 Desember pukul 21.00. Ikuti dulu lombanya di layar depan, ya!";
      document.getElementById("daftarSendiri").before(info);
    } else if (!kunci && info) info.remove();
    document.querySelectorAll("#daftarSendiri a.btn").forEach((a) => {
      if (kunci) { a.dataset.href = a.dataset.href || a.getAttribute("href"); a.removeAttribute("href"); a.setAttribute("aria-disabled", "true"); }
      else if (a.dataset.href) { a.setAttribute("href", a.dataset.href); a.removeAttribute("aria-disabled"); }
    });
  }
  terapkan();

  /* Main Bareng: tombol host, PIN, lalu pilihan permainan */
  function bukaHost() {
    document.getElementById("hostKunci").hidden = true;
    document.getElementById("hostPilih").hidden = false;
    document.getElementById("hostPuncak").hidden = false;
    terapkan();
  }
  if (window.KunciHost && KunciHost.sudah()) bukaHost();
  document.getElementById("masukHost").addEventListener("click", () => {
    KunciHost.minta().then(bukaHost);
  });
})();
