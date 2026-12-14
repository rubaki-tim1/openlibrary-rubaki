/* =========================================================
   RUBAKI · js/kuis.js
   Lomba kuis live: satu mesin untuk banyak lomba (isi soal di data/lomba-kuis.js).
   - kuis.html?layar=KODE&paket=ID   layar depan (proyektor): lobi, soal, hasil per soal, juara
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

  const kodeLayar = (q.get("layar") || "").toUpperCase();
  const kodePemain = (q.get("kode") || "").toUpperCase();
  if (kodeLayar) layarDepan(kodeLayar, q.get("paket") || "kuis-kilat");
  else if (KODE_OK.test(kodePemain)) pemain(kodePemain);
  else pesan("Kode lomba tidak ada", "Buka lomba dari halaman Arena atau Event, ya.");

  /* =================== PEMAIN =================== */
  async function pemain(kode) {
    tampil("pMain"); $("#pTunggu").hidden = false; $("#pTungguJudul").textContent = "Menyambung…"; $("#pTungguTeks").textContent = "";
    try { await S.siap(); } catch { return pesan("Belum tersambung", "Cek internet HP-mu, lalu muat ulang halaman."); }
    const sesi = await S.ambil(kode).catch(() => null);
    if (!sesi) return pesan("Lomba belum dibuka", "Tunggu kakak panitia membuka lombanya, lalu coba lagi.");
    const paket = PAKET_KUIS[sesi.paket];
    if (!paket) return pesan("Lomba tidak dikenal", "");
    if (sesi.status === "selesai") return pesan("Lomba sudah selesai", "Terima kasih sudah mampir!");
    const aku = await S.aku(kode).catch(() => null);
    if (aku) return main(kode, paket, aku);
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
    tunggu("Kamu sudah masuk!", "Lihat layar depan. Soal muncul begitu kakak panitia memulai.");

    S.pantau(kode, (s) => {
      statusKini = s.status;
      if (s.status === "lobi") return tunggu("Kamu sudah masuk!", "Lihat layar depan. Soal muncul begitu kakak panitia memulai.");
      if (s.status === "selesai") return tunggu("Lomba selesai!", `Poinmu ${saya.skor}. Lihat layar depan untuk juaranya.`);
      const soal = paket.soal[s.nomor];
      if (!soal) return;
      if (s.status === "hasil") {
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

    function tampilSoal(soal, nomor) {
      $("#pTunggu").hidden = true; $("#pSoal").hidden = false;
      $("#pNomor").textContent = `Soal ${nomor + 1} dari ${paket.soal.length}`;
      $("#pTanya").textContent = soal.tanya;
      const wadah = $("#pPilihan"); wadah.innerHTML = ""; wadah.className = "kp__pilihan";
      $("#pKirimUrut").hidden = true;
      const kirim = async (jawab) => {
        if (statusKini !== "soal") return;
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
  async function layarDepan(kode, idPaket) {
    tampil("dLayar");
    const paket = PAKET_KUIS[idPaket];
    if (!KODE_OK.test(kode) || !paket) { $("#dPesan").textContent = "Kode atau jenis lomba tidak dikenal."; return; }
    $("#dJudul").textContent = paket.judul;
    $("#dKode").textContent = "Kode " + kode;
    try { await S.siap(); } catch { $("#dPesan").textContent = "Belum tersambung ke server. Cek internet laptop, lalu muat ulang."; return; }
    let sesi = await S.ambil(kode).catch(() => null);
    if (!sesi) { await S.buka(kode, idPaket); sesi = await S.ambil(kode); }
    if (sesi.host !== S.uid) { $("#dPesan").textContent = `Kode ${kode} sudah dibuka dari perangkat lain. Pakai kode lain.`; $("#dMulai").hidden = true; return; }

    const alamat = new URL("kuis.html?kode=" + kode, location.href).toString();
    $("#dAlamat").textContent = alamat.replace(/^https?:\/\//, "");
    try { const qr = qrcode(0, "M"); qr.addData(alamat); qr.make(); $("#dQr").innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch { /* tanpa QR */ }

    let pemainKini = [], status = sesi.status, nomor = sesi.nomor, jam = 0, tutupOtomatis = 0;
    S.pantauPemain(kode, (daftar) => {
      pemainKini = daftar;
      $("#dJumlah").textContent = daftar.length + " pemain";
      const ul = $("#dNama"); ul.innerHTML = "";
      daftar.slice().sort((a, b) => (a.nama > b.nama ? 1 : -1)).forEach((p) => { const li = el("li"); li.append(rubah(p.warna, "kd__mini"), el("span", "", p.nama)); ul.append(li); });
      $("#dMulai").disabled = daftar.length === 0;
      if (status === "soal") {
        const sudah = daftar.filter((p) => p.nomor >= nomor).length;
        $("#dSudah").textContent = `${sudah} dari ${daftar.length} sudah menjawab`;
        if (daftar.length && sudah === daftar.length) { clearTimeout(tutupOtomatis); tutupOtomatis = setTimeout(tutupSoal, 900); }
      }
    });

    const bagian = (id) => ["dLobi", "dSoal", "dJuara"].forEach((x) => { $("#" + x).hidden = x !== id; });
    if (status === "selesai") return juara();
    if (status === "soal" || status === "hasil") { bagian("dSoal"); tampilSoal(nomor, status === "hasil"); } else bagian("dLobi");

    $("#dMulai").onclick = () => keSoal(0);
    $("#dLanjut").onclick = () => (nomor + 1 < paket.soal.length ? keSoal(nomor + 1) : selesai());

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
      $("#dNomor").textContent = `Soal ${n + 1} dari ${paket.soal.length}`;
      $("#dBuku").textContent = soal.buku ? "Dari buku " + soal.buku : "";
      $("#dTanya").textContent = soal.tanya;
      const gw = $("#dGambarWadah"), img = $("#dGambar");
      gw.hidden = !soal.gambar;
      gw.classList.toggle("kabur", !!soal.kabur && !hasil);
      if (soal.gambar) { img.src = soal.gambar; gw.style.setProperty("--durasi", waktuSoal(soal) + "s"); }
      const wadah = $("#dPilihan"); wadah.innerHTML = ""; wadah.className = "kd__pilihan";
      const jawaban = pemainKini.filter((p) => p.nomor === n);
      if (soal.jenis === "urut") {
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
      $("#dLanjut").textContent = n + 1 < paket.soal.length ? "Soal berikutnya" : "Lihat juara";
      clearInterval(jam);
      if (hasil) { $("#dWaktu").textContent = ""; $("#dSudah").textContent = papanSkor(); return; }
      let sisa = waktuSoal(soal);
      const detak = () => { $("#dWaktu").textContent = sisa + " detik"; $("#dWaktu").classList.toggle("mepet", sisa <= 5); if (sisa-- <= 0) tutupSoal(); };
      detak(); jam = setInterval(detak, 1000);
      $("#dSudah").textContent = `0 dari ${pemainKini.length} sudah menjawab`;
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
