/* =========================================================
   RUBAKI · js/peta.js
   Halaman Peta Petualangan (peta.html). Isi peta ada di data/peta.js.

   Yang disimpan di perangkat (localStorage "rubaki:peta", JSON):
     mulai  { idTahap: waktu }  kapan tahap terakhir dibuka dari peta
     lulus  { idTahap: waktu }  tahap yang sudah lulus (tidak bisa hilang lagi)
     buka   { idWilayah: waktu } wilayah yang gerbangnya sudah terbuka (tidak terkunci lagi walau progres baca dihapus)
     tamat  { idWilayah: waktu } wilayah yang kelima tahapnya lulus, hadiahnya sudah diberikan
   Hadiah: id lencana ditambahkan ke "rubaki-lencana", barang Dandani ke "rubaki:hadiah-dandan".

   Tahap lulus kalau levelnya sudah dapat minimal 1 bintang (window.RubaLevel dari js/level.js, atau langsung
   dari "rubaki:level-<game>" = {"b":[b1..b5]}), atau kalau permainannya selesai ("rubaki:selesai-<game>")
   setelah tahap itu dibuka dari peta. Cara kedua untuk permainan yang belum punya level.
   Buku tamat: halaman terakhir sudah dibuka ("rubaki-progres"[id] >= jumlah halaman), sama dengan js/event-hbn.js.
   ========================================================= */
(function () {
  const wadah = document.getElementById("peta");
  if (!wadah || typeof PETA === "undefined") return;
  const $ = (s) => document.querySelector(s);
  const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };
  const ambil = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } };
  const taruh = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* mode privat */ } };
  const gerakPelan = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const NAMA_GAME = {
    eja: "Eja Bareng Ruba", hari: "Susun Hari Lucu", beda: "Cari yang Beda", labirin: "Jalan ke Rak Buku",
    pasang: "Pasangkan Sampul", tangkap: "Tangkap Buku", ingat: "Ingat Urutan", rapikan: "Rapikan Rak",
    bayangan: "Tebak Bayangan", misi: "Misi Pustakawan"
  };
  /* gambar Ruba di tiap tahap, sama dengan baju di permainannya */
  const BAJU_GAME = { eja: "anak-sekolah", hari: "santai", beda: "petualang", labirin: "pustakawan", pasang: "pendongeng", tangkap: "santai", ingat: "batik", rapikan: "pustakawan", bayangan: "petualang", misi: "pramuka" };

  const data = Object.assign({ mulai: {}, lulus: {}, buka: {}, tamat: {} }, ambil("rubaki:peta", {}));
  const simpanData = () => taruh("rubaki:peta", data);

  /* ---------- status tahap ---------- */
  function bintang(game, level) {
    if (window.RubaLevel && typeof RubaLevel.bintang === "function") { try { return +RubaLevel.bintang(game, level) || 0; } catch { /* lanjut cara cadangan */ } }
    const d = ambil("rubaki:level-" + game, null);
    return d && Array.isArray(d.b) ? +d.b[level - 1] || 0 : 0;
  }
  const waktuSelesai = (game) => { try { return +localStorage.getItem("rubaki:selesai-" + game) || 0; } catch { return 0; } };
  const baru = []; /* tahap yang lulus sejak kunjungan terakhir, diberi animasi */
  PETA.forEach((w) => w.tahap.forEach((t) => {
    if (data.lulus[t.id]) return;
    const lewatLevel = bintang(t.game, t.level) >= 1;
    const lewatSelesai = data.mulai[t.id] && waktuSelesai(t.game) > data.mulai[t.id];
    if (lewatLevel || lewatSelesai) { data.lulus[t.id] = Date.now(); baru.push(t.id); }
  }));
  const lulus = (t) => !!data.lulus[t.id];
  const wilayahLulus = (w) => w.tahap.every(lulus);

  /* ---------- misi baca ---------- */
  let koleksi = null; /* null = belum dimuat, [] = gagal atau kosong */
  const progres = ambil("rubaki-progres", {}) || {};
  const tamatBuku = (b) => b.halaman && b.halaman.length && progres[b.id] != null && progres[b.id] >= b.halaman.length;
  function misiBaca(w) {
    if (!w.baca) return { perlu: 0, punya: 0, beres: true, buku: [], semuaJenjang: false };
    const bisaDibaca = (koleksi || []).filter((b) => b.halaman && b.halaman.length);
    const sejenjang = bisaDibaca.filter((b) => b.jenjang === w.jenjang);
    /* kalau Sheet belum punya buku jenjang ini, buku jenjang apa saja boleh */
    const semuaJenjang = koleksi !== null && !sejenjang.length;
    const daftar = semuaJenjang ? bisaDibaca : sejenjang;
    const punya = daftar.filter(tamatBuku).length;
    /* buku jenjang lain dihitung total, supaya satu buku tidak membuka semua gerbang sekaligus */
    const perlu = semuaJenjang ? PETA.slice(0, PETA.indexOf(w) + 1).reduce((n, x) => n + (x.baca || 0), 0) : w.baca;
    return { perlu, punya, beres: punya >= perlu, buku: daftar, semuaJenjang };
  }
  function wilayahBuka(i) {
    const w = PETA[i];
    if (i === 0 || data.buka[w.id]) return true;
    if (!wilayahLulus(PETA[i - 1])) return false;
    if (koleksi === null) return false;
    if (misiBaca(w).beres) { data.buka[w.id] = Date.now(); simpanData(); return true; }
    return false;
  }

  /* ---------- hadiah wilayah ---------- */
  function beriHadiah(w) {
    if (data.tamat[w.id]) return false;
    data.tamat[w.id] = Date.now();
    const lencana = ambil("rubaki-lencana", []) || [];
    if (lencana.indexOf(w.lencana) < 0) { lencana.push(w.lencana); taruh("rubaki-lencana", lencana); }
    const hadiah = ambil("rubaki:hadiah-dandan", []) || [];
    const kunci = w.hadiah.jenis + ":" + w.hadiah.id;
    if (hadiah.indexOf(kunci) < 0) { hadiah.push(kunci); taruh("rubaki:hadiah-dandan", hadiah); }
    simpanData();
    return true;
  }
  const namaLencana = (id) => { const l = typeof LENCANA !== "undefined" && LENCANA.find((x) => x.id === id); return l ? l.nama : id; };

  /* ---------- ucapan Ruba di atas peta ---------- */
  function ucap(teks) {
    const p = $("#petaUcap"); p.textContent = teks; p.hidden = false;
    p.classList.remove("is-muncul"); void p.offsetWidth; p.classList.add("is-muncul");
  }

  /* ---------- buka tahap ---------- */
  function mainTahap(t) {
    data.mulai[t.id] = Date.now(); simpanData();
    const alamat = `permainan.html?game=${encodeURIComponent(t.game)}&level=${t.level}&peta=${encodeURIComponent(t.id)}`;
    if (window.RubakiMusik) window.RubakiMusik.redupLaluPindah(alamat); else location.href = alamat;
  }

  /* ---------- jalur berkelok: titik tahap kiri-kanan, garis putus-putus di belakangnya ----------
     HP: jalur menurun ke bawah. Layar lebar: jalur mendatar naik-turun, supaya peta tidak terlalu panjang. */
  const lebar = matchMedia("(min-width: 760px)");
  const POSISI_TEGAK = [24, 70, 28, 72, 38];         /* x tiap tahap (persen), y = baris ke-n; nama tahap di sisi yang lega */
  const POSISI_DATAR = [30, 68, 34, 70, 40];         /* y tiap tahap (persen), x dibagi rata */
  const titik = (j, n) => lebar.matches
    ? { x: ((j + 0.5) / n) * 100, y: POSISI_DATAR[j % POSISI_DATAR.length] }
    : { x: POSISI_TEGAK[j % POSISI_TEGAK.length], y: ((j + 0.5) / n) * 100 };
  function jalur(n) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "wil__jalur"); svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true");
    const t = [...Array(n)].map((_, j) => titik(j, n));
    let d = `M ${t[0].x} ${t[0].y}`;
    for (let i = 1; i < n; i++) {
      const a = t[i - 1], b = t[i];
      d += lebar.matches
        ? ` C ${a.x + (b.x - a.x) / 2} ${a.y}, ${a.x + (b.x - a.x) / 2} ${b.y}, ${b.x} ${b.y}`
        : ` C ${a.x} ${a.y + (b.y - a.y) / 2}, ${b.x} ${a.y + (b.y - a.y) / 2}, ${b.x} ${b.y}`;
    }
    ["wil__jalur-dasar", "wil__jalur-garis"].forEach((k) => {
      const p = document.createElementNS(ns, "path"); p.setAttribute("d", d); p.setAttribute("class", k);
      p.setAttribute("vector-effect", "non-scaling-stroke"); svg.append(p);
    });
    return svg;
  }

  /* ---------- hiasan wilayah (SVG kecil, tanpa garis tepi gelap) ---------- */
  const HIAS = {
    padang: '<svg viewBox="0 0 60 60"><g fill="#F7B6C8"><circle cx="30" cy="18" r="9"/><circle cx="42" cy="30" r="9"/><circle cx="30" cy="42" r="9"/><circle cx="18" cy="30" r="9"/></g><circle cx="30" cy="30" r="7" fill="#FFC93C"/></svg>',
    kebun: '<svg viewBox="0 0 60 60"><path d="M30 56 C18 44 16 22 30 10 C44 22 42 44 30 56Z" fill="#F28C28"/><path d="M30 12 C26 4 20 2 16 4 C20 8 26 10 30 12Z M30 12 C34 4 40 2 44 4 C40 8 34 10 30 12Z" fill="#4FAF5F"/></svg>',
    hutan: '<svg viewBox="0 0 60 60"><path d="M30 4 L48 30 H38 L52 48 H8 L22 30 H12Z" fill="#3E8E5A"/><rect x="26" y="48" width="8" height="10" rx="2" fill="#94592B"/></svg>',
    danau: '<svg viewBox="0 0 60 60"><path d="M4 30 q8 -8 16 0 t16 0 t16 0" fill="none" stroke="#5DA9E9" stroke-width="5" stroke-linecap="round"/><path d="M10 44 q8 -8 16 0 t16 0" fill="none" stroke="#8CC8F2" stroke-width="5" stroke-linecap="round"/></svg>',
    bukit: '<svg viewBox="0 0 60 60"><path d="m30 6 6.6 13.4 14.8 2.2-10.7 10.4 2.5 14.7L30 39.8l-13.2 6.9 2.5-14.7L8.6 21.6l14.8-2.2z" fill="#FFC93C"/></svg>'
  };

  /* ---------- gambar peta ---------- */
  let sasaran = null; /* tahap berikutnya yang perlu dimainkan */
  function gambar() {
    wadah.innerHTML = "";
    sasaran = null;
    let totalLulus = 0, totalTahap = 0, totalBintang = 0;
    PETA.forEach((w, i) => {
      const buka = wilayahBuka(i);
      const beres = wilayahLulus(w);
      if (beres && buka) beriHadiahDanUmumkan(w);
      const li = el("li", `wil wil--${w.id}${buka ? "" : " is-kunci"}${beres ? " is-beres" : ""}`);
      li.id = w.id;

      /* kepala wilayah */
      const kepala = el("div", "wil__kepala");
      const hias = el("span", "wil__hias"); hias.innerHTML = HIAS[w.id] || ""; hias.setAttribute("aria-hidden", "true");
      const teks = el("div", "wil__teks");
      const judul = el("h2", "wil__judul");
      judul.append(el("span", "wil__no", String(i + 1)), document.createTextNode(w.nama));
      const chip = el("p", "wil__chip", `Jenjang ${w.jenjang} · ${w.umur}`);
      teks.append(judul, chip, el("p", "wil__cerita", w.cerita));
      const status = el("p", "wil__status", beres ? "Tamat" : buka ? `${w.tahap.filter(lulus).length} dari ${w.tahap.length} tahap` : "Terkunci");
      kepala.append(hias, teks, status);
      li.append(kepala);

      /* gerbang: syarat membuka wilayah */
      if (!buka) li.append(gerbang(w, i));

      /* tahap-tahap */
      const ol = el("ol", "wil__tahap");
      ol.style.setProperty("--n", w.tahap.length);
      ol.append(jalur(w.tahap.length));
      let sebelumnyaLulus = true;
      w.tahap.forEach((t, j) => {
        const sudah = lulus(t), bisa = buka && (sudah || sebelumnyaLulus);
        const b = bintang(t.game, t.level);
        totalTahap++; if (sudah) totalLulus++; totalBintang += b;
        const item = el("li", `tahap${sudah ? " is-lulus" : ""}${bisa && !sudah ? " is-buka" : ""}${t.bos ? " tahap--bos" : ""}${baru.indexOf(t.id) >= 0 ? " is-baru" : ""}`);
        const pos = titik(j, w.tahap.length);
        item.style.setProperty("--x", pos.x + "%");
        item.style.setProperty("--y", pos.y + "%");
        if (!lebar.matches) item.classList.add(pos.x > 50 ? "tahap--kiri" : "tahap--kanan");
        const tombol = el(bisa ? "button" : "span", "tahap__titik");
        const nama = NAMA_GAME[t.game] || t.game;
        if (bisa) {
          tombol.type = "button";
          tombol.setAttribute("aria-label", `Tahap ${j + 1}${t.bos ? ", tahap bos" : ""}: ${nama} level ${t.level}${sudah ? `, lulus, ${b} bintang` : ""}. Main.`);
          tombol.addEventListener("click", () => mainTahap(t));
        } else {
          tombol.setAttribute("role", "img");
          tombol.setAttribute("aria-label", `Tahap ${j + 1}${t.bos ? ", tahap bos" : ""}: ${nama}, masih terkunci`);
        }
        const gbr = el("img", "tahap__ruba"); gbr.src = `img/ruba/badan/${BAJU_GAME[t.game] || "polos"}-depan.png`; gbr.alt = ""; gbr.loading = "lazy";
        tombol.append(gbr);
        if (!bisa) tombol.append(gembok());
        item.append(tombol);
        const label = el("span", "tahap__label");
        label.append(el("b", "", t.bos ? `Bos · ${nama}` : nama), el("span", "tahap__lv", `Level ${t.level}`));
        if (sudah) label.append(barisBintang(b));
        item.append(label);
        if (bisa && !sudah && !sasaran) { sasaran = { t, w }; item.classList.add("is-sasaran"); const r = el("img", "tahap__pion"); r.src = `img/ruba/badan/${w.baju}-depan.png`; r.alt = ""; item.append(r); }
        sebelumnyaLulus = sudah;
        ol.append(item);
      });
      li.append(ol);

      /* hadiah */
      const hadiah = el("p", "wil__hadiah");
      hadiah.append(el("b", "", beres ? "Hadiah didapat: " : "Hadiah: "), document.createTextNode(`lencana ${namaLencana(w.lencana)} dan ${w.hadiah.nama} untuk Dandani Ruba`));
      if (beres) { const a = el("a", "", "Lihat lencana"); a.href = "lencana.html#" + w.lencana; hadiah.append(document.createTextNode(". "), a); }
      li.append(hadiah);
      wadah.append(li);
    });

    /* ringkasan di kepala halaman */
    $("#petaRingkas").textContent = `${totalLulus} dari ${totalTahap} tahap lulus · ${totalBintang} bintang`;
    $("#petaBar").style.width = (totalLulus / totalTahap) * 100 + "%";
    const lanjut = $("#petaLanjut");
    if (sasaran) {
      lanjut.hidden = false;
      lanjut.textContent = totalLulus ? "Lanjutkan petualangan" : "Mulai petualangan";
      lanjut.href = "#" + sasaran.w.id;
      lanjut.onclick = (e) => { e.preventDefault(); mainTahap(sasaran.t); };
    } else {
      /* semua tahap yang terbuka sudah lulus: tunjuk gerbang berikutnya, atau peta tamat */
      const kunci = PETA.find((w, i) => !wilayahBuka(i));
      lanjut.hidden = !kunci; lanjut.onclick = null;
      if (kunci) { lanjut.textContent = `Buka gerbang ${kunci.nama}`; lanjut.href = "#" + kunci.id; }
    }
  }

  function barisBintang(n) {
    const s = el("span", "tahap__bintang"); s.setAttribute("aria-label", `${n} dari 3 bintang`);
    for (let i = 0; i < 3; i++) { const b = el("span", i < n ? "is-isi" : ""); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star"/></svg>'; s.append(b); }
    return s;
  }
  function gembok() {
    const s = el("span", "tahap__gembok"); s.setAttribute("aria-hidden", "true");
    s.innerHTML = '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
    return s;
  }

  function gerbang(w, i) {
    const box = el("div", "gerbang");
    box.append(el("h3", "gerbang__judul", `Gerbang ${w.nama} masih terkunci`));
    const ul = el("ul", "gerbang__syarat");
    const sebelum = PETA[i - 1], sebelumBeres = wilayahLulus(sebelum);
    const s1 = el("li", sebelumBeres ? "is-beres" : "");
    s1.append(el("span", "gerbang__cek", sebelumBeres ? "Beres" : "Belum"), document.createTextNode(`Lulus kelima tahap ${sebelum.nama}, termasuk tahap bos`));
    ul.append(s1);
    const m = misiBaca(w);
    const s2 = el("li", m.beres && koleksi !== null ? "is-beres" : "");
    const syarat = m.semuaJenjang ? `Tamatkan total ${m.perlu} buku jenjang apa saja (buku jenjang ${w.jenjang} belum ada di rak)` : `Tamatkan ${m.perlu} buku jenjang ${w.jenjang}`;
    s2.append(el("span", "gerbang__cek", koleksi === null ? "…" : m.beres ? "Beres" : `${Math.min(m.punya, m.perlu)}/${m.perlu}`), document.createTextNode(syarat));
    ul.append(s2);
    box.append(ul);

    /* daftar buku yang bisa ditamatkan untuk misi ini */
    if (koleksi === null) { box.append(el("p", "gerbang__catatan", "Sebentar, Ruba sedang mengambil daftar bukunya…")); return box; }
    if (!m.buku.length) { box.append(el("p", "gerbang__catatan", "Daftar buku belum bisa dimuat. Coba muat ulang halaman, atau pilih buku di Koleksi.")); return box; }
    const urut = m.buku.slice().sort((a, b) => (tamatBuku(a) - tamatBuku(b)) || ((progres[b.id] || 0) - (progres[a.id] || 0)));
    const daftar = el("ul", "gerbang__buku");
    urut.slice(0, 4).forEach((b) => {
      const sudah = tamatBuku(b);
      const item = el("li", sudah ? "is-tamat" : "");
      item.append(el("span", "gerbang__judul-buku", b.judul));
      const a = el("a", "btn " + (sudah ? "btn--ghost" : "btn--soft"), sudah ? "Tamat" : progres[b.id] ? "Lanjut baca" : "Baca");
      a.href = "detail.html?id=" + encodeURIComponent(b.id);
      item.append(a); daftar.append(item);
    });
    box.append(daftar);
    if (m.buku.length > 4) { const k = el("a", "gerbang__semua", m.semuaJenjang ? "Lihat semua buku di Koleksi" : `Lihat semua buku jenjang ${w.jenjang}`); k.href = m.semuaJenjang ? "koleksi.html" : "koleksi.html?jenjang=" + encodeURIComponent(w.jenjang); box.append(k); }
    box.append(el("p", "gerbang__catatan", "Buku dihitung tamat kalau kamu sudah membaca sampai halaman terakhir."));
    return box;
  }

  const diumumkan = [];
  function beriHadiahDanUmumkan(w) {
    if (beriHadiah(w)) diumumkan.push(w);
  }

  gambar();
  const bukaAwal = PETA.map((w, i) => wilayahBuka(i));

  /* sambutan Ruba: tahap yang baru lulus, wilayah yang baru tamat */
  function sambut() {
    if (diumumkan.length) {
      const w = diumumkan[diumumkan.length - 1];
      ucap(`Hore, ${w.nama} tamat! Kamu dapat lencana ${namaLencana(w.lencana)} dan ${w.hadiah.nama} untuk Dandani Ruba.`);
      diumumkan.length = 0;
    } else if (baru.length) {
      ucap(baru.length > 1 ? `Hebat, ${baru.length} tahap baru lulus!` : "Hebat, tahapnya lulus! Lanjut ke tahap berikutnya, yuk.");
    }
  }
  sambut();

  /* ke wilayah yang diminta (#padang, #kebun, ...) atau ke tahap yang sedang dikejar */
  function gulirKe() {
    const tuju = (location.hash && document.getElementById(location.hash.slice(1))) || (baru.length && sasaran && document.getElementById(sasaran.w.id));
    if (tuju) tuju.scrollIntoView({ behavior: gerakPelan ? "auto" : "smooth", block: "start" });
  }
  gulirKe();
  /* ganti bentuk jalur saat layar berubah lebar (HP diputar, jendela diubah) */
  lebar.addEventListener("change", () => gambar());

  /* daftar buku dari Sheet untuk misi baca; peta digambar ulang setelah datang */
  const muat = typeof muatKoleksiSheet === "function" ? muatKoleksiSheet() : Promise.reject(new Error("tanpa Sheet"));
  muat.then((semua) => { koleksi = semua || []; }, () => { koleksi = (typeof BUKU !== "undefined" ? BUKU : []).filter((b) => b.halaman && b.halaman.length); })
    .then(() => {
      gambar();
      if (diumumkan.length) sambut();
      /* gerbang yang baru terbuka karena buku sudah tamat */
      const terbuka = PETA.filter((w, i) => wilayahBuka(i) && !bukaAwal[i] && i > 0);
      if (terbuka.length) {
        const sebelumnya = $("#petaUcap").hidden ? "" : $("#petaUcap").textContent + " ";
        ucap(`${sebelumnya}Gerbang ${terbuka[terbuka.length - 1].nama} terbuka! Terima kasih sudah membaca.`);
      }
    });
})();
