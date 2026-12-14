/* =========================================================
   RUBAKI · js/lomba.js
   Lomba naik bukit untuk event Peluncuran RUBAKI.

   Dua tampilan dalam satu halaman:
   - lomba.html?kode=RUBAKI26   pemain: isi nama, pilih rubah, tunggu aba-aba
   - lomba.html?layar=RUBAKI26  layar depan (operator, proyektor): lobi + QR, bukit, podium

   Pemain membaca buku di detail.html?id=...&lomba=KODE. Langkahnya dilaporkan oleh
   js/lomba-pemain.js, dan rubahnya melompat satu batu tiap langkah di layar depan.
   ========================================================= */
(function () {
  const S = window.LombaServer;
  const q = new URLSearchParams(location.search);
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };
  const KODE_OK = /^[A-Z0-9]{4,12}$/;
  const NAMA_OK = /^[\p{L}\p{N} ]{2,16}$/u;
  const simpan = {
    ambil(k, d) { try { const v = localStorage.getItem("rubaki:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    taruh(k, v) { try { localStorage.setItem("rubaki:" + k, JSON.stringify(v)); } catch { /* mode privat */ } }
  };
  const tampil = (id) => ["layarDaftar", "layarTunggu", "layarPesan", "layarDepan"].forEach((x) => { $("#" + x).hidden = x !== id; });

  /* rubah pemain = RUBA asli (js/rubah-lomba.js), gambarnya disiapkan di kanvas lalu dipakai ulang */
  /* outfit disimpan di kolom "aksen" supaya aturan Firestore tidak perlu diubah */
  const imgRubah = (p, kelas, tambahan, tampak) => {
    const i = el("img", kelas);
    i.alt = "";
    i.draggable = false;
    RubahLomba.gambar({ outfit: p.aksen, warna: p.warna, tampak, aksesori: (p.aksesori || []).concat(tambahan || []) }).then((src) => { i.src = src; }).catch(() => { i.src = "img/maskot.png"; });
    return i;
  };

  function pesan(judul, teks) {
    $("#judulPesan").textContent = judul;
    $("#teksPesan").textContent = teks;
    tampil("layarPesan");
  }

  const suara = (src) => { try { const a = new Audio(src); a.volume = 0.7; a.play().catch(() => {}); } catch { /* tanpa suara */ } };

  /* ============================== PEMAIN ============================== */
  async function pemain(kode) {
    pesan("Sebentar…", "Menyambungkan ke lomba.");
    try { await S.siap(); } catch { return pesan("Belum tersambung", "Cek internet HP-mu, lalu muat ulang halaman ini."); }
    const sesi = await S.ambilSesi(kode).catch(() => null);
    if (!sesi) return pesan("Lomba tidak ditemukan", "Kodenya belum dibuka. Pindai lagi QR di layar depan.");
    if (sesi.status === "selesai") return pesan("Lombanya sudah selesai", "Terima kasih sudah mampir. Kamu tetap bisa membaca semua buku di RUBAKI.");
    const aku = await S.ambilAku(kode).catch(() => null);
    if (aku) return tunggu(kode, aku);
    daftar(kode);
  }

  function daftar(kode) {
    const W = Object.keys(RubahLomba.WARNA);
    const A = RubahLomba.PILIHAN_AKSESORI;
    const O = Object.keys(RubahLomba.OUTFIT);
    const acak = (d) => d[Math.random() * d.length | 0];
    const tersimpan = simpan.ambil("lomba-ruba", null);
    if (tersimpan) {
      tersimpan.aksesori = (tersimpan.aksesori || []).filter((a) => A.includes(a));
      if (!O.includes(tersimpan.aksen)) tersimpan.aksen = "polos";
      if (!W.includes(tersimpan.warna)) tersimpan.warna = "oranye";
    }
    const pilihan = tersimpan || { warna: "oranye", aksesori: [], aksen: acak(O) };
    $("#namaPemain").value = simpan.ambil("nama-main", "");

    const segar = () => {
      $("#pratinjau").textContent = "";
      $("#pratinjau").append(imgRubah(pilihan, "lp__rubah"));
      [...$("#pilihOutfit").children].forEach((b) => b.setAttribute("aria-checked", String(b.dataset.v === pilihan.aksen)));
      [...$("#pilihWarna").children].forEach((b) => b.setAttribute("aria-checked", String(b.dataset.v === pilihan.warna)));
      [...$("#pilihAks").children].forEach((b) => b.setAttribute("aria-pressed", String(pilihan.aksesori.includes(b.dataset.v))));
    };

    O.forEach((o) => {
      const b = el("button", "lp__opsi", RubahLomba.OUTFIT[o]);
      b.type = "button";
      b.dataset.v = o;
      b.setAttribute("role", "radio");
      b.addEventListener("click", () => { pilihan.aksen = o; segar(); });
      $("#pilihOutfit").append(b);
    });
    W.forEach((w) => {
      const b = el("button", "lp__opsi lp__opsi--warna");
      b.type = "button";
      b.dataset.v = w;
      b.setAttribute("role", "radio");
      b.setAttribute("aria-label", "Bulu " + RubahLomba.WARNA[w].nama);
      b.style.background = RubahLomba.WARNA[w].contoh;
      b.addEventListener("click", () => { pilihan.warna = w; segar(); });
      $("#pilihWarna").append(b);
    });
    A.forEach((a) => {
      const b = el("button", "lp__opsi", RubahLomba.AKSESORI[a]);
      b.type = "button";
      b.dataset.v = a;
      b.addEventListener("click", () => {
        const i = pilihan.aksesori.indexOf(a);
        if (i >= 0) pilihan.aksesori.splice(i, 1);
        else { pilihan.aksesori.push(a); if (pilihan.aksesori.length > 2) pilihan.aksesori.shift(); }
        segar();
      });
      $("#pilihAks").append(b);
    });
    segar();
    tampil("layarDaftar");

    $("#tombolGabung").addEventListener("click", async () => {
      const nama = $("#namaPemain").value.trim().replace(/\s+/g, " ");
      const err = $("#errDaftar");
      if (!NAMA_OK.test(nama)) { err.textContent = "Isi namamu: 2 sampai 16 huruf atau angka."; $("#namaPemain").focus(); return; }
      err.textContent = "";
      const tombol = $("#tombolGabung");
      tombol.disabled = true;
      tombol.textContent = "Bergabung…";
      const data = { nama, warna: pilihan.warna, aksesori: pilihan.aksesori.slice(0, 2), aksen: pilihan.aksen, total: 11 };
      try {
        await S.gabung(kode, data);
        simpan.taruh("nama-main", nama);
        simpan.taruh("lomba-ruba", pilihan);
        tunggu(kode, data);
      } catch {
        err.textContent = "Belum bisa bergabung. Coba lagi sebentar, atau tanya kakak panitia.";
        tombol.disabled = false;
        tombol.textContent = "Gabung lomba";
      }
    });
    $("#namaPemain").addEventListener("input", () => { $("#errDaftar").textContent = ""; });
  }

  function tunggu(kode, aku) {
    $("#rubahTunggu").textContent = "";
    $("#rubahTunggu").append(imgRubah(aku, "lp__rubah lp__rubah--lompat"));
    $("#judulTunggu").textContent = `Kamu sudah masuk, ${aku.nama}!`;
    tampil("layarTunggu");
    S.pantauSesi(kode, (sesi) => {
      if (!sesi) return;
      if (sesi.status === "main") location.href = `detail.html?id=${encodeURIComponent(sesi.buku)}&lomba=${encodeURIComponent(kode)}`;
      if (sesi.status === "selesai") pesan("Lombanya sudah selesai", "Lihat layar depan untuk tahu siapa juaranya!");
    });
  }

  /* ============================== LAYAR DEPAN ============================== */
  /* jalur naik gunung yang berkelok (zigzag) seperti peta petualangan Kahoot/Quizizz.
     Koordinat dalam papan 1600 x 900. Titik 0 = perkemahan start, 11 = puncak. Papan Terdepan ada di kanan. */
  const BATU = [[150, 812], [330, 808], [520, 796], [712, 806], [905, 786], [1040, 664], [850, 612], [650, 626], [452, 594], [316, 470], [500, 382], [700, 262]];
  const TANDA = { 4: "Tamat", 8: "Urutkan", 11: "Puncak" };

  /* angka acak yang selalu sama, supaya pemandangan tidak berubah tiap dimuat */
  function acakTetap(benih) { let s = benih; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

  /* kurva halus lewat semua titik (Catmull-Rom ke Bezier) */
  function jalurHalus(t) {
    let d = `M${t[0][0]} ${t[0][1]}`;
    for (let i = 0; i < t.length - 1; i++) {
      const p0 = t[i - 1] || t[i], p1 = t[i], p2 = t[i + 1], p3 = t[i + 2] || p2;
      d += ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
    }
    return d;
  }

  function pohon(x, y, s, warna) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="2" rx="22" ry="6" fill="#000" opacity=".12"/>`
      + `<rect x="-4" y="-16" width="8" height="18" fill="#7A4A26"/>`
      + `<path d="M0 -92 L26 -48 L14 -48 L32 -16 L-32 -16 L-14 -48 L-26 -48 Z" fill="${warna}"/>`
      + `<path d="M0 -92 L26 -48 L14 -48 L22 -34 L0 -40 Z" fill="#fff" opacity=".12"/></g>`;
  }
  function semak(x, y, s) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="-14" cy="-8" r="13" fill="#5FA845"/><circle cx="6" cy="-14" r="16" fill="#6DB651"/><circle cx="20" cy="-6" r="11" fill="#5FA845"/>`
      + `<circle cx="-4" cy="-18" r="2.5" fill="#F2A7BF"/><circle cx="12" cy="-6" r="2.5" fill="#FFD54F"/></g>`;
  }
  function batuKecil(x, y, s) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-18 0 Q-16 -18 0 -20 Q18 -18 20 0 Z" fill="#A7A29A"/><path d="M-6 -16 Q4 -20 12 -12" stroke="#fff" stroke-width="3" opacity=".35" fill="none"/></g>`;
  }
  function bunga(x, y, w) {
    return `<g transform="translate(${x} ${y})"><path d="M0 0 V-12" stroke="#4E8F38" stroke-width="2"/><circle cx="0" cy="-14" r="4" fill="${w}"/><circle cx="0" cy="-14" r="1.6" fill="#FFF3C4"/></g>`;
  }

  function gambarBukit() {
    const s = $("#latarBukit");
    const r = acakTetap(20261215);
    /* titik-titik di sepanjang jalur, untuk menjaga hiasan tidak menutupi jalan */
    const sepanjang = [];
    for (let i = 0; i < BATU.length - 1; i++) for (let k = 0; k < 12; k++) {
      const t = k / 12;
      sepanjang.push([BATU[i][0] + (BATU[i + 1][0] - BATU[i][0]) * t, BATU[i][1] + (BATU[i + 1][1] - BATU[i][1]) * t]);
    }
    const jauh = (x, y, min) => sepanjang.every(([bx, by]) => Math.hypot(bx - x, (by - y) * 1.3) > min);
    const jalur = jalurHalus(BATU);

    /* pemandangan: pohon, semak, batu, bunga di lereng, tidak menutupi jalur */
    const hiasan = [];
    for (let i = 0; i < 260 && hiasan.length < 70; i++) {
      const x = 40 + r() * 1150, y = 300 + r() * 580;
      if (y < 860 - (x < 760 ? (x * 0.9) : (1500 - x) * 0.9) * 0.62) continue; /* di atas lereng gunung */
      if (!jauh(x, y, 70)) continue;
      const k = r();
      hiasan.push({ y, svg: k < 0.45 ? pohon(x, y, 0.55 + (y / 900) * 0.6, r() < 0.5 ? "#3F8F4E" : "#4FA35C")
        : k < 0.7 ? semak(x, y, 0.6 + (y / 900) * 0.6)
        : k < 0.85 ? batuKecil(x, y, 0.6 + (y / 900) * 0.5)
        : bunga(x, y, ["#F2A7BF", "#FFD54F", "#B9A3E3", "#fff"][r() * 4 | 0]) });
    }
    hiasan.sort((a, b) => a.y - b.y);

    const batu = BATU.slice(1).map(([x, y], i) => {
      const n = i + 1, puncak = n === 11;
      const rx = puncak ? 62 : 46, ry = puncak ? 22 : 17;
      return `<g><ellipse cx="${x}" cy="${y + 10}" rx="${rx + 4}" ry="${ry + 2}" fill="#000" opacity=".14"/>`
        + `<ellipse cx="${x}" cy="${y + 6}" rx="${rx}" ry="${ry}" fill="${puncak ? "#C98F1C" : "#8E8578"}"/>`
        + `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${puncak ? "#F7C531" : "#E9E3D6"}" stroke="${puncak ? "#E0A21B" : "#CFC6B5"}" stroke-width="3"/>`
        + (puncak ? "" : `<text x="${x}" y="${y + 7}" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="20" font-weight="700" fill="#8E8578">${n}</text>`)
        + `</g>`;
    }).join("");

    const tanda = Object.entries(TANDA).map(([n, teks]) => {
      const [x, y] = BATU[n];
      const lebar = teks.length * 12 + 26;
      const kiri = n === "11" ? x - 70 - lebar : x + 52;
      return `<g transform="translate(${kiri} ${y - 78})"><path d="M${n === "11" ? lebar : 0} 0 V78" stroke="#6E3F1C" stroke-width="5"/>`
        + `<path d="M0 2 H${lebar} V32 H0 Z" fill="${n === "11" ? "#E9761A" : "#2F63A8"}" rx="4"/>`
        + `<text x="${lebar / 2}" y="24" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="19" font-weight="700" fill="#fff">${teks}</text></g>`;
    }).join("");

    /* bendera warna-warni peluncuran di puncak */
    const [px, py] = BATU[11];
    const bendera = Array.from({ length: 9 }, (_, i) => {
      const x = px - 150 + i * 37, y = py - 118 + Math.pow((i - 4) / 4, 2) * 26;
      return `<path d="M${x} ${y} l18 0 l-9 22 Z" fill="${["#E9761A", "#2F63A8", "#3E9B5B", "#F7C531", "#C8436A"][i % 5]}"/>`;
    }).join("");

    s.innerHTML = `
      <defs>
        <linearGradient id="lbLangit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FD3F2"/><stop offset="1" stop-color="#DDF1FB"/></linearGradient>
        <linearGradient id="lbGunung" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8CCB6B"/><stop offset="1" stop-color="#6FB451"/></linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#lbLangit)"/>
      <circle cx="1080" cy="120" r="58" fill="#FFE07A"/><circle cx="1080" cy="120" r="80" fill="#FFE07A" opacity=".25"/>
      <g fill="#fff"><g opacity=".95"><ellipse cx="240" cy="150" rx="86" ry="26"/><ellipse cx="300" cy="134" rx="54" ry="30"/></g>
        <g opacity=".85"><ellipse cx="1260" cy="210" rx="96" ry="26"/><ellipse cx="1210" cy="196" rx="50" ry="28"/></g>
        <g opacity=".9"><ellipse cx="930" cy="70" rx="70" ry="20"/></g></g>
      <path d="M1130 90 q8 -8 16 0 q8 -8 16 0 M1180 120 q6 -6 12 0 q6 -6 12 0" fill="none" stroke="#3B4A5A" stroke-width="3" stroke-linecap="round"/>
      <path d="M0 520 L180 330 L300 420 L430 300 L560 400 L700 170 L860 380 L980 300 L1120 430 L1260 330 L1600 560 V900 H0 Z" fill="#A9C7DE"/>
      <path d="M180 330 L214 366 L196 362 L180 374 L162 360 L150 362 Z M1260 330 L1296 358 L1276 356 L1262 368 L1246 356 Z" fill="#fff" opacity=".9"/>
      <path d="M-20 900 L-20 700 C120 640 220 600 320 520 C420 440 520 360 620 300 C660 276 690 250 700 236 C716 250 750 280 800 320 C900 400 1040 520 1180 620 C1320 720 1460 760 1620 780 V900 Z" fill="url(#lbGunung)"/>
      <path d="M-20 900 V830 C200 800 500 830 760 812 C1000 796 1240 830 1620 820 V900 Z" fill="#5FA845"/>
      <path d="${jalur}" fill="none" stroke="#C9A877" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${jalur}" fill="none" stroke="#E2C99E" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${jalur}" fill="none" stroke="#F3E4C3" stroke-width="4" stroke-dasharray="3 18" stroke-linecap="round"/>
      ${hiasan.map((h) => h.svg).join("")}
      <g transform="translate(66 790)"><path d="M0 40 L42 -18 L84 40 Z" fill="#E9761A"/><path d="M42 -18 L52 40 H32 Z" fill="#B8540A"/><path d="M42 -18 V-40" stroke="#6E3F1C" stroke-width="3"/><path d="M42 -40 l18 6 l-18 6 Z" fill="#2F63A8"/></g>
      <g transform="translate(232 836)"><path d="M-14 0 l14 -14 l14 14 Z" fill="#7A4A26"/><path d="M-10 0 l10 -22 l10 22 Z" fill="#F28C28" opacity=".9"/><path d="M-5 0 l5 -12 l5 12 Z" fill="#FFD54F"/></g>
      ${batu}
      ${tanda}
      <g><path d="M${px - 150} ${py - 118} Q${px} ${py - 88} ${px + 150} ${py - 118}" fill="none" stroke="#6E3F1C" stroke-width="2"/>${bendera}
        <path d="M${px - 150} ${py - 118} V${py + 4} M${px + 150} ${py - 118} V${py + 4}" stroke="#6E3F1C" stroke-width="5"/></g>
      <g transform="translate(${px + 96} ${py - 14})"><rect x="-30" y="-4" width="60" height="30" rx="6" fill="#FFF3E2" stroke="#E9761A" stroke-width="3"/><rect x="-22" y="-22" width="44" height="20" rx="5" fill="#F7B7C8"/><path d="M-10 -22 V-38 M0 -22 V-42 M10 -22 V-38" stroke="#2F63A8" stroke-width="4"/><circle cx="-10" cy="-42" r="4" fill="#FFB300"/><circle cx="0" cy="-46" r="4" fill="#FFB300"/><circle cx="10" cy="-42" r="4" fill="#FFB300"/></g>
      <g transform="translate(${px + 168} ${py - 20})"><path d="M0 0 V-62" stroke="#8E8A94" stroke-width="1.5"/><ellipse cx="0" cy="-76" rx="14" ry="17" fill="#C8436A"/><path d="M18 -6 V-74" stroke="#8E8A94" stroke-width="1.5"/><ellipse cx="18" cy="-88" rx="14" ry="17" fill="#3E9B5B"/></g>`;
  }

  function host(kodeAwal) {
    tampil("layarDepan");
    gambarBukit();
    if (!kodeAwal) return siapkanSesi();
    bukaSesi(kodeAwal);
  }

  function siapkanSesi() {
    $("#panelSiapkan").hidden = false;
    $("#panelLobi").hidden = true;
    $("#tombolBuka").addEventListener("click", () => {
      const kode = $("#isianKode").value.trim().toUpperCase();
      const buku = $("#isianBuku").value.trim();
      if (!KODE_OK.test(kode)) { $("#errSiapkan").textContent = "Kode 4 sampai 12 huruf atau angka, tanpa spasi."; return; }
      if (!buku) { $("#errSiapkan").textContent = "Isi ID bukunya."; return; }
      const u = new URL(location.href);
      u.search = `?layar=${kode}&buku=${encodeURIComponent(buku)}&judul=${encodeURIComponent($("#isianJudul").value.trim())}`;
      location.href = u.toString();
    });
  }

  async function bukaSesi(kode) {
    if (!KODE_OK.test(kode)) return siapkanSesi();
    $("#kodeSesi").textContent = kode;
    try { await S.siap(); } catch { $("#alamatGabung").textContent = "Belum tersambung ke server. Cek internet laptop, lalu muat ulang."; return; }
    let sesi = await S.ambilSesi(kode).catch(() => null);
    if (!sesi) {
      await S.buatSesi(kode, { buku: q.get("buku") || "aku-sayang-ibu", judul: q.get("judul") || "Aku Sayang Ibu" });
      sesi = await S.ambilSesi(kode);
    }
    if (sesi.host !== S.uid) {
      $("#alamatGabung").textContent = `Kode ${kode} sudah dibuka dari perangkat lain. Pakai kode baru, misalnya ${kode}B.`;
      $("#tombolMulai").hidden = true;
      return;
    }
    const alamat = new URL("lomba.html?kode=" + kode, location.href).toString();
    $("#alamatGabung").textContent = alamat.replace(/^https?:\/\//, "");
    try {
      const qr = qrcode(0, "M");
      qr.addData(alamat);
      qr.make();
      $("#qr").innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    } catch { /* tanpa QR, alamat tetap tampil */ }

    const papan = new Papan();
    let status = "";
    S.pantauSesi(kode, (s) => {
      if (!s) return;
      sesi = s;
      $("#judulBuku").textContent = s.judul ? "Buku: " + s.judul : "";
      if (s.status !== status) {
        status = s.status;
        $("#panelLobi").hidden = status !== "lobi";
        $("#panelPapan").hidden = status !== "main";
        $("#panelPodium").hidden = status !== "selesai";
        document.body.dataset.status = status;
        if (status === "selesai") papan.podium();
      }
      papan.mulai = s.mulai;
    });
    S.pantauPemain(kode, (daftar) => papan.perbarui(daftar));

    $("#tombolMulai").addEventListener("click", () => {
      $("#tombolMulai").disabled = true;
      S.ubahSesi(kode, { status: "main", mulai: "sekarang" }).catch(() => { $("#tombolMulai").disabled = false; });
    });
    $("#tombolPodium").addEventListener("click", () => S.ubahSesi(kode, { status: "selesai" }));
    setInterval(() => papan.detik(), 500);
  }

  /* ---------- Papan: rubah di batu pijakan ---------- */
  function Papan() {
    this.pemain = new Map();
    this.urutan = [];
    this.mulai = null;
    this.sampaiTercatat = new Set();
    this.lapis = $("#lapisRubah");
  }

  const batuDari = (p) => (p.selesai ? 11 : Math.max(0, Math.min(11, Math.round((p.langkah / (p.total || 11)) * 11))));
  const peringkat = (a, b) => {
    const sa = a.selesai ? 1 : 0, sb = b.selesai ? 1 : 0;
    if (sa !== sb) return sb - sa;
    if (sa) return (b.skor - a.skor) || (a.selesai - b.selesai);
    return ((b.langkah / (b.total || 11)) - (a.langkah / (a.total || 11))) || (b.skor - a.skor) || ((a.masuk || 0) - (b.masuk || 0));
  };
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  Papan.prototype.ukuran = function () {
    const n = this.pemain.size;
    return n <= 16 ? 78 : n <= 40 ? 62 : n <= 90 ? 50 : n <= 150 ? 42 : 36;
  };

  Papan.prototype.perbarui = function (daftar) {
    const ada = new Set();
    daftar.forEach((p) => {
      ada.add(p.uid);
      let r = this.pemain.get(p.uid);
      if (!r) {
        const wadah = el("div", "ld__pemain");
        const gambar = imgRubah(p, "ld__rubah-img", null, "serong");
        const nama = el("span", "ld__nama", p.nama);
        wadah.append(gambar, nama);
        this.lapis.append(wadah);
        r = { data: p, el: wadah, img: gambar, label: nama, batu: 0, antre: [], acak: hash(p.uid) };
        this.pemain.set(p.uid, r);
        wadah.classList.add("is-baru");
        if (document.body.dataset.status === "lobi") suara("audio/sfx/muncul.mp3");
      }
      r.data = p;
      const tujuan = batuDari(p);
      if (tujuan > r.batu + r.antre.length) for (let b = r.batu + r.antre.length + 1; b <= tujuan; b++) r.antre.push(b);
      if (p.selesai && !this.sampaiTercatat.has(p.uid)) { this.sampaiTercatat.add(p.uid); }
    });
    this.pemain.forEach((r, id) => { if (!ada.has(id)) { r.el.remove(); this.pemain.delete(id); } });
    $("#jumlahPemain").textContent = this.pemain.size;
    $("#tombolMulai").disabled = !this.pemain.size;
    this.atur();
    this.lompat();
    this.papanAtas();
  };

  /* menaruh rubah di batunya; rubah di batu yang sama menyebar membentuk gerombol */
  Papan.prototype.atur = function () {
    const tinggi = this.ukuran();
    const perBatu = new Map();
    [...this.pemain.values()].sort((a, b) => a.acak - b.acak).forEach((r) => {
      const k = r.batu;
      if (!perBatu.has(k)) perBatu.set(k, []);
      perBatu.get(k).push(r);
    });
    const atas = new Set(this.urutan.slice(0, this.pemain.size <= 30 ? 30 : 8).map((r) => r.data.uid));
    perBatu.forEach((daftar, k) => {
      const [bx, by] = BATU[k];
      const lebar = k === 0 ? 2.2 : 1;
      daftar.forEach((r, i) => {
        const sudut = i * 2.399;
        const jari = (k === 0 ? 22 : 13) * Math.sqrt(i) * (tinggi / 50);
        const x = Math.max(70, Math.min(1180, bx + Math.cos(sudut) * jari * lebar));
        const y = by + Math.sin(sudut) * jari * 0.42;
        r.el.style.left = (x / 16) + "%";
        r.el.style.top = (y / 9) + "%";
        r.el.style.zIndex = String(Math.round(y));
        r.el.style.setProperty("--t", tinggi);
        r.label.hidden = !atas.has(r.data.uid);
      });
    });
  };

  Papan.prototype.lompat = function () {
    if (this.sedangLompat) return;
    const ada = [...this.pemain.values()].filter((r) => r.antre.length);
    if (!ada.length) return;
    this.sedangLompat = true;
    ada.forEach((r) => {
      r.batu = r.antre.shift();
      /* RUBA menghadap ke batu berikutnya, karena jalurnya berkelok ke kiri dan ke kanan */
      if (r.batu < 11) r.el.classList.toggle("is-kiri", BATU[r.batu + 1][0] < BATU[r.batu][0]);
      r.img.classList.remove("is-lompat");
      void r.img.offsetWidth;
      r.img.classList.add("is-lompat");
      if (r.batu === 11) { r.el.classList.add("is-puncak"); suara("audio/sfx/hore.mp3"); }
    });
    this.atur();
    setTimeout(() => { this.sedangLompat = false; this.lompat(); }, 360);
  };

  const waktuTeks = (ms) => { const d = Math.max(0, Math.round(ms / 1000)); return Math.floor(d / 60) + ":" + String(d % 60).padStart(2, "0"); };

  Papan.prototype.papanAtas = function () {
    this.urutan = [...this.pemain.values()].sort((a, b) => peringkat(a.data, b.data));
    const ol = $("#papanAtas");
    ol.textContent = "";
    this.urutan.slice(0, 5).forEach((r) => {
      const p = r.data;
      const li = el("li");
      li.append(imgRubah(p, "ld__mini"));
      const teks = el("span");
      teks.append(el("b", "", p.nama), el("small", "", p.selesai ? `Puncak · ${p.skor} poin` : `Batu ${batuDari(p)} dari 11 · ${p.skor} poin`));
      li.append(teks);
      ol.append(li);
    });
    $("#jumlahSampai").textContent = this.urutan.filter((r) => r.data.selesai).length;
  };

  Papan.prototype.detik = function () {
    if (!this.mulai || document.body.dataset.status !== "main") return;
    $("#waktu").textContent = waktuTeks(Date.now() - this.mulai);
  };

  Papan.prototype.podium = function () {
    this.urutan = [...this.pemain.values()].sort((a, b) => peringkat(a.data, b.data));
    const tiga = $("#podium");
    tiga.textContent = "";
    const susun = [1, 0, 2];
    susun.forEach((i) => {
      const r = this.urutan[i];
      const li = el("li", "ld__juara ld__juara--" + (i + 1));
      if (r) {
        const p = r.data;
        li.append(imgRubah({ ...p, aksesori: (p.aksesori || []).filter((a) => !["topi-cap", "peci", "bandana"].includes(a)) }, "ld__juara-rubah", i === 0 ? ["mahkota"] : []));
        li.append(el("b", "", p.nama));
        li.append(el("small", "", `${p.skor} poin${p.selesai && this.mulai ? " · " + waktuTeks(p.selesai - this.mulai) : ""}`));
      }
      li.append(el("span", "ld__blok", String(i + 1)));
      tiga.append(li);
    });
    const lain = $("#peringkatLain");
    lain.textContent = "";
    this.urutan.slice(3, 10).forEach((r, i) => {
      const li = el("li");
      li.append(el("span", "", `${i + 4}. ${r.data.nama}`), el("b", "", `${r.data.skor} poin`));
      lain.append(li);
    });
    suara("audio/sfx/hore.mp3");
  };

  /* ============================== MULAI ============================== */
  if (q.has("layar")) host((q.get("layar") || "").toUpperCase());
  else if (q.get("kode")) pemain(q.get("kode").toUpperCase());
  else pesan("Kode lomba belum ada", "Pindai QR di layar depan untuk bergabung ke lomba.");
})();
