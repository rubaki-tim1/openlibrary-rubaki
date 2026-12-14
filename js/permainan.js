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
     <paket>  tujuh kuis dari data/lomba-kuis.js, dimainkan sendiri dengan penghitung waktu
     puncak   hasil Puncak Petualangan main sendiri (dibaca di detail.html?lomba=SOLO)
   Skor tiap permainan 100 sampai 1000, dihitung dari waktu dan jumlah salah (lihat hitungSkor).
   ========================================================= */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };
  const acak = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const pilihSatu = (a) => a[Math.floor(Math.random() * a.length)];
  /* K menunjuk elemen tempat permainan berjalan. Diisi ulang setiap jalankan(). */
  const K = { papan: null, ucap: null, ruba: null, bintang: null, tertanam: false, selesai: null, target: 45 };
  let papan = null;
  const jejak = { mulai: 0, salah: 0 };
  const keliru = () => { jejak.salah++; };
  const R = window.RubahLomba;
  const tunda = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const gerakPelan = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Ruba di atas papan: gambar dan ucapannya ---------- */
  const ruba = {
    ucap(teks, rasa) {
      if (K.ucap) K.ucap.textContent = teks;
      const img = K.ruba;
      if (!img) return;
      img.classList.remove("senang", "sedih"); void img.offsetWidth;
      if (rasa) img.classList.add(rasa);
    },
    baju(opsi) { R.gambar({ outfit: "polos", warna: "oranye", tampak: "depan", ...opsi }).then((s) => { if (K.ruba) K.ruba.src = s; }).catch(() => {}); }
  };
  const PUJI = ["Hebat!", "Pintar!", "Keren sekali!", "Tepat!", "Wah, kamu jago!"];
  const SEMANGAT = ["Hampir! Coba lagi, ya.", "Eits, belum tepat.", "Ayo, kamu pasti bisa!"];

  function bintang(sudah, total) {
    if (!K.bintang) return;
    K.bintang.textContent = total ? `${"★".repeat(sudah)}${"☆".repeat(total - sudah)}` : "";
    K.bintang.setAttribute("aria-label", total ? `${sudah} dari ${total} bintang` : "");
  }
  /* skor 100 sampai 1000. Tiap salah -40, tiap detik lewat dari target -6. */
  function hitungSkor() {
    const detik = (Date.now() - jejak.mulai) / 1000;
    return Math.max(100, Math.min(1000, Math.round(1000 - jejak.salah * 40 - Math.max(0, detik - K.target) * 6)));
  }
  function selesai(judul, teks, skor, data) {
    const hasil = { judul, teks, skor: skor == null ? hitungSkor() : skor, detik: Math.round((Date.now() - jejak.mulai) / 1000), salah: jejak.salah, data: data || "" };
    ruba.ucap(judul, "senang");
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
  const UKURAN = [6, 8, 10];
  async function labirin() {
    for (let r = 0; r < UKURAN.length; r++) {
      bintang(r, UKURAN.length);
      await satuLabirin(UKURAN[r]);
      ruba.ucap("Sampai di rak buku! Yuk ke labirin berikutnya.", "senang");
      await tunda(1200);
    }
    bintang(UKURAN.length, UKURAN.length);
    selesai("Ruba sampai di perpustakaan!", "Terima kasih sudah menunjukkan jalannya.");
  }
  function buatLabirin(n) {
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
    return sel;
  }
  function satuLabirin(n) {
    return new Promise((beres) => {
      papan.innerHTML = "";
      ruba.ucap("Bantu aku ke rak buku! Pakai tombol panah atau usap layar.");
      const sel = buatLabirin(n);
      const wadah = el("div", "lab");
      const kisi = el("div", "lab__kisi"); kisi.style.setProperty("--n", n);
      kisi.setAttribute("role", "application"); kisi.setAttribute("aria-label", "Labirin. Pakai tombol panah untuk menggerakkan Ruba ke rak buku.");
      kisi.tabIndex = 0;
      sel.forEach((s) => {
        const c = el("div", "lab__sel");
        c.style.borderWidth = s.d.map((w) => (w ? "3px" : "0")).join(" ");
        kisi.append(c);
      });
      const tujuan = n * n - 1;
      kisi.children[tujuan].append(Object.assign(el("span", "lab__rak", "📚"), { ariaHidden: "true" }));
      const pion = el("img", "lab__ruba"); pion.alt = ""; pion.src = "img/maskot-kecil.png";
      let pos = 0;
      const taruh = () => { kisi.children[pos].append(pion); };
      taruh();
      const gerak = (k) => {
        const x = pos % n, y = Math.floor(pos / n);
        const t = { atas: [0, -1, 0], kanan: [1, 0, 1], bawah: [0, 1, 2], kiri: [-1, 0, 3] }[k];
        if (!t || sel[pos].d[t[2]]) { goyang(pion); return; }
        pos = (y + t[1]) * n + x + t[0]; taruh();
        if (pos === tujuan) { lepas(); kisi.classList.add("sampai"); beres(); }
      };
      const tombol = el("div", "lab__panah");
      [["atas", "↑"], ["kiri", "←"], ["bawah", "↓"], ["kanan", "→"]].forEach(([k, t]) => {
        const b = el("button", "lab__p lab__p--" + k, t); b.type = "button"; b.setAttribute("aria-label", "Gerak ke " + k);
        b.addEventListener("click", () => gerak(k)); tombol.append(b);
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
      document.addEventListener("keydown", tekan);
      kisi.addEventListener("pointerdown", mulaiUsap); kisi.addEventListener("pointerup", akhirUsap);
      const lepas = () => document.removeEventListener("keydown", tekan);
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
        if (s.jenis !== "urut") [...pilihan.children].forEach((b, i) => b.classList.add(i === s.benar ? "k-pil--benar" : "k-pil--redup"));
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

  /* =================== daftar permainan =================== */
  const GAME = {
    eja: { judul: "Eja Bareng Ruba", jalan: eja, baju: { outfit: "anak-sekolah" }, target: 50, waktu: 120 },
    hari: { judul: "Susun Hari Lucu", jalan: hari, baju: { outfit: "santai" }, target: 50, waktu: 120 },
    beda: { judul: "Cari yang Beda", jalan: beda, baju: { outfit: "petualang", aksesori: ["kacamata"] }, target: 35, waktu: 90 },
    labirin: { judul: "Jalan Ruba ke Rak Buku", jalan: labirin, baju: { outfit: "pustakawan" }, target: 60, waktu: 150 },
    pasang: { judul: "Pasangkan Sampul", jalan: pasang, baju: { outfit: "pendongeng" }, target: 45, waktu: 120 },
    dandan: { judul: "Dandani Ruba", jalan: dandan, waktu: 90, tanpaPapan: true }
  };
  if (window.PAKET_KUIS) Object.entries(PAKET_KUIS).forEach(([id, p]) => {
    GAME[id] = { judul: p.judul, jalan: () => kuisSendiri(id), baju: { outfit: "pendongeng" }, kuis: true };
  });

  /* Menjalankan satu permainan di wadah mana pun.
     opsi: { ucap, ruba, bintang, tertanam, selesai(hasil) } */
  function jalankan(id, wadah, opsi = {}) {
    const g = GAME[id]; if (!g) return false;
    Object.assign(K, { papan: wadah, ucap: opsi.ucap || null, ruba: opsi.ruba || null, bintang: opsi.bintang || null, tertanam: !!opsi.tertanam, selesai: opsi.selesai || null, target: g.target || 45 });
    papan = wadah; jejak.mulai = Date.now(); jejak.salah = 0;
    if (g.baju) ruba.baju(g.baju);
    g.jalan();
    return true;
  }
  window.RubaMain = { GAME, jalankan, bacaDandan };

  /* =================== halaman permainan.html =================== */
  if (document.body.dataset.halaman !== "permainan") return;
  const id = new URLSearchParams(location.search).get("game");
  const g = GAME[id] || (id === "puncak" ? { judul: "Puncak Petualangan" } : null);
  if (!g) { location.replace("arena.html"); return; }
  document.title = `${g.judul} · RUBAKI`;
  $("#game-judul").textContent = g.judul;
  if (gerakPelan) document.documentElement.classList.add("gerak-pelan");
  const tampilSelesai = (hasil) => {
    $("#gameSelesai").hidden = false;
    $("#selesaiJudul").textContent = hasil.judul;
    $("#selesaiTeks").textContent = hasil.teks;
    $("#mainLagi").focus();
    if (!g.tanpaPapan && window.PapanSkor) PapanSkor.tampil($("#gamePapanSkor"), id, hasil.skor);
  };
  const opsi = { ucap: $("#gameUcap"), ruba: $("#gameRuba"), bintang: $("#gameBintang"), selesai: tampilSelesai };
  const mulai = () => { $("#gameSelesai").hidden = true; $("#mainLagi").textContent = "Main lagi"; jalankan(id, $("#gamePapan"), opsi); };
  $("#mainLagi").addEventListener("click", mulai);
  if (id === "puncak") {
    /* hasil membaca dari detail.html?lomba=SOLO disimpan sementara di sessionStorage */
    let skor = 0; try { skor = +sessionStorage.getItem("rubaki:puncak-solo") || 0; } catch { /* kosong */ }
    $("#mainLagi").hidden = true;
    Object.assign(K, { ucap: $("#gameUcap"), ruba: $("#gameRuba") });
    ruba.baju({ outfit: "pesta-peluncuran" });
    if (skor) { try { sessionStorage.removeItem("rubaki:puncak-solo"); } catch { /* kosong */ } ruba.ucap("Kamu sampai di puncak!", "senang"); tampilSelesai({ judul: "Sampai di puncak!", teks: `Skormu ${skor} poin.`, skor }); }
    else { ruba.ucap("Baca satu buku sampai tamat dulu, nanti skormu masuk ke sini."); $("#gameSelesai").hidden = false; $("#selesaiJudul").textContent = "Papan Puncak Petualangan"; $("#selesaiTeks").textContent = ""; if (window.PapanSkor) PapanSkor.tampil($("#gamePapanSkor"), "puncak", 0); }
    return;
  }
  if (new URLSearchParams(location.search).get("papan") === "1") {
    /* dibuka dari tombol Papan peringkat di Arena: tampilkan papannya dulu, main kalau mau */
    Object.assign(K, { ucap: $("#gameUcap"), ruba: $("#gameRuba") });
    if (g.baju) ruba.baju(g.baju);
    ruba.ucap("Ini papan peringkatnya. Siap mengejar puncak?");
    $("#gameSelesai").hidden = false; $("#selesaiJudul").textContent = "Papan peringkat " + g.judul; $("#selesaiTeks").textContent = "";
    $("#mainLagi").textContent = "Main sekarang";
    if (window.PapanSkor) PapanSkor.tampil($("#gamePapanSkor"), id, 0);
    return;
  }
  mulai();
})();
