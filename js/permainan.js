/* =========================================================
   RUBAKI · js/permainan.js
   Enam permainan main sendiri di permainan.html?game=<id>
     eja      Eja Bareng Ruba         susun huruf jadi kata
     hari     Susun Hari Lucu         urutkan gambar cerita
     beda     Cari yang Beda          temukan Ruba yang berbeda
     labirin  Jalan Ruba ke Rak Buku  labirin acak, gerak dengan panah atau usap
     pasang   Pasangkan Sampul        kartu memori sampul buku
     dandan   Dandani Ruba            pilih baju, bulu, aksesori, lalu simpan gambar
   ========================================================= */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };
  const acak = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const pilihSatu = (a) => a[Math.floor(Math.random() * a.length)];
  const papan = $("#gamePapan");
  const R = window.RubahLomba;
  const tunda = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const gerakPelan = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Ruba di atas papan: gambar dan ucapannya ---------- */
  const ruba = {
    ucap(teks, rasa) {
      $("#gameUcap").textContent = teks;
      const img = $("#gameRuba");
      img.classList.remove("senang", "sedih"); void img.offsetWidth;
      if (rasa) img.classList.add(rasa);
    },
    baju(opsi) { R.gambar({ outfit: "polos", warna: "oranye", tampak: "depan", ...opsi }).then((s) => { $("#gameRuba").src = s; }).catch(() => {}); }
  };
  const PUJI = ["Hebat!", "Pintar!", "Keren sekali!", "Tepat!", "Wah, kamu jago!"];
  const SEMANGAT = ["Hampir! Coba lagi, ya.", "Eits, belum tepat.", "Ayo, kamu pasti bisa!"];

  function bintang(sudah, total) {
    $("#gameBintang").textContent = total ? `${"★".repeat(sudah)}${"☆".repeat(total - sudah)}` : "";
    $("#gameBintang").setAttribute("aria-label", total ? `${sudah} dari ${total} bintang` : "");
  }
  function selesai(judul, teks) {
    $("#gameSelesai").hidden = false;
    $("#selesaiJudul").textContent = judul;
    $("#selesaiTeks").textContent = teks;
    ruba.ucap(judul, "senang");
    $("#mainLagi").focus();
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
          } else { goyang(b); ruba.ucap(`Bukan ${h}. Huruf berikutnya apa, ya?`, "sedih"); }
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
          } else { goyang(b); ruba.ucap(pilihSatu(SEMANGAT), "sedih"); }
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
          else { goyang(t); ruba.ucap(pilihSatu(SEMANGAT), "sedih"); }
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
            ruba.ucap("Belum kembar. Ingat-ingat letaknya, ya!", "sedih");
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
    $(".game__ruba").hidden = true;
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

  /* =================== pemilih permainan =================== */
  const GAME = {
    eja: { judul: "Eja Bareng Ruba", jalan: eja, baju: { outfit: "anak-sekolah" } },
    hari: { judul: "Susun Hari Lucu", jalan: hari, baju: { outfit: "santai" } },
    beda: { judul: "Cari yang Beda", jalan: beda, baju: { outfit: "petualang", aksesori: ["kacamata"] } },
    labirin: { judul: "Jalan Ruba ke Rak Buku", jalan: labirin, baju: { outfit: "pustakawan" } },
    pasang: { judul: "Pasangkan Sampul", jalan: pasang, baju: { outfit: "pendongeng" } },
    dandan: { judul: "Dandani Ruba", jalan: dandan }
  };
  const id = new URLSearchParams(location.search).get("game");
  const g = GAME[id];
  if (!g) { location.replace("arena.html"); return; }
  document.title = `${g.judul} · RUBAKI`;
  $("#game-judul").textContent = g.judul;
  if (g.baju) ruba.baju(g.baju);
  const mulai = () => { $("#gameSelesai").hidden = true; g.jalan(); };
  $("#mainLagi").addEventListener("click", mulai);
  if (gerakPelan) document.documentElement.classList.add("gerak-pelan");
  mulai();
})();
