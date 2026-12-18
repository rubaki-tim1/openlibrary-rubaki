/* =========================================================
   RUBAKI · js/lomba.js
   Lomba naik bukit (Puncak Petualangan). Siapa saja boleh jadi host, tanpa PIN.

   Dua tampilan dalam satu halaman:
   - lomba.html?kode=RUBAKI26   pemain: isi nama, pilih rubah, tunggu aba-aba
   - lomba.html?layar=RUBAKI26  layar depan (host: orang tua, guru, panitia; di laptop/proyektor): lobi + QR, bukit, podium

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
  const tampil = (id) => ["layarDaftar", "layarTunggu", "layarSoal", "layarPesan", "layarDepan"].forEach((x) => { $("#" + x).hidden = x !== id; });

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
    try { await S.siap(); } catch (e) {
      /* Firebase hanya menerima 100 pemain baru per jam dari satu alamat internet (misalnya satu Wi-Fi) */
      if (String(e && (e.code || e.message)).includes("too-many-requests")) return pesan("Wi-Fi ini sedang penuh", "Terlalu banyak pemain baru dari jaringan yang sama. Matikan Wi-Fi dan pakai data seluler, lalu muat ulang halaman ini.");
      return pesan("Belum tersambung", "Cek internet HP-mu, lalu muat ulang halaman ini.");
    }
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
        err.textContent = "Belum bisa bergabung. Coba lagi sebentar, atau tanya kakak pemandu.";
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
      if (sesi.status === "main" && !mainSoal.jalan) mainSoal(kode, aku);
      if (sesi.status === "selesai") pesan("Lombanya sudah selesai", "Lihat layar depan untuk tahu siapa juaranya!");
    });
  }

  /* ---------- Balapan soal: satu soal benar = naik satu batu, 11 batu sampai puncak ----------
     Soal diambil acak dari paket kuis (data/lomba-kuis.js), urutannya beda tiap HP. Jawaban salah tidak
     menaikkan batu: kunci jawaban ditunjukkan sebentar lalu soal berikutnya muncul. Poin per soal benar
     10 ditambah bonus cepat sampai 8, jadi paling besar 198 (aturan Firestore membatasi skor 200). */
  const BATU_PUNCAK = 11;
  function kumpulanSoal() {
    const semua = [];
    Object.values(window.PAKET_KUIS || {}).forEach((pk) => pk.soal.forEach((x) => {
      if (x.jenis !== "urut" && x.pilihan && !x.kabur) semua.push({ ...x, bagian: pk.judul });
    }));
    for (let i = semua.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [semua[i], semua[j]] = [semua[j], semua[i]]; }
    return semua;
  }
  async function mainSoal(kode, aku) {
    mainSoal.jalan = true;
    const daftar = kumpulanSoal();
    if (!daftar.length) return pesan("Soal belum tersedia", "Tanya kakak pemandu, ya.");
    const kini = (await S.ambilAku(kode).catch(() => null)) || aku;
    let batu = Math.min(BATU_PUNCAK, kini.langkah || 0), skor = kini.skor || 0, ke = 0, mulai = 0, kunci = false;
    $("#soalRubah").textContent = ""; $("#soalRubah").append(imgRubah(aku, "ls__rubah"));
    tampil("layarSoal");
    const segarAtas = () => {
      $("#soalBatu").textContent = `Batu ${batu} dari ${BATU_PUNCAK}`;
      $("#soalSkor").textContent = skor + " poin";
      $("#soalBar").style.width = (batu / BATU_PUNCAK) * 100 + "%";
    };
    const lapor = (selesai) => S.lapor(kode, { langkah: batu, total: BATU_PUNCAK, skor, ...(selesai ? { selesai: "sekarang" } : {}) }).catch(() => setTimeout(() => lapor(selesai), 2500));
    const puncak = () => {
      $("#soalIsi").hidden = true; $("#soalTamat").hidden = false;
      $("#soalTamatTeks").textContent = `Kamu sampai di puncak dengan ${skor} poin. Lihat layar depan untuk tahu siapa juaranya!`;
      suara("audio/sfx/hore.mp3");
    };
    if (kini.selesai || batu >= BATU_PUNCAK) { segarAtas(); return puncak(); }

    function tampilkan() {
      const soal = daftar[ke % daftar.length]; ke++;
      kunci = false; mulai = Date.now();
      $("#soalBagian").textContent = soal.bagian;
      $("#soalTanya").textContent = soal.tanya;
      const g = $("#soalGambar"); g.hidden = !soal.gambar; if (soal.gambar) g.src = soal.gambar;
      $("#soalUcap").textContent = ""; $("#soalUcap").className = "ls__ucap";
      const wadah = $("#soalPilihan"); wadah.innerHTML = "";
      wadah.className = "ls__pilihan" + (soal.pilihan.length === 2 ? " ls__pilihan--dua" : "") + (soal.pilihan.some((p) => p.gambar || p.warna) ? " ls__pilihan--gambar" : "");
      soal.pilihan.forEach((p, i) => {
        const b = el("button", "ls__pil ls__pil--" + i); b.type = "button";
        b.append(el("span", "ls__huruf", "ABCD"[i]));
        if (p.warna) b.append(imgRubah({ warna: p.warna, aksen: "polos", aksesori: [] }, "ls__pil-rubah"));
        else if (p.gambar) { const im = el("img", "ls__pil-gambar"); im.src = p.gambar; im.alt = p.teks ? "" : "Gambar pilihan"; b.append(im); }
        if (p.teks) b.append(el("span", "ls__pil-teks", p.teks));
        b.addEventListener("click", () => jawab(i, soal, b));
        wadah.append(b);
      });
      wadah.classList.add("ls__masuk");
    }
    function jawab(i, soal, tombol) {
      if (kunci) return; kunci = true;
      const benar = i === soal.benar;
      const tombolSemua = [...$("#soalPilihan").children];
      tombolSemua.forEach((b, k) => { b.disabled = true; b.classList.add(k === soal.benar ? "ls__pil--benar" : "ls__pil--redup"); });
      if (!benar) tombol.classList.add("ls__pil--salah");
      const ucap = $("#soalUcap");
      if (benar) {
        const detik = (Date.now() - mulai) / 1000;
        const poin = 10 + Math.max(0, Math.round(8 - detik / 2));
        batu = Math.min(BATU_PUNCAK, batu + 1); skor = Math.min(200, skor + poin);
        ucap.textContent = batu >= BATU_PUNCAK ? "Benar! Ruba-mu sampai di puncak!" : `Benar! +${poin} poin, Ruba-mu naik ke batu ${batu}.`;
        ucap.classList.add("ls__ucap--benar");
        segarAtas(); lapor(batu >= BATU_PUNCAK);
        $("#soalRubah").classList.remove("ls__lompat"); void $("#soalRubah").offsetWidth; $("#soalRubah").classList.add("ls__lompat");
        suara("audio/sfx/muncul.mp3");
      } else {
        ucap.textContent = "Belum tepat. Ruba-mu tetap di batu ini, coba soal berikutnya!";
        ucap.classList.add("ls__ucap--salah");
      }
      setTimeout(() => (batu >= BATU_PUNCAK ? puncak() : tampilkan()), benar ? 1100 : 1900);
    }
    segarAtas();
    tampilkan();
    S.pantauSesi(kode, (sesi) => { if (sesi && sesi.status === "selesai") pesan("Lomba sudah ditutup", `Poinmu ${skor}. Lihat layar depan untuk tahu siapa juaranya!`); });
  }

  /* ============================== LAYAR DEPAN ============================== */
  /* jalur naik gunung yang berkelok (zigzag) seperti peta petualangan Kahoot/Quizizz.
     Koordinat dalam papan 1600 x 900. Titik 0 = perkemahan start, 11 = puncak. Papan Terdepan ada di kanan. */
  const BATU = [[150, 812], [330, 808], [520, 796], [712, 806], [905, 786], [1040, 664], [850, 612], [650, 626], [452, 594], [316, 470], [500, 382], [700, 262]];
  const TANDA = { 11: "Puncak" };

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

  /* pemandangan memakai aset Gemini (img/ruba/jalur), digambar dengan titik pijak di bawah tengah */
  const gambarAlas = (nama, x, y, lebar, rasio) => `<image href="img/ruba/jalur/${nama}.png" x="${x - lebar / 2}" y="${y - lebar * rasio}" width="${lebar}" height="${lebar * rasio}"/>`;
  const pohon = (x, y, s) => `<ellipse cx="${x}" cy="${y}" rx="${26 * s}" ry="${7 * s}" fill="#000" opacity=".12"/>` + gambarAlas("pohon-pinus", x, y + 4 * s, 84 * s, 220 / 168);
  const semak = (x, y, s) => gambarAlas("semak", x, y + 3 * s, 70 * s, 183 / 220);
  const batuKecil = (x, y, s) => gambarAlas("batu", x, y + 2 * s, 46 * s, 178 / 220);
  function bunga(x, y, w) {
    return `<g transform="translate(${x} ${y})"><path d="M0 0 V-12" stroke="#4E8F38" stroke-width="2"/><circle cx="0" cy="-14" r="4" fill="${w}"/><circle cx="0" cy="-14" r="1.6" fill="#FFF3C4"/></g>`;
  }

  /* Permukaan gunung: satu rumus tinggi tanah untuk tiap x. Puncak di (700, 196), lereng kiri sampai tepi kiri,
     lereng kanan lebih landai. Semua benda (batu, pohon, tiang, balon) ditanam di permukaan ini supaya tidak melayang. */
  const PUNCAK_X = 700, PUNCAK_Y = 196;
  function tanah(x) {
    const d = x - PUNCAK_X, k = d < 0 ? 0.33 : 0.285;
    return PUNCAK_Y + k * Math.pow(Math.sqrt(d * d + 900) - 30, 1.1);
  }
  function jalurGunung() {
    let d = "M-20 900";
    for (let x = -20; x <= 1620; x += 20) d += ` L${x} ${Math.min(900, tanah(x)).toFixed(1)}`;
    return d + " L1620 900 Z";
  }
  /* sisi kiri gunung (membelakangi matahari) digelapkan; garis punggung turun dari puncak ke kaki depan */
  function sisiGelap() {
    let d = `M${PUNCAK_X} ${PUNCAK_Y}`;
    for (let x = PUNCAK_X; x >= -20; x -= 20) d += ` L${x} ${tanah(x).toFixed(1)}`;
    return d + ` L-20 900 L520 900 C560 760 620 560 ${PUNCAK_X - 6} ${PUNCAK_Y + 40} Z`;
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
    /* sungai di lembah: datang dari kanan, berbelok turun di tengah, jadi jalur batu menyeberanginya dua kali */
    const SUNGAI = "M1620 690 C1400 700 1200 740 1000 722 C860 710 760 700 690 740 C640 770 620 830 640 910 L700 910 C690 840 700 790 740 770 C800 742 880 760 1000 768 C1200 786 1400 744 1620 736 Z";
    const diSungai = (x, y) => (x > 640 && y > 670 && y < 800) || (x > 580 && x < 760 && y > 720);
    const jauh = (x, y, min) => sepanjang.every(([bx, by]) => Math.hypot(bx - x, (by - y) * 1.3) > min);
    const jalur = jalurHalus(BATU);

    /* pemandangan: pohon, semak, batu, bunga di lereng, tidak menutupi jalur */
    const hiasan = [];
    /* kelompok hutan: pohon berkumpul di beberapa titik lereng, sisanya tersebar */
    const HUTAN = [[120, 640], [260, 560], [1180, 560], [1350, 640], [980, 470], [400, 700], [1450, 760], [880, 760]];
    for (let i = 0; i < 520 && hiasan.length < 78; i++) {
      let x, y;
      if (r() < 0.6) { const [hx, hy] = HUTAN[r() * HUTAN.length | 0]; x = hx + (r() - 0.5) * 220; y = hy + (r() - 0.5) * 120; }
      else { x = 20 + r() * 1560; y = 240 + r() * 640; }
      if (y < tanah(x) + 26 || y > 890) continue; /* hanya di badan gunung, tidak di langit */
      if (y < 330) continue; /* puncak dibiarkan lapang untuk pesta */
      if (!jauh(x, y, 92) || diSungai(x, y)) continue;
      const k = r();
      hiasan.push({ y, svg: k < 0.62 ? pohon(x, y, 0.45 + (y / 900) * 0.7)
        : k < 0.8 ? semak(x, y, 0.6 + (y / 900) * 0.6)
        : k < 0.85 ? batuKecil(x, y, 0.6 + (y / 900) * 0.5)
        : bunga(x, y, ["#F2A7BF", "#FFD54F", "#B9A3E3", "#fff"][r() * 4 | 0]) });
    }
    hiasan.sort((a, b) => a.y - b.y);

    /* batu pijakan kecil yang rapat di sepanjang jalur, berkelok seperti ular; makin tinggi makin kecil supaya terasa jauh */
    const titik = [];
    for (let i = 0; i < BATU.length - 1; i++) {
      const p0 = BATU[i - 1] || BATU[i], p1 = BATU[i], p2 = BATU[i + 1], p3 = BATU[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      for (let k = 0; k < 60; k++) {
        const t = k / 60, u = 1 - t;
        titik.push([u * u * u * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p2[0], u * u * u * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p2[1]]);
      }
    }
    const kecil = [];
    let sisa = 0;
    for (let i = 1; i < titik.length; i++) {
      const [x, y] = titik[i], skala = 0.55 + (y / 900) * 0.55;
      sisa += Math.hypot(x - titik[i - 1][0], y - titik[i - 1][1]);
      if (sisa < 30 * skala) continue;
      sisa = 0;
      if (BATU.some(([bx, by]) => Math.hypot(bx - x, by - y) < 40)) continue;
      const rx = (17 + r() * 5) * skala, ry = rx * (0.5 + r() * 0.12), miring = (r() - 0.5) * 24, geser = (r() - 0.5) * 8;
      kecil.push(`<g transform="translate(${x + geser} ${y}) rotate(${miring})"><ellipse cy="${5 * skala}" rx="${rx}" ry="${ry}" fill="#7F776A"/><ellipse rx="${rx}" ry="${ry}" fill="${["#DDD6C7", "#D3CBBA", "#E6E0D3"][r() * 3 | 0]}" stroke="#B9AF9C" stroke-width="1.5"/><ellipse cx="${-rx * 0.3}" cy="${-ry * 0.3}" rx="${rx * 0.35}" ry="${ry * 0.3}" fill="#fff" opacity=".35"/></g>`);
    }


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
      const kiri = n === "11" ? x - 196 - lebar : x + 52;
      const tiangX = kiri + (n === "11" ? lebar : 0), dasar = tanah(tiangX) + 6, tinggi = dasar - (y - 78);
      return `<g transform="translate(${kiri} ${y - 78})"><ellipse cx="${n === "11" ? lebar : 0}" cy="${tinggi}" rx="10" ry="3" fill="#000" opacity=".18"/><path d="M${n === "11" ? lebar : 0} 0 V${tinggi}" stroke="#6E3F1C" stroke-width="5"/>`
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
      <path d="${jalurGunung()}" fill="#000" opacity=".10" transform="translate(14 10)"/>
      <path d="${jalurGunung()}" fill="url(#lbGunung)"/>
      <path d="${sisiGelap()}" fill="#2F6B2A" opacity=".22"/>
      <path d="M${PUNCAK_X} ${PUNCAK_Y} C${PUNCAK_X + 40} ${PUNCAK_Y + 120} ${PUNCAK_X + 160} ${PUNCAK_Y + 260} ${PUNCAK_X + 330} ${PUNCAK_Y + 420}" fill="none" stroke="#B8E39A" stroke-width="10" stroke-linecap="round" opacity=".45"/>
      <g fill="none" stroke="#4F8F3A" stroke-width="3" stroke-linecap="round" opacity=".25">
        <path d="M230 600 q60 -18 120 -6 M840 430 q50 -10 100 4 M1100 600 q70 -16 140 -4 M420 760 q70 -14 140 0 M1300 720 q60 -12 120 2"/></g>
      <path d="M-20 900 V830 C200 800 500 830 760 812 C1000 796 1240 830 1620 820 V900 Z" fill="#5FA845"/>
      <path d="${SUNGAI}" fill="#5BA7D6"/>
      <path d="M1500 714 h40 M1180 744 h50 M880 736 h36 M668 820 v30" stroke="#CFEAF8" stroke-width="4" stroke-linecap="round" opacity=".8"/>
      <path d="${jalur}" fill="none" stroke="#6FA552" stroke-width="40" stroke-linecap="round" stroke-linejoin="round" opacity=".35"/>
      ${hiasan.map((h) => h.svg).join("")}
      ${kecil.join("")}
      ${gambarAlas("tenda", 100, 836, 150, 139 / 220)}
      <g transform="translate(232 836)"><path d="M-14 0 l14 -14 l14 14 Z" fill="#7A4A26"/><path d="M-10 0 l10 -22 l10 22 Z" fill="#F28C28" opacity=".9"/><path d="M-5 0 l5 -12 l5 12 Z" fill="#FFD54F"/></g>
      ${batu}
      ${tanda}
      <g><path d="M${px - 150} ${py - 118} Q${px} ${py - 88} ${px + 150} ${py - 118}" fill="none" stroke="#6E3F1C" stroke-width="2"/>${bendera}
        <ellipse cx="${px - 150}" cy="${tanah(px - 150) + 6}" rx="10" ry="3" fill="#000" opacity=".18"/><ellipse cx="${px + 150}" cy="${tanah(px + 150) + 6}" rx="10" ry="3" fill="#000" opacity=".18"/>
        <path d="M${px - 150} ${py - 118} V${tanah(px - 150) + 6} M${px + 150} ${py - 118} V${tanah(px + 150) + 6}" stroke="#6E3F1C" stroke-width="5"/></g>
      ${gambarAlas("kue", px + 96, tanah(px + 96) + 10, 92, 1)}
      <g transform="translate(${px + 168} ${tanah(px + 168) + 4})"><ellipse cx="9" cy="0" rx="12" ry="3" fill="#000" opacity=".18"/><path d="M0 0 V-62" stroke="#8E8A94" stroke-width="1.5"/><ellipse cx="0" cy="-76" rx="14" ry="17" fill="#C8436A"/><path d="M18 -6 V-74" stroke="#8E8A94" stroke-width="1.5"/><ellipse cx="18" cy="-88" rx="14" ry="17" fill="#3E9B5B"/></g>`;
  }

  function host(kodeAwal) {
    tampil("layarDepan");
    gambarBukit();
    if (!kodeAwal) return siapkanSesi();
    bukaSesi(kodeAwal);
  }

  /* kode acak untuk lomba baru, tanpa huruf yang mirip angka (O, I, L), supaya dua host tidak berebut kode yang sama */
  const kodeBaru = () => { const h = "ABCDEFGHJKMNPQRSTUVWXYZ"; return "RB" + h[Math.floor(Math.random() * h.length)] + String(Math.floor(100 + Math.random() * 900)); };

  function siapkanSesi() {
    $("#panelSiapkan").hidden = false;
    $("#isianKode").value = kodeBaru();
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
      $("#alamatGabung").textContent = `Kode ${kode} sudah dipakai host lain. Buka lagi dari Arena supaya dapat kode baru.`;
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
      $("#judulBuku").textContent = "Jawab benar satu soal, naik satu batu. Siapa duluan sampai puncak?";
      if (s.status !== status) {
        status = s.status;
        $("#panelLobi").hidden = status !== "lobi";
        $("#panelPapan").hidden = status !== "main";
        $("#panelPodium").hidden = status !== "selesai";
        document.body.dataset.status = status;
        papan.atur(); /* label batu perkemahan baru muncul begitu lomba mulai */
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
        wadah.append(gambar);
        this.lapis.append(wadah);
        r = { data: p, el: wadah, img: gambar, batu: 0, antre: [], acak: hash(p.uid) };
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
    this.urutan = [...this.pemain.values()].sort((a, b) => peringkat(a.data, b.data));
    this.atur();
    this.lompat();
    this.papanAtas();
    this.hadir(daftar);
    /* layar dibuka ulang saat lomba sudah ditutup: podium digambar lagi begitu data pemain tiba */
    if (document.body.dataset.status === "selesai") { clearTimeout(this.tundaPodium); this.tundaPodium = setTimeout(() => this.podium(true), 250); }
  };

  /* lobi: nama yang sudah masuk tampil sebagai deretan kartu kecil, yang terbaru di depan */
  Papan.prototype.hadir = function (daftar) {
    const ul = $("#daftarHadir");
    const MAKS = 14;
    const urut = [...daftar].sort((a, b) => (b.masuk || 0) - (a.masuk || 0));
    ul.textContent = "";
    urut.slice(0, MAKS).forEach((p) => ul.append(el("li", "", p.nama)));
    if (urut.length > MAKS) ul.append(el("li", "ld__hadir-lagi", `+${urut.length - MAKS} lagi`));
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
      });
    });
    this.labelBatu(perBatu);
  };

  /* satu label per batu di bawah batunya: nama yang paling depan di batu itu, ditambah "+N" kalau ramai.
     Label tidak menumpuk di atas rubah atau angka batu, jadi layar tetap bersih walau pemainnya banyak. */
  Papan.prototype.labelBatu = function (perBatu) {
    const lapis = $("#lapisLabel");
    if (!this.label) this.label = new Map();
    const urut = new Map(this.urutan.map((r, i) => [r.data.uid, i]));
    const dipakai = new Set();
    perBatu.forEach((daftar, k) => {
      if (k === 0 && document.body.dataset.status !== "main") return; /* lobi: nama ada di deretan kartu */
      const depan = [...daftar].sort((a, b) => (urut.get(a.data.uid) ?? 0) - (urut.get(b.data.uid) ?? 0))[0];
      let e = this.label.get(k);
      if (!e) { e = el("span", "ld__nama"); lapis.append(e); this.label.set(k, e); }
      e.textContent = "";
      e.append(el("span", "ld__nama-isi", depan.data.nama));
      if (daftar.length > 1) e.append(el("b", "ld__nama-lagi", "+" + (daftar.length - 1)));
      const [bx, by] = BATU[k];
      e.style.left = (bx / 16) + "%";
      e.style.top = ((by + (k === 0 ? 34 : k === 11 ? 30 : 24)) / 9) + "%";
      e.classList.toggle("is-puncak", k === 11);
      e.hidden = false;
      dipakai.add(k);
    });
    this.label.forEach((e, k) => { if (!dipakai.has(k)) e.hidden = true; });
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

  /* papan peringkat di kanan: 8 teratas, tiap baris punya bilah kemajuan batu 0 sampai 11 */
  const TAMPIL_PAPAN = 8;
  Papan.prototype.papanAtas = function () {
    const ol = $("#papanAtas");
    ol.textContent = "";
    this.urutan.slice(0, TAMPIL_PAPAN).forEach((r, i) => {
      const p = r.data, batu = batuDari(p);
      const li = el("li", "ld__baris" + (i < 3 ? " ld__baris--" + (i + 1) : "") + (p.selesai ? " is-puncak" : ""));
      li.append(el("span", "ld__no", String(i + 1)), imgRubah(p, "ld__mini"));
      const teks = el("span", "ld__teks");
      const atas = el("span", "ld__teks-atas");
      atas.append(el("b", "", p.nama), el("small", "", `${p.skor} poin`));
      const bilah = el("span", "ld__bilah");
      const isi = el("i");
      isi.style.width = (batu / 11) * 100 + "%";
      bilah.append(isi);
      teks.append(atas, bilah, el("small", "ld__posisi", p.selesai ? "Sampai di puncak" : `Batu ${batu} dari 11`));
      li.append(teks);
      ol.append(li);
    });
    const sisa = this.urutan.length - TAMPIL_PAPAN;
    $("#papanSisa").hidden = sisa <= 0;
    $("#papanSisa").textContent = sisa > 0 ? `+${sisa} pemain lain sedang mendaki` : "";
    $("#jumlahSampai").textContent = this.urutan.filter((r) => r.data.selesai).length;
    $("#jumlahSemua").textContent = this.urutan.length;
  };

  Papan.prototype.detik = function () {
    if (!this.mulai || document.body.dataset.status !== "main") return;
    $("#waktu").textContent = waktuTeks(Date.now() - this.mulai);
  };

  Papan.prototype.podium = function (ulang) {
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
      const blok = el("span", "ld__blok", String(i + 1));
      const piala = el("img", "ld__piala");
      piala.src = `img/ruba/piala/${["emas", "perak", "perunggu"][i]}.png`;
      piala.alt = "";
      blok.prepend(piala);
      li.append(blok);
      tiga.append(li);
    });
    const lain = $("#peringkatLain");
    lain.textContent = "";
    this.urutan.slice(3, 11).forEach((r, i) => {
      const li = el("li");
      li.append(el("span", "ld__no", String(i + 4)), el("span", "ld__lanjut-nama", r.data.nama), el("b", "", `${r.data.skor} poin`));
      lain.append(li);
    });
    if (!ulang) suara("audio/sfx/hore.mp3");
  };

  /* ============================== MULAI ============================== */
  /* layar depan hanya untuk host yang masuk dengan Google (js/akun.js) */
  if (q.has("layar")) (q.get("server") === "lokal" || !window.RubakiAkun ? Promise.resolve(true) : RubakiAkun.gerbang()).then(() => host((q.get("layar") || "").toUpperCase()));
  else if (q.get("kode")) pemain(q.get("kode").toUpperCase());
  else pesan("Kode lomba belum ada", "Pindai QR di layar depan untuk bergabung ke lomba.");
})();
