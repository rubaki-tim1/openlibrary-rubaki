/* =========================================================
   RUBAKI · js/permainan.js
   Permainan RUBAKI. Bisa dimainkan sendiri di permainan.html?game=<id>, atau ditanam di HP pemain
   saat Main Bareng di event (kuis.html) lewat window.RubaMain.jalankan(id, wadah, opsi).
     eja      Eja Bareng Ruba         susun huruf jadi kata
     hari     Susun Hari Lucu         urutkan gambar cerita
     beda     Cari yang Beda          temukan Ruba yang berbeda
     labirin  Jalan Ruba ke Rak Buku  labirin acak, gerak dengan panah atau usap
     pasang   Pasangkan Sampul        kartu memori sampul buku
     dandan   Dandani Ruba            pilih baju, bulu, aksesori, lalu simpan gambar
     tangkap  Tangkap Buku            buku jatuh di tiga jalur, hindari batu
     ingat    Ingat Urutan Ruba       ulangi urutan tombol yang menyala, makin lama makin panjang
     rapikan  Rapikan Rak             ketuk buku bernomor dari kecil ke besar
     bayangan Tebak Bayangan          kenali Ruba dari bayangannya
     misi     Misi Pustakawan Cilik   quest tiga tahap: cari buku, antar ke rak, hitung pengunjung
     <paket>  tujuh kuis dari data/lomba-kuis.js, dimainkan sendiri dengan penghitung waktu
     puncak   hasil Puncak Petualangan main sendiri (dibaca di detail.html?lomba=SOLO)
   Skor tiap permainan 100 sampai 1000, dihitung dari waktu dan jumlah salah (lihat hitungSkor).
   ========================================================= */
(function () {
  /* Halaman permainan sekarang juga dibuka lewat fetch (js/navigasi.js), supaya musik tidak putus saat
     masuk dan keluar game. Timer, frame animasi, dan pendengar keyboard yang dibuat di tengah permainan
     dicatat di sini, lalu dihentikan semua saat pengunjung pindah halaman (event rubaki:tinggalkan),
     supaya game tidak terus berjalan di latar atau berbunyi di halaman lain. */
  const timerGame = new Set(), ulangGame = new Set(), frameGame = new Set(), dengarGame = [];
  const setTimeout = (f, ms) => { const id = window.setTimeout(() => { timerGame.delete(id); f(); }, ms); timerGame.add(id); return id; };
  const setInterval = (f, ms) => { const id = window.setInterval(f, ms); ulangGame.add(id); return id; };
  const requestAnimationFrame = (f) => { const id = window.requestAnimationFrame((t) => { frameGame.delete(id); f(t); }); frameGame.add(id); return id; };
  const dengarDokumen = (jenis, fn) => { document.addEventListener(jenis, fn); dengarGame.push([jenis, fn]); };
  document.addEventListener("rubaki:tinggalkan", () => {
    timerGame.forEach((id) => window.clearTimeout(id)); timerGame.clear();
    ulangGame.forEach((id) => window.clearInterval(id)); ulangGame.clear();
    frameGame.forEach((id) => window.cancelAnimationFrame(id)); frameGame.clear();
    dengarGame.splice(0).forEach(([j, fn]) => document.removeEventListener(j, fn));
    K.papan = null; K.selesai = null; K.habis = true;
  });
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };
  const acak = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const pilihSatu = (a) => a[Math.floor(Math.random() * a.length)];
  /* K menunjuk elemen tempat permainan berjalan. Diisi ulang setiap jalankan(). */
  const K = { papan: null, ucap: null, ruba: null, bintang: null, tertanam: false, selesai: null, target: 45, nyawa: 3, habis: false, pakaiNyawa: false };
  const NYAWA = 3; /* main sendiri: boleh salah 3 kali, nyawa habis berarti permainan selesai */
  let papan = null;
  const jejak = { mulai: 0, salah: 0 };
  /* ---------- Efek suara permainan ----------
     Semua efek adalah rekaman alat musik sungguhan dari Versilian Community Sample Library (CC0),
     bukan bunyi buatan synth. Sumber tiap file ada di audio/sfx/SUMBER.md.
     klik   : ketukan wood block  audio/sfx/ketuk-1..3.mp3
     langkah: ketukan slit drum kayu saat Ruba melangkah di Labirin  langkah-1..3.mp3
     nabrak : slit drum rendah saat Ruba menabrak dinding Labirin  nabrak.mp3
     benar  : xylophone tiga nada naik (benar.mp3) atau glockenspiel (bintang-1..3.mp3)
     salah  : dua nada marimba turun yang lembut  salah.mp3
     selesai: arpeggio xylophone dengan lonceng angin  hore.mp3
     File diputar lewat Web Audio supaya langsung berbunyi saat diketuk (penting di HP); kalau
     browser tidak mendukung, dipakai elemen <audio> biasa. Suara selalu menyala. */
  const sfx = (() => {
    const V = "?v=2"; /* naikkan kalau file di audio/sfx/ diganti */
    let ctx = null;
    const nyala = () => true;
    const ac = () => {
      if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { ctx = new C(); } catch { return null; } }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    };
    const buffer = {};
    const muat = (src) => {
      const c = ac(); if (!c || !window.fetch) return null;
      if (!buffer[src]) {
        buffer[src] = fetch(src + V).then((r) => r.arrayBuffer())
          .then((d) => new Promise((ok, gagal) => c.decodeAudioData(d, ok, gagal)))
          .catch(() => { buffer[src] = null; return null; });
      }
      return buffer[src];
    };
    const cadangan = {};
    const lewatAudio = (src, vol) => { try { const a = (cadangan[src] = cadangan[src] || new Audio(src + V)).cloneNode(); a.volume = vol; a.play().catch(() => {}); } catch { /* tanpa suara */ } };
    const file = (src, vol = 0.6, nada = 1) => {
      const c = ac(), janji = muat(src);
      if (!c || !janji) { lewatAudio(src, vol); return; }
      janji.then((buf) => {
        if (!buf) { lewatAudio(src, vol); return; }
        const s = c.createBufferSource(), g = c.createGain();
        s.buffer = buf; s.playbackRate.value = nada; g.gain.value = vol;
        s.connect(g).connect(c.destination); s.start();
      });
    };
    /* file yang sering dipakai disiapkan saat permainan dimulai, supaya bunyi pertama tidak telat */
    const siapkan = () => { ["ketuk-1", "ketuk-2", "ketuk-3", "benar", "salah", "langkah-1", "langkah-2", "langkah-3", "nabrak"].forEach((n) => muat(`audio/sfx/${n}.mp3`)); };
    const salahSatu = (n) => 1 + Math.floor(Math.random() * n);
    return {
      nyala, siapkan,
      atur(v) { try { localStorage.setItem("rubaki:sfx", v ? "nyala" : "mati"); } catch { /* kosong */ } },
      klik() { if (nyala()) file(`audio/sfx/ketuk-${salahSatu(3)}.mp3`, 0.32); },
      /* nada langkah sedikit diacak supaya tidak terdengar seperti satu bunyi yang diulang-ulang */
      langkah() { if (nyala()) file(`audio/sfx/langkah-${salahSatu(3)}.mp3`, 0.3, 0.96 + Math.random() * 0.08); },
      nabrak() { if (nyala()) file("audio/sfx/nabrak.mp3", 0.35); },
      benar() { if (nyala()) file(Math.random() < .5 ? "audio/sfx/benar.mp3" : `audio/sfx/bintang-${salahSatu(3)}.mp3`, 0.5); },
      salah() { if (nyala()) file("audio/sfx/salah.mp3", 0.45); },
      selesai() { if (nyala()) file("audio/sfx/hore.mp3", 0.6); }
    };
  })();
  /* tik setiap tombol di papan permainan ditekan (semua permainan, juga di HP saat Main Bareng) */
  document.addEventListener("pointerdown", (e) => {
    const t = e.target.closest && e.target.closest("button");
    /* tombol yang punya bunyi sendiri (panah Labirin) diberi data-sunyi supaya tidak berbunyi dobel */
    if (t && !t.disabled && !t.hasAttribute("data-sunyi") && K.papan && K.papan.contains(t)) sfx.klik();
  }, true);
  const keliru = () => {
    if (K.habis) return;
    jejak.salah++; sfx.salah();
    if (!K.pakaiNyawa) return;
    K.nyawa = Math.max(0, K.nyawa - 1);
    segarNyawa(true);
    if (K.nyawa === 0) habisNyawa();
  };
  /* nyawa tampil sebagai tiga hati; hati yang hilang mengecil dan memudar pelan */
  const HATI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-9.3-9.2C1.4 7.4 3.6 4 7 4c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.6 3.4 4.3 6.8C19.5 15.4 12 20 12 20z" fill="currentColor"/></svg>';
  function segarNyawa(baruHilang) {
    const w = K.bintang; if (!w) return;
    if (!K.pakaiNyawa) { w.innerHTML = ""; w.removeAttribute("aria-label"); return; }
    if (w.children.length !== NYAWA || !w.classList.contains("nyawa")) {
      w.classList.add("nyawa"); w.innerHTML = "";
      for (let i = 0; i < NYAWA; i++) { const h = document.createElement("span"); h.className = "nyawa__hati"; h.innerHTML = HATI; w.append(h); }
    }
    [...w.children].forEach((h, i) => { const ada = i < K.nyawa; h.classList.toggle("hilang", !ada); if (!ada && baruHilang && i === K.nyawa) { h.classList.remove("lepas"); void h.offsetWidth; h.classList.add("lepas"); } });
    w.setAttribute("aria-label", `Sisa nyawa ${K.nyawa} dari ${NYAWA}`);
  }
  function habisNyawa() {
    K.habis = true;
    ruba.ucap("Yah, nyawanya habis. Ayo coba lagi!", "sedih");
    setTimeout(() => {
      /* sisa putaran permainan yang masih berjalan menulis ke wadah kosong yang tidak tampil */
      if (papan) { papan.innerHTML = ""; papan = document.createElement("div"); }
      ruba.ucap("Yah, nyawanya habis. Ayo coba lagi!");
      if (K.selesai) K.selesai({ judul: "Nyawa habis", teks: "Kamu sudah salah tiga kali. Tarik napas, lalu coba lagi, ya!", skor: 0, gagal: true, detik: Math.round((Date.now() - jejak.mulai) / 1000), salah: jejak.salah, data: "" });
    }, 700);
  }
  const R = window.RubahLomba;
  const tunda = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const gerakPelan = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Ruba di atas papan: gambar dan ucapannya ---------- */
  const ruba = {
    ucap(teks, rasa) {
      if (K.ucap) K.ucap.textContent = teks;
      if (rasa === "senang" && !ruba.diam) sfx.benar();
      const img = K.ruba;
      if (!img) return;
      img.classList.remove("senang", "sedih"); void img.offsetWidth;
      if (rasa) img.classList.add(rasa);
      /* pose dari Gemini sebentar: senang jadi pose menang, salah jadi pose berpikir, lalu kembali ke bajunya */
      if (rasa === "senang" || rasa === "sedih") {
        if (!ruba.asal) ruba.asal = img.src;
        img.src = `img/ruba/pose/${rasa === "senang" ? (Math.random() < .5 ? "menang" : "lompat") : "pikir"}.png`;
        clearTimeout(ruba.jeda);
        ruba.jeda = setTimeout(() => { if (ruba.asal) { img.src = ruba.asal; ruba.asal = null; } }, 1400);
      }
    },
    baju(opsi) { R.gambar({ outfit: "polos", warna: "oranye", tampak: "depan", ...opsi }).then((s) => { if (K.ruba) { K.ruba.src = s; ruba.asal = null; } }).catch(() => {}); }
  };
  const PUJI = ["Hebat!", "Pintar!", "Keren sekali!", "Tepat!", "Wah, kamu jago!"];
  const SEMANGAT = ["Hampir! Coba lagi, ya.", "Eits, belum tepat.", "Ayo, kamu pasti bisa!"];

  /* dulu bintang kemajuan; sekarang tempat itu dipakai untuk nyawa, kemajuan sudah tampil di teks soal */
  function bintang() { segarNyawa(false); }
  /* skor 100 sampai 1000. Tiap salah -40, tiap detik lewat dari target -6. */
  function hitungSkor() {
    const detik = (Date.now() - jejak.mulai) / 1000;
    return Math.max(100, Math.min(1000, Math.round(1000 - jejak.salah * 40 - Math.max(0, detik - K.target) * 6)));
  }
  function selesai(judul, teks, skor, data) {
    if (K.habis) return;
    const hasil = { judul, teks, skor: skor == null ? hitungSkor() : skor, detik: Math.round((Date.now() - jejak.mulai) / 1000), salah: jejak.salah, data: data || "" };
    ruba.diam = true; ruba.ucap(judul, "senang"); ruba.diam = false;
    sfx.selesai();
    if (K.selesai) K.selesai(hasil);
  }
  const goyang = (n) => { n.classList.remove("goyang"); void n.offsetWidth; n.classList.add("goyang"); };

  /* =================== 1. EJA BARENG RUBA =================== */
  const KATA = [
    { kata: "BUKU", gambar: "📚", petunjuk: "Ruba selalu membawanya." },
    { kata: "KURA", gambar: "🐢", petunjuk: "Ia pergi ke pasar membeli benih." },
    { kata: "LEBAH", gambar: "🐝", petunjuk: "Hewan kecil pembuat madu." },
    { kata: "BEBEK", gambar: "🦆", petunjuk: "Suaranya kwek kwek." },
    { kata: "RUBA", gambar: "🦊", petunjuk: "Maskot RUBAKI!" },
    { kata: "KELINCI", gambar: "🐰", petunjuk: "Hewan cerdik di Hutan Hijau." },
    { kata: "BULAN", gambar: "🌙", petunjuk: "Bersinar di langit malam." },
    { kata: "POHON", gambar: "🌳", petunjuk: "Tempat burung bersarang." },
    { kata: "IKAN", gambar: "🐟", petunjuk: "Berenang di sungai." },
    { kata: "PANTAI", gambar: "🏖️", petunjuk: "Ada pasir dan ombak." }
  ];
  async function eja() {
    const soal = acak(KATA).slice(0, 5);
    for (let r = 0; r < soal.length; r++) {
      bintang(r, soal.length);
      await satuKata(soal[r]);
      ruba.ucap(pilihSatu(PUJI), "senang");
      await tunda(1100);
    }
    bintang(soal.length, soal.length);
    selesai("Hebat! Semua kata beres", "Kamu sudah mengeja lima kata bersama Ruba.");
  }
  function satuKata(s) {
    return new Promise((beres) => {
      papan.innerHTML = "";
      ruba.ucap(`${s.petunjuk} Susun hurufnya, ya!`);
      const wadah = el("div", "eja");
      const gbr = el("div", "eja__gambar", s.gambar); gbr.setAttribute("aria-hidden", "true");
      const kotak = el("div", "eja__kotak");
      const slot = [...s.kata].map(() => { const x = el("span", "eja__slot"); kotak.append(x); return x; });
      const tambahan = acak("ABDEGIKLMNOPRSTU".split("").filter((h) => !s.kata.includes(h))).slice(0, 2);
      const huruf = el("div", "eja__huruf");
      let isi = 0;
      acak([...s.kata, ...tambahan]).forEach((h) => {
        const b = el("button", "eja__h", h); b.type = "button"; b.setAttribute("aria-label", "Huruf " + h);
        b.addEventListener("click", () => {
          if (h === s.kata[isi]) {
            slot[isi].textContent = h; slot[isi].classList.add("terisi"); b.disabled = true; b.classList.add("pakai"); isi++;
            if (isi === s.kata.length) { kotak.classList.add("benar"); beres(); }
          } else { keliru(); goyang(b); ruba.ucap(`Bukan ${h}. Huruf berikutnya apa, ya?`, "sedih"); }
        });
        huruf.append(b);
      });
      wadah.append(gbr, kotak, huruf);
      papan.append(wadah);
      huruf.querySelector("button").focus();
    });
  }

  /* =================== 2. SUSUN HARI LUCU =================== */
  async function hari() {
    const daftar = acak(PAKET_KUIS["susun-cerita"].soal);
    for (let r = 0; r < daftar.length; r++) {
      bintang(r, daftar.length);
      await satuCerita(daftar[r]);
      ruba.ucap(pilihSatu(PUJI) + " Ceritanya sudah urut.", "senang");
      await tunda(1400);
    }
    bintang(daftar.length, daftar.length);
    selesai("Ceritanya urut semua!", "Kamu pandai mengingat jalan cerita.");
  }
  function satuCerita(s) {
    return new Promise((beres) => {
      papan.innerHTML = "";
      ruba.ucap(`${s.tanya} Ketuk gambar yang terjadi paling awal.`);
      const wadah = el("div", "susun");
      wadah.append(el("p", "susun__buku", "Dari buku " + s.buku));
      const kisi = el("div", "susun__kisi");
      let berikut = 0;
      acak(s.item.map((it, i) => ({ ...it, i }))).forEach((it) => {
        const b = el("button", "susun__k"); b.type = "button";
        const img = el("img"); img.src = it.gambar; img.alt = ""; img.loading = "lazy";
        const no = el("span", "susun__no");
        b.append(img, el("span", "susun__teks", it.teks), no);
        b.addEventListener("click", () => {
          if (it.i === berikut) {
            berikut++; no.textContent = berikut; b.classList.add("urut"); b.disabled = true;
            if (berikut === s.item.length) beres(); else ruba.ucap(`Betul! Lalu apa yang terjadi?`, "senang");
          } else { keliru(); goyang(b); ruba.ucap(pilihSatu(SEMANGAT), "sedih"); }
        });
        kisi.append(b);
      });
      wadah.append(kisi);
      papan.append(wadah);
    });
  }

  /* =================== 3. CARI YANG BEDA =================== */
  const OUTFIT = Object.keys(R.OUTFIT), WARNA = Object.keys(R.WARNA), AKS = R.PILIHAN_AKSESORI;
  const TINGKAT = [4, 6, 9, 12, 16];
  async function beda() {
    for (let r = 0; r < TINGKAT.length; r++) {
      bintang(r, TINGKAT.length);
      await satuBeda(TINGKAT[r], r);
      ruba.ucap(pilihSatu(PUJI) + " Matamu tajam!", "senang");
      await tunda(1100);
    }
    bintang(TINGKAT.length, TINGKAT.length);
    selesai("Matamu tajam sekali!", "Kamu menemukan semua Ruba yang berbeda.");
  }
  async function satuBeda(n, tingkat) {
    papan.innerHTML = "";
    const dasar = { outfit: pilihSatu(OUTFIT), warna: pilihSatu(WARNA), aksesori: Math.random() < 0.6 ? [pilihSatu(AKS)] : [], tampak: "depan" };
    /* makin tinggi tingkat, bedanya makin kecil: baju dulu, lalu bulu, lalu aksesori */
    const lain = { ...dasar };
    const jenis = ["outfit", "warna", "aksesori"][Math.min(2, Math.floor(tingkat / 2))];
    if (jenis === "outfit") lain.outfit = pilihSatu(OUTFIT.filter((o) => o !== dasar.outfit));
    else if (jenis === "warna") lain.warna = pilihSatu(WARNA.filter((w) => w !== dasar.warna));
    else lain.aksesori = dasar.aksesori.length ? [] : [pilihSatu(AKS)];
    ruba.ucap(`Ada ${n} Ruba. Satu berbeda. Mana dia?`);
    const [a, b] = await Promise.all([R.gambar(dasar), R.gambar(lain)]);
    const target = Math.floor(Math.random() * n);
    return new Promise((beres) => {
      const kisi = el("div", "beda beda--" + n);
      for (let i = 0; i < n; i++) {
        const t = el("button", "beda__k"); t.type = "button"; t.setAttribute("aria-label", "Ruba nomor " + (i + 1));
        const img = el("img"); img.src = i === target ? b : a; img.alt = ""; t.append(img);
        t.addEventListener("click", () => {
          if (i === target) { t.classList.add("ketemu"); [...kisi.children].forEach((x) => { x.disabled = true; }); beres(); }
          else { keliru(); goyang(t); ruba.ucap(pilihSatu(SEMANGAT), "sedih"); }
        });
        kisi.append(t);
      }
      papan.append(kisi);
    });
  }

  /* =================== 4. LABIRIN =================== */
  /* Tiap level punya tiga putaran. Putaran pertama selalu tanpa musuh supaya anak belajar geraknya dulu.
     tikus  : tikus usil yang jalan-jalan sendiri (patroli). Disenggol = nyawa berkurang, Ruba balik ke pintu.
     kejar  : tikus usil yang pelan-pelan mendekati Ruba.
     lentera: diambil Ruba, tikus takut cahaya beberapa detik dan lari ke sarangnya kalau tersenggol.
     tempo  : ms per langkah tikus. Ruba tetap 190 ms per petak, jadi tikus selalu jauh lebih lambat. */
  const LEVEL_LAB = [
    null,
    [{ n: 6 }, { n: 8, tikus: 1, lentera: 1 }, { n: 10, tikus: 1, kejar: 1, lentera: 1 }],
    [{ n: 7 }, { n: 9, tikus: 2, lentera: 1 }, { n: 10, tikus: 1, kejar: 1, lentera: 1 }],
    [{ n: 8 }, { n: 10, tikus: 2, kejar: 1, lentera: 1 }, { n: 11, tikus: 2, kejar: 1, lentera: 2 }],
    [{ n: 8, tikus: 1 }, { n: 10, tikus: 2, kejar: 1, lentera: 1 }, { n: 12, tikus: 2, kejar: 2, lentera: 2 }],
    [{ n: 9, tikus: 1, kejar: 1, lentera: 1 }, { n: 11, tikus: 2, kejar: 1, lentera: 1 }, { n: 12, tikus: 3, kejar: 2, lentera: 2 }]
  ];
  const TEMPO_TIKUS = [0, 640, 600, 560, 520, 480];
  /* level dibaca dari js/level.js kalau sudah ada, kalau belum dari ?level= di alamat; default 1 */
  function levelLabirin() {
    let v = 0;
    /* saat Main Bareng (tertanam di HP pemain) semua pemain dapat level 1 yang sama */
    if (K.tertanam) return 1;
    try { if (window.RubaLevel && typeof window.RubaLevel.level === "function") v = Number(window.RubaLevel.level("labirin")); } catch { v = 0; }
    if (!v) v = Number(new URLSearchParams(location.search).get("level"));
    return Math.min(LEVEL_LAB.length - 1, Math.max(1, Math.round(v) || 1));
  }
  async function labirin() {
    const lv = levelLabirin(), putaran = LEVEL_LAB[lv];
    for (let r = 0; r < putaran.length; r++) {
      bintang(r, putaran.length);
      const ok = await satuLabirin({ ...putaran[r], tempo: TEMPO_TIKUS[lv] });
      if (!ok || K.habis) return;
      ruba.ucap(r < putaran.length - 1 ? "Sampai di rak buku! Yuk ke labirin berikutnya." : "Sampai di rak buku!", "senang");
      await tunda(1200);
    }
    bintang(putaran.length, putaran.length);
    selesai("Ruba sampai di perpustakaan!", "Terima kasih sudah menunjukkan jalannya.");
  }
  function buatLabirin(n, bolong = 0) {
    /* tiap sel menyimpan dinding atas, kanan, bawah, kiri. Dibuat dengan penelusuran mundur (DFS). */
    const sel = Array.from({ length: n * n }, () => ({ d: [1, 1, 1, 1], lewat: false }));
    const arah = [[0, -1, 0, 2], [1, 0, 1, 3], [0, 1, 2, 0], [-1, 0, 3, 1]];
    const tumpuk = [0]; sel[0].lewat = true;
    while (tumpuk.length) {
      const c = tumpuk[tumpuk.length - 1], x = c % n, y = Math.floor(c / n);
      const bisa = arah.filter(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < n && ny < n && !sel[ny * n + nx].lewat; });
      if (!bisa.length) { tumpuk.pop(); continue; }
      const [dx, dy, a, b] = pilihSatu(bisa), t = (y + dy) * n + x + dx;
      sel[c].d[a] = 0; sel[t].d[b] = 0; sel[t].lewat = true; tumpuk.push(t);
    }
    /* Labirin DFS cuma punya satu jalan. Kalau ada tikus, beberapa dinding dalam dibuka supaya ada jalan
       memutar untuk menghindar. Yang dibuka diutamakan ujung buntu, supaya anak tidak gampang terjepit. */
    for (let k = 0, coba = 0; k < bolong && coba < bolong * 30; coba++) {
      const c = Math.floor(Math.random() * n * n), x = c % n, y = Math.floor(c / n);
      const buntu = sel[c].d.reduce((a, b) => a + b, 0) === 3;
      if (!buntu && Math.random() < .6) continue;
      const pilihan = [[1, 0, 1, 3], [0, 1, 2, 0], [-1, 0, 3, 1], [0, -1, 0, 2]].filter(([dx, dy, a]) => sel[c].d[a] && x + dx >= 0 && y + dy >= 0 && x + dx < n && y + dy < n);
      if (!pilihan.length) continue;
      const [dx, dy, a, b] = pilihSatu(pilihan);
      sel[c].d[a] = 0; sel[(y + dy) * n + x + dx].d[b] = 0; k++;
    }
    return sel;
  }
  /* jarak langkah dari satu petak ke semua petak (BFS), dipakai tikus pengejar dan untuk menaruh tikus */
  function jarakDari(sel, n, asal) {
    const jarak = new Array(n * n).fill(Infinity); jarak[asal] = 0;
    const antri = [asal];
    while (antri.length) {
      const c = antri.shift();
      tetangga(sel, n, c).forEach((t) => { if (jarak[t] === Infinity) { jarak[t] = jarak[c] + 1; antri.push(t); } });
    }
    return jarak;
  }
  function tetangga(sel, n, c) {
    const x = c % n, y = Math.floor(c / n), hasil = [];
    if (!sel[c].d[0]) hasil.push(c - n);
    if (!sel[c].d[1]) hasil.push(c + 1);
    if (!sel[c].d[2]) hasil.push(c + n);
    if (!sel[c].d[3]) hasil.push(c - 1);
    return hasil.filter((t) => t >= 0 && t < n * n && (t % n === x || Math.floor(t / n) === y));
  }
  /* gambar tikus usil dan lentera: SVG sendiri berwarna lembut, tanpa garis tepi gelap, tanpa emoji baru */
  const SVG_TIKUS = '<svg viewBox="0 0 64 56" aria-hidden="true"><path d="M8 40c-6 1-7 7-2 9" fill="none" stroke="#E8A3A8" stroke-width="3" stroke-linecap="round"/><ellipse cx="32" cy="38" rx="22" ry="15" fill="#A9A2B3"/><ellipse cx="32" cy="42" rx="14" ry="9" fill="#D9D3E0"/><circle cx="17" cy="17" r="10" fill="#A9A2B3"/><circle cx="17" cy="17" r="6" fill="#F4C4CB"/><circle cx="47" cy="17" r="10" fill="#A9A2B3"/><circle cx="47" cy="17" r="6" fill="#F4C4CB"/><ellipse cx="32" cy="28" rx="17" ry="14" fill="#BDB6C6"/><circle cx="25" cy="27" r="3.4" fill="#3B3346"/><circle cx="39" cy="27" r="3.4" fill="#3B3346"/><circle cx="26.2" cy="25.8" r="1.2" fill="#fff"/><circle cx="40.2" cy="25.8" r="1.2" fill="#fff"/><ellipse cx="32" cy="34" rx="3.2" ry="2.4" fill="#E58C9A"/><circle cx="21" cy="34" r="3" fill="#F4C4CB" opacity=".7"/><circle cx="43" cy="34" r="3" fill="#F4C4CB" opacity=".7"/></svg>';
  const SVG_LENTERA = '<svg viewBox="0 0 48 64" aria-hidden="true"><circle cx="24" cy="38" r="22" fill="#FFE7A3" opacity=".55"/><path d="M17 12a7 7 0 0 1 14 0" fill="none" stroke="#C98B3B" stroke-width="3" stroke-linecap="round"/><rect x="14" y="14" width="20" height="6" rx="3" fill="#D9973F"/><rect x="15" y="20" width="18" height="28" rx="6" fill="#FFD66B"/><ellipse cx="24" cy="35" rx="5" ry="8" fill="#FFF4C9"/><rect x="13" y="47" width="22" height="6" rx="3" fill="#D9973F"/></svg>';
  function satuLabirin(atur) {
    const n = atur.n, jumlahTikus = (atur.tikus || 0) + (atur.kejar || 0);
    return new Promise((beres) => {
      papan.innerHTML = "";
      ruba.ucap(jumlahTikus
        ? (atur.lentera ? "Ada tikus usil! Jangan sampai disenggol. Ambil lentera biar tikusnya takut." : "Ada tikus usil! Hindari dia, ya, lalu bawa aku ke rak buku.")
        : "Bantu aku ke rak buku! Pakai tombol panah atau usap layar.");
      const sel = buatLabirin(n, jumlahTikus ? Math.round(n * n * .07) : 0);
      const wadah = el("div", "lab");
      const kisi = el("div", "lab__kisi"); kisi.style.setProperty("--n", n);
      kisi.setAttribute("role", "application"); kisi.setAttribute("aria-label", "Labirin. Pakai tombol panah untuk menggerakkan Ruba ke rak buku.");
      kisi.tabIndex = -1; /* tombol panah didengar di seluruh halaman, jadi kisi tidak perlu garis fokus */
      sel.forEach((s) => {
        const c = el("div", "lab__sel");
        c.style.borderWidth = s.d.map((w) => (w ? "3px" : "0")).join(" ");
        kisi.append(c);
      });
      const tujuan = n * n - 1;
      kisi.children[tujuan].append(Object.assign(el("span", "lab__rak", "📚"), { ariaHidden: "true" }));
      /* Ruba berjalan di lapisan sendiri di atas kisi dan meluncur dari petak ke petak (transform),
         bukan dipindah ke petak berikutnya sekaligus. Tiap langkah: meluncur, melompat kecil, condong
         ke arah jalan. Menabrak dinding: terdorong sedikit ke dinding lalu memantul balik. */
      /* Ruba berdiri utuh (baju pustakawan, sama dengan Ruba di samping). Diam: menghadap depan.
         Jalan ke kiri/kanan: tampak serong menghadap arah jalan. Ke atas/bawah: tetap menghadap arah
         samping terakhir. Dua gambar dimuat sekaligus lalu ditukar lewat kelas, jadi tidak berkedip. */
      const pion = el("span", "lab__pion"), lompat = el("span", "lab__lompat");
      const sosok = {};
      ["depan", "serong"].forEach((tampak) => {
        const im = el("img", "lab__ruba lab__ruba--" + tampak);
        im.alt = ""; im.draggable = false; im.src = `img/ruba/badan/pustakawan-${tampak}.png`;
        R.gambar({ outfit: "pustakawan", warna: "oranye", tampak }).then((x) => { im.src = x; }).catch(() => {});
        sosok[tampak] = im; lompat.append(im);
      });
      pion.append(lompat); kisi.append(pion);
      let pos = 0, hadap = 1, diam = null;
      const LAMA = gerakPelan ? 0 : 190; /* ms per petak; sama dengan transisi di css/permainan.css */
      const hadapkan = (k) => {
        clearTimeout(diam);
        if (k === "kiri") hadap = -1; else if (k === "kanan") hadap = 1;
        pion.style.setProperty("--hadap", hadap);
        pion.classList.toggle("jalan", k !== "diam");
        if (k !== "diam") diam = setTimeout(() => hadapkan("diam"), LAMA + 160);
      };
      const taruh = () => { pion.style.setProperty("--x", pos % n); pion.style.setProperty("--y", Math.floor(pos / n)); };
      taruh();
      /* ---------- tikus usil dan lentera ----------
         Tikus jalan sendiri di lapisan yang sama dengan Ruba. Patroli: terus maju, belok acak di
         persimpangan, balik arah hanya di jalan buntu. Pengejar: kebanyakan melangkah mendekati Ruba,
         sesekali salah belok, dan selalu jauh lebih lambat dari Ruba. Tikus tidak masuk petak pintu,
         petak rak, dan petak tepat di depan rak, jadi awal dan akhir selalu aman. Disenggol tikus: nyawa
         berkurang, Ruba kaget sebentar di tempat, dan tikusnya lari pulang ke sarang (Ruba tidak
         dikembalikan ke pintu supaya anak tidak putus asa di labirin besar). Setelah lentera diambil,
         tikus lari menjauh dan yang tersenggol pulang ke sarang tanpa mengurangi nyawa. */
      const TEMPO = atur.tempo || 600, TERANG = 6000;
      const tikus = [], lentera = new Map();
      let terangSampai = 0, kebalSampai = 0, putarTikus = null;
      const aman = new Set([0, tujuan, ...tetangga(sel, n, tujuan)]);
      const sekarang = () => Date.now();
      if (jumlahTikus) {
        const dariAwal = jarakDari(sel, n, 0), jauhMin = Math.max(4, Math.floor(n * .8));
        const terpakai = new Set([0, tujuan, ...tetangga(sel, n, tujuan)]);
        const ambilPetak = (syarat) => {
          const c = acak([...Array(n * n).keys()].filter((i) => !terpakai.has(i) && syarat(i)))[0];
          if (c == null) return null;
          terpakai.add(c); tetangga(sel, n, c).forEach((t) => terpakai.add(t)); return c;
        };
        for (let i = 0; i < jumlahTikus; i++) {
          const c = ambilPetak((x) => dariAwal[x] >= jauhMin);
          if (c == null) break;
          const e = el("span", "lab__musuh"), badan = el("span", "lab__musuh-badan");
          badan.innerHTML = SVG_TIKUS; e.append(badan); e.style.setProperty("--lama", TEMPO + "ms");
          const t = { pos: c, sarang: c, dari: -1, kejar: i >= (atur.tikus || 0), el: e, istirahat: sekarang() + 1600 };
          e.style.setProperty("--x", c % n); e.style.setProperty("--y", Math.floor(c / n));
          tikus.push(t); kisi.append(e);
        }
        for (let i = 0; i < (atur.lentera || 0); i++) {
          const c = ambilPetak((x) => dariAwal[x] >= 2 && dariAwal[x] <= Math.max(5, n));
          if (c == null) break;
          const e = el("span", "lab__lentera"); e.innerHTML = SVG_LENTERA;
          kisi.children[c].append(e); lentera.set(c, e);
        }
        if (tikus.length) kisi.setAttribute("aria-label", `Labirin dengan ${tikus.length} tikus usil. Pakai tombol panah untuk menggerakkan Ruba ke rak buku tanpa disenggol tikus.`);
      }
      const letakTikus = (t, loncat) => {
        t.el.classList.toggle("kabur", !!loncat);
        t.el.style.setProperty("--x", t.pos % n); t.el.style.setProperty("--y", Math.floor(t.pos / n));
      };
      const berhentiTikus = () => { clearInterval(putarTikus); putarTikus = null; };
      /* Ruba disenggol tikus: kaget sebentar, lalu kembali ke pintu masuk */
      const disenggol = (t) => {
        if (sekarang() < kebalSampai || beresSudah || K.habis) return false;
        const pulang = () => { t.pos = t.sarang; t.dari = -1; t.istirahat = sekarang() + 2500; letakTikus(t, true); };
        if (sekarang() < terangSampai) { pulang(); return false; }
        kebalSampai = sekarang() + 1500; antre.length = 0;
        keliru();
        if (K.habis) { beresSudah = true; berhentiTikus(); lepas(); beres(false); return true; }
        ruba.ucap(pilihSatu(["Eh, tikus usil menyenggolku! Untung dia langsung lari.", "Kaget! Tikusnya iseng. Hati-hati, ya.", "Wah, kesenggol tikus! Coba lewat jalan lain."]), "sedih");
        ulangAnimasi(lompat, "nabrak"); pion.classList.add("kaget");
        setTimeout(pulang, 250);
        setTimeout(() => { pion.classList.remove("kaget"); hadapkan("diam"); }, 450);
        return true;
      };
      const cekSenggol = (dari) => {
        const t = tikus.find((x) => x.pos === pos || (dari != null && x.pos === dari && x.dari === pos));
        return t ? disenggol(t) : false;
      };
      const ambilLentera = () => {
        const e = lentera.get(pos); if (!e) return;
        lentera.delete(pos); e.classList.add("diambil"); setTimeout(() => e.remove(), 300);
        terangSampai = sekarang() + TERANG; kisi.classList.add("terang");
        tikus.forEach((t) => t.el.classList.add("takut"));
        ruba.ucap("Lenteranya menyala! Tikus takut cahaya, ayo cepat ke rak.", "senang");
        setTimeout(() => {
          if (sekarang() < terangSampai - 50) return;
          kisi.classList.remove("terang"); tikus.forEach((t) => t.el.classList.remove("takut"));
        }, TERANG);
      };
      const langkahTikus = () => {
        if (beresSudah || K.habis) { berhentiTikus(); return; }
        const terang = sekarang() < terangSampai;
        let jarakRuba = null;
        tikus.forEach((t) => {
          if (sekarang() < t.istirahat) return;
          const bisa = tetangga(sel, n, t.pos).filter((c) => !aman.has(c) && !tikus.some((x) => x !== t && x.pos === c));
          if (!bisa.length) return;
          let ke;
          if (terang || (t.kejar && Math.random() < .75)) {
            jarakRuba = jarakRuba || jarakDari(sel, n, pos);
            const urut = bisa.slice().sort((a, b) => (terang ? jarakRuba[b] - jarakRuba[a] : jarakRuba[a] - jarakRuba[b]));
            ke = urut[0];
          } else {
            const maju = bisa.filter((c) => c !== t.dari);
            ke = pilihSatu(maju.length ? maju : bisa);
          }
          t.dari = t.pos; t.pos = ke; letakTikus(t, false);
          if (t.pos === pos) disenggol(t);
        });
      };
      if (tikus.length) putarTikus = setInterval(langkahTikus, TEMPO);
      const ulangAnimasi = (node, kelas) => { node.classList.remove("melangkah", "nabrak", "sorak"); void node.offsetWidth; node.classList.add(kelas); };
      /* antrean langkah: tombol yang ditekan cepat atau ditahan tetap dijalankan satu per satu dengan
         irama yang sama, paling banyak dua langkah menunggu supaya Ruba tidak terus jalan setelah dilepas */
      const antre = [];
      let jalan = false, beresSudah = false;
      const ARAH = { atas: [0, -1, 0], kanan: [1, 0, 1], bawah: [0, 1, 2], kiri: [-1, 0, 3] };
      const langkahBerikut = () => {
        if (beresSudah || !antre.length) { jalan = false; return; }
        jalan = true;
        const k = antre.shift(), t = ARAH[k], x = pos % n, y = Math.floor(pos / n);
        hadapkan(k);
        lompat.style.setProperty("--bx", t[0]); lompat.style.setProperty("--by", t[1]);
        if (sel[pos].d[t[2]]) {
          sfx.nabrak(); ulangAnimasi(lompat, "nabrak");
          antre.length = 0; /* berhenti di dinding, sisa tekanan dibuang */
          setTimeout(() => { jalan = false; }, gerakPelan ? 0 : 200);
          return;
        }
        const sebelum = pos;
        pos = (y + t[1]) * n + x + t[0];
        taruh(); sfx.langkah();
        if (t[0]) lompat.style.setProperty("--condong", t[0]);
        ulangAnimasi(lompat, "melangkah");
        if (tikus.length && cekSenggol(sebelum)) { setTimeout(() => { jalan = false; }, 420); return; }
        if (lentera.size) ambilLentera();
        if (pos === tujuan) {
          beresSudah = true; lepas(); antre.length = 0; berhentiTikus();
          setTimeout(() => { hadapkan("diam"); clearTimeout(diam); kisi.classList.add("sampai"); ulangAnimasi(lompat, "sorak"); beres(true); }, LAMA);
          return;
        }
        setTimeout(langkahBerikut, LAMA);
      };
      const gerak = (k) => {
        if (beresSudah || K.habis || !ARAH[k] || pion.classList.contains("kaget")) return;
        if (antre.length < 2) antre.push(k);
        if (!jalan) langkahBerikut();
      };
      /* tombol panah: sekali ketuk satu langkah, ditahan berjalan terus */
      const tombol = el("div", "lab__panah");
      [["atas", "↑"], ["kiri", "←"], ["bawah", "↓"], ["kanan", "→"]].forEach(([k, t]) => {
        const b = el("button", "lab__p lab__p--" + k, t); b.type = "button"; b.setAttribute("aria-label", "Gerak ke " + k);
        b.setAttribute("data-sunyi", "");
        let tahan = null, ulang = null, dariSentuh = false;
        const henti = () => { clearTimeout(tahan); clearInterval(ulang); tahan = ulang = null; };
        b.addEventListener("pointerdown", (e) => {
          dariSentuh = true; henti(); gerak(k);
          try { b.setPointerCapture(e.pointerId); } catch { /* kosong */ }
          tahan = setTimeout(() => { ulang = setInterval(() => gerak(k), LAMA + 20); }, 320);
        });
        ["pointerup", "pointercancel", "lostpointercapture"].forEach((j) => b.addEventListener(j, henti));
        /* klik dari keyboard (Enter/Spasi) tidak lewat pointerdown */
        b.addEventListener("click", () => { if (dariSentuh) { dariSentuh = false; return; } gerak(k); });
        tombol.append(b);
      });
      const KUNCI = { ArrowUp: "atas", ArrowDown: "bawah", ArrowLeft: "kiri", ArrowRight: "kanan", w: "atas", s: "bawah", a: "kiri", d: "kanan" };
      const tekan = (e) => { if (KUNCI[e.key]) { e.preventDefault(); gerak(KUNCI[e.key]); } };
      let awal = null;
      const mulaiUsap = (e) => { awal = [e.clientX, e.clientY]; };
      const akhirUsap = (e) => {
        if (!awal) return; const dx = e.clientX - awal[0], dy = e.clientY - awal[1]; awal = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        gerak(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "kanan" : "kiri") : (dy > 0 ? "bawah" : "atas"));
      };
      dengarDokumen("keydown", tekan);
      kisi.addEventListener("pointerdown", mulaiUsap); kisi.addEventListener("pointerup", akhirUsap);
      function lepas() { document.removeEventListener("keydown", tekan); }
      wadah.append(kisi, tombol);
      papan.append(wadah);
      kisi.focus({ preventScroll: true });
    });
  }

  /* =================== 5. PASANGKAN SAMPUL =================== */
  function pasang() {
    return new Promise((beres) => {
      papan.innerHTML = "";
      const sampul = acak(Object.values(SAMPUL)).slice(0, 6);
      const kartu = acak([...sampul, ...sampul]);
      let buka = [], cocok = 0, langkah = 0, kunci = false;
      ruba.ucap("Buka dua kartu. Kalau sampulnya kembar, kartunya tetap terbuka!");
      bintang(0, 6);
      const kisi = el("div", "pasang");
      kartu.forEach((src, i) => {
        const b = el("button", "pasang__k"); b.type = "button"; b.setAttribute("aria-label", "Kartu " + (i + 1));
        const depan = el("span", "pasang__depan"); const img = el("img"); img.src = src; img.alt = ""; depan.append(img);
        b.append(el("span", "pasang__belakang"), depan);
        b.addEventListener("click", async () => {
          if (kunci || b.classList.contains("buka")) return;
          b.classList.add("buka"); buka.push({ b, src });
          if (buka.length < 2) return;
          langkah++; kunci = true;
          const [x, y] = buka; buka = [];
          if (x.src === y.src) {
            cocok++; x.b.classList.add("cocok"); y.b.classList.add("cocok"); x.b.disabled = y.b.disabled = true;
            bintang(cocok, 6); ruba.ucap(pilihSatu(PUJI), "senang"); kunci = false;
            if (cocok === 6) { await tunda(600); beres(langkah); }
          } else {
            keliru(); ruba.ucap("Belum kembar. Ingat-ingat letaknya, ya!", "sedih");
            await tunda(900); x.b.classList.remove("buka"); y.b.classList.remove("buka"); kunci = false;
          }
        });
        kisi.append(b);
      });
      papan.append(kisi);
    }).then((langkah) => selesai("Semua sampul kembar ketemu!", `Kamu menyelesaikannya dalam ${langkah} langkah. Bisa lebih sedikit lagi?`));
  }

  /* =================== 6. DANDANI RUBA =================== */
  function dandan() {
    papan.innerHTML = ""; bintang(0, 0);
    if (K.ruba && K.ruba.closest(".game__ruba")) K.ruba.closest(".game__ruba").hidden = true;
    const pilih = { outfit: "polos", warna: "oranye", aksesori: [], tampak: "depan" };
    const wadah = el("div", "dandan");
    const pratinjau = el("div", "dandan__lihat");
    const img = el("img", "dandan__ruba"); img.alt = "Ruba hasil dandananmu";
    const ucap = el("p", "dandan__ucap", "Aku mau pakai baju apa hari ini?");
    pratinjau.append(img, ucap);
    const panel = el("div", "dandan__panel");
    const segar = () => R.gambar(pilih).then((s) => { img.src = s; }).catch(() => {});
    function grup(judul, isi, aktif, klik, gaya) {
      const g = el("fieldset", "dandan__grup"); g.append(el("legend", "", judul));
      const baris = el("div", "dandan__opsi");
      Object.entries(isi).forEach(([k, v]) => {
        const b = el("button", "dandan__b" + (gaya ? " " + gaya : ""), typeof v === "string" ? v : ""); b.type = "button";
        if (typeof v !== "string") { b.style.background = v.contoh; b.setAttribute("aria-label", "Bulu " + v.nama); }
        b.setAttribute("aria-pressed", String(aktif(k)));
        b.addEventListener("click", () => { klik(k); [...baris.children].forEach((x, i) => x.setAttribute("aria-pressed", String(aktif(Object.keys(isi)[i])))); segar(); });
        baris.append(b);
      });
      g.append(baris); return g;
    }
    panel.append(
      grup("Baju", R.OUTFIT, (k) => pilih.outfit === k, (k) => { pilih.outfit = k; ucap.textContent = `Baju ${R.OUTFIT[k].toLowerCase()}! Aku suka.`; }),
      grup("Warna bulu", R.WARNA, (k) => pilih.warna === k, (k) => { pilih.warna = k; ucap.textContent = `Bulu ${R.WARNA[k].nama.toLowerCase()}? Keren juga!`; }, "dandan__b--warna"),
      grup("Aksesori (boleh dua)", Object.fromEntries(Object.entries(R.AKSESORI)), (k) => pilih.aksesori.includes(k), (k) => {
        const i = pilih.aksesori.indexOf(k);
        if (i >= 0) pilih.aksesori.splice(i, 1); else { pilih.aksesori.push(k); if (pilih.aksesori.length > 2) pilih.aksesori.shift(); }
        ucap.textContent = pilih.aksesori.length ? "Pas sekali di kepalaku!" : "Tanpa aksesori juga manis.";
      }),
      grup("Gaya berdiri", { depan: "Menghadap depan", serong: "Serong" }, (k) => pilih.tampak === k, (k) => { pilih.tampak = k; })
    );
    const aksi = el("div", "dandan__aksi");
    const acakB = el("button", "btn btn--soft", "Acak"); acakB.type = "button";
    acakB.addEventListener("click", () => {
      pilih.outfit = pilihSatu(OUTFIT); pilih.warna = pilihSatu(WARNA); pilih.aksesori = acak(Object.keys(R.AKSESORI)).slice(0, Math.floor(Math.random() * 3));
      dandan.ulangPanel(); ucap.textContent = "Tada! Gaya kejutan!";
    });
    const simpanB = el("button", "btn btn--primary", "Simpan gambar"); simpanB.type = "button";
    simpanB.addEventListener("click", () => { const a = el("a"); a.href = img.src; a.download = `ruba-${pilih.outfit}-${pilih.warna}.png`; document.body.append(a); a.click(); a.remove(); ucap.textContent = "Gambarnya sudah tersimpan!"; });
    aksi.append(acakB, simpanB);
    /* di event: dandanan dikirim ke layar depan untuk parade */
    if (K.tertanam) {
      simpanB.remove();
      const kirimB = el("button", "btn btn--primary", "Kirim ke layar depan"); kirimB.type = "button";
      kirimB.addEventListener("click", () => {
        [...panel.querySelectorAll("button")].forEach((b) => { b.disabled = true; });
        ucap.textContent = "Lihat layar depan, aku ikut parade!";
        selesai("Dandananmu sudah dikirim!", "Lihat paradenya di layar depan.", 500, kodeDandan(pilih));
      });
      aksi.append(kirimB);
    }
    panel.append(aksi);
    dandan.ulangPanel = () => {
      const grupList = panel.querySelectorAll(".dandan__grup");
      const kunciGrup = [Object.keys(R.OUTFIT), Object.keys(R.WARNA), Object.keys(R.AKSESORI), ["depan", "serong"]];
      const aktif = [(k) => pilih.outfit === k, (k) => pilih.warna === k, (k) => pilih.aksesori.includes(k), (k) => pilih.tampak === k];
      grupList.forEach((g, gi) => [...g.querySelectorAll("button")].forEach((b, i) => b.setAttribute("aria-pressed", String(aktif[gi](kunciGrup[gi][i])))));
      segar();
    };
    wadah.append(pratinjau, panel);
    papan.append(wadah);
    segar();
  }

  /* kode dandanan pendek (muat di 20 huruf) untuk dikirim lewat server: baju.bulu.aksesori.tampak */
  function kodeDandan(p) {
    const o = Object.keys(R.OUTFIT), w = Object.keys(R.WARNA), a = Object.keys(R.AKSESORI);
    return [o.indexOf(p.outfit), w.indexOf(p.warna), p.aksesori.map((x) => a.indexOf(x)).join("-"), p.tampak === "serong" ? 1 : 0].join(".");
  }
  function bacaDandan(kode) {
    const o = Object.keys(R.OUTFIT), w = Object.keys(R.WARNA), a = Object.keys(R.AKSESORI);
    const [oi, wi, ai, ti] = String(kode || "").split(".");
    return { outfit: o[+oi] || "polos", warna: w[+wi] || "oranye", aksesori: ai ? ai.split("-").map((x) => a[+x]).filter(Boolean) : [], tampak: ti === "1" ? "serong" : "depan" };
  }

  /* =================== 7. KUIS MAIN SENDIRI =================== */
  /* Soal yang sama dengan lomba kuis live, tapi langsung di layar sendiri dengan penghitung waktu.
     Poin per soal sama dengan lomba (500 + bonus cepat), lalu diubah ke skala 100 sampai 1000. */
  function kuisSendiri(idPaket) {
    const paket = PAKET_KUIS[idPaket];
    const soal = paket.soal;
    let total = 0, benar = 0;
    const HURUF = ["A", "B", "C", "D"];
    const satu = (s, n) => new Promise((lanjut) => {
      papan.innerHTML = "";
      bintang(n, soal.length);
      const batas = s.waktu || (s.jenis === "urut" ? 35 : 20);
      const mulai = Date.now();
      const wadah = el("div", "ks");
      const atas = el("div", "ks__atas");
      atas.append(el("span", "ks__nomor", `Soal ${n + 1} dari ${soal.length}`), el("span", "ks__poin", `${total} poin`));
      const waktu = el("div", "ks__waktu"); const isiWaktu = el("i"); waktu.append(isiWaktu);
      wadah.append(atas, waktu, el("p", "ks__tanya", s.tanya));
      if (s.gambar) { const f = el("figure", "ks__gambar" + (s.kabur ? " kabur" : "")); const i = el("img"); i.src = s.gambar; i.alt = ""; f.style.setProperty("--durasi", batas + "s"); f.append(i); wadah.append(f); }
      const pilihan = el("div", "ks__pilihan");
      let beres = false, jam = 0;
      const tutup = (jawab) => {
        if (beres) return; beres = true; clearInterval(jam);
        const lama = (Date.now() - mulai) / 1000, bonus = Math.max(0, Math.round(500 * (1 - lama / batas)));
        let poin = 0, ok = false;
        if (s.jenis === "urut") {
          const a = jawab ? jawab.split(",").map(Number) : [];
          const tepat = a.filter((v, i) => v === i).length; ok = tepat === s.item.length;
          poin = Math.round((tepat / s.item.length) * (500 + (ok ? bonus : 0)));
        } else { ok = jawab != null && +jawab === s.benar; poin = ok ? 500 + bonus : 0; }
        total += poin; if (ok) benar++; else keliru();
        [...pilihan.querySelectorAll("button")].forEach((b) => { b.disabled = true; });
        /* jawaban benar hijau, pilihan yang salah merah, sisanya redup */
        if (s.jenis !== "urut") [...pilihan.children].forEach((b, i) => b.classList.add(i === s.benar ? "k-pil--benar" : jawab != null && i === +jawab ? "k-pil--salah" : "k-pil--redup"));
        ruba.ucap(ok ? `${pilihSatu(PUJI)} +${poin} poin` : (jawab == null ? "Waktunya habis! Lanjut, ya." : "Belum tepat. Lihat jawaban yang benar."), ok ? "senang" : "sedih");
        setTimeout(lanjut, 1600);
      };
      if (s.jenis === "urut") {
        pilihan.classList.add("ks__pilihan--urut");
        const urutan = [];
        const kirimB = el("button", "btn btn--primary ks__kirim", "Kirim urutan"); kirimB.type = "button"; kirimB.hidden = true;
        acak(s.item.map((it, i) => ({ ...it, i }))).forEach((it) => {
          const b = el("button", "k-pil k-pil--urut"); b.type = "button"; b.dataset.i = it.i;
          if (it.gambar) { const im = el("img", "k-pil__gambar"); im.src = it.gambar; im.alt = ""; b.append(im); }
          b.append(el("span", "k-pil__teks", it.teks), el("span", "k-pil__no"));
          b.addEventListener("click", () => {
            const ada = urutan.indexOf(it.i);
            if (ada >= 0) urutan.splice(ada, 1); else urutan.push(it.i);
            [...pilihan.children].forEach((x) => { const k = urutan.indexOf(+x.dataset.i); x.querySelector(".k-pil__no").textContent = k >= 0 ? k + 1 : ""; x.classList.toggle("dipilih", k >= 0); });
            kirimB.hidden = urutan.length !== s.item.length;
          });
          pilihan.append(b);
        });
        kirimB.addEventListener("click", () => tutup(urutan.join(",")));
        wadah.append(pilihan, kirimB);
      } else {
        if (s.pilihan.length === 2) pilihan.classList.add("ks__pilihan--dua");
        s.pilihan.forEach((p, i) => {
          const b = el("button", "k-pil k-pil--" + i); b.type = "button";
          b.append(el("span", "k-pil__huruf", HURUF[i]));
          if (p.warna) { const im = el("img", "k-pil__rubah"); im.alt = ""; R.gambar({ outfit: "polos", warna: p.warna, tampak: "depan" }).then((x) => { im.src = x; }).catch(() => {}); b.append(im); }
          else if (p.gambar) { const im = el("img", "k-pil__gambar"); im.src = p.gambar; im.alt = p.teks ? "" : "Gambar pilihan"; b.append(im); }
          if (p.teks) b.append(el("span", "k-pil__teks", p.teks));
          b.addEventListener("click", () => tutup(i));
          pilihan.append(b);
        });
        wadah.append(pilihan);
      }
      papan.append(wadah);
      ruba.ucap(s.buku ? `Dari buku ${s.buku}.` : "Jawab secepatnya, ya!");
      const detak = () => { const sisa = 1 - (Date.now() - mulai) / 1000 / batas; isiWaktu.style.transform = `scaleX(${Math.max(0, sisa)})`; waktu.classList.toggle("mepet", sisa < .25); if (sisa <= 0) tutup(null); };
      detak(); jam = setInterval(detak, 200);
    });
    (async () => {
      for (let n = 0; n < soal.length; n++) await satu(soal[n], n);
      bintang(soal.length, soal.length);
      papan.innerHTML = "";
      const skor = Math.max(100, Math.round((total / soal.length / 1000) * 1000));
      selesai(benar === soal.length ? "Sempurna, semua benar!" : `Kamu benar ${benar} dari ${soal.length} soal`, `Total ${total} poin dari ${paket.judul}.`, skor);
    })();
  }


  /* =================== 7. TANGKAP BUKU =================== */
  /* buku jatuh di tiga jalur, Ruba pindah jalur dengan ketuk, tombol, atau panah. Batu = salah. */
  function tangkap() {
    return new Promise((beres) => {
      papan.innerHTML = "";
      const BUKU = ["📕", "📗", "📘", "📙"], TARGET = 15;
      const arena = el("div", "tangkap"); arena.setAttribute("role", "application"); arena.setAttribute("aria-label", "Area tangkap buku");
      const sosok = el("img", "tangkap__ruba"); sosok.alt = "Ruba";
      R.gambar({ outfit: "santai", warna: "oranye", tampak: "depan" }).then((x) => { sosok.src = x; }).catch(() => { sosok.src = "img/ruba/badan/santai-depan.png"; });
      arena.append(sosok);
      const kendali = el("div", "tangkap__kendali");
      const kiri = el("button", "btn btn--ghost", "◀ Kiri"), kanan = el("button", "btn btn--ghost", "Kanan ▶");
      kiri.type = kanan.type = "button"; kendali.append(kiri, kanan);
      papan.append(arena, kendali);
      let jalur = 1, dapat = 0, hidup = true, benda = [], akhir = 0, tunggu = 0;
      const taruh = () => { sosok.style.left = (jalur * 33.333 + 16.666) + "%"; };
      const geser = (d) => { jalur = Math.max(0, Math.min(2, jalur + d)); taruh(); };
      kiri.onclick = () => geser(-1); kanan.onclick = () => geser(1);
      arena.addEventListener("pointerdown", (e) => { const r = arena.getBoundingClientRect(); jalur = Math.max(0, Math.min(2, Math.floor(((e.clientX - r.left) / r.width) * 3))); taruh(); });
      const tombol = (e) => { if (e.key === "ArrowLeft") { geser(-1); e.preventDefault(); } if (e.key === "ArrowRight") { geser(1); e.preventDefault(); } };
      dengarDokumen("keydown", tombol);
      taruh(); bintang(0, 5);
      ruba.ucap(`Tangkap ${TARGET} buku! Hati-hati, jangan tangkap batu.`);
      const loop = (t) => {
        if (!hidup) return;
        if (!arena.isConnected) { hidup = false; document.removeEventListener("keydown", tombol); return; }
        const dt = akhir ? Math.min(0.05, (t - akhir) / 1000) : 0; akhir = t;
        tunggu -= dt;
        const laju = 34 + dapat * 2.2; /* persen tinggi per detik, makin cepat */
        if (tunggu <= 0) {
          const batu = Math.random() < 0.25;
          const b = el("span", "tangkap__benda", batu ? null : pilihSatu(BUKU));
          /* batu memakai gambar, bukan emoji 🪨 yang tampil sebagai kotak kosong di HP/Windows lama */
          if (batu) { const im = el("img", "tangkap__batu"); im.src = "img/ruba/jalur/batu.png"; im.alt = ""; im.draggable = false; b.append(im); }
          b.dataset.batu = batu ? "1" : ""; const j = Math.floor(Math.random() * 3);
          b.style.left = (j * 33.333 + 16.666) + "%";
          arena.append(b); benda.push({ b, j, y: -8, batu });
          tunggu = Math.max(0.55, 1.15 - dapat * 0.035);
        }
        benda = benda.filter((x) => {
          x.y += laju * dt; x.b.style.top = x.y + "%";
          if (x.y >= 74 && x.y < 90 && !x.cek && x.j === jalur) {
            x.cek = true; x.b.remove();
            if (x.batu) { keliru(); goyang(sosok); ruba.ucap("Aduh, itu batu! Hindari, ya.", "sedih"); }
            else { dapat++; bintang(Math.floor(dapat / 3), 5); ruba.ucap(`${dapat} dari ${TARGET} buku!`, dapat % 5 === 0 ? "senang" : null); }
            return false;
          }
          if (x.y > 105) { x.b.remove(); return false; }
          return true;
        });
        if (dapat >= TARGET) { hidup = false; document.removeEventListener("keydown", tombol); benda.forEach((x) => x.b.remove()); beres(); return; }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }).then(() => selesai("Semua buku tertangkap!", "Ruba-mu jago menangkap buku yang jatuh."));
  }

  /* =================== 8. INGAT URUTAN RUBA =================== */
  const NADA = [{ e: "📚", n: "Buku" }, { e: "🌙", n: "Bulan" }, { e: "⭐", n: "Bintang" }, { e: "🍎", n: "Apel" }];
  async function ingat() {
    papan.innerHTML = "";
    const kisi = el("div", "ingat");
    const tb = NADA.map((x, i) => { const b = el("button", "ingat__k ingat__k--" + i); b.type = "button"; b.setAttribute("aria-label", x.n); b.append(el("span", "", x.e)); b.disabled = true; kisi.append(b); return b; });
    papan.append(kisi);
    const RONDE = 5, urut = [Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)];
    for (let r = 0; r < RONDE; r++) {
      if (!kisi.isConnected) return;
      bintang(r, RONDE);
      urut.push(Math.floor(Math.random() * 4));
      let benar = false;
      while (!benar) {
        if (!kisi.isConnected) return;
        ruba.ucap(`Perhatikan ${urut.length} langkah ini…`);
        tb.forEach((b) => { b.disabled = true; });
        await tunda(700);
        for (const i of urut) { tb[i].classList.add("nyala"); await tunda(gerakPelan ? 750 : 520); tb[i].classList.remove("nyala"); await tunda(200); }
        ruba.ucap("Giliranmu! Ketuk sesuai urutan tadi.");
        tb.forEach((b) => { b.disabled = false; });
        benar = await new Promise((ok) => {
          let k = 0;
          tb.forEach((b, i) => {
            b.onclick = () => {
              b.classList.add("nyala"); setTimeout(() => b.classList.remove("nyala"), 180);
              if (i === urut[k]) { k++; if (k === urut.length) ok(true); }
              else { keliru(); goyang(kisi); ruba.ucap("Ups, urutannya beda. Lihat sekali lagi, ya!", "sedih"); ok(false); }
            };
          });
        });
        tb.forEach((b) => { b.onclick = null; b.disabled = true; });
      }
      ruba.ucap(pilihSatu(PUJI), "senang");
      await tunda(800);
    }
    bintang(RONDE, RONDE);
    selesai("Ingatanmu kuat sekali!", `Kamu mengingat urutan sampai ${urut.length} langkah.`);
  }

  /* =================== 9. RAPIKAN RAK =================== */
  const WARNA_PUNGGUNG = ["#2F63A8", "#D2691E", "#2E8B57", "#B03A48", "#7A5AA6", "#C49A1A"];
  async function rapikan() {
    const JUMLAH = [6, 9, 12];
    for (let r = 0; r < JUMLAH.length; r++) {
      bintang(r, JUMLAH.length);
      await satuRak(JUMLAH[r]);
      ruba.ucap(pilihSatu(PUJI) + " Raknya rapi!", "senang");
      await tunda(1000);
    }
    bintang(JUMLAH.length, JUMLAH.length);
    selesai("Perpustakaannya rapi sekali!", "Semua buku sudah berurutan di rak.");
  }
  function satuRak(n) {
    return new Promise((beres) => {
      papan.innerHTML = "";
      const rak = el("div", "rapikan__rak"); rak.setAttribute("aria-label", "Rak buku");
      const meja = el("div", "rapikan__meja");
      let mau = 1;
      ruba.ucap(`Masukkan buku ke rak dari nomor 1 sampai ${n}. Ketuk berurutan!`);
      acak(Array.from({ length: n }, (_, i) => i + 1)).forEach((no) => {
        const b = el("button", "rapikan__buku", String(no)); b.type = "button";
        b.style.setProperty("--w", WARNA_PUNGGUNG[no % WARNA_PUNGGUNG.length]);
        b.style.setProperty("--t", 64 + ((no * 37) % 36) + "px");
        b.addEventListener("click", () => {
          if (no !== mau) { keliru(); goyang(b); ruba.ucap(`Cari buku nomor ${mau} dulu, ya.`, "sedih"); return; }
          mau++; b.disabled = true; b.classList.add("pindah");
          const p = el("span", "rapikan__buku rapikan__buku--rak", String(no));
          p.style.setProperty("--w", WARNA_PUNGGUNG[no % WARNA_PUNGGUNG.length]); p.style.setProperty("--t", b.style.getPropertyValue("--t"));
          rak.append(p);
          if (mau > n) setTimeout(beres, 400); else ruba.ucap(`Bagus! Sekarang nomor ${mau}.`);
        });
        meja.append(b);
      });
      papan.append(rak, meja);
    });
  }

  /* =================== 10. TEBAK BAYANGAN =================== */
  const PETUNJUK_BAJU = {
    "polos": "Ruba ini tidak memakai baju khusus, bulunya terlihat jelas.",
    "pustakawan": "Ruba ini bekerja menjaga buku di perpustakaan.",
    "petualang": "Ruba ini siap menjelajah hutan dan mendaki gunung.",
    "santai": "Ruba ini sedang bersantai di hari libur.",
    "batik": "Bajunya bermotif khas Indonesia.",
    "pramuka": "Ruba ini berseragam cokelat dan suka berkemah.",
    "pesta-peluncuran": "Ruba ini sudah siap berangkat ke pesta.",
    "anak-sekolah": "Ruba ini sedang berangkat ke sekolah.",
    "pendongeng": "Ruba ini suka membacakan cerita untuk teman-temannya."
  };
  async function bayangan() {
    const RONDE = 5;
    for (let r = 0; r < RONDE; r++) {
      bintang(r, RONDE);
      if (!(await satuBayangan())) return;
      ruba.ucap(pilihSatu(PUJI), "senang");
      await tunda(1100);
    }
    bintang(RONDE, RONDE);
    selesai("Kamu jago menebak bayangan!", "Semua bayangan Ruba berhasil kamu kenali.");
  }
  async function satuBayangan() {
    papan.innerHTML = "";
    const pilihan = acak(OUTFIT).slice(0, 4), benar = Math.floor(Math.random() * 4);
    const warna = pilihSatu(WARNA), aks = Math.random() < 0.5 ? [pilihSatu(AKS)] : [];
    ruba.ucap("Bayangan siapa ini? Pilih Ruba yang cocok.");
    const gb = await Promise.all(pilihan.map((o) => R.gambar({ outfit: o, warna, tampak: "depan", aksesori: aks }).catch(() => `img/ruba/badan/${o}-depan.png`)));
    const wadahSiluet = el("div", "bayangan__siluet"); const im = el("img"); im.src = gb[benar]; im.alt = "Bayangan Ruba"; wadahSiluet.append(im);
    /* petunjuk supaya tebakannya tidak asal: ciri baju Ruba pemilik bayangan */
    const clue = el("p", "bayangan__clue"); clue.append(el("b", "", "Petunjuk"), el("span", "", PETUNJUK_BAJU[pilihan[benar]] || "Perhatikan bentuk telinga, baju, dan barang yang dibawanya."));
    const kisi = el("div", "bayangan__pilihan");
    papan.append(wadahSiluet, clue, kisi);
    return new Promise((beres) => {
      pilihan.forEach((o, i) => {
        const b = el("button", "bayangan__k"); b.type = "button";
        const g = el("img"); g.src = gb[i]; g.alt = ""; b.append(g, el("span", "", R.OUTFIT[o] || o));
        b.addEventListener("click", () => {
          if (i === benar) { wadahSiluet.classList.add("terbuka"); b.classList.add("ketemu"); [...kisi.children].forEach((x) => { x.disabled = true; }); beres(true); }
          else { keliru(); goyang(b); b.disabled = true; ruba.ucap("Bukan yang itu. Lihat lagi bentuknya!", "sedih"); }
        });
        kisi.append(b);
      });
    });
  }

  /* =================== 11. MISI PUSTAKAWAN CILIK (quest tiga tahap) =================== */
  async function misi() {
    bintang(0, 3);
    await misiCari(); ruba.ucap("Misi 1 beres! Bukunya ketemu.", "senang"); await tunda(1100);
    bintang(1, 3);
    await misiAntar(); ruba.ucap("Misi 2 beres! Semua buku di rak yang tepat.", "senang"); await tunda(1100);
    bintang(2, 3);
    await misiHitung();
    bintang(3, 3);
    selesai("Misi selesai, Pustakawan Cilik!", "Kamu menemukan buku, merapikan rak, dan menghitung pengunjung.");
  }
  /* tahap 1: cari buku yang hilang di taman. Ketukan salah memberi petunjuk arah. */
  function misiCari() {
    return new Promise((beres) => {
      papan.innerHTML = "";
      const KOL = 4, BAR = 3, HIAS = ["🌳", "🌼", "🌻", "🌷", "🍄", "🌿"]; /* tanpa 🪨: emoji baru itu jadi kotak kosong di HP/Windows lama */
      const target = Math.floor(Math.random() * KOL * BAR);
      papan.append(el("p", "misi__judul", "Misi 1 dari 3 · Cari buku yang hilang"));
      const kisi = el("div", "misi__taman");
      ruba.ucap("Buku perpustakaan hilang di taman! Ketuk tempat yang kamu curigai.");
      for (let i = 0; i < KOL * BAR; i++) {
        const b = el("button", "misi__petak", pilihSatu(HIAS)); b.type = "button"; b.setAttribute("aria-label", "Tempat " + (i + 1));
        b.addEventListener("click", () => {
          if (i === target) { b.textContent = "📖"; b.classList.add("ketemu"); [...kisi.children].forEach((x) => { x.disabled = true; }); setTimeout(beres, 500); return; }
          keliru(); b.disabled = true; b.classList.add("kosong");
          const dx = (target % KOL) - (i % KOL), dy = Math.floor(target / KOL) - Math.floor(i / KOL);
          const arah = [dy < 0 ? "atas" : dy > 0 ? "bawah" : "", dx < 0 ? "kiri" : dx > 0 ? "kanan" : ""].filter(Boolean).join(" ");
          ruba.ucap(`Bukan di sini. Coba lebih ke ${arah}!`, "sedih");
        });
        kisi.append(b);
      }
      papan.append(kisi);
    });
  }
  /* tahap 2: antar buku ke rak sesuai warna sampul. Ketuk buku, lalu ketuk raknya. */
  function misiAntar() {
    return new Promise((beres) => {
      papan.innerHTML = "";
      const JENIS = [{ w: "#B03A48", n: "Cerita", e: "📕" }, { w: "#2F63A8", n: "Sains", e: "📘" }, { w: "#2E8B57", n: "Alam", e: "📗" }];
      const buku = acak([0, 0, 1, 1, 2, 2]);
      let dipegang = null, sisa = buku.length;
      papan.append(el("p", "misi__judul", "Misi 2 dari 3 · Antar buku ke rak yang tepat"));
      ruba.ucap("Ketuk satu buku, lalu ketuk rak yang warnanya sama.");
      const meja = el("div", "misi__meja"), rakDaftar = el("div", "misi__rak");
      buku.forEach((j) => {
        const b = el("button", "misi__buku", JENIS[j].e); b.type = "button"; b.setAttribute("aria-label", "Buku " + JENIS[j].n);
        b.addEventListener("click", () => {
          [...meja.children].forEach((x) => x.classList.remove("dipegang"));
          dipegang = { b, j }; b.classList.add("dipegang");
          ruba.ucap(`Buku ${JENIS[j].n}. Ke rak mana?`);
        });
        meja.append(b);
      });
      JENIS.forEach((x, j) => {
        const r = el("button", "misi__rak-k"); r.type = "button"; r.style.setProperty("--w", x.w);
        r.append(el("b", "", "Rak " + x.n), el("span", "misi__isi"));
        r.addEventListener("click", () => {
          if (!dipegang) { ruba.ucap("Pilih bukunya dulu, ya."); return; }
          if (dipegang.j !== j) { keliru(); goyang(r); ruba.ucap("Warnanya beda. Cari rak yang cocok!", "sedih"); return; }
          r.querySelector(".misi__isi").textContent += x.e;
          dipegang.b.remove(); dipegang = null; sisa--;
          if (!sisa) setTimeout(beres, 400); else ruba.ucap(pilihSatu(PUJI) + ` Tinggal ${sisa} buku.`, "senang");
        });
        rakDaftar.append(r);
      });
      papan.append(meja, rakDaftar);
    });
  }
  /* tahap 3: hitung pengunjung yang lewat sebentar, lalu pilih jumlahnya */
  async function misiHitung() {
    for (;;) {
      papan.innerHTML = "";
      papan.append(el("p", "misi__judul", "Misi 3 dari 3 · Hitung pengunjung"));
      const n = 4 + Math.floor(Math.random() * 5);
      const ruang = el("div", "misi__ruang");
      const ISI = ["🧒", "👧", "👦", "🧑", "🦊"];
      for (let i = 0; i < n; i++) { const t = el("span", "misi__orang", pilihSatu(ISI)); t.style.left = 6 + Math.random() * 82 + "%"; t.style.top = 8 + Math.random() * 70 + "%"; ruang.append(t); }
      papan.append(ruang);
      ruba.ucap("Pengunjung datang! Hitung cepat sebelum mereka masuk…");
      await tunda(gerakPelan ? 4000 : 3000);
      if (!ruang.isConnected) return;
      ruang.classList.add("hilang");
      const opsi = acak([n, n - 1, n + 1, n + 2].filter((x, i, a) => x > 0 && a.indexOf(x) === i)).slice(0, 4);
      if (!opsi.includes(n)) opsi[0] = n;
      ruba.ucap("Berapa pengunjung yang datang?");
      const kisi = el("div", "misi__angka");
      const benar = await new Promise((ok) => {
        acak(opsi).forEach((x) => { const b = el("button", "btn btn--ghost", String(x)); b.type = "button"; b.onclick = () => ok(x === n); kisi.append(b); });
        papan.append(kisi);
      });
      if (benar) return;
      keliru(); ruba.ucap(`Belum tepat, tadi ada ${n}. Coba sekali lagi!`, "sedih");
      await tunda(1400);
    }
  }

  /* =================== daftar permainan =================== */
  const GAME = {
    eja: { judul: "Eja Bareng Ruba", jalan: eja, baju: { outfit: "anak-sekolah" }, target: 50, waktu: 120 },
    hari: { judul: "Susun Hari Lucu", jalan: hari, baju: { outfit: "santai" }, target: 50, waktu: 120 },
    beda: { judul: "Cari yang Beda", jalan: beda, baju: { outfit: "petualang", aksesori: ["kacamata"] }, target: 35, waktu: 90 },
    labirin: { judul: "Jalan Ruba ke Rak Buku", jalan: labirin, baju: { outfit: "pustakawan" }, target: 60, waktu: 150 },
    pasang: { judul: "Pasangkan Sampul", jalan: pasang, baju: { outfit: "pendongeng" }, target: 45, waktu: 120 },
    dandan: { judul: "Dandani Ruba", jalan: dandan, waktu: 90, tanpaPapan: true },
    tangkap: { judul: "Tangkap Buku", jalan: tangkap, baju: { outfit: "santai" }, target: 40, waktu: 90 },
    ingat: { judul: "Ingat Urutan Ruba", jalan: ingat, baju: { outfit: "batik" }, target: 70, waktu: 150 },
    rapikan: { judul: "Rapikan Rak", jalan: rapikan, baju: { outfit: "pustakawan" }, target: 50, waktu: 120 },
    bayangan: { judul: "Tebak Bayangan", jalan: bayangan, baju: { outfit: "petualang" }, target: 35, waktu: 90 },
    misi: { judul: "Misi Pustakawan Cilik", jalan: misi, baju: { outfit: "pramuka" }, target: 60, waktu: 150 }
  };
  if (window.PAKET_KUIS) Object.entries(PAKET_KUIS).forEach(([id, p]) => {
    GAME[id] = { judul: p.judul, jalan: () => kuisSendiri(id), baju: { outfit: "pendongeng" }, kuis: true };
  });

  /* Menjalankan satu permainan di wadah mana pun.
     opsi: { ucap, ruba, bintang, tertanam, selesai(hasil) } */
  function jalankan(id, wadah, opsi = {}) {
    const g = GAME[id]; if (!g) return false;
    Object.assign(K, { papan: wadah, ucap: opsi.ucap || null, ruba: opsi.ruba || null, bintang: opsi.bintang || null, tertanam: !!opsi.tertanam, selesai: opsi.selesai || null, target: g.target || 45, nyawa: NYAWA, habis: false });
    K.pakaiNyawa = !!K.bintang && !K.tertanam && !g.tanpaPapan;
    segarNyawa(false);
    papan = wadah; jejak.mulai = Date.now(); jejak.salah = 0;
    if (g.baju) ruba.baju(g.baju);
    sfx.siapkan();
    g.jalan();
    return true;
  }
  window.RubaMain = { GAME, jalankan, bacaDandan, sfx };

  /* =================== halaman permainan.html =================== */
  if (document.body.dataset.halaman !== "permainan") return;
  const id = new URLSearchParams(location.search).get("game");
  const g = GAME[id] || (id === "puncak" ? { judul: "Puncak Petualangan" } : null);
  if (!g) { location.replace("arena.html"); return; }
  document.title = `${g.judul} · RUBAKI`;
  $("#game-judul").textContent = g.judul;
  if (gerakPelan) document.documentElement.classList.add("gerak-pelan");
  const tampilSelesai = (hasil) => {
    /* dicatat untuk misi event (js/event-hbn.js), kecuali kalau nyawanya habis */
    if (!hasil.gagal) { try { localStorage.setItem("rubaki:selesai-" + id, String(Date.now())); } catch (e) { /* mode privat */ } }
    $("#gameSelesai").classList.toggle("gagal", !!hasil.gagal);
    $("#mainLagi").textContent = hasil.gagal ? "Coba lagi" : "Main lagi";
    $("#gameSelesai").hidden = false;
    /* area main disembunyikan, hasil muncul di tempat yang sama supaya tidak ada ruang kosong */
    $("#gamePapan").closest(".game").classList.add("game--beres");
    $("#gameSelesai").scrollIntoView({ behavior: gerakPelan ? "auto" : "smooth", block: "nearest" });
    $("#selesaiJudul").textContent = hasil.judul;
    $("#selesaiTeks").textContent = hasil.teks;
    $("#mainLagi").focus();
    if (!g.tanpaPapan && window.PapanSkor) PapanSkor.tampil($("#gamePapanSkor"), id, hasil.skor);
  };
  const opsi = { ucap: $("#gameUcap"), ruba: $("#gameRuba"), bintang: $("#gameBintang"), selesai: tampilSelesai };
  const mulai = () => { $("#gameSelesai").hidden = true; $("#gamePapan").closest(".game").classList.remove("game--beres"); $("#mainLagi").textContent = "Main lagi"; jalankan(id, $("#gamePapan"), opsi); };
  $("#mainLagi").addEventListener("click", mulai);
  if (id === "puncak") {
    /* hasil membaca dari detail.html?lomba=SOLO disimpan sementara di sessionStorage */
    let skor = 0; try { skor = +sessionStorage.getItem("rubaki:puncak-solo") || 0; } catch { /* kosong */ }
    $("#mainLagi").hidden = true;
    Object.assign(K, { ucap: $("#gameUcap"), ruba: $("#gameRuba") });
    ruba.baju({ outfit: "pesta-peluncuran" });
    if (skor) { try { sessionStorage.removeItem("rubaki:puncak-solo"); } catch { /* kosong */ } ruba.ucap("Kamu sampai di puncak!", "senang"); tampilSelesai({ judul: "Sampai di puncak!", teks: `Skormu ${skor} poin.`, skor }); }
    else { ruba.ucap("Baca satu buku sampai tamat dulu, nanti skormu masuk ke sini."); $("#gameSelesai").hidden = false; $("#selesaiJudul").textContent = "Papan Puncak Petualangan"; $("#selesaiTeks").textContent = "Tamatkan buku dan jawab kuisnya, skormu masuk papan minggu ini."; if (window.PapanSkor) PapanSkor.tampil($("#gamePapanSkor"), "puncak", 0, { judul: false }); }
    return;
  }
  if (new URLSearchParams(location.search).get("papan") === "1") {
    /* dibuka dari tombol Papan peringkat di Arena: tampilkan papannya dulu, main kalau mau */
    Object.assign(K, { ucap: $("#gameUcap"), ruba: $("#gameRuba") });
    if (g.baju) ruba.baju(g.baju);
    ruba.ucap("Ini papan peringkatnya. Siap mengejar puncak?");
    $("#gameSelesai").hidden = false;
    /* area main disembunyikan, hasil muncul di tempat yang sama supaya tidak ada ruang kosong */
    $("#gamePapan").closest(".game").classList.add("game--beres");
    $("#gameSelesai").scrollIntoView({ behavior: gerakPelan ? "auto" : "smooth", block: "nearest" }); $("#selesaiJudul").textContent = "Papan peringkat"; $("#selesaiTeks").textContent = "Main, kirim skormu, dan kejar tiga besar minggu ini!";
    $("#mainLagi").textContent = "Main sekarang";
    if (window.PapanSkor) PapanSkor.tampil($("#gamePapanSkor"), id, 0, { judul: false });
    return;
  }
  mulai();
})();
