/* =========================================================
   RUBAKI · js/panduan.js (halaman Panduan Orang Tua & Guru)
   Interaksi: jenjang, demo filter, bagian halaman buku, FAQ lisensi, tombol loncat,
   dan kartu yang muncul saat digulir. Semua gerak dimatikan kalau pengunjung memilih
   "kurangi gerakan" (prefers-reduced-motion), fungsinya tetap jalan.
   Dijalankan ulang oleh js/navigasi.js setiap kali halaman ini dibuka, jadi semua
   di dalam fungsi sendiri.
   ========================================================= */
/* Seluruh isi dibungkus fungsi supaya aman dijalankan ulang saat pindah halaman (js/navigasi.js). */
(function () {
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const html = document.documentElement;
  const tenang = matchMedia("(prefers-reduced-motion: reduce)");
  const boleh = () => !tenang.matches;
  const SEDANG = 260, CEPAT = 150, LAMBAT = 420;
  const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  /* Ganti teks dengan memudar: keluar ke atas, masuk dari bawah. Kotak pembungkus ikut tinggi barunya pelan-pelan. */
  const antrean = new WeakMap();
  const gantiTeks = async (kotak, isi) => {
    const el = $(".ganti", kotak);
    if (!boleh()) { isi(); return; }
    const no = (antrean.get(kotak) || 0) + 1; antrean.set(kotak, no);
    const hAwal = kotak.offsetHeight;
    el.classList.add("keluar");
    await tunggu(CEPAT);
    if (antrean.get(kotak) !== no) return;
    isi();
    el.classList.remove("keluar"); el.classList.add("masuk");
    kotak.style.height = "auto";
    const hAkhir = kotak.offsetHeight;
    kotak.style.height = hAwal + "px";
    await frame();
    if (antrean.get(kotak) !== no) return;
    kotak.style.height = hAkhir + "px";
    el.classList.remove("masuk");
    await tunggu(SEDANG);
    if (antrean.get(kotak) === no) kotak.style.height = "";
  };

  const pilihSatu = (grup, btn) => $$("button", grup).forEach((b) => b.setAttribute("aria-pressed", b === btn));

  /* 1. Jenjang */
  const JENJANG = {
    A:  ["A · Pembaca Dini", "usia 0–7 tahun", "Baru mengenal buku, banyak gambar, sedikit kata. Masih perlu didampingi saat membaca."],
    B1: ["B1 · Pembaca Awal", "usia 6–7 tahun", "Kalimat pendek dan sederhana. Anak mulai membaca sendiri dengan sedikit bantuan."],
    B2: ["B2 · Pembaca Awal", "usia 7–8 tahun", "Kalimat mulai lebih panjang, gambar masih membantu memahami cerita."],
    B3: ["B3 · Pembaca Awal", "usia 8–10 tahun", "Beberapa kalimat dalam satu halaman. Cocok untuk anak yang mulai lancar."],
    C:  ["C · Pembaca Semenjana", "usia 10–13 tahun", "Beberapa paragraf dalam satu halaman, gambar makin sedikit. Cocok untuk anak yang sudah lancar membaca sendiri."]
  };
  const balon = $("#balonJenjang");
  const geserEkor = (btn) => {
    const x = btn.getBoundingClientRect().left + btn.offsetWidth / 2 - balon.getBoundingClientRect().left - 9;
    balon.style.setProperty("--ekor", Math.max(14, x) + "px");
  };
  $("#pilJenjang").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || b.getAttribute("aria-pressed") === "true") return;
    pilihSatu(e.currentTarget, b);
    geserEkor(b);
    const [n, u, k] = JENJANG[b.dataset.k];
    gantiTeks(balon, () => { $("#bjNama").textContent = n; $("#bjUsia").textContent = u; $("#bjKet").textContent = k; });
  });
  // setelah pindah halaman (js/navigasi.js) balon sudah lepas dari halaman, pengamatnya dihentikan
  const ekorAwal = () => {
    if (!balon.isConnected) { pantauBalon.disconnect(); return; }
    geserEkor($("#pilJenjang [aria-pressed=true]"));
  };
  const pantauBalon = new ResizeObserver(ekorAwal);
  pantauBalon.observe(balon);

  /* 3. Demo filter: buku yang tidak cocok memudar, sisanya meluncur ke tempat barunya (FLIP) */
  const KAT = { dongeng: ["Dongeng", "chip--blue"], rakyat: ["Cerita Rakyat", "chip--gold"], sains: ["Sains", "chip--green"] };
  const BUKU = [
    ["Petualangan Si Kancil", "dongeng", "A", "#F28C28"],
    ["Timun Mas yang Berani", "rakyat", "B2", "#C9483A"],
    ["Kiko Ingin Bernyanyi", "dongeng", "B2", "#2F63A8"],
    ["Dari Mana Datangnya Hujan?", "sains", "C", "#3B7A21"]
  ];
  const grid = $("#dBuku");
  grid.innerHTML = BUKU.map(([j, k, u, w]) => `
    <article class="book" data-kat="${k}" data-jen="${u}">
      <div class="book__cover"><svg viewBox="0 0 60 80" aria-hidden="true"><rect width="60" height="80" fill="${w}"/><circle cx="30" cy="34" r="13" fill="#FFF8EE" opacity=".85"/><rect x="10" y="58" width="40" height="5" rx="2.5" fill="#FFF8EE"/></svg></div>
      <h3 class="book__title">${j}</h3>
      <div class="book__foot"><span class="chip ${KAT[k][1]}">${KAT[k][0]}</span><span class="chip chip--usia">${u}</span></div>
    </article>`).join("") + `<p class="pg-kosong" hidden><b>Belum ada buku untuk pilihan ini</b>Coba pilih jenjang lain, atau tekan Atur Ulang.</p>`;
  const kosong = $(".pg-kosong", grid);
  const hasil = $("#dHasil");
  let putaran = 0;
  const saring = async () => {
    const k = $("#dKat [aria-pressed=true]")?.dataset.k, u = $("#dJen [aria-pressed=true]")?.dataset.k;
    const buku = $$(".book", grid);
    const cocok = (b) => (!k || b.dataset.kat === k) && (!u || b.dataset.jen === u);
    const n = buku.filter(cocok).length;
    const terapkan = () => {
      buku.forEach((b) => { b.hidden = !cocok(b); });
      kosong.hidden = n > 0;
      hasil.textContent = n + " buku";
    };
    if (!boleh()) { buku.forEach((b) => { b.classList.remove("pergi"); b.style.transform = ""; }); terapkan(); return; }

    const no = ++putaran;
    hasil.classList.remove("denyut"); void hasil.offsetWidth; hasil.classList.add("denyut");
    // a. yang akan hilang memudar dulu
    const pergi = buku.filter((b) => !b.hidden && !cocok(b));
    pergi.forEach((b) => b.classList.add("pergi"));
    if (pergi.length) await tunggu(CEPAT + 40);
    if (no !== putaran) return;
    // b. catat posisi lama, ubah susunan, lalu luncurkan dari posisi lama ke posisi baru
    const hAwal = grid.offsetHeight;
    const awal = new Map(buku.filter((b) => !b.hidden).map((b) => [b, b.getBoundingClientRect()]));
    const baru = buku.filter((b) => b.hidden && cocok(b));
    terapkan();
    buku.forEach((b) => b.classList.remove("pergi"));
    grid.style.height = "auto";
    const hAkhir = grid.offsetHeight;
    grid.style.height = hAwal + "px";
    buku.filter((b) => !b.hidden).forEach((b) => {
      b.style.transition = "none";
      const r0 = awal.get(b);
      if (r0) {
        const r1 = b.getBoundingClientRect();
        b.style.transform = `translate(${r0.left - r1.left}px, ${r0.top - r1.top}px)`;
      } else { b.style.opacity = "0"; b.style.transform = "scale(.92)"; }
    });
    if (n === 0) { kosong.style.opacity = "0"; }
    await frame();
    if (no !== putaran) return;
    grid.style.height = hAkhir + "px";
    buku.filter((b) => !b.hidden).forEach((b, i) => {
      b.style.transition = `transform ${LAMBAT}ms var(--halus), opacity ${SEDANG}ms ease`;
      if (baru.includes(b)) b.style.transitionDelay = (60 + i * 40) + "ms";
      b.style.transform = ""; b.style.opacity = "";
    });
    kosong.style.opacity = "";
    await tunggu(LAMBAT + 200);
    if (no !== putaran) return;
    grid.style.height = "";
    buku.forEach((b) => { b.style.transition = ""; b.style.transitionDelay = ""; });
  };
  ["#dKat", "#dJen"].forEach((id) => $(id).addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const aktif = b.getAttribute("aria-pressed") === "true";
    $$("button", e.currentTarget).forEach((x) => x.setAttribute("aria-pressed", "false"));
    if (!aktif) b.setAttribute("aria-pressed", "true");
    saring();
  }));
  $("#dReset").addEventListener("click", () => {
    const ada = $$("#dKat [aria-pressed=true], #dJen [aria-pressed=true]");
    if (!ada.length) return;
    ada.forEach((x) => x.setAttribute("aria-pressed", "false"));
    saring();
  });

  /* 4. Bagian halaman buku */
  const BAG = {
    sampul: "Sampul membantu anak mengenali bukunya. Ketuk sampul di Koleksi untuk membuka kotak detail.",
    kat: "Label kategori, warnanya sama dengan label di kartu buku dan di filter.",
    usia: "Perkiraan usia termuda dan jumlah halaman, supaya bisa menakar lama membaca.",
    baca: "Tombol utama untuk membuka halaman baca. Halaman dibalik dengan tombol, panah keyboard, atau geser layar.",
    fav: "Simpan buku ke favorit. Tersimpan di perangkat ini saja, tanpa akun.",
    huruf: "A− dan A+ di halaman baca mengecilkan atau membesarkan tulisan.",
    sumber: "Sumber asli, lisensi, dan penulis tertulis di bawah halaman baca. Lihat bagian Sumber dan lisensi."
  };
  const penBag = $("#penBag").closest(".info-balon");
  $("#gBag").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || b.getAttribute("aria-pressed") === "true") return;
    pilihSatu(e.currentTarget, b);
    $$(".pg-mock .bag").forEach((x) => {
      const on = x.dataset.b === b.dataset.b;
      x.classList.toggle("on", on); x.classList.remove("denyut");
      if (on && boleh()) { void x.offsetWidth; x.classList.add("denyut"); }
    });
    gantiTeks(penBag, () => { $("#penBag").textContent = BAG[b.dataset.b]; });
  });

  /* 5a. Contoh lisensi: kode yang dipilih disorot di kaki halaman baca, balon berisi contoh boleh/jangan */
  const LISENSI = {
    BY: ["BY · sebut nama penulis", ["BY"],
      "membacakan cerita di kelas sambil menyebut penulis dan sumbernya.",
      "menyalin cerita ke lembar tugas tanpa nama penulis."],
    NC: ["NC · bukan untuk dijual", ["BY", "NC"],
      "mencetak cerita untuk pojok baca kelas dan dibagikan gratis.",
      "mencetak cerita lalu menjualnya di bazar sekolah."],
    ND: ["ND · jangan diubah", ["BY", "ND"],
      "membagikan tautan atau salinan cerita yang utuh.",
      "memotong cerita atau mengganti akhir ceritanya."],
    SA: ["SA · bagikan dengan lisensi sama", ["BY", "SA"],
      "menerjemahkan cerita ke bahasa daerah, lalu membagikannya dengan lisensi yang sama.",
      "menerjemahkan cerita, lalu melarang orang lain membagikan hasilnya."]
  };
  const balonLis = $("#balonLisensi");
  const tulisKode = (kode, denyut) => {
    const [, bagian] = LISENSI[kode];
    $("#lisKode").innerHTML = ["CC", ...bagian].map((x) =>
      `<span class="bag chip chip--blue${x === kode ? " on" : ""}">${x}</span>`).join("") + `<span class="pg-lis__versi">4.0</span>`;
    const on = $("#lisKode .on");
    if (on && denyut && boleh()) { void on.offsetWidth; on.classList.add("denyut"); }
  };
  const tulisContoh = (kode) => {
    const [n, , y, t] = LISENSI[kode];
    $("#lisNama").textContent = n; $("#lisBoleh").textContent = y; $("#lisJangan").textContent = t;
  };
  let kodeAktif = "BY";
  const pilihKode = (kode) => {
    if (kode === kodeAktif) return;
    kodeAktif = kode;
    $$("#lisFaq details").forEach((d) => d.classList.toggle("pilih", d.dataset.kode === kode));
    tulisKode(kode, true);
    gantiTeks(balonLis, () => tulisContoh(kode));
  };
  tulisKode("BY"); tulisContoh("BY");
  $('#lisFaq details[data-kode="BY"]').classList.add("pilih");

  /* 5. FAQ lisensi: model akordeon, satu terbuka dan yang lain otomatis menutup.
     Gerak langsung mulai dari tinggi saat ini, jadi bisa dibalik di tengah jalan tanpa loncat. */
  const faq = $("#lisFaq");
  faq.classList.add("dikelola");
  const lipat = (d, buka) => {
    const p = $("p", d);
    d.classList.toggle("buka", buka);
    if (!boleh()) { d.open = buka; return; }
    const dari = d.open ? p.offsetHeight : 0;
    const pbDari = d.open ? getComputedStyle(p).paddingBottom : "0px";
    const opDari = d.open ? getComputedStyle(p).opacity : "0";
    if (d._anim) d._anim.cancel();
    d.open = true;
    const penuh = p.scrollHeight;
    const pbPenuh = getComputedStyle(p).paddingBottom;
    const anim = p.animate([
      { height: dari + "px", paddingBottom: pbDari, opacity: opDari },
      { height: (buka ? penuh : 0) + "px", paddingBottom: buka ? pbPenuh : "0px", opacity: buka ? 1 : 0 }
    ], { duration: SEDANG, easing: "cubic-bezier(.2,.7,.3,1)" });
    d._anim = anim;
    anim.onfinish = () => { d._anim = null; if (!buka) d.open = false; };
  };
  $$("details", faq).forEach((d) => {
    d.classList.toggle("buka", d.open);
    $("summary", d).addEventListener("click", (e) => {
      e.preventDefault();
      if (d.classList.contains("buka")) { lipat(d, false); return; }
      $$("details.buka", faq).forEach((x) => lipat(x, false));
      lipat(d, true);
      if (d.dataset.kode) pilihKode(d.dataset.kode);
    });
  });

  /* 6. Tombol loncat: gulir halus, lalu kartu tujuan disorot sebentar */
  $$(".pg-loncat a").forEach((a) => a.addEventListener("click", (e) => {
    const t = $(a.getAttribute("href")); if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: boleh() ? "smooth" : "auto", block: "start" });
    if (!boleh()) return;
    t.classList.remove("dituju");
    let selesai = false;
    const sorot = () => { if (selesai) return; selesai = true; void t.offsetWidth; t.classList.add("dituju"); };
    if ("onscrollend" in window) addEventListener("scrollend", sorot, { once: true });
    setTimeout(sorot, 900);
  }));
  $$(".card").forEach((c) => c.addEventListener("animationend", () => c.classList.remove("dituju")));

  /* 7. Kartu dan isinya muncul saat digulir masuk layar, bergiliran sedikit */
  if (boleh() && "IntersectionObserver" in window) {
    const target = [
      [".pg-hero", 0], [".pg-grid > .card", 0],
      [".pg-kat li", 70], [".pg-buku .book", 60]
    ];
    target.forEach(([sel, jeda]) => $$(sel).forEach((el, i) => {
      el.classList.add("muncul");
      if (jeda) el.style.setProperty("--tunda", (80 + (i % 4) * jeda) + "ms");
    }));
    html.classList.add("gerak");
    const pengamat = new IntersectionObserver((isi) => isi.forEach((x) => {
      if (!x.isIntersecting) return;
      x.target.classList.add("tampil");
      pengamat.unobserve(x.target);
      // lepas kelas setelah selesai, supaya transform hover dan filter tidak terganggu
      setTimeout(() => { x.target.classList.remove("muncul", "tampil"); x.target.style.removeProperty("--tunda"); }, LAMBAT + 400);
    }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    $$(".muncul").forEach((el) => pengamat.observe(el));
  }
})();

/* ---------- Navbar bening saat posisi paling atas (sama seperti Beranda dan Koleksi) ---------- */
(function () {
  const topbar = document.querySelector(".topbar");
  function aturNavbar() { if (topbar) topbar.classList.toggle("topbar--bening", window.scrollY < 8); }
  window.addEventListener("scroll", aturNavbar, { passive: true });
  aturNavbar();
})();
})();
