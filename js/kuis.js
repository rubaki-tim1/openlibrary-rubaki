/* =========================================================
   RUBAKI · js/kuis.js
   Lomba kuis live: satu mesin untuk banyak lomba (isi soal di data/lomba-kuis.js).
   - kuis.html?layar=KODE&paket=ID   layar depan (proyektor): lobi, soal, hasil per soal, juara
     paket boleh berisi beberapa id dipisah koma (rangkaian Main Bareng di event), misalnya
     paket=kuis-kilat,eja,labirin,dandan. Id kuis memakai soal di data/lomba-kuis.js, id permainan
     (eja, hari, beda, labirin, pasang, dandan) dimainkan di HP lewat window.RubaMain dari js/permainan.js.
   - kuis.html?kode=KODE             pemain (HP): isi nama, jawab soal
   Poin: jawaban benar 500, ditambah bonus kecepatan sampai 500. Soal urut dinilai per posisi yang tepat.
   ========================================================= */
(function () {
  const S = window.KuisServer;
  const q = new URLSearchParams(location.search);
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };
  const KODE_OK = /^[A-Z0-9]{4,12}$/;
  const NAMA_OK = /^[\p{L}\p{N} ]{2,16}$/u;
  const HURUF = ["A", "B", "C", "D"];
  const simpan = {
    ambil(k, d) { try { const v = localStorage.getItem("rubaki:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    taruh(k, v) { try { localStorage.setItem("rubaki:" + k, JSON.stringify(v)); } catch { /* mode privat */ } }
  };
  const tampil = (id) => ["pDaftar", "pMain", "dLayar", "pesan"].forEach((x) => { $("#" + x).hidden = x !== id; });
  const pesan = (judul, teks) => { $("#pesanJudul").textContent = judul; $("#pesanTeks").textContent = teks || ""; tampil("pesan"); };
  const waktuSoal = (s) => s.waktu || (s.jenis === "urut" ? 35 : 20);
  const acak = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const rubah = (warna, kelas) => { const i = el("img", kelas); i.alt = ""; i.src = "img/ruba/badan/polos-depan.png";
    if (window.RubahLomba) RubahLomba.gambar({ outfit: "polos", warna: warna || "oranye", tampak: "depan" }).then((s) => { i.src = s; }).catch(() => {}); return i; };

  /* isi satu pilihan: gambar, warna bulu Ruba, atau teks */
  function isiPilihan(wadah, p) {
    if (p.warna) wadah.append(rubah(p.warna, "k-pil__rubah"));
    else if (p.gambar) { const i = el("img", "k-pil__gambar"); i.src = p.gambar; i.alt = p.teks ? "" : "Gambar pilihan"; wadah.append(i); }
    if (p.teks) wadah.append(el("span", "k-pil__teks", p.teks));
  }

  /* Puncak Petualangan sebagai satu ronde: buku flip dibuka di dalam HP pemain (iframe detail.html?lomba=RANGKAI),
     progres batu dikirim lewat postMessage lalu disimpan di field langkah pemain supaya tampil di layar depan. */
  const PUNCAK = { judul: "Puncak Petualangan", buku: "aku-sayang-ibu", judulBuku: "Aku Sayang Ibu", waktu: 480, batu: 11 };

  /* Rangkaian: gabungan soal dari beberapa kuis dan permainan. Satu permainan = satu "soal" berjenis game. */
  /* Pengaturan host (dari Arena, disimpan di sesi supaya HP pemain menyusun soal yang sama persis):
       n jumlah soal per kuis (0 = semua), w detik menjawab (0 = bawaan), g detik ronde permainan (0 = bawaan),
       a acak urutan soal, j acak urutan jawaban, b benih acak */
  const bacaAtur = (t) => {
    const a = {};
    String(t || "").split(".").forEach((x) => { const m = /^([nwgajb])(\d+)$/.exec(x); if (m) a[m[1]] = +m[2]; });
    return a;
  };
  const acakBenih = (benih) => { let s = (benih || 1) % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const kocok = (a, r) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  function rangkai(idStr, aturTeks) {
    const ids = String(idStr || "").split(",").filter((id) => id === "puncak" || PAKET_KUIS[id] || (window.RubaMain && RubaMain.GAME[id]));
    if (!ids.length) return null;
    const atur = bacaAtur(aturTeks), r = acakBenih(atur.b || 7);
    const soal = [];
    ids.forEach((id) => {
      if (id === "puncak") soal.push({ jenis: "game", game: "puncak", bagian: PUNCAK.judul, tanya: `Baca ${PUNCAK.judulBuku} sampai tamat, lalu jawab kuisnya. Ruba-mu naik batu demi batu!`, waktu: PUNCAK.waktu });
      else if (PAKET_KUIS[id]) {
        let daftar = PAKET_KUIS[id].soal.map((x) => ({ ...x, bagian: PAKET_KUIS[id].judul }));
        if (atur.a) daftar = kocok(daftar, r);
        if (atur.n) daftar = daftar.slice(0, atur.n);
        daftar.forEach((x) => {
          if (atur.w) x.waktu = x.jenis === "urut" ? Math.max(atur.w, 20) : atur.w;
          /* acak urutan jawaban: kunci jawaban ikut dipindah ke posisi barunya */
          if (atur.j && x.pilihan && x.pilihan.length > 2) {
            const urut = kocok(x.pilihan.map((_, i) => i), r);
            x.pilihan = urut.map((i) => x.pilihan[i]);
            x.benar = urut.indexOf(x.benar);
          }
          soal.push(x);
        });
      }
      else { const g = RubaMain.GAME[id]; soal.push({ jenis: "game", game: id, bagian: g.judul, tanya: id === "dandan" ? "Dandani Ruba-mu, lalu kirim ke layar depan untuk parade!" : `Main ${g.judul} di HP-mu! Makin cepat dan sedikit salah, makin besar poinnya.`, waktu: atur.g || g.waktu || 120 }); }
    });
    const tunggal = ids.length === 1;
    const pertama = ids[0] === "puncak" ? PUNCAK : PAKET_KUIS[ids[0]] || RubaMain.GAME[ids[0]];
    return { judul: tunggal ? pertama.judul : "Main Bareng RUBAKI", soal, ids };
  }

  const kodeLayar = (q.get("layar") || "").toUpperCase();
  const kodePemain = (q.get("kode") || "").toUpperCase();
  /* layar depan hanya untuk host yang masuk dengan Google (js/akun.js); mode uji lokal tidak memakai server */
  if (kodeLayar) (q.get("server") === "lokal" || !window.RubakiAkun ? Promise.resolve(true) : RubakiAkun.gerbang()).then(() => layarDepan(kodeLayar, q.get("paket") || "kuis-kilat", q.get("atur") || ""));
  else if (KODE_OK.test(kodePemain)) pemain(kodePemain);
  else pesan("Kode lomba tidak ada", "Buka lomba dari halaman Arena atau Event, ya.");

  /* =================== PEMAIN =================== */
  async function pemain(kode) {
    tampil("pMain"); $("#pTunggu").hidden = false; $("#pTungguJudul").textContent = "Menyambung…"; $("#pTungguTeks").textContent = "";
    try { await S.siap(); } catch (e) {
      /* Firebase hanya menerima 100 pemain baru per jam dari satu alamat internet (misalnya satu Wi-Fi) */
      if (String(e && (e.code || e.message)).includes("too-many-requests")) return pesan("Wi-Fi ini sedang penuh", "Terlalu banyak pemain baru dari jaringan yang sama. Matikan Wi-Fi dan pakai data seluler, lalu muat ulang halaman ini.");
      return pesan("Belum tersambung", "Cek internet HP-mu, lalu muat ulang halaman ini.");
    }
    const sesi = await S.ambil(kode).catch(() => null);
    if (!sesi) return pesan("Lomba belum dibuka", "Tunggu kakak pemandu membuka lombanya, lalu coba lagi.");
    const paket = rangkai(sesi.paket, sesi.atur);
    if (!paket) return pesan("Lomba tidak dikenal", "");
    if (sesi.status === "selesai") return pesan("Lomba sudah selesai", "Terima kasih sudah mampir!");
    if ((sesi.diusir || []).includes(S.uid)) return pesan("Kamu dikeluarkan", "Kakak pemandu mengeluarkanmu dari lomba ini.");
    const aku = await S.aku(kode).catch(() => null);
    if (aku) return main(kode, paket, aku);
    if (sesi.terkunci) return pesan("Lomba sudah dikunci", "Kakak pemandu sudah menutup pendaftaran. Ikut lomba berikutnya, ya!");
    daftar(kode, paket);
  }

  function daftar(kode, paket) {
    tampil("pDaftar");
    $("#pChip").textContent = "Arena Ruba";
    $("#pJudul").textContent = paket.judul;
    let warna = simpan.ambil("kuis-warna", "oranye");
    const segar = () => {
      [...$("#pWarna").children].forEach((b) => b.setAttribute("aria-checked", String(b.dataset.v === warna)));
      RubahLomba.gambar({ outfit: "polos", warna, tampak: "depan" }).then((s) => { $("#pPratinjau").src = s; }).catch(() => {});
    };
    $("#pWarna").innerHTML = "";
    Object.keys(RubahLomba.WARNA).forEach((w) => {
      const b = el("button", "lp__opsi lp__opsi--warna"); b.type = "button"; b.dataset.v = w;
      b.setAttribute("role", "radio"); b.setAttribute("aria-label", "Bulu " + RubahLomba.WARNA[w].nama);
      b.style.background = RubahLomba.WARNA[w].contoh;
      b.addEventListener("click", () => { warna = w; segar(); });
      $("#pWarna").append(b);
    });
    $("#pNama").value = simpan.ambil("lomba-nama", "");
    segar();
    $("#pGabung").onclick = async () => {
      const nama = $("#pNama").value.trim().replace(/\s+/g, " ");
      if (!NAMA_OK.test(nama)) { $("#pErr").textContent = "Nama 2 sampai 16 huruf atau angka, ya."; return; }
      $("#pGabung").disabled = true; $("#pErr").textContent = "";
      try {
        const data = await S.gabung(kode, nama, warna);
        simpan.taruh("lomba-nama", nama); simpan.taruh("kuis-warna", warna);
        main(kode, paket, data);
      } catch { $("#pErr").textContent = "Belum bisa masuk. Coba lagi sebentar lagi."; $("#pGabung").disabled = false; }
    };
  }

  function main(kode, paket, aku) {
    tampil("pMain");
    $("#pNamaku").textContent = aku.nama;
    $("#pRubahku").replaceWith(Object.assign(rubah(aku.warna, "lp__rubah lp__rubah--lompat"), { id: "pRubahku" }));
    let saya = aku, nomorKini = -2, mulaiLihat = 0, statusKini = "";
    S.pantauAku(kode, (d) => { saya = d; $("#pSkor").textContent = d.skor + " poin"; });
    const tunggu = (judul, teks) => { $("#pSoal").hidden = true; $("#pTunggu").hidden = false; $("#pTungguJudul").textContent = judul; $("#pTungguTeks").textContent = teks; };
    tunggu("Kamu sudah masuk!", "Lihat layar depan. Soal muncul begitu kakak pemandu memulai.");

    S.pantau(kode, (s) => {
      if ((s.diusir || []).includes(S.uid)) { statusKini = "keluar"; return pesan("Kamu dikeluarkan", "Kakak pemandu mengeluarkanmu dari lomba ini."); }
      statusKini = s.status;
      if (s.status === "lobi") return tunggu("Kamu sudah masuk!", "Lihat layar depan. Soal muncul begitu kakak pemandu memulai.");
      if (s.status === "selesai") return tunggu("Lomba selesai!", `Poinmu ${saya.skor}. Lihat layar depan untuk juaranya.`);
      const soal = paket.soal[s.nomor];
      if (!soal) return;
      if (s.status === "hasil") {
        if (soal.jenis === "game") return tunggu(saya.nomor === s.nomor ? "Ronde selesai!" : "Waktu habis", saya.nomor === s.nomor ? (soal.game === "dandan" ? "Lihat Ruba-mu di parade layar depan!" : `Skor ronde ini ${saya.jawab}. Lihat peringkat di layar depan.`) : "Ronde berikutnya sebentar lagi.");
        if (saya.nomor === s.nomor) {
          const benar = cekBenar(soal, saya.jawab);
          return tunggu(benar ? "Benar! 🎉" : "Belum tepat", benar ? "Hebat! Lihat poinmu di atas." : "Tidak apa-apa, soal berikutnya pasti bisa.");
        }
        return tunggu("Waktu habis", "Soal berikutnya sebentar lagi.");
      }
      if (s.status === "soal") {
        if (saya.nomor >= s.nomor) return tunggu("Jawaban terkirim!", "Tunggu teman-teman yang lain, ya.");
        if (nomorKini !== s.nomor) { nomorKini = s.nomor; mulaiLihat = Date.now(); tampilSoal(soal, s.nomor); }
      }
    });

    /* ronde Puncak di HP: buku flip di dalam bingkai, progres dan skor akhir datang lewat postMessage */
    function mainPuncak(wadah, nomor) {
      wadah.className = "kp__game kp__puncak";
      const info = el("p", "kp__ucap", "Batu 0 dari 11 · 0 poin"); info.setAttribute("aria-live", "polite");
      const bingkai = el("iframe", "kp__buku");
      bingkai.title = "Buku " + PUNCAK.judulBuku;
      bingkai.src = `detail.html?id=${PUNCAK.buku}&lomba=RANGKAI`;
      wadah.append(info, bingkai);
      let terakhir = -1, terkirim = false;
      const dengar = async (e) => {
        if (e.origin !== location.origin || e.source !== bingkai.contentWindow) return;
        const d = e.data || {};
        if (d.rubaki !== "puncak" || statusKini !== "soal") return;
        const batu = Math.round((Math.min(d.langkah, d.total) / Math.max(1, d.total)) * PUNCAK.batu);
        info.textContent = d.selesai ? `Sampai di puncak! ${d.skor} poin` : `Batu ${batu} dari ${PUNCAK.batu} · ${d.skor} poin`;
        if (batu > terakhir) { terakhir = batu; S.progres(kode, batu, PUNCAK.batu).catch(() => {}); }
        if (d.selesai && !terkirim) {
          terkirim = true;
          try { await S.jawab(kode, nomor, String(d.skor), d.skor, true); removeEventListener("message", dengar); tunggu(`Sampai di puncak! ${d.skor} poin`, "Tunggu teman-teman yang lain, ya."); }
          catch { terkirim = false; info.textContent = "Belum terkirim. Periksa internetmu."; }
        }
      };
      addEventListener("message", dengar);
    }

    function tampilSoal(soal, nomor) {
      $("#pTunggu").hidden = true; $("#pSoal").hidden = false;
      $("#pNomor").textContent = (paket.ids.length > 1 ? soal.bagian + " · " : "") + `${nomor + 1} dari ${paket.soal.length}`;
      $("#pTanya").textContent = soal.tanya;
      const wadah = $("#pPilihan"); wadah.innerHTML = ""; wadah.className = "kp__pilihan";
      $("#pKirimUrut").hidden = true;
      if (soal.jenis === "game" && soal.game === "puncak") { mainPuncak(wadah, nomor); return; }
      if (soal.jenis === "game") {
        /* permainan mini dimainkan langsung di HP, hasilnya dikirim seperti jawaban */
        wadah.className = "kp__game game";
        const ucap = el("p", "kp__ucap"); ucap.setAttribute("aria-live", "polite");
        const papanGame = el("div", "kp__papan");
        wadah.append(ucap, papanGame);
        RubaMain.jalankan(soal.game, papanGame, { tertanam: true, ucap, selesai: async (h) => {
          if (statusKini !== "soal") return;
          const jawab = soal.game === "dandan" ? h.data : String(h.skor);
          try { await S.jawab(kode, nomor, jawab, h.skor, true); tunggu(soal.game === "dandan" ? "Dandananmu terkirim!" : `Skormu ${h.skor}!`, "Tunggu teman-teman yang lain, ya."); }
          catch { ucap.textContent = "Belum terkirim. Periksa internetmu."; }
        } });
        return;
      }
      const kirim = async (jawab) => {
        if (statusKini !== "soal") return;
        if (window.RubaMain && RubaMain.sfx) RubaMain.sfx.klik();
        [...wadah.querySelectorAll("button")].forEach((b) => { b.disabled = true; });
        const lama = (Date.now() - mulaiLihat) / 1000, batas = waktuSoal(soal);
        const nilai = hitung(soal, jawab, lama, batas);
        try { await S.jawab(kode, nomor, jawab, nilai.poin, nilai.benar); }
        catch { [...wadah.querySelectorAll("button")].forEach((b) => { b.disabled = false; }); }
      };
      if (soal.jenis === "urut") {
        wadah.classList.add("kp__pilihan--urut");
        const urutan = [];
        acak(soal.item.map((it, i) => ({ ...it, i }))).forEach((it) => {
          const b = el("button", "k-pil k-pil--urut"); b.type = "button";
          isiPilihan(b, it);
          const lencana = el("span", "k-pil__no"); b.append(lencana);
          b.addEventListener("click", () => {
            const ada = urutan.indexOf(it.i);
            if (ada >= 0) urutan.splice(ada, 1); else urutan.push(it.i);
            [...wadah.children].forEach((x) => { const k = urutan.indexOf(+x.dataset.i); x.querySelector(".k-pil__no").textContent = k >= 0 ? k + 1 : ""; x.classList.toggle("dipilih", k >= 0); });
            $("#pKirimUrut").hidden = urutan.length !== soal.item.length;
          });
          b.dataset.i = it.i; wadah.append(b);
        });
        $("#pKirimUrut").onclick = () => { $("#pKirimUrut").hidden = true; kirim(urutan.join(",")); };
      } else {
        if (soal.pilihan.length === 2) wadah.classList.add("kp__pilihan--dua");
        soal.pilihan.forEach((p, i) => {
          const b = el("button", "k-pil k-pil--" + i); b.type = "button";
          b.append(el("span", "k-pil__huruf", HURUF[i]));
          isiPilihan(b, p);
          b.addEventListener("click", () => kirim(i));
          wadah.append(b);
        });
      }
    }
  }

  function cekBenar(soal, jawab) {
    if (soal.jenis === "game") return jawab != null && jawab !== "";
    if (soal.jenis === "urut") return String(jawab) === soal.item.map((_, i) => i).join(",");
    return String(jawab) === String(soal.benar);
  }
  function hitung(soal, jawab, lama, batas) {
    const bonus = Math.max(0, Math.round(500 * (1 - lama / batas)));
    if (soal.jenis === "urut") {
      const a = String(jawab).split(",").map(Number);
      const tepat = a.filter((v, i) => v === i).length;
      const benar = tepat === soal.item.length;
      return { benar, poin: Math.round((tepat / soal.item.length) * (500 + (benar ? bonus : 0))) };
    }
    const benar = String(jawab) === String(soal.benar);
    return { benar, poin: benar ? 500 + bonus : 0 };
  }

  /* =================== LAYAR DEPAN =================== */
  async function layarDepan(kode, idPaket, aturTeks) {
    tampil("dLayar");
    let paket = rangkai(idPaket, aturTeks);
    if (!KODE_OK.test(kode) || !paket) { $("#dPesan").textContent = "Kode atau jenis lomba tidak dikenal."; return; }
    $("#dJudul").textContent = paket.judul;
    $("#dKode").textContent = "Kode " + kode;
    try { await S.siap(); } catch { $("#dPesan").textContent = "Belum tersambung ke server. Cek internet laptop, lalu muat ulang."; return; }
    let sesi = await S.ambil(kode).catch(() => null);
    if (!sesi) { await S.buka(kode, idPaket, aturTeks); sesi = await S.ambil(kode); }
    paket = rangkai(sesi.paket, sesi.atur) || paket; /* sesi lama dibuka ulang: pakai pengaturan yang tersimpan */
    if (sesi.host !== S.uid) { $("#dPesan").textContent = `Kode ${kode} sudah dipakai host lain. Buka lagi dari Arena supaya dapat kode baru.`; $("#dMulai").hidden = true; return; }

    const alamat = new URL("kuis.html?kode=" + kode, location.href).toString();
    $("#dAlamat").textContent = alamat.replace(/^https?:\/\//, "");
    try { const qr = qrcode(0, "M"); qr.addData(alamat); qr.make(); $("#dQr").innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch { /* tanpa QR */ }

    let pemainKini = [], status = sesi.status, nomor = sesi.nomor, jam = 0, tutupOtomatis = 0;
    S.pantauPemain(kode, (daftar) => {
      pemainKini = daftar;
      $("#dJumlah").textContent = daftar.length + " pemain";
      const ul = $("#dNama"); ul.innerHTML = "";
      daftar.slice().sort((a, b) => (a.nama > b.nama ? 1 : -1)).forEach((p) => { const li = el("li"); li.append(rubah(p.warna, "kd__mini"), el("span", "", p.nama), tombolKeluar(p)); ul.append(li); });
      isiAtur();
      $("#dMulai").disabled = daftar.length === 0;
      if ((status === "soal" || status === "hasil") && paket.soal[nomor] && paket.soal[nomor].jenis === "game") gameHost(paket.soal[nomor], nomor, status === "hasil", $("#dPilihan"));
      if (status === "soal") {
        const sudah = daftar.filter((p) => p.nomor >= nomor).length;
        $("#dSudah").textContent = `${sudah} dari ${daftar.length} sudah ${paket.soal[nomor] && paket.soal[nomor].jenis === "game" ? "selesai" : "menjawab"}`;
        if (daftar.length && sudah === daftar.length) { clearTimeout(tutupOtomatis); tutupOtomatis = setTimeout(tutupSoal, 900); }
      }
    });

    /* tombol keluarkan pemain (seperti Kahoot/Quizizz), dipakai di lobi dan di panel Atur pemain */
    function tombolKeluar(p) {
      const b = el("button", "kd__usir", "×"); b.type = "button";
      b.title = "Keluarkan " + p.nama; b.setAttribute("aria-label", "Keluarkan " + p.nama);
      b.onclick = async () => {
        if (!confirm(`Keluarkan ${p.nama} dari lomba? Dia tidak bisa masuk lagi dengan HP yang sama.`)) return;
        b.disabled = true;
        try { await S.keluarkan(kode, p.uid); } catch { b.disabled = false; $("#dPesan").textContent = "Belum bisa mengeluarkan pemain. Coba lagi."; }
      };
      return b;
    }
    function isiAtur() {
      const ul = $("#dAturDaftar"); if (!ul) return;
      ul.innerHTML = "";
      if (!pemainKini.length) { ul.append(el("li", "kd__atur-kosong", "Belum ada pemain.")); return; }
      pemainKini.slice().sort((a, b) => b.skor - a.skor).forEach((p) => { const li = el("li"); li.append(rubah(p.warna, "kd__mini"), el("span", "", p.nama), el("b", "", p.skor + " poin"), tombolKeluar(p)); ul.append(li); });
    }
    /* kunci lomba: pemain baru tidak bisa masuk, pemain lama tetap bisa lanjut */
    let terkunci = !!sesi.terkunci;
    const segarKunci = () => { $("#dKunci").textContent = terkunci ? "Buka pendaftaran" : "Kunci pendaftaran"; $("#dKunci").setAttribute("aria-pressed", String(terkunci)); $("#dKodeGabung").hidden = terkunci; };
    $("#dKunci").onclick = async () => { terkunci = !terkunci; segarKunci(); try { await S.ubah(kode, { terkunci }); } catch { terkunci = !terkunci; segarKunci(); } };
    segarKunci();
    $("#dKodeGabung").textContent = "Gabung kapan saja: kode " + kode;

    const bagian = (id) => ["dLobi", "dSoal", "dJuara"].forEach((x) => { $("#" + x).hidden = x !== id; });
    if (status === "selesai") return juara();
    if (status === "soal" || status === "hasil") { bagian("dSoal"); tampilSoal(nomor, status === "hasil"); } else bagian("dLobi");

    $("#dMulai").onclick = () => keSoal(0);
    $("#dLanjut").onclick = () => (nomor + 1 < paket.soal.length ? keSoal(nomor + 1) : selesai());
    /* lewati: soal ini ditutup tanpa poin dan langsung pindah ke soal berikutnya */
    $("#dLewati").onclick = () => {
      if (status !== "soal") return;
      clearInterval(jam); clearTimeout(tutupOtomatis);
      nomor + 1 < paket.soal.length ? keSoal(nomor + 1) : selesai();
    };

    async function keSoal(n) {
      nomor = n; status = "soal";
      await S.ubah(kode, { status: "soal", nomor: n, mulai: Date.now() });
      bagian("dSoal"); tampilSoal(n, false);
    }
    async function tutupSoal() {
      if (status !== "soal") return;
      status = "hasil"; clearInterval(jam);
      await S.ubah(kode, { status: "hasil" });
      tampilSoal(nomor, true);
    }
    async function selesai() {
      status = "selesai";
      await S.ubah(kode, { status: "selesai" });
      juara();
    }

    function tampilSoal(n, hasil) {
      const soal = paket.soal[n];
      $("#dNomor").textContent = (paket.ids.length > 1 ? soal.bagian + " · " : "") + `${n + 1} dari ${paket.soal.length}`;
      $("#dBuku").textContent = soal.buku ? "Dari buku " + soal.buku : "";
      $("#dTanya").textContent = soal.tanya;
      const gw = $("#dGambarWadah"), img = $("#dGambar");
      gw.hidden = !soal.gambar;
      gw.classList.toggle("kabur", !!soal.kabur && !hasil);
      if (soal.gambar) { img.src = soal.gambar; gw.style.setProperty("--durasi", waktuSoal(soal) + "s"); }
      const wadah = $("#dPilihan"); wadah.innerHTML = ""; wadah.className = "kd__pilihan";
      const jawaban = pemainKini.filter((p) => p.nomor === n);
      if (soal.jenis === "game") {
        wadah.className = "kd__game";
        gameHost(soal, n, hasil, wadah);
      } else if (soal.jenis === "urut") {
        wadah.classList.add("kd__pilihan--urut");
        const tampilkan = hasil ? soal.item.map((it, i) => ({ ...it, i })) : acak(soal.item.map((it, i) => ({ ...it, i })));
        tampilkan.forEach((it, k) => {
          const d = el("div", "k-pil k-pil--urut"); isiPilihan(d, it);
          if (hasil) d.append(el("span", "k-pil__no", String(k + 1)));
          wadah.append(d);
        });
        if (hasil) {
          const pas = jawaban.filter((p) => cekBenar(soal, p.jawab)).length;
          wadah.append(el("p", "kd__ringkas", `${pas} pemain menyusun dengan tepat`));
        }
      } else {
        if (soal.pilihan.length === 2) wadah.classList.add("kd__pilihan--dua");
        soal.pilihan.forEach((p, i) => {
          const d = el("div", "k-pil k-pil--" + i);
          d.append(el("span", "k-pil__huruf", HURUF[i])); isiPilihan(d, p);
          if (hasil) {
            const jml = jawaban.filter((x) => String(x.jawab) === String(i)).length;
            d.classList.add(i === soal.benar ? "k-pil--benar" : "k-pil--redup");
            const bar = el("span", "k-pil__jumlah", String(jml)); d.append(bar);
          }
          wadah.append(d);
        });
      }
      $("#dLanjut").hidden = !hasil;
      $("#dLewati").hidden = hasil;
      $("#dLanjut").textContent = n + 1 < paket.soal.length ? (paket.soal[n + 1].jenis === "game" ? "Ronde berikutnya" : "Soal berikutnya") : "Lihat juara";
      clearInterval(jam);
      if (hasil) { $("#dWaktu").textContent = ""; $("#dSudah").textContent = papanSkor(); return; }
      let sisa = waktuSoal(soal);
      const detak = () => { $("#dWaktu").textContent = sisa + " detik"; $("#dWaktu").classList.toggle("mepet", sisa <= 5); if (sisa-- <= 0) tutupSoal(); };
      detak(); jam = setInterval(detak, 1000);
      $("#dSudah").textContent = `0 dari ${pemainKini.length} sudah ${soal.jenis === "game" ? "selesai" : "menjawab"}`;
    }
    /* Ronde permainan di layar depan: saat main tampil daftar yang sudah selesai, saat hasil tampil
       peringkat ronde (skor ronde ada di jawab). Dandani Ruba berubah jadi parade semua Ruba pemain. */
    function gameHost(soal, n, hasil, wadah) {
      wadah.innerHTML = "";
      const sudah = pemainKini.filter((p) => p.nomor === n && p.jawab !== "");
      if (soal.game === "puncak" && !hasil) {
        /* saat ronde Puncak berjalan: satu baris per pemain, batu ke berapa */
        if (!pemainKini.length) { wadah.append(el("p", "kd__ringkas", "Belum ada pemain.")); return; }
        const ol = el("ol", "kd__ronde kd__puncak");
        pemainKini.slice().sort((a, b) => (b.nomor === n) - (a.nomor === n) || (b.langkah || 0) - (a.langkah || 0)).slice(0, 12).forEach((p) => {
          const tiba = p.nomor === n, batu = tiba ? PUNCAK.batu : Math.min(PUNCAK.batu, p.langkah || 0);
          const li = el("li"), bar = el("span", "kd__batu"), isi = el("i");
          isi.style.width = (batu / PUNCAK.batu) * 100 + "%"; bar.append(isi);
          li.append(rubah(p.warna, "kd__mini"), el("span", "", p.nama), bar, el("b", "", tiba ? "Puncak" : `Batu ${batu}`));
          ol.append(li);
        });
        wadah.append(el("p", "kd__ringkas", `${sudah.length} dari ${pemainKini.length} sudah di puncak`), ol);
        return;
      }
      if (soal.game === "dandan") {
        wadah.classList.add("kd__parade");
        if (!sudah.length) { wadah.append(el("p", "kd__ringkas", hasil ? "Belum ada Ruba yang ikut parade." : "Menunggu Ruba pertama ikut parade…")); return; }
        sudah.forEach((p, i) => {
          const fig = el("figure", "kd__ruba-parade"); fig.style.setProperty("--tunda", (i % 12) * 0.12 + "s");
          const img = el("img"); img.alt = ""; RubahLomba.gambar(RubaMain.bacaDandan(p.jawab)).then((x) => { img.src = x; }).catch(() => {});
          fig.append(img, el("figcaption", "", p.nama)); wadah.append(fig);
        });
        return;
      }
      const urut = sudah.slice().sort((a, b) => Number(b.jawab) - Number(a.jawab));
      if (!urut.length) { wadah.append(el("p", "kd__ringkas", hasil ? "Belum ada yang menyelesaikan ronde ini." : "Pemain sedang bermain di HP masing-masing…")); return; }
      const ol = el("ol", "kd__ronde");
      (hasil ? urut.slice(0, 8) : sudah.slice(-8).reverse()).forEach((p, i) => {
        const li = el("li"); li.append(rubah(p.warna, "kd__mini"), el("span", "", (hasil ? i + 1 + ". " : "") + p.nama), el("b", "", p.jawab + " poin"));
        ol.append(li);
      });
      wadah.append(el("p", "kd__ringkas", hasil ? "Peringkat ronde ini" : "Baru saja selesai"), ol);
    }
    function papanSkor() {
      const top = pemainKini.slice().sort((a, b) => b.skor - a.skor).slice(0, 3);
      return top.length ? "Teratas " + top.map((p, i) => `${i + 1}. ${p.nama} (${p.skor})`).join("   ") : "";
    }
    function juara() {
      bagian("dJuara");
      $("#dJuaraJudul").textContent = paket.judul;
      const urut = pemainKini.slice().sort((a, b) => b.skor - a.skor);
      const pod = $("#dPodium"); pod.innerHTML = "";
      [1, 0, 2].forEach((k) => {
        const p = urut[k]; if (!p) return;
        const kol = el("div", "kd__tiang kd__tiang--" + (k + 1));
        kol.append(rubah(p.warna, "kd__juara-rubah"), el("b", "", p.nama), el("span", "", p.skor + " poin"), el("div", "kd__blok", String(k + 1)));
        pod.append(kol);
      });
      const ol = $("#dPeringkat"); ol.innerHTML = "";
      urut.slice(3, 10).forEach((p, i) => { const li = el("li"); li.value = i + 4; li.textContent = `${p.nama} · ${p.skor} poin`; ol.append(li); });
    }
    /* papan juara ikut diperbarui kalau ada pemain yang baru masuk datanya */
    S.pantau(kode, (s) => { if (s.status === "selesai" && status === "selesai") juara(); });
  }
})();
