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
     misi     Misi Pustakawan Cilik   satu cerita: ikuti jejak ke buku hilang, rapikan rak, layani teman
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
  const K = { papan: null, ucap: null, ruba: null, bintang: null, tertanam: false, selesai: null, target: 45, nyawa: 3, habis: false, pakaiNyawa: false, level: 0 };
  /* Level 1-5 (js/level.js). K.level 0 = tanpa level (Main Bareng di event), memakai aturan bawaan.
     Tiap permainan menulis daftar lima aturan; bawaan sama dengan permainan sebelum ada level. */
  const aturanLevel = (daftar, bawaan) => (K.level ? daftar[K.level - 1] : bawaan);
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
    { kata: "PANTAI", gambar: "🏖️", petunjuk: "Ada pasir dan ombak." },
    { kata: "APEL", gambar: "🍎", petunjuk: "Buah merah yang renyah." },
    { kata: "BOLA", gambar: "⚽", petunjuk: "Ditendang saat main di lapangan." },
    { kata: "KUDA", gambar: "🐴", petunjuk: "Hewan yang berlari cepat dan bisa ditunggangi." },
    { kata: "SAPI", gambar: "🐄", petunjuk: "Hewan pemberi susu." },
    { kata: "TOPI", gambar: "🎩", petunjuk: "Dipakai di kepala supaya tidak kepanasan." },
    { kata: "MADU", gambar: "🍯", petunjuk: "Manis, dibuat oleh lebah." },
    { kata: "GAJAH", gambar: "🐘", petunjuk: "Hewan besar berbelalai." },
    { kata: "RUMAH", gambar: "🏠", petunjuk: "Tempat kita tinggal bersama keluarga." },
    { kata: "KAPAL", gambar: "🚢", petunjuk: "Berlayar di laut membawa penumpang." },
    { kata: "KUCING", gambar: "🐱", petunjuk: "Suaranya meong." },
    { kata: "SEPEDA", gambar: "🚲", petunjuk: "Dikayuh dengan kaki, rodanya dua." },
    { kata: "PAYUNG", gambar: "☂️", petunjuk: "Dibuka saat hujan turun." },
    { kata: "BURUNG", gambar: "🐦", petunjuk: "Terbang dengan sayapnya." },
    { kata: "PENSIL", gambar: "✏️", petunjuk: "Dipakai untuk menulis dan menggambar." },
    { kata: "JERAPAH", gambar: "🦒", petunjuk: "Lehernya paling panjang." },
    { kata: "BINTANG", gambar: "⭐", petunjuk: "Berkelip di langit malam." },
    { kata: "MATAHARI", gambar: "☀️", petunjuk: "Bersinar terang di siang hari." }
  ];
  /* jumlah kata, panjang kata, huruf pengecoh, dan apakah gambar ditampilkan */
  const LEVEL_EJA = [
    { soal: 4, min: 4, maks: 4, pengecoh: 1, gambar: true },
    { soal: 5, min: 4, maks: 5, pengecoh: 2, gambar: true },
    { soal: 5, min: 5, maks: 6, pengecoh: 3, gambar: true },
    { soal: 5, min: 4, maks: 6, pengecoh: 3, gambar: false },
    { soal: 6, min: 6, maks: 9, pengecoh: 4, gambar: false }
  ];
  async function eja() {
    const a = aturanLevel(LEVEL_EJA, { soal: 5, min: 1, maks: 99, pengecoh: 2, gambar: true });
    const soal = acak(KATA.filter((k) => k.kata.length >= a.min && k.kata.length <= a.maks)).slice(0, a.soal)
      .map((k) => ({ ...k, pengecoh: a.pengecoh, tanpaGambar: !a.gambar }));
    for (let r = 0; r < soal.length; r++) {
      bintang(r, soal.length);
      await satuKata(soal[r]);
      ruba.ucap(pilihSatu(PUJI), "senang");
      await tunda(1100);
    }
    bintang(soal.length, soal.length);
    selesai("Hebat! Semua kata beres", `Kamu sudah mengeja ${soal.length} kata bersama Ruba.`);
  }
  function satuKata(s) {
    return new Promise((beres) => {
      papan.innerHTML = "";
      ruba.ucap(`${s.petunjuk} Susun hurufnya, ya!`);
      const wadah = el("div", "eja");
      const gbr = el("div", "eja__gambar", s.tanpaGambar ? "?" : s.gambar); gbr.setAttribute("aria-hidden", "true");
      if (s.tanpaGambar) gbr.classList.add("eja__gambar--tebak");
      const kotak = el("div", "eja__kotak");
      const slot = [...s.kata].map(() => { const x = el("span", "eja__slot"); kotak.append(x); return x; });
      const tambahan = acak("ABDEGIKLMNOPRSTU".split("").filter((h) => !s.kata.includes(h))).slice(0, s.pengecoh || 2);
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
  /* jumlah cerita, jumlah gambar tiap cerita, teks di bawah gambar, urut dari akhir (mundur),
     dan salah ketuk mengulang cerita dari awal */
  const LEVEL_HARI = [
    { cerita: 2, gambar: 3, teks: true },
    { cerita: 3, gambar: 4, teks: true },
    { cerita: 3, gambar: 4, teks: false },
    { cerita: 3, gambar: 4, teks: false, mundur: true },
    { cerita: 3, gambar: 4, teks: false, ulang: true }
  ];
  async function hari() {
    const a = aturanLevel(LEVEL_HARI, { cerita: 99, gambar: 99, teks: true });
    const daftar = acak(PAKET_KUIS["susun-cerita"].soal).slice(0, a.cerita);
    for (let r = 0; r < daftar.length; r++) {
      bintang(r, daftar.length);
      await satuCerita({ ...daftar[r], item: daftar[r].item.slice(0, a.gambar) }, a);
      ruba.ucap(pilihSatu(PUJI) + " Ceritanya sudah urut.", "senang");
      await tunda(1400);
    }
    bintang(daftar.length, daftar.length);
    selesai("Ceritanya urut semua!", "Kamu pandai mengingat jalan cerita.");
  }
  function satuCerita(s, a = {}) {
    return new Promise((beres) => {
      papan.innerHTML = "";
      const n = s.item.length;
      /* mundur: yang diketuk pertama kejadian paling akhir */
      const urutanKe = (i) => (a.mundur ? n - 1 - i : i);
      ruba.ucap(a.mundur ? `${s.tanya} Kali ini dari belakang: ketuk gambar yang terjadi paling akhir.` : `${s.tanya} Ketuk gambar yang terjadi paling awal.`);
      const wadah = el("div", "susun");
      wadah.append(el("p", "susun__buku", "Dari buku " + s.buku));
      const kisi = el("div", "susun__kisi");
      let berikut = 0;
      acak(s.item.map((it, i) => ({ ...it, i }))).forEach((it) => {
        const b = el("button", "susun__k"); b.type = "button";
        const img = el("img"); img.src = it.gambar; img.alt = ""; img.loading = "lazy";
        const no = el("span", "susun__no");
        if (a.teks === false) { b.setAttribute("aria-label", it.teks); b.append(img, no); }
        else b.append(img, el("span", "susun__teks", it.teks), no);
        b.addEventListener("click", () => {
          if (urutanKe(it.i) === berikut) {
            berikut++; no.textContent = berikut; b.classList.add("urut"); b.disabled = true;
            if (berikut === n) beres(); else ruba.ucap(a.mundur ? "Betul! Sebelum itu apa?" : "Betul! Lalu apa yang terjadi?", "senang");
          } else {
            keliru(); goyang(b);
            if (a.ulang && berikut) {
              /* level 5: salah ketuk, urutan diulang dari awal */
              berikut = 0;
              [...kisi.children].forEach((x) => { x.disabled = false; x.classList.remove("urut"); x.querySelector(".susun__no").textContent = ""; });
              ruba.ucap("Urutannya buyar! Mulai lagi dari awal, ya.", "sedih");
            } else ruba.ucap(pilihSatu(SEMANGAT), "sedih");
          }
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
  /* tiap putaran: jumlah Ruba dan bedanya (b = baju, w = warna bulu, a = aksesori).
     Level 5: Ruba lain ada yang menghadap serong supaya tidak tertipu arah badan. */
  const LEVEL_BEDA = [
    { n: [4, 6, 6, 9], beda: "bbww" },
    { n: [4, 6, 9, 12, 16], beda: "bbwwa" },
    { n: [9, 12, 12, 16, 16], beda: "wwaaa" },
    { n: [12, 16, 16, 16, 16], beda: "aaaaa" },
    { n: [16, 16, 16, 16, 16], beda: "aaaaa", serong: true }
  ];
  async function beda() {
    const a = aturanLevel(LEVEL_BEDA, { n: TINGKAT, beda: "bbwwa" });
    for (let r = 0; r < a.n.length; r++) {
      bintang(r, a.n.length);
      await satuBeda(a.n[r], { b: "outfit", w: "warna", a: "aksesori" }[a.beda[r]], a.serong);
      ruba.ucap(pilihSatu(PUJI) + " Matamu tajam!", "senang");
      await tunda(1100);
    }
    bintang(TINGKAT.length, TINGKAT.length);
    selesai("Matamu tajam sekali!", "Kamu menemukan semua Ruba yang berbeda.");
  }
  async function satuBeda(n, jenis, serong) {
    papan.innerHTML = "";
    const dasar = { outfit: pilihSatu(OUTFIT), warna: pilihSatu(WARNA), aksesori: Math.random() < 0.6 ? [pilihSatu(AKS)] : [], tampak: "depan" };
    /* makin tinggi tingkat, bedanya makin kecil: baju dulu, lalu bulu, lalu aksesori */
    const lain = { ...dasar };
    if (jenis === "outfit") lain.outfit = pilihSatu(OUTFIT.filter((o) => o !== dasar.outfit));
    else if (jenis === "warna") lain.warna = pilihSatu(WARNA.filter((w) => w !== dasar.warna));
    else lain.aksesori = dasar.aksesori.length ? [] : [pilihSatu(AKS)];
    ruba.ucap(`Ada ${n} Ruba. Satu berbeda. Mana dia?`);
    const [a, b, aS, bS] = await Promise.all([R.gambar(dasar), R.gambar(lain),
      ...(serong ? [R.gambar({ ...dasar, tampak: "serong" }), R.gambar({ ...lain, tampak: "serong" })] : [])]);
    const target = Math.floor(Math.random() * n);
    const putar = () => serong && Math.random() < 0.5;
    return new Promise((beres) => {
      const kisi = el("div", "beda beda--" + n);
      for (let i = 0; i < n; i++) {
        const t = el("button", "beda__k"); t.type = "button"; t.setAttribute("aria-label", "Ruba nomor " + (i + 1));
        const img = el("img"); img.src = i === target ? (putar() ? bS : b) : (putar() ? aS : a); img.alt = ""; t.append(img);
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
  /* judul buku untuk level 5 (sampul dipasangkan dengan judulnya) */
  const JUDUL_SAMPUL = { tiga: "Tiga Rumah Ajaib", kelinci: "Kelinci Cokelat yang Cerdik", lebah: "Mengapa Lebah Berdengung?", iko: "Kawan Pertama Iko",
    bebek: "Bisakah Bebek Melompat?", kura: "Petualangan Kura-Kura ke Pasar", pluto: "Mencari Pluto", kunang: "Kunang-kunang" };
  /* jumlah pasang, detik semua kartu diintip di awal, dan pasangan sampul dengan judul */
  const LEVEL_PASANG = [
    { pasang: 4, intip: 3 },
    { pasang: 6, intip: 2 },
    { pasang: 6, intip: 0 },
    { pasang: 8, intip: 0 },
    { pasang: 6, intip: 0, judul: true }
  ];
  function pasang() {
    const a = aturanLevel(LEVEL_PASANG, { pasang: 6, intip: 0 });
    return new Promise((beres) => {
      papan.innerHTML = "";
      const kunciSampul = acak(Object.keys(SAMPUL)).slice(0, a.pasang);
      /* tiap kartu: kunci pasangannya (k) dan isinya, gambar sampul atau tulisan judul */
      const kartu = acak(kunciSampul.flatMap((k) => [{ k, src: SAMPUL[k] }, a.judul && JUDUL_SAMPUL[k] ? { k, judul: JUDUL_SAMPUL[k] } : { k, src: SAMPUL[k] }]));
      let buka = [], cocok = 0, langkah = 0, kunci = false;
      /* kartu yang pernah terlihat. Main sendiri: salah hanya dihitung kalau pasangan kartu pertama
         sudah pernah terlihat, jadi tebakan pertama yang memang belum tahu tidak memotong nyawa */
      const pernah = new Set();
      ruba.ucap(a.judul ? "Pasangkan tiap sampul dengan judul bukunya!" : "Buka dua kartu. Kalau sampulnya kembar, kartunya tetap terbuka!");
      bintang(0, a.pasang);
      const kisi = el("div", "pasang pasang--" + kartu.length);
      kartu.forEach((c, i) => {
        const b = el("button", "pasang__k"); b.type = "button"; b.setAttribute("aria-label", "Kartu " + (i + 1));
        const depan = el("span", "pasang__depan");
        if (c.judul) { depan.classList.add("pasang__depan--judul"); depan.append(el("span", "", c.judul)); }
        else { const img = el("img"); img.src = c.src; img.alt = ""; depan.append(img); }
        b.append(el("span", "pasang__belakang"), depan);
        b.addEventListener("click", async () => {
          if (kunci || b.classList.contains("buka")) return;
          b.classList.add("buka"); buka.push({ b, k: c.k, i });
          if (buka.length < 2) return;
          langkah++; kunci = true;
          const [x, y] = buka; buka = [];
          if (x.k === y.k) {
            cocok++; x.b.classList.add("cocok"); y.b.classList.add("cocok"); x.b.disabled = y.b.disabled = true;
            bintang(cocok, a.pasang); ruba.ucap(pilihSatu(PUJI), "senang"); kunci = false;
            if (cocok === a.pasang) { await tunda(600); beres(langkah); }
          } else {
            const tahu = kartu.some((z, j) => j !== x.i && z.k === x.k && pernah.has(j));
            if (!K.pakaiNyawa) { keliru(); ruba.ucap("Belum kembar. Ingat-ingat letaknya, ya!", "sedih"); }
            else if (tahu) { keliru(); ruba.ucap("Belum kembar. Tadi pasangannya sudah pernah terbuka, lho!", "sedih"); }
            else ruba.ucap("Belum kembar. Ingat-ingat letaknya, ya!");
            await tunda(900); x.b.classList.remove("buka"); y.b.classList.remove("buka"); kunci = false;
          }
          pernah.add(x.i); pernah.add(y.i);
        });
        kisi.append(b);
      });
      papan.append(kisi);
      if (a.intip) {
        /* intip: semua kartu terbuka sebentar, lalu ditutup lagi */
        kunci = true;
        ruba.ucap(`Hafalkan letaknya! Kartu ditutup dalam ${a.intip} detik.`);
        requestAnimationFrame(() => [...kisi.children].forEach((x) => x.classList.add("buka")));
        setTimeout(() => {
          [...kisi.children].forEach((x, j) => { x.classList.remove("buka"); pernah.add(j); });
          kunci = false; ruba.ucap("Ayo, buka dua kartu yang kembar!");
        }, a.intip * 1000 + 400);
      }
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
    /* sebagian barang adalah hadiah Peta Petualangan (data/peta.js): terkunci saat main sendiri sampai wilayahnya tamat */
    let punyaHadiah = []; try { punyaHadiah = JSON.parse(localStorage.getItem("rubaki:hadiah-dandan")) || []; } catch { /* kosong */ }
    const terkunci = (jenis, k) => !K.tertanam && Array.isArray(window.HADIAH_DANDAN) && HADIAH_DANDAN.includes(jenis + ":" + k) && !punyaHadiah.includes(jenis + ":" + k);
    function grup(judul, isi, aktif, klik, gaya, jenis) {
      const g = el("fieldset", "dandan__grup"); g.append(el("legend", "", judul));
      const baris = el("div", "dandan__opsi");
      Object.entries(isi).forEach(([k, v]) => {
        const b = el("button", "dandan__b" + (gaya ? " " + gaya : ""), typeof v === "string" ? v : ""); b.type = "button";
        if (typeof v !== "string") { b.style.background = v.contoh; b.setAttribute("aria-label", "Bulu " + v.nama); }
        b.setAttribute("aria-pressed", String(aktif(k)));
        if (jenis && terkunci(jenis, k)) { b.disabled = true; b.classList.add("dandan__b--kunci"); b.setAttribute("aria-label", (typeof v === "string" ? v : "Bulu " + v.nama) + ", terkunci, hadiah Peta Petualangan"); }
        b.addEventListener("click", () => { klik(k); [...baris.children].forEach((x, i) => x.setAttribute("aria-pressed", String(aktif(Object.keys(isi)[i])))); segar(); });
        baris.append(b);
      });
      g.append(baris); return g;
    }
    panel.append(
      grup("Baju", R.OUTFIT, (k) => pilih.outfit === k, (k) => { pilih.outfit = k; ucap.textContent = `Baju ${R.OUTFIT[k].toLowerCase()}! Aku suka.`; }, "", "outfit"),
      grup("Warna bulu", R.WARNA, (k) => pilih.warna === k, (k) => { pilih.warna = k; ucap.textContent = `Bulu ${R.WARNA[k].nama.toLowerCase()}? Keren juga!`; }, "dandan__b--warna", "warna"),
      grup("Aksesori (boleh dua)", Object.fromEntries(Object.entries(R.AKSESORI)), (k) => pilih.aksesori.includes(k), (k) => {
        const i = pilih.aksesori.indexOf(k);
        if (i >= 0) pilih.aksesori.splice(i, 1); else { pilih.aksesori.push(k); if (pilih.aksesori.length > 2) pilih.aksesori.shift(); }
        ucap.textContent = pilih.aksesori.length ? "Pas sekali di kepalaku!" : "Tanpa aksesori juga manis.";
      }, "", "aksesori"),
      grup("Gaya berdiri", { depan: "Menghadap depan", serong: "Serong" }, (k) => pilih.tampak === k, (k) => { pilih.tampak = k; })
    );
    const aksi = el("div", "dandan__aksi");
    const acakB = el("button", "btn btn--soft", "Acak"); acakB.type = "button";
    acakB.addEventListener("click", () => {
      const boleh = (jenis, daftar) => daftar.filter((k) => !terkunci(jenis, k));
      pilih.outfit = pilihSatu(boleh("outfit", OUTFIT)); pilih.warna = pilihSatu(boleh("warna", WARNA)); pilih.aksesori = acak(boleh("aksesori", Object.keys(R.AKSESORI))).slice(0, Math.floor(Math.random() * 3));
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
    if (panel.querySelector(".dandan__b--kunci")) {
      const cat = el("p", "dandan__kunci-cat", "Barang yang pudar adalah hadiah. Buka dengan menamatkan wilayah di ");
      const a = el("a", "", "Peta Petualangan"); a.href = "peta.html"; cat.append(a, document.createTextNode("."));
      panel.append(cat);
    }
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
  /* target buku, jumlah jalur, peluang batu, laju awal (persen tinggi per detik) dan tambahan laju tiap buku */
  const LEVEL_TANGKAP = [
    { target: 10, jalur: 3, batu: 0.15, laju: 28, naik: 1.6 },
    { target: 15, jalur: 3, batu: 0.25, laju: 34, naik: 2.2 },
    { target: 20, jalur: 3, batu: 0.3, laju: 38, naik: 2.2 },
    { target: 20, jalur: 4, batu: 0.3, laju: 38, naik: 2.4 },
    { target: 25, jalur: 4, batu: 0.35, laju: 42, naik: 2.4 }
  ];
  function tangkap() {
    const a = aturanLevel(LEVEL_TANGKAP, LEVEL_TANGKAP[1]);
    return new Promise((beres) => {
      papan.innerHTML = "";
      const BUKU = ["📕", "📗", "📘", "📙"], TARGET = a.target, J = a.jalur, LEBAR = 100 / J;
      const arena = el("div", "tangkap tangkap--" + J); arena.setAttribute("role", "application"); arena.setAttribute("aria-label", "Area tangkap buku");
      const sosok = el("img", "tangkap__ruba"); sosok.alt = "Ruba";
      R.gambar({ outfit: "santai", warna: "oranye", tampak: "depan" }).then((x) => { sosok.src = x; }).catch(() => { sosok.src = "img/ruba/badan/santai-depan.png"; });
      arena.append(sosok);
      const kendali = el("div", "tangkap__kendali");
      const kiri = el("button", "btn btn--ghost", "◀ Kiri"), kanan = el("button", "btn btn--ghost", "Kanan ▶");
      kiri.type = kanan.type = "button"; kendali.append(kiri, kanan);
      papan.append(arena, kendali);
      let jalur = 1, dapat = 0, hidup = true, benda = [], akhir = 0, tunggu = 0;
      const tengah = (j) => (j * LEBAR + LEBAR / 2) + "%";
      const taruh = () => { sosok.style.left = tengah(jalur); };
      const geser = (d) => { jalur = Math.max(0, Math.min(J - 1, jalur + d)); taruh(); };
      kiri.onclick = () => geser(-1); kanan.onclick = () => geser(1);
      arena.addEventListener("pointerdown", (e) => { const r = arena.getBoundingClientRect(); jalur = Math.max(0, Math.min(J - 1, Math.floor(((e.clientX - r.left) / r.width) * J))); taruh(); });
      const tombol = (e) => { if (e.key === "ArrowLeft") { geser(-1); e.preventDefault(); } if (e.key === "ArrowRight") { geser(1); e.preventDefault(); } };
      dengarDokumen("keydown", tombol);
      taruh(); bintang(0, 5);
      ruba.ucap(`Tangkap ${TARGET} buku! Hati-hati, jangan tangkap batu.`);
      const loop = (t) => {
        if (!hidup) return;
        if (!arena.isConnected) { hidup = false; document.removeEventListener("keydown", tombol); return; }
        const dt = akhir ? Math.min(0.05, (t - akhir) / 1000) : 0; akhir = t;
        tunggu -= dt;
        const laju = a.laju + dapat * a.naik; /* persen tinggi per detik, makin cepat */
        if (tunggu <= 0) {
          const batu = Math.random() < a.batu;
          const b = el("span", "tangkap__benda", batu ? null : pilihSatu(BUKU));
          /* batu memakai gambar, bukan emoji 🪨 yang tampil sebagai kotak kosong di HP/Windows lama */
          if (batu) { const im = el("img", "tangkap__batu"); im.src = "img/ruba/jalur/batu.png"; im.alt = ""; im.draggable = false; b.append(im); }
          b.dataset.batu = batu ? "1" : ""; const j = Math.floor(Math.random() * J);
          b.style.left = tengah(j);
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
  /* jumlah ronde, panjang urutan awal, lama tiap nyala (ms), dan mode mundur (ulangi dari belakang) */
  const LEVEL_INGAT = [
    { ronde: 4, awal: 1, nyala: 650 },
    { ronde: 5, awal: 2, nyala: 520 },
    { ronde: 6, awal: 2, nyala: 400 },
    { ronde: 4, awal: 2, nyala: 520, mundur: true },
    { ronde: 5, awal: 2, nyala: 420, mundur: true }
  ];
  async function ingat() {
    const a = aturanLevel(LEVEL_INGAT, LEVEL_INGAT[1]);
    papan.innerHTML = "";
    const kisi = el("div", "ingat");
    const tb = NADA.map((x, i) => { const b = el("button", "ingat__k ingat__k--" + i); b.type = "button"; b.setAttribute("aria-label", x.n); b.append(el("span", "", x.e)); b.disabled = true; kisi.append(b); return b; });
    papan.append(kisi);
    const RONDE = a.ronde, urut = Array.from({ length: a.awal }, () => Math.floor(Math.random() * 4));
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
        for (const i of urut) { tb[i].classList.add("nyala"); await tunda(gerakPelan ? Math.max(750, a.nyala) : a.nyala); tb[i].classList.remove("nyala"); await tunda(200); }
        ruba.ucap(a.mundur ? "Giliranmu! Ketuk dari yang terakhir menyala, mundur ke yang pertama." : "Giliranmu! Ketuk sesuai urutan tadi.");
        const jawab = a.mundur ? urut.slice().reverse() : urut;
        tb.forEach((b) => { b.disabled = false; });
        benar = await new Promise((ok) => {
          let k = 0;
          tb.forEach((b, i) => {
            b.onclick = () => {
              b.classList.add("nyala"); setTimeout(() => b.classList.remove("nyala"), 180);
              if (i === jawab[k]) { k++; if (k === jawab.length) ok(true); }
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
  /* jumlah buku tiap rak dan jenis label punggung buku:
     urut = 1, 2, 3, ...   loncat = angka acak 1-99   huruf = abjad A-Z   panggil = nomor panggil 000-999 */
  const LEVEL_RAPIKAN = [
    { jumlah: [4, 6], jenis: "urut" },
    { jumlah: [6, 9, 12], jenis: "urut" },
    { jumlah: [6, 8, 10], jenis: "loncat" },
    { jumlah: [6, 8, 10], jenis: "huruf" },
    { jumlah: [5, 7, 9], jenis: "panggil" }
  ];
  function labelRak(n, jenis) {
    if (jenis === "urut") return Array.from({ length: n }, (_, i) => String(i + 1));
    const ambil = (dari) => acak(dari).slice(0, n).sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
    if (jenis === "huruf") return ambil("ABCDEFGHIJKLMNOPRSTUW".split(""));
    if (jenis === "panggil") return ambil(Array.from({ length: 100 }, (_, i) => String(i * 10).padStart(3, "0")));
    return ambil(Array.from({ length: 99 }, (_, i) => i + 1)).map(String);
  }
  async function rapikan() {
    const a = aturanLevel(LEVEL_RAPIKAN, LEVEL_RAPIKAN[1]);
    const JUMLAH = a.jumlah;
    for (let r = 0; r < JUMLAH.length; r++) {
      bintang(r, JUMLAH.length);
      await satuRak(JUMLAH[r], a.jenis);
      ruba.ucap(pilihSatu(PUJI) + " Raknya rapi!", "senang");
      await tunda(1000);
    }
    bintang(JUMLAH.length, JUMLAH.length);
    selesai("Perpustakaannya rapi sekali!", "Semua buku sudah berurutan di rak.");
  }
  function satuRak(n, jenis = "urut") {
    return new Promise((beres) => {
      papan.innerHTML = "";
      const rak = el("div", "rapikan__rak"); rak.setAttribute("aria-label", "Rak buku");
      const meja = el("div", "rapikan__meja");
      const label = labelRak(n, jenis);
      const sebut = (x) => (jenis === "huruf" ? `huruf ${x}` : `nomor ${x}`);
      let mau = 0;
      ruba.ucap({
        urut: `Masukkan buku ke rak dari nomor 1 sampai ${n}. Ketuk berurutan!`,
        loncat: "Nomornya loncat-loncat! Ketuk dari angka paling kecil sampai paling besar.",
        huruf: "Susun seperti rak sungguhan: urut abjad dari A sampai Z.",
        panggil: "Ini nomor panggil buku di perpustakaan. Ketuk dari yang paling kecil."
      }[jenis]);
      acak(label.map((teks, urutan) => ({ teks, urutan }))).forEach(({ teks, urutan }) => {
        const b = el("button", "rapikan__buku" + (teks.length > 2 ? " rapikan__buku--panjang" : ""), teks); b.type = "button";
        const warna = WARNA_PUNGGUNG[(urutan + 1) % WARNA_PUNGGUNG.length];
        b.style.setProperty("--w", warna);
        b.style.setProperty("--t", 64 + (((urutan + 1) * 37) % 36) + "px");
        b.addEventListener("click", () => {
          if (urutan !== mau) { keliru(); goyang(b); ruba.ucap(jenis === "urut" ? `Cari buku nomor ${mau + 1} dulu, ya.` : "Belum. Cari yang paling kecil dari sisa buku di meja.", "sedih"); return; }
          mau++; b.disabled = true; b.classList.add("pindah");
          const p = el("span", "rapikan__buku rapikan__buku--rak" + (teks.length > 2 ? " rapikan__buku--panjang" : ""), teks);
          p.style.setProperty("--w", warna); p.style.setProperty("--t", b.style.getPropertyValue("--t"));
          rak.append(p);
          if (mau >= n) setTimeout(beres, 400); else ruba.ucap(jenis === "urut" ? `Bagus! Sekarang nomor ${mau + 1}.` : `Bagus, ${sebut(teks)}! Lalu yang mana?`);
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
  /* jumlah ronde, jumlah pilihan, petunjuk baju, bayangan menghadap serong, dan bayangan separuh badan */
  const LEVEL_BAYANGAN = [
    { ronde: 4, pilihan: 3, petunjuk: true },
    { ronde: 5, pilihan: 4, petunjuk: true },
    { ronde: 5, pilihan: 4, petunjuk: false },
    { ronde: 5, pilihan: 4, petunjuk: false, serong: true },
    { ronde: 5, pilihan: 4, petunjuk: false, separuh: true }
  ];
  async function bayangan() {
    const a = aturanLevel(LEVEL_BAYANGAN, LEVEL_BAYANGAN[1]);
    const RONDE = a.ronde;
    for (let r = 0; r < RONDE; r++) {
      bintang(r, RONDE);
      if (!(await satuBayangan(a))) return;
      ruba.ucap(pilihSatu(PUJI), "senang");
      await tunda(1100);
    }
    bintang(RONDE, RONDE);
    selesai("Kamu jago menebak bayangan!", "Semua bayangan Ruba berhasil kamu kenali.");
  }
  async function satuBayangan(a = LEVEL_BAYANGAN[1]) {
    papan.innerHTML = "";
    const pilihan = acak(OUTFIT).slice(0, a.pilihan), benar = Math.floor(Math.random() * a.pilihan);
    const warna = pilihSatu(WARNA), aks = Math.random() < 0.5 ? [pilihSatu(AKS)] : [];
    ruba.ucap(a.separuh ? "Cuma kelihatan separuh! Bayangan siapa ini?" : a.serong ? "Bayangannya menghadap serong. Siapa dia?" : "Bayangan siapa ini? Pilih Ruba yang cocok.");
    const gb = await Promise.all(pilihan.map((o) => R.gambar({ outfit: o, warna, tampak: "depan", aksesori: aks }).catch(() => `img/ruba/badan/${o}-depan.png`)));
    const siluet = a.serong ? await R.gambar({ outfit: pilihan[benar], warna, tampak: "serong", aksesori: aks }).catch(() => gb[benar]) : gb[benar];
    const wadahSiluet = el("div", "bayangan__siluet" + (a.separuh ? " bayangan__siluet--separuh" : "")); const im = el("img"); im.src = siluet; im.alt = "Bayangan Ruba"; wadahSiluet.append(im);
    const kisi = el("div", "bayangan__pilihan" + (a.pilihan === 3 ? " bayangan__pilihan--3" : ""));
    if (a.petunjuk) {
      /* petunjuk supaya tebakannya tidak asal: ciri baju Ruba pemilik bayangan */
      const clue = el("p", "bayangan__clue"); clue.append(el("b", "", "Petunjuk"), el("span", "", PETUNJUK_BAJU[pilihan[benar]] || "Perhatikan bentuk telinga, baju, dan barang yang dibawanya."));
      papan.append(wadahSiluet, clue, kisi);
    } else papan.append(wadahSiluet, kisi);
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

  /* =================== 11. MISI PUSTAKAWAN CILIK (satu cerita, tiga tahap) ===================
     Ceritanya: perpustakaan Ruba mau buka, tapi satu buku dibawa main Kucing Pus ke taman.
       0. Layar cerita: apa yang hilang dan tiga tugasnya (ditampilkan sebelum waktu mulai dihitung).
       1. Ikuti jejak: jejak kaki dari gerbang taman berakhir di tempat bukunya disembunyikan.
       2. Rapikan rak: buku datang satu per satu, masukkan ke rak yang warna dan lambangnya sama.
          Buku yang ditemukan di tahap 1 jadi buku terakhir.
       3. Layani teman: tiap teman minta satu jenis buku, ketuk raknya. Teman terakhir mencari buku
          yang tadi hilang.
     Permainan ini tanpa nyawa: salah ketuk cuma memberi petunjuk (dan sedikit mengurangi skor),
     karena anak sedang mencari, bukan menebak. Gambar semuanya vektor datar tanpa garis tepi. */
  const MISI_SVG = (isi, vb = "0 0 48 48") => `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${isi}</svg>`;
  const MISI_LAMBANG = {
    bintang: '<path d="M24 9l4.3 8.9 9.7 1.3-7.1 6.8 1.8 9.6L24 31l-8.7 4.6 1.8-9.6-7.1-6.8 9.7-1.3z" fill="currentColor"/>',
    bulan: '<path d="M28 9a15 15 0 1 0 10 25A12.5 12.5 0 0 1 28 9z" fill="currentColor"/>',
    daun: '<path d="M11 37C10 21 21 10 38 10c0 17-10 28-27 27z" fill="currentColor"/><path d="M14 34L30 18" stroke="rgba(0,0,0,.18)" stroke-width="2.5" stroke-linecap="round"/>'
  };
  /* tiga jenis buku. warna sampul diambil dari palet DESIGN.md (merah tidak dipakai, khusus peringatan) */
  const MISI_JENIS = [
    { n: "Cerita", w: "#F78820", gelap: "#D9700F", teks: "#49351F", lambang: "bintang",
      judul: ["Kancil yang Cerdik", "Si Kura Pergi ke Pasar", "Bebek Kecil Berani"],
      minta: ["Aku mau buku dongeng, dong!", "Ada cerita hewan yang lucu?"] },
    { n: "Sains", w: "#346FB6", gelap: "#234E86", teks: "#FFFFFF", lambang: "bulan",
      judul: ["Kenapa Bulan Bersinar?", "Ke Mana Air Hujan Pergi?", "Kenalan dengan Magnet"],
      minta: ["Aku penasaran soal bulan dan bintang!", "Aku mau buku percobaan, ada?"] },
    { n: "Alam", w: "#0EAC49", gelap: "#087A32", teks: "#FFFFFF", lambang: "daun",
      judul: ["Pohon Sahabatku", "Kupu-Kupu di Kebun", "Hutan Bakau Kita"],
      minta: ["Aku suka pohon dan bunga!", "Ada buku tentang kebun?"] }
  ];
  const misiBuku = (j) => {
    const x = MISI_JENIS[j];
    return MISI_SVG(`<ellipse cx="24" cy="44" rx="13" ry="2.4" fill="#000" opacity=".1"/>
      <rect x="10" y="5" width="29" height="37" rx="4" fill="${x.w}"/><rect x="10" y="5" width="7" height="37" rx="3" fill="${x.gelap}"/>
      <rect x="35" y="8" width="4" height="31" rx="1.5" fill="#FFF3E2"/>
      <g transform="translate(15.5 12) scale(.42)" style="color:${x.teks}">${MISI_LAMBANG[x.lambang]}</g>`);
  };
  const MISI_TEMPAT = {
    semak: MISI_SVG('<ellipse cx="24" cy="42" rx="17" ry="3" fill="#000" opacity=".1"/><circle cx="15" cy="30" r="10" fill="#4FA34A"/><circle cx="33" cy="30" r="10" fill="#4FA34A"/><circle cx="24" cy="22" r="12" fill="#62B85A"/><rect x="7" y="30" width="34" height="11" rx="5.5" fill="#4FA34A"/><circle cx="19" cy="19" r="3" fill="#8DD07F"/><circle cx="31" cy="29" r="1.8" fill="#E2574C"/><circle cx="16" cy="33" r="1.8" fill="#E2574C"/>'),
    pohon: MISI_SVG('<ellipse cx="24" cy="44" rx="12" ry="2.6" fill="#000" opacity=".1"/><rect x="20.5" y="26" width="7" height="18" rx="3" fill="#9A6330"/><circle cx="24" cy="18" r="13" fill="#2E8B57"/><circle cx="15" cy="24" r="8" fill="#2E8B57"/><circle cx="33" cy="24" r="8" fill="#2E8B57"/><circle cx="20" cy="13" r="4" fill="#4FAE73"/>'),
    bunga: MISI_SVG('<ellipse cx="24" cy="43" rx="16" ry="2.6" fill="#000" opacity=".1"/><path d="M12 42c0-8 2-13 4-16M24 42V22M36 42c0-8-2-13-4-16" stroke="#4FA34A" stroke-width="3" stroke-linecap="round" fill="none"/><ellipse cx="19" cy="38" rx="6" ry="3" fill="#62B85A" transform="rotate(-25 19 38)"/><ellipse cx="29" cy="38" rx="6" ry="3" fill="#62B85A" transform="rotate(25 29 38)"/><g fill="#F28AB2"><circle cx="16" cy="20" r="4"/><circle cx="16" cy="28" r="4"/><circle cx="12" cy="24" r="4"/><circle cx="20" cy="24" r="4"/></g><circle cx="16" cy="24" r="2.6" fill="#FFB705"/><g fill="#B3E0EE"><circle cx="32" cy="20" r="4"/><circle cx="32" cy="28" r="4"/><circle cx="28" cy="24" r="4"/><circle cx="36" cy="24" r="4"/></g><circle cx="32" cy="24" r="2.6" fill="#FFB705"/><g fill="#FFB705"><circle cx="24" cy="12" r="4"/><circle cx="24" cy="20" r="4"/><circle cx="20" cy="16" r="4"/><circle cx="28" cy="16" r="4"/></g><circle cx="24" cy="16" r="2.6" fill="#F78820"/>'),
    jamur: MISI_SVG('<ellipse cx="24" cy="43" rx="14" ry="2.6" fill="#000" opacity=".1"/><rect x="18" y="24" width="12" height="18" rx="5" fill="#FFF1DA"/><path d="M6 26C6 15 14 8 24 8s18 7 18 18z" fill="#E2574C"/><circle cx="16" cy="17" r="3" fill="#FFF8E9"/><circle cx="28" cy="14" r="2.4" fill="#FFF8E9"/><circle cx="33" cy="21" r="2.6" fill="#FFF8E9"/>')
  };
  const MISI_GERBANG = MISI_SVG('<rect x="6" y="14" width="6" height="28" rx="3" fill="#9A6330"/><rect x="36" y="14" width="6" height="28" rx="3" fill="#9A6330"/><rect x="12" y="20" width="24" height="5" rx="2.5" fill="#C98A4B"/><rect x="12" y="31" width="24" height="5" rx="2.5" fill="#C98A4B"/><path d="M4 14l5-6 5 6zM34 14l5-6 5 6z" fill="#7A4A20"/>');
  /* satu jejak = dua telapak kecil, kiri dan kanan, diputar ke arah petak berikutnya */
  const MISI_TAPAK = '<g><ellipse cx="0" cy="3" rx="4" ry="3.4"/><circle cx="-4.2" cy="-2.6" r="1.6"/><circle cx="-1.4" cy="-5" r="1.6"/><circle cx="1.6" cy="-5" r="1.6"/><circle cx="4.3" cy="-2.6" r="1.6"/></g>';
  const misiJejak = (sudut) => MISI_SVG(`<g transform="rotate(${sudut} 24 24)" fill="currentColor"><g transform="translate(17 30)">${MISI_TAPAK}</g><g transform="translate(31 18)">${MISI_TAPAK}</g></g>`);
  const misiLambang = (x) => MISI_SVG(MISI_LAMBANG[x]);

  const MISI_TAHAP = ["Ikuti jejak", "Rapikan rak", "Layani teman"];
  function misiPenunjuk(aktif) {
    const ol = el("ol", "misi__tahap");
    ol.setAttribute("aria-label", `Tahap ${aktif + 1} dari 3: ${MISI_TAHAP[aktif]}`);
    MISI_TAHAP.forEach((t, i) => {
      const li = el("li", i < aktif ? "beres" : i === aktif ? "aktif" : "");
      li.append(el("b", "", i < aktif ? "✓" : String(i + 1)), el("span", "", t));
      ol.append(li);
    });
    return ol;
  }
  /* salah ketuk di misi: tanpa memotong nyawa, cuma dicatat untuk skor */
  const misiMeleset = () => { if (K.habis) return; jejak.salah++; sfx.salah(); };

  async function misi() {
    K.pakaiNyawa = false; segarNyawa(false);
    const hilang = { j: Math.floor(Math.random() * 3) };
    hilang.judul = pilihSatu(MISI_JENIS[hilang.j].judul);
    await misiBuka(hilang);
    jejak.mulai = Date.now(); jejak.salah = 0; /* waktu dihitung setelah cerita dibaca */
    await misiCari(hilang);
    const rak = [[], [], []];
    await misiRapikan(hilang, rak);
    const dilayani = await misiLayani(hilang, rak);
    if (dilayani == null) return;
    selesai("Perpustakaan buka, Pustakawan Cilik!", `Kamu menemukan buku “${hilang.judul}”, merapikan rak, dan melayani ${dilayani} teman.`);
  }
  /* 0. cerita pembuka */
  function misiBuka(hilang) {
    return new Promise((beres) => {
      papan.innerHTML = "";
      ruba.ucap("Tolong aku, ya! Perpustakaan sebentar lagi buka.");
      const w = el("div", "misi__buka");
      const buku = el("div", "misi__buka-buku"); buku.innerHTML = misiBuku(hilang.j);
      const teks = el("div", "misi__buka-teks");
      teks.append(buku, el("h2", "misi__buka-judul", "Bukunya hilang!"));
      const p = el("p");
      p.append("Kucing Pus membawa buku ", el("b", "", `“${hilang.judul}”`), " main ke taman. Padahal sebentar lagi teman-teman datang mau pinjam buku.");
      teks.append(p);
      const daftar = el("ol", "misi__buka-tugas");
      [["Ikuti jejak kaki Pus di taman sampai bukunya ketemu.", "jejak"],
       ["Rapikan buku ke rak yang warnanya sama.", "rak"],
       ["Layani teman yang datang meminjam buku.", "teman"]].forEach(([t, k]) => {
        const li = el("li", "misi__buka-" + k); li.append(el("span", "", t)); daftar.append(li);
      });
      const mulai = el("button", "btn btn--primary misi__mulai", "Mulai misi"); mulai.type = "button";
      mulai.addEventListener("click", () => beres(), { once: true });
      teks.append(daftar, mulai);
      w.append(teks);
      papan.append(w);
      mulai.focus({ preventScroll: true });
    });
  }
  /* 1. ikuti jejak sampai ke tempat bukunya disembunyikan */
  function misiJalur(KOL, BAR, mulai, panjang) {
    const tetangga = (c) => { const x = c % KOL, y = Math.floor(c / KOL), h = []; if (y > 0) h.push(c - KOL); if (x < KOL - 1) h.push(c + 1); if (y < BAR - 1) h.push(c + KOL); if (x > 0) h.push(c - 1); return h; };
    for (let coba = 0; coba < 400; coba++) {
      const jalur = [mulai];
      while (jalur.length < panjang) {
        const ujung = jalur[jalur.length - 1];
        /* petak baru tidak boleh menempel ke jalur lama (kecuali ujungnya), supaya jejaknya jelas satu garis */
        const bisa = tetangga(ujung).filter((c) => !jalur.includes(c) && tetangga(c).every((t) => t === ujung || !jalur.includes(t)));
        if (!bisa.length) break;
        jalur.push(pilihSatu(bisa));
      }
      if (jalur.length === panjang) return jalur;
    }
    return null;
  }
  function misiCari(hilang) {
    return new Promise((beres) => {
      papan.innerHTML = "";
      const KOL = 5, BAR = 4, mulai = (BAR - 1) * KOL; /* gerbang di pojok kiri bawah */
      const jalur = misiJalur(KOL, BAR, mulai, 6 + Math.floor(Math.random() * 2)) || misiJalur(KOL, BAR, mulai, 5);
      const tujuan = jalur[jalur.length - 1];
      const JENIS_TEMPAT = Object.keys(MISI_TEMPAT);
      /* tempat sembunyi pengecoh: di luar jalur, 6 buah */
      const kosong = acak([...Array(KOL * BAR).keys()].filter((c) => !jalur.includes(c))).slice(0, 6);
      const tempat = new Map([[tujuan, pilihSatu(JENIS_TEMPAT)], ...kosong.map((c) => [c, pilihSatu(JENIS_TEMPAT)])]);
      papan.append(misiPenunjuk(0));
      ruba.ucap("Lihat jejak kaki kecil dari gerbang? Ikuti sampai ujungnya, lalu ketuk tempat bukunya disembunyikan.");
      const taman = el("div", "misi__taman"); taman.style.setProperty("--kol", KOL);
      const tampilkanJejak = () => { taman.classList.remove("tunjuk"); void taman.offsetWidth; taman.classList.add("tunjuk"); };
      for (let i = 0; i < KOL * BAR; i++) {
        const di = jalur.indexOf(i);
        let c;
        if (tempat.has(i)) {
          c = el("button", "misi__petak misi__petak--tempat"); c.type = "button";
          const nama = tempat.get(i);
          c.innerHTML = MISI_TEMPAT[nama];
          c.setAttribute("aria-label", `${nama[0].toUpperCase() + nama.slice(1)}, baris ${Math.floor(i / KOL) + 1} kolom ${(i % KOL) + 1}${i === tujuan ? ", jejak kaki berhenti di sini" : ""}`);
          c.addEventListener("click", () => {
            if (i === tujuan) {
              taman.querySelectorAll("button").forEach((b) => { b.disabled = true; });
              c.classList.add("ketemu");
              const bk = el("span", "misi__temu"); bk.innerHTML = misiBuku(hilang.j); c.append(bk);
              ruba.ucap(`Ketemu! Itu buku “${hilang.judul}”. Ayo bawa ke perpustakaan.`, "senang");
              setTimeout(beres, gerakPelan ? 1400 : 1700);
              return;
            }
            misiMeleset(); goyang(c); c.classList.add("dicek");
            ruba.ucap("Di sini cuma ada daun. Lihat lagi: jejaknya berhenti di mana?", "sedih");
            tampilkanJejak();
          });
        } else {
          c = el("div", "misi__petak");
          if (i === mulai) { c.classList.add("misi__petak--gerbang"); c.innerHTML = MISI_GERBANG; c.setAttribute("aria-hidden", "true"); }
          if (di > 0) {
            /* telapak menghadap ke petak berikutnya */
            const lanjut = jalur[di + 1], dx = (lanjut % KOL) - (i % KOL), dy = Math.floor(lanjut / KOL) - Math.floor(i / KOL);
            c.classList.add("misi__petak--jejak"); c.style.setProperty("--urut", di);
            c.innerHTML = misiJejak(dx > 0 ? 90 : dx < 0 ? -90 : dy > 0 ? 180 : 0);
          }
          /* petak rumput kosong ikut diketuk anak kecil: cukup diberi arahan, tanpa dianggap salah */
          c.addEventListener("click", () => { ruba.ucap(di >= 0 ? "Betul, itu jejak Pus. Terus ikuti sampai jejaknya habis!" : "Cari jejak kaki kecil yang mulai dari gerbang kayu."); if (di < 0) tampilkanJejak(); });
        }
        taman.append(c);
      }
      papan.append(taman);
      setTimeout(tampilkanJejak, 300);
    });
  }
  /* rak dipakai bersama tahap 2 dan 3; isinya (punggung buku) tetap di antara kedua tahap */
  function misiBuatRak(rak, ketuk) {
    const wadah = el("div", "misi__rak");
    const tombol = MISI_JENIS.map((x, j) => {
      const r = el("button", "misi__rak-k"); r.type = "button";
      r.style.setProperty("--w", x.w); r.style.setProperty("--w-gelap", x.gelap); r.style.setProperty("--teks", x.teks);
      const kepala = el("span", "misi__rak-kepala"); const lb = el("i", "misi__lambang"); lb.innerHTML = misiLambang(x.lambang);
      const nama = el("b"); nama.append(el("span", "misi__rak-pre", "Rak "), x.n); kepala.append(lb, nama);
      const isi = el("span", "misi__isi");
      r.append(kepala, isi);
      r.setAttribute("aria-label", `Rak ${x.n}`);
      r.isiUlang = () => { isi.innerHTML = ""; rak[j].forEach((b) => { const p = el("span", "misi__punggung"); p.style.setProperty("--w", MISI_JENIS[b.j].gelap); isi.append(p); }); };
      r.isiUlang();
      r.addEventListener("click", () => ketuk(j, r));
      wadah.append(r);
      return r;
    });
    return { wadah, tombol };
  }
  function misiRapikan(hilang, rak) {
    return new Promise((beres) => {
      papan.innerHTML = "";
      papan.append(misiPenunjuk(1));
      /* lima buku lain diacak, buku yang ditemukan di taman selalu terakhir */
      const lain = [];
      MISI_JENIS.forEach((x, j) => acak(x.judul.filter((t) => t !== hilang.judul)).slice(0, 2).forEach((t) => lain.push({ j, judul: t })));
      const antre = [...acak(lain).slice(0, 5), { j: hilang.j, judul: hilang.judul, temuan: true }];
      const meja = el("div", "misi__meja");
      const pegang = el("div", "misi__pegang"); pegang.setAttribute("aria-live", "polite");
      const sisa = el("div", "misi__sisa"); sisa.setAttribute("aria-hidden", "true");
      meja.append(pegang, sisa);
      let n = 0, kunci = false;
      const tampil = () => {
        const b = antre[n], x = MISI_JENIS[b.j];
        pegang.innerHTML = "";
        const g = el("span", "misi__pegang-buku"); g.innerHTML = misiBuku(b.j);
        const t = el("span", "misi__pegang-teks");
        t.append(el("small", "", b.temuan ? "Buku dari taman" : `Buku ${n + 1} dari ${antre.length}`), el("b", "", b.judul));
        const label = el("span", "misi__label"); label.style.setProperty("--w", x.w); label.style.setProperty("--teks", x.teks);
        const lb = el("i", "misi__lambang"); lb.innerHTML = misiLambang(x.lambang); label.append(lb, x.n);
        t.append(label);
        pegang.append(g, t);
        sisa.innerHTML = "";
        antre.slice(n + 1).forEach((s) => { const p = el("span", "misi__punggung"); p.style.setProperty("--w", MISI_JENIS[s.j].gelap); sisa.append(p); });
        ruba.ucap(b.temuan ? `Terakhir, buku “${b.judul}” yang tadi kamu temukan. Rak yang mana?` : n === 0 ? "Lihat warna dan lambang di sampulnya, lalu ketuk rak yang sama." : "Buku berikutnya. Rak yang mana?");
      };
      const { wadah } = misiBuatRak(rak, (j, r) => {
        if (kunci) return;
        const b = antre[n], x = MISI_JENIS[b.j];
        if (b.j !== j) {
          misiMeleset(); goyang(r);
          ruba.ucap(`Sampulnya ${x.n === "Cerita" ? "oranye bergambar bintang" : x.n === "Sains" ? "biru bergambar bulan" : "hijau bergambar daun"}. Cari rak yang sama!`, "sedih");
          return;
        }
        kunci = true;
        rak[j].push(b); r.isiUlang(); r.classList.remove("terisi"); void r.offsetWidth; r.classList.add("terisi");
        pegang.classList.add("masuk");
        n++;
        if (n === antre.length) { ruba.ucap("Rak sudah rapi semua. Pintu perpustakaan dibuka!", "senang"); setTimeout(beres, 1500); return; }
        ruba.ucap(pilihSatu(PUJI), "senang");
        setTimeout(() => { pegang.classList.remove("masuk"); tampil(); kunci = false; }, gerakPelan ? 500 : 750);
      });
      papan.append(meja, wadah);
      tampil();
    });
  }
  /* 3. teman datang satu per satu dan minta jenis buku tertentu; yang terakhir mencari buku yang tadi hilang */
  async function misiLayani(hilang, rak) {
    papan.innerHTML = "";
    papan.append(misiPenunjuk(2));
    const WARNA_TEMAN = ["cokelat", "salju", "emas", "abu", "merah"].filter((w) => R.WARNA[w]);
    const BAJU_TEMAN = ["anak-sekolah", "santai", "petualang", "batik", "pendongeng"].filter((o) => R.OUTFIT[o]);
    const jenisLain = acak([0, 1, 2].filter((j) => j !== hilang.j));
    const tamu = [
      ...jenisLain.map((j) => ({ j, kata: pilihSatu(MISI_JENIS[j].minta) })),
      { j: hilang.j, kata: `Ada buku “${hilang.judul}”? Aku mau pinjam!`, temuan: true }
    ];
    const pintu = el("div", "misi__pintu");
    const sosok = el("img", "misi__teman"); sosok.alt = ""; sosok.draggable = false;
    const balon = el("p", "misi__balon"); balon.setAttribute("aria-live", "polite");
    pintu.append(sosok, balon);
    let tunggu = null;
    const { wadah } = misiBuatRak(rak, (j, r) => { if (tunggu) tunggu(j, r); });
    papan.append(pintu, wadah);
    for (let t = 0; t < tamu.length; t++) {
      const x = tamu[t], jenis = MISI_JENIS[x.j];
      const baju = { outfit: BAJU_TEMAN[t % BAJU_TEMAN.length], warna: WARNA_TEMAN[t % WARNA_TEMAN.length] || "oranye", tampak: "depan" };
      sosok.src = `img/ruba/badan/${baju.outfit}-depan.png`;
      R.gambar(baju).then((s) => { sosok.src = s; }).catch(() => {});
      pintu.classList.remove("pergi", "datang"); void pintu.offsetWidth; pintu.classList.add("datang");
      balon.innerHTML = "";
      const lb = el("i", "misi__lambang"); lb.innerHTML = misiLambang(jenis.lambang); lb.style.color = jenis.gelap;
      balon.append(lb, el("span", "", x.kata));
      ruba.ucap(t === 0 ? `Teman pertama datang! Dengar dia mau buku apa, lalu ketuk raknya.` : x.temuan ? "Teman terakhir mencari buku yang tadi hilang. Masih ingat ada di rak mana?" : "Ada teman lagi. Dia mau buku apa?");
      await new Promise((ok) => {
        tunggu = (j, r) => {
          if (j !== x.j) {
            misiMeleset(); goyang(r);
            ruba.ucap(`Hmm, bukan buku ${MISI_JENIS[j].n}. Lihat lambang di balon kata temanmu.`, "sedih");
            return;
          }
          tunggu = null;
          /* satu buku dari rak itu dipinjamkan */
          const i = x.temuan ? rak[j].findIndex((b) => b.temuan) : rak[j].findIndex((b) => !b.temuan);
          if (i >= 0) rak[j].splice(i, 1);
          r.isiUlang();
          balon.innerHTML = ""; balon.append(el("span", "", "Terima kasih, Pustakawan Cilik!"));
          ruba.ucap(pilihSatu(PUJI), "senang");
          setTimeout(() => { pintu.classList.add("pergi"); setTimeout(ok, gerakPelan ? 100 : 450); }, 1100);
        };
      });
      if (!papan || !pintu.isConnected) return null;
    }
    return tamu.length;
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
    misi: { judul: "Misi Pustakawan Cilik", jalan: misi, baju: { outfit: "pramuka" }, target: 75, waktu: 150 }
  };
  if (window.PAKET_KUIS) Object.entries(PAKET_KUIS).forEach(([id, p]) => {
    GAME[id] = { judul: p.judul, jalan: () => kuisSendiri(id), baju: { outfit: "pendongeng" }, kuis: true };
  });

  /* permainan yang punya Level 1-5 (js/level.js). Misi Pustakawan menyusul setelah dirombak. */
  const BERLEVEL = ["eja", "hari", "beda", "labirin", "pasang", "tangkap", "ingat", "rapikan", "bayangan"];

  /* Menjalankan satu permainan di wadah mana pun.
     opsi: { ucap, ruba, bintang, tertanam, selesai(hasil), level }
     level dibaca dari opsi.level, lalu dari RubaLevel. Main Bareng (tertanam) selalu tanpa level. */
  function jalankan(id, wadah, opsi = {}) {
    const g = GAME[id]; if (!g) return false;
    const level = opsi.tertanam || !BERLEVEL.includes(id) ? 0 : +opsi.level || (window.RubaLevel ? RubaLevel.level(id) : 0);
    Object.assign(K, { papan: wadah, ucap: opsi.ucap || null, ruba: opsi.ruba || null, bintang: opsi.bintang || null, tertanam: !!opsi.tertanam, selesai: opsi.selesai || null, target: g.target || 45, nyawa: NYAWA, habis: false, level });
    K.pakaiNyawa = !!K.bintang && !K.tertanam && !g.tanpaPapan;
    segarNyawa(false);
    papan = wadah; jejak.mulai = Date.now(); jejak.salah = 0;
    if (g.baju) ruba.baju(g.baju);
    sfx.siapkan();
    g.jalan();
    return true;
  }
  window.RubaMain = { GAME, BERLEVEL, jalankan, bacaDandan, sfx };

  /* =================== halaman permainan.html =================== */
  if (document.body.dataset.halaman !== "permainan") return;
  const id = new URLSearchParams(location.search).get("game");
  const g = GAME[id] || (id === "puncak" ? { judul: "Puncak Petualangan" } : null);
  if (!g) { location.replace("arena.html"); return; }
  document.title = `${g.judul} · RUBAKI`;
  $("#game-judul").textContent = g.judul;
  if (gerakPelan) document.documentElement.classList.add("gerak-pelan");
  /* ---------- Level 1-5: bar pilih level dan bintang hasil ---------- */
  const pakaiLevel = !!window.RubaLevel && BERLEVEL.includes(id);
  const BINTANG_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.5 2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="currentColor"/></svg>';
  const GEMBOK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
  const deretBintang = (n, kelas) => { const w = el("span", kelas); for (let i = 0; i < 3; i++) { const b = el("span", i < n ? "isi" : ""); b.innerHTML = BINTANG_SVG; w.append(b); } return w; };
  let berjalan = false;
  const barLevel = pakaiLevel ? el("div", "game__level") : null;
  function segarBarLevel() {
    if (!barLevel) return;
    const sekarang = RubaLevel.level(id), buka = RubaLevel.levelTerbuka(id);
    barLevel.innerHTML = "";
    barLevel.setAttribute("role", "group"); barLevel.setAttribute("aria-label", "Pilih level");
    barLevel.append(el("span", "game__level-judul", "Level"));
    for (let n = 1; n <= RubaLevel.MAKS; n++) {
      const b = el("button", "game__lv"); b.type = "button";
      const kunci = n > buka && n !== sekarang, bin = RubaLevel.bintang(id, n);
      b.setAttribute("aria-pressed", String(n === sekarang));
      b.append(el("span", "game__lv-no", String(n)));
      if (kunci) {
        b.disabled = true; b.classList.add("terkunci");
        const g = el("span", "game__lv-gembok"); g.innerHTML = GEMBOK_SVG; b.append(g);
        b.setAttribute("aria-label", `Level ${n}, terkunci. Dapatkan ${RubaLevel.SYARAT} bintang di level ${n - 1} untuk membukanya.`);
        b.title = `Dapatkan ${RubaLevel.SYARAT} bintang di Level ${n - 1}`;
      } else {
        b.append(deretBintang(bin, "game__lv-bintang"));
        b.setAttribute("aria-label", `Level ${n}, ${bin} dari 3 bintang`);
        b.addEventListener("click", () => gantiLevel(n));
      }
      barLevel.append(b);
    }
  }
  function gantiLevel(n) {
    RubaLevel.pakai(id, n);
    const q = new URLSearchParams(location.search); q.set("level", n); q.delete("papan");
    const alamat = location.pathname + "?" + q.toString() + location.hash;
    /* sedang main: muat ulang halaman supaya sisa permainan lama (pengatur waktu, tombol keyboard) ikut berhenti */
    if (berjalan) { location.replace(alamat); return; }
    history.replaceState(null, "", alamat);
    mulai();
  }
  /* hasil level: bintang yang didapat, simpan, dan tombol lanjut ke level berikutnya */
  const lanjutB = pakaiLevel ? el("button", "btn btn--primary", "") : null;
  const hasilLevel = pakaiLevel ? el("div", "game__hasil-level") : null;
  if (pakaiLevel) {
    lanjutB.type = "button"; lanjutB.hidden = true;
    lanjutB.addEventListener("click", () => gantiLevel(Math.min(RubaLevel.MAKS, RubaLevel.level(id) + 1)));
    $("#mainLagi").before(lanjutB);
    $("#selesaiTeks").after(hasilLevel);
    $(".game__atas").after(barLevel);
    segarBarLevel();
  }
  function catatLevel(hasil) {
    if (!pakaiLevel) return;
    const lv = RubaLevel.level(id), dapat = RubaLevel.hitungBintang(hasil);
    const r = RubaLevel.simpan(id, lv, dapat);
    try { window.dispatchEvent(new CustomEvent("rubaki:level-selesai", { detail: { game: id, level: lv, bintang: dapat, terbuka: r.terbuka } })); } catch { /* kosong */ }
    hasilLevel.innerHTML = "";
    hasilLevel.hidden = !!hasil.gagal;
    if (!hasil.gagal) {
      hasilLevel.append(deretBintang(dapat, "game__hasil-bintang"));
      hasilLevel.querySelector(".game__hasil-bintang").setAttribute("aria-label", `Level ${lv}: ${dapat} dari 3 bintang`);
      const pesan = r.terbuka ? `Level ${r.terbuka} terbuka!`
        : dapat === 3 ? `Level ${lv} sempurna, tanpa salah!`
        : lv < RubaLevel.MAKS && !RubaLevel.terbuka(id, lv + 1) ? `Main tanpa salah lebih dari sekali untuk membuka Level ${lv + 1}.`
        : "Main tanpa salah untuk dapat 3 bintang.";
      hasilLevel.append(el("p", "game__hasil-pesan", pesan));
    }
    const bisaLanjut = !hasil.gagal && lv < RubaLevel.MAKS && RubaLevel.terbuka(id, lv + 1);
    lanjutB.hidden = !bisaLanjut;
    lanjutB.textContent = `Lanjut ke Level ${lv + 1}`;
    $("#mainLagi").classList.toggle("btn--primary", !bisaLanjut);
    $("#mainLagi").classList.toggle("btn--soft", bisaLanjut);
    if (!hasil.gagal) $("#mainLagi").textContent = "Ulangi level";
    segarBarLevel();
  }
  const tampilSelesai = (hasil) => {
    berjalan = false;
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
    catatLevel(hasil);
    (lanjutB && !lanjutB.hidden ? lanjutB : $("#mainLagi")).focus();
    if (!g.tanpaPapan && window.PapanSkor) PapanSkor.tampil($("#gamePapanSkor"), id, hasil.skor);
  };
  const opsi = { ucap: $("#gameUcap"), ruba: $("#gameRuba"), bintang: $("#gameBintang"), selesai: tampilSelesai };
  function mulai() {
    $("#gameSelesai").hidden = true; $("#gamePapan").closest(".game").classList.remove("game--beres"); $("#mainLagi").textContent = "Main lagi";
    if (pakaiLevel) { lanjutB.hidden = true; $("#mainLagi").classList.add("btn--primary"); $("#mainLagi").classList.remove("btn--soft"); hasilLevel.hidden = true; segarBarLevel(); }
    berjalan = true;
    jalankan(id, $("#gamePapan"), opsi);
  }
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
