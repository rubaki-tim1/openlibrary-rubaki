/* =========================================================
   RUBAKI · js/mode-parallax.js (Mode Parallax di halaman Membaca)
   Dibuka dari tombol "Mode Parallax" di detail.html untuk buku pilihan.
   Halaman buku tampil layar penuh. Di layar mendatar halaman digeser ke
   kiri dan kanan, di HP tegak digulir ke bawah. Gambar dan teks bergerak
   dengan laju berbeda (latar buram paling lambat, teks paling cepat),
   ditambah gerak mengikuti kursor, atau giroskop saat HP dimiringkan dan digoyang.
   Gambar dan teks asli buku tidak diubah.
   ========================================================= */
(function () {
  "use strict";
  const tegak = matchMedia("(orientation: portrait)");
  const tenang = matchMedia("(prefers-reduced-motion: reduce)");
  const lewatCss = !!(window.CSS && CSS.supports && CSS.supports("animation-timeline: view()") && CSS.supports("translate: 1px 1px"));

  let akar = null, buku = null, hitung = null, mundur = null, maju = null;
  let hals = [], sekarang = 0, px = 0, py = 0, tx = 0, ty = 0, pengamat = null, jalan = false, saatTutup = null;

  const jepit = (v, a, b) => Math.max(a, Math.min(b, v));
  function el(tag, kelas, teks) {
    const e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks != null) e.textContent = teks;
    return e;
  }
  /* satu kalimat satu baris */
  function kalimat(teks) {
    const hasil = [];
    teks.split(/\n+/).forEach((para) => {
      (para.match(/[^.!?…]+(?:[.!?…]+["”’)]*|$)/g) || [para]).forEach((k) => { k = k.trim(); if (k) hasil.push(k); });
    });
    return hasil;
  }

  function halaman(pg, n) {
    const teks = String(typeof pg === "string" ? pg : (pg && pg.teks) || "").trim();
    const src = pg && typeof pg === "object" ? pg.gambar : "";
    const s = el("section", "mp-hal");
    s.setAttribute("aria-label", "Halaman " + n);
    const kanan = n % 2 === 0;
    if (!src) {
      s.classList.add("mp-polos");
      const t = el("div", "mp-teks mp-polos__teks");
      teks.split(/\n+/).forEach((p) => { if (p.trim()) t.appendChild(el("p", null, p.trim())); });
      s.appendChild(t);
      return s;
    }
    s.classList.add("mp-plx", "mp-tutup");
    const bingkai = el("div", "mp-bingkai");
    const bel = el("div", "mp-lap mp-belakang");
    const kabur = el("img", "mp-isi mp-kabur"); kabur.src = src; kabur.alt = ""; kabur.draggable = false;
    bel.appendChild(kabur);
    const ten = el("div", "mp-lap mp-tengah");
    const utama = el("img", "mp-isi mp-utama"); utama.src = src; utama.alt = "Ilustrasi halaman " + n; utama.draggable = false; utama.decoding = "async";
    utama.addEventListener("load", () => {
      if (!utama.naturalWidth) return;
      const rasio = utama.naturalWidth / utama.naturalHeight;
      s.style.setProperty("--rasio", rasio.toFixed(4));
      const tutup = rasio >= 1.35;
      s.classList.toggle("mp-tutup", tutup);
      s.classList.toggle("mp-muat", !tutup);
      jadwalTata();
    }, { once: true });
    ten.appendChild(utama);
    const dep = el("div", "mp-lap mp-depan");
    bingkai.append(bel, ten, dep);
    s.appendChild(bingkai);
    if (teks) {
      const pendek = teks.length <= 160;
      s.classList.add(kanan ? "mp-teks-kanan" : "mp-teks-kiri");
      dep.appendChild(el("div", "mp-kabut " + (pendek ? "mp-kabut--atas" : kanan ? "mp-kabut--kanan" : "mp-kabut--kiri")));
      const t = el("div", "mp-teks " + (pendek ? "mp-pita " : "mp-sisi ") + (kanan ? "mp-kanan" : "mp-kiri"));
      const p = el("p");
      kalimat(teks).forEach((k) => p.appendChild(el("span", "mp-baris", k)));
      t.appendChild(p);
      s.appendChild(t);
    } else s.classList.add("mp-tanpa-teks");
    return s;
  }

  function bangunKerangka() {
    akar = el("div", "mp");
    akar.setAttribute("role", "dialog");
    akar.setAttribute("aria-modal", "true");
    akar.setAttribute("aria-label", "Mode Parallax");
    const bar = el("header", "mp-bar");
    const keluar = el("button", "mp-keluar");
    keluar.type = "button";
    keluar.innerHTML = '<svg aria-hidden="true"><use href="#i-back"/></svg><span>Mode biasa</span>';
    keluar.addEventListener("click", tutup);
    const judul = el("div", "mp-judul");
    judul.append(el("strong"), hitung = el("span"));
    bar.append(keluar, judul);
    buku = el("main", "mp-buku");
    buku.tabIndex = 0;
    buku.setAttribute("aria-label", "Halaman buku");
    const nav = el("nav", "mp-nav");
    mundur = el("button", null, "‹"); mundur.type = "button"; mundur.setAttribute("aria-label", "Halaman sebelumnya");
    maju = el("button", null, "›"); maju.type = "button"; maju.setAttribute("aria-label", "Halaman berikutnya");
    mundur.addEventListener("click", () => ke(sekarang - 1));
    maju.addEventListener("click", () => ke(sekarang + 1));
    nav.append(mundur, maju);
    akar.append(bar, buku, nav);
    buku.addEventListener("wheel", roda, { passive: false });
    document.body.appendChild(akar);
  }

  function tata() {
    if (!akar) return;
    buku.style.setProperty("--W", buku.clientWidth + "px");
    buku.style.setProperty("--H", buku.clientHeight + "px");
    hals.forEach((h) => {
      h.style.setProperty("--h", h.offsetHeight + "px");
      h._x = h.offsetLeft; h._y = h.offsetTop; h._tinggi = h.offsetHeight;
      if (h._l) for (const n in h._l) h._k[n] = parseFloat(getComputedStyle(h._l[n]).getPropertyValue("--k")) || 0;
      if (h._t) h._kt = parseFloat(getComputedStyle(h._t).getPropertyValue("--k")) || 0;
    });
    pasKalimat();
  }
  let tunda;
  function jadwalTata() { clearTimeout(tunda); tunda = setTimeout(tata, 80); }

  /* kecilkan huruf kalau ada kalimat yang kepanjangan, baris boleh turun kalau sudah terlalu kecil */
  function pasKalimat() {
    hals.forEach((h) => {
      const t = h._t;
      if (!t || h.classList.contains("mp-polos")) return;
      t.classList.remove("mp-bungkus");
      t.style.fontSize = "";
      const dasar = parseFloat(getComputedStyle(t).fontSize);
      const muat = t.clientWidth;
      let terlebar = 0;
      t.querySelectorAll(".mp-baris").forEach((b) => { terlebar = Math.max(terlebar, b.offsetWidth); });
      const minimal = tegak.matches ? 17 : 16;
      let ukuran = terlebar > muat ? Math.floor(dasar * muat / terlebar) : dasar;
      if (ukuran < minimal) { ukuran = minimal; t.classList.add("mp-bungkus"); }
      t.style.fontSize = ukuran + "px";
      if (!tegak.matches) {
        const batas = h.clientHeight * (t.classList.contains("mp-pita") ? 0.42 : 0.86);
        let n = 0;
        while (t.scrollHeight > batas && ukuran > 12 && n < 30) { ukuran -= 1; n++; t.classList.add("mp-bungkus"); t.style.fontSize = ukuran + "px"; }
      }
    });
  }

  const geser = (e, x, y) => { if (e) e.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`; };
  function bingkai(t) {
    if (!akar) { jalan = false; return; }
    requestAnimationFrame(bingkai);
    tx += (px - tx) * 0.07; ty += (py - ty) * 0.07;
    const gerak = tenang.matches ? 0 : 1;
    const ayun = Math.sin(t / 2600) * gerak, ayun2 = Math.cos(t / 3300) * gerak;
    const tg = tegak.matches, W = buku.clientWidth, H = buku.clientHeight;
    const sx = buku.scrollLeft, sy = buku.scrollTop;
    hals.forEach((h) => {
      const d = tg ? h._y - sy : h._x - sx;
      if (Math.abs(d) > (tg ? H + h._tinggi : W) * 1.2) return;
      if (!lewatCss) {
        if (h._t) {
          h._t.style.translate = tg ? `0 ${(d * h._kt).toFixed(1)}px` : `${(d * h._kt).toFixed(1)}px 0`;
          if (!tg) h._t.style.opacity = jepit(1 - Math.max(0, Math.abs(d / W) - 0.05) * 1.6, 0, 1).toFixed(3);
        }
        if (h._l) for (const n in h._l) { const v = (d * h._k[n]).toFixed(1) + "px"; h._l[n].style.translate = tg ? `0 ${v}` : `${v} 0`; }
      }
      if (!h._l) return;
      const kuat = pakaiGiro ? 0.028 : 0.012;
      const b = h._l.belakang, Rx = kuat * b.clientWidth, Ry = kuat * b.clientHeight;
      geser(h._l.belakang, -(tx * 0.8 + ayun * 0.4) * Rx, -(ty * 0.6 + ayun2 * 0.3) * Ry);
      geser(h._l.tengah, (tx * 0.35 + ayun * 0.2) * Rx, (ty * 0.25 + ayun2 * 0.15) * Ry);
      geser(h._l.depan, (tx * 1.2 + ayun * 0.5) * Rx, (ty * 0.8 + ayun2 * 0.4) * Ry);
    });
  }

  function setAktif(i) {
    if (i < 0) return;
    sekarang = i;
    hals.forEach((h, j) => h.classList.toggle("mp-aktif", j === i));
    hitung.textContent = `Halaman ${i + 1} dari ${hals.length}`;
    mundur.disabled = i === 0;
    maju.disabled = i === hals.length - 1;
  }
  function ke(i, langsung) {
    if (!hals.length) return;
    const h = hals[jepit(i, 0, hals.length - 1)];
    const cara = langsung ? "auto" : "smooth";
    if (tegak.matches) buku.scrollTo({ top: h.offsetTop, behavior: cara });
    else buku.scrollTo({ left: h.offsetLeft, behavior: cara });
  }
  let jedaRoda = 0;
  function roda(e) {
    if (tegak.matches || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault();
    const kini = Date.now();
    if (kini - jedaRoda < 650 || Math.abs(e.deltaY) < 4) return;
    jedaRoda = kini;
    ke(sekarang + (e.deltaY > 0 ? 1 : -1));
  }
  function tombol(e) {
    if (!akar) return;
    if (e.key === "Escape") { e.preventDefault(); tutup(); return; }
    if (e.target && e.target.tagName === "BUTTON" && (e.key === " " || e.key === "Enter")) return;
    if (["ArrowRight", "PageDown"].includes(e.key) || (e.key === "ArrowDown" && !tegak.matches)) { e.preventDefault(); e.stopImmediatePropagation(); ke(sekarang + 1); }
    if (["ArrowLeft", "PageUp"].includes(e.key) || (e.key === "ArrowUp" && !tegak.matches)) { e.preventDefault(); e.stopImmediatePropagation(); ke(sekarang - 1); }
  }
  function kursor(e) { if (e.pointerType !== "mouse") return; px = (e.clientX / innerWidth) * 2 - 1; py = (e.clientY / innerHeight) * 2 - 1; }
  /* giroskop: posisi HP saat mode dibuka jadi titik tengah, lalu ikut pelan kalau HP lama dipegang di sudut lain */
  let g0 = null, b0 = null, pakaiGiro = false;
  function miring(e) {
    if (e.gamma == null || e.beta == null) return;
    const sudut = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    let x = e.gamma, y = e.beta;
    if (sudut === 90) { x = e.beta; y = -e.gamma; }
    else if (sudut === -90 || sudut === 270) { x = -e.beta; y = e.gamma; }
    if (g0 === null) { g0 = x; b0 = y; }
    g0 += (x - g0) * 0.004; b0 += (y - b0) * 0.004;
    pakaiGiro = true;
    px = jepit((x - g0) / 18, -1, 1);
    py = jepit((y - b0) / 18, -1, 1);
  }
  /* iPhone minta izin dulu untuk membaca kemiringan, dan izinnya harus diminta saat tombol diketuk */
  function mintaIzinGiro() {
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === "function") D.requestPermission().catch(() => {});
  }
  function ubahUkuran() { clearTimeout(tunda); tunda = setTimeout(() => { tata(); ke(sekarang, true); }, 120); }

  function buka(b, mulaiDari, onTutup) {
    if (akar) return;
    mintaIzinGiro();
    g0 = null; b0 = null; pakaiGiro = false;
    saatTutup = onTutup || null;
    bangunKerangka();
    if (lewatCss) akar.classList.add("mp-sd");
    akar.querySelector(".mp-judul strong").textContent = b.judul;
    b.halaman.forEach((pg, i) => buku.appendChild(halaman(pg, i + 1)));
    const kredit = el("footer", "mp-kredit");
    kredit.appendChild(el("p", null, `Buku asli: ${b.judul}${b.penulis ? ", karya " + b.penulis : ""}.${b.sumber ? " Sumber: " + b.sumber + (b.lisensi ? ", " + b.lisensi : "") + "." : ""}`));
    kredit.appendChild(el("p", null, "Gerak parallax ditambahkan RUBAKI tanpa mengubah gambar dan teks aslinya."));
    buku.appendChild(kredit);
    hals = Array.from(buku.querySelectorAll(".mp-hal"));
    hals.forEach((h) => {
      h._t = h.querySelector(".mp-teks");
      if (h.classList.contains("mp-plx")) {
        h._l = { belakang: h.querySelector(".mp-belakang"), tengah: h.querySelector(".mp-tengah"), depan: h.querySelector(".mp-depan") };
        h._k = {};
      }
    });
    pengamat = new IntersectionObserver((isi) => {
      isi.forEach((e) => { if (e.isIntersecting) setAktif(hals.indexOf(e.target)); });
    }, { root: buku, threshold: 0.55 });
    hals.forEach((h) => pengamat.observe(h));
    document.documentElement.classList.add("mp-terbuka");
    addEventListener("keydown", tombol, true);
    addEventListener("pointermove", kursor, { passive: true });
    addEventListener("deviceorientation", miring, { passive: true });
    addEventListener("resize", ubahUkuran);
    tata();
    const awal = jepit(mulaiDari || 0, 0, hals.length - 1);
    ke(awal, true);
    setAktif(awal);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (akar) { tata(); ke(sekarang, true); } });
    requestAnimationFrame(() => akar && akar.classList.add("mp-masuk"));
    if (!jalan) { jalan = true; requestAnimationFrame(bingkai); }
    buku.focus({ preventScroll: true });
  }

  function tutup() {
    if (!akar) return;
    const lama = akar, hal = sekarang;
    akar = null;
    if (pengamat) pengamat.disconnect();
    removeEventListener("keydown", tombol, true);
    removeEventListener("pointermove", kursor);
    removeEventListener("deviceorientation", miring);
    removeEventListener("resize", ubahUkuran);
    lama.classList.remove("mp-masuk");
    const habis = () => { lama.remove(); document.documentElement.classList.remove("mp-terbuka"); };
    if (tenang.matches) habis(); else setTimeout(habis, 420);
    hals = [];
    if (saatTutup) saatTutup(hal);
  }

  window.ModeParallax = { buka, tutup };
})();
