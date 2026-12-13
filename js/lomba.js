/* =========================================================
   RUBAKI · js/lomba.js
   Lomba naik bukit untuk event Hari Lahir RUBAKI.

   Dua tampilan dalam satu halaman:
   - lomba.html?kode=LAHIR26   pemain: isi nama, pilih rubah, tunggu aba-aba
   - lomba.html?layar=LAHIR26  layar depan (operator, proyektor): lobi + QR, bukit, podium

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

  /* gambar rubah dipakai ulang lewat <img src="data:..."> supaya ratusan rubah tetap ringan */
  const cacheRubah = new Map();
  function gambarRubah(p, tambahan) {
    const aks = (p.aksesori || []).concat(tambahan || []);
    const kunci = [p.warna, aks.join("+"), p.aksen].join("|");
    if (!cacheRubah.has(kunci)) {
      cacheRubah.set(kunci, "data:image/svg+xml;charset=utf-8," + encodeURIComponent(RubahLomba.svg({ warna: p.warna, aksesori: aks, aksen: p.aksen })));
    }
    return cacheRubah.get(kunci);
  }
  const imgRubah = (p, kelas, tambahan) => { const i = el("img", kelas); i.src = gambarRubah(p, tambahan); i.alt = ""; i.draggable = false; return i; };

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
    const A = RubahLomba.AKSESORI.filter((a) => a !== "polos" && a !== "mahkota");
    const tersimpan = simpan.ambil("lomba-rubah", null);
    if (tersimpan) tersimpan.aksesori = (tersimpan.aksesori || []).filter((a) => A.includes(a));
    const pilihan = tersimpan || {
      warna: W[Math.random() * W.length | 0],
      aksesori: [A[Math.random() * A.length | 0]],
      aksen: RubahLomba.AKSEN[Math.random() * RubahLomba.AKSEN.length | 0]
    };
    $("#namaPemain").value = simpan.ambil("nama-main", "");

    const segar = () => {
      $("#pratinjau").textContent = "";
      $("#pratinjau").append(imgRubah(pilihan, "lp__rubah"));
      [...$("#pilihWarna").children].forEach((b) => b.setAttribute("aria-checked", String(b.dataset.v === pilihan.warna)));
      [...$("#pilihAks").children].forEach((b) => b.setAttribute("aria-pressed", String(pilihan.aksesori.includes(b.dataset.v))));
    };

    W.forEach((w) => {
      const b = el("button", "lp__opsi lp__opsi--warna");
      b.type = "button";
      b.dataset.v = w;
      b.setAttribute("role", "radio");
      b.setAttribute("aria-label", "Bulu " + w);
      b.style.background = RubahLomba.WARNA[w].bulu;
      b.addEventListener("click", () => { pilihan.warna = w; segar(); });
      $("#pilihWarna").append(b);
    });
    A.forEach((a) => {
      const b = el("button", "lp__opsi", a);
      b.type = "button";
      b.dataset.v = a;
      b.addEventListener("click", () => {
        const i = pilihan.aksesori.indexOf(a);
        if (i >= 0) pilihan.aksesori.splice(i, 1);
        else { pilihan.aksesori.push(a); if (pilihan.aksesori.length > 4) pilihan.aksesori.shift(); }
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
      const data = { nama, warna: pilihan.warna, aksesori: pilihan.aksesori.slice(0, 4), aksen: pilihan.aksen, total: 11 };
      try {
        await S.gabung(kode, data);
        simpan.taruh("nama-main", nama);
        simpan.taruh("lomba-rubah", pilihan);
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
  /* batu pijakan di bukit, koordinat dalam papan 1600 x 900. Batu 0 = padang start. */
  const BATU = [[200, 790], [360, 745], [500, 702], [628, 650], [732, 588], [846, 540], [968, 498], [1074, 440], [1168, 380], [1252, 318], [1330, 256], [1404, 184]];
  const TANDA = { 4: "Tamat", 8: "Urutkan", 11: "Puncak" };

  function gambarBukit() {
    const s = $("#latarBukit");
    const batu = BATU.slice(1).map(([x, y], i) => {
      const n = i + 1;
      const atas = n === 11 ? "#FFE3A3" : "#F4E7D2";
      return `<g><path d="M${x - 46} ${y} L${x} ${y + 19} L${x + 46} ${y} L${x + 46} ${y + 12} L${x} ${y + 31} L${x - 46} ${y + 12} Z" fill="#B68A5C"/>`
        + `<path d="M${x - 46} ${y} L${x} ${y - 19} L${x + 46} ${y} L${x} ${y + 19} Z" fill="${atas}" stroke="#D9C2A0" stroke-width="2"/>`
        + (TANDA[n] ? `<g transform="translate(${x - 46 - TANDA[n].length * 11 - 22} ${y - 70})"><path d="M${TANDA[n].length * 11 + 22} 0 V70" stroke="#6E3F1C" stroke-width="4"/><path d="M${TANDA[n].length * 11 + 22} 2 H0 L8 15 L0 28 H${TANDA[n].length * 11 + 22} Z" fill="${n === 11 ? "#E9761A" : "#2F63A8"}"/><text x="12" y="21" font-family="Fredoka, sans-serif" font-size="17" font-weight="600" fill="#fff">${TANDA[n]}</text></g>` : "")
        + `</g>`;
    }).join("");
    s.innerHTML = `
      <rect width="1600" height="900" fill="#BFE3F7"/>
      <circle cx="1490" cy="110" r="62" fill="#FFD54F"/>
      <g fill="#fff" opacity=".95"><ellipse cx="260" cy="130" rx="90" ry="30"/><ellipse cx="320" cy="112" rx="60" ry="32"/><ellipse cx="760" cy="90" rx="110" ry="32"/><ellipse cx="830" cy="72" rx="64" ry="34"/><ellipse cx="1180" cy="150" rx="80" ry="26"/></g>
      <path d="M0 640 C220 560 420 600 620 560 C760 530 820 470 980 420 C1130 370 1240 260 1404 150 C1480 190 1540 260 1600 300 V900 H0 Z" fill="#9BD27A"/>
      <path d="M0 720 C260 640 520 700 760 640 C980 590 1180 520 1600 470 V900 H0 Z" fill="#86C463"/>
      <path d="M0 820 C300 770 700 820 1000 780 C1250 750 1450 770 1600 740 V900 H0 Z" fill="#74B552"/>
      <path d="M${BATU.map(([x, y]) => `${x} ${y + 4}`).join(" L")}" fill="none" stroke="#E6D3B3" stroke-width="10" stroke-dasharray="2 22" stroke-linecap="round"/>
      <g fill="#5E9C3F"><path d="M1480 330 l24 -70 l24 70 Z"/><path d="M1530 360 l20 -56 l20 56 Z"/><path d="M90 610 l22 -60 l22 60 Z"/><path d="M40 640 l18 -48 l18 48 Z"/></g>
      <g transform="translate(70 700)"><rect x="0" y="0" width="70" height="56" fill="#D9483B"/><path d="M-8 2 L35 -32 L78 2 Z" fill="#2F63A8"/><rect x="24" y="22" width="22" height="34" fill="#fff"/></g>
      <g stroke="#B68A5C" stroke-width="6" stroke-linecap="round"><path d="M40 860 H280 M60 832 V872 M120 832 V872 M180 832 V872 M240 832 V872"/></g>
      ${batu}
      <g transform="translate(1404 120)"><rect x="-34" y="-6" width="68" height="34" rx="6" fill="#FFF3E2" stroke="#E9761A" stroke-width="3"/><rect x="-26" y="-26" width="52" height="22" rx="5" fill="#F7B7C8"/><path d="M-12 -26 V-44 M0 -26 V-48 M12 -26 V-44" stroke="#2F63A8" stroke-width="4"/><circle cx="-12" cy="-48" r="4" fill="#FFB300"/><circle cx="0" cy="-52" r="4" fill="#FFB300"/><circle cx="12" cy="-48" r="4" fill="#FFB300"/></g>`;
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
        const gambar = imgRubah(p, "ld__rubah-img");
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
        const x = bx + Math.cos(sudut) * jari * lebar;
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
        li.append(imgRubah({ ...p, aksesori: (p.aksesori || []).filter((a) => !["topi", "bandana", "headphone"].includes(a)) }, "ld__juara-rubah", i === 0 ? ["mahkota"] : []));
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
