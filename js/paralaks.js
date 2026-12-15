/* =========================================================
   RUBAKI · js/paralaks.js (mode baca Parallax)
   Dipanggil js/detail.js. Membuka buku dalam layar penuh: gambar dan
   teks bergeser dengan laju berbeda saat halaman digulir ke atas dan ke bawah,
   di layar mendatar maupun HP tegak. Gambar juga ikut kursor, atau giroskop
   saat HP dimiringkan.

   - Paralaks.boleh(buku): true kalau lisensi buku membolehkan karya turunan
     (bukan ND) dan ada halaman bergambar.
   - Paralaks.buka(buku, halamanAwal, saatTutup): saatTutup(nomorHalaman, tamat)
     dipanggil waktu pembaca kembali ke mode biasa.

   Halaman buatan tangan (tokoh terpisah, bisa diketuk) ada di
   paralaks/<id buku>.html. Halaman lain dibuat otomatis dari gambar asli.
   ========================================================= */
(function () {
  'use strict';

  // Gambar halaman buatan tangan diperlebar menjadi 2720×1530.
  var LEBAR = 2720, TINGGI = 1530;
  var BUATAN_TANGAN = { 'apakah-sudah-asin': 'paralaks/apakah-sudah-asin.html' };
  var SUARA = {
    ayam1: 'audio/paralaks/ayam-1.mp3', ayam2: 'audio/paralaks/ayam-2.mp3', kring: 'audio/paralaks/kring.mp3',
    daun: 'audio/paralaks/daun.mp3', kain: 'audio/paralaks/kain.mp3',
    bebek: 'audio/paralaks/bebek.mp3', angsa: 'audio/paralaks/angsa.mp3', tali: 'audio/paralaks/tali.mp3',
    telur: 'audio/paralaks/telur.mp3', pop: 'audio/paralaks/pop.mp3'
  };

  var layar, buku, judulEl, hitung, tombolAsli, memuat, panahKiri, panahKanan;
  var bukuIni = null, saatTutup = null, giliran = 0;
  // Halaman yang tokohnya sudah dipisah dari latar (berkas di paralaks/lapis/).
  var INDEKS_LAPIS = null, lapisIni = {};
  function muatIndeksLapis() {
    if (!INDEKS_LAPIS) INDEKS_LAPIS = fetch('paralaks/lapis/indeks.json')
      .then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
    return INDEKS_LAPIS;
  }
  var hals = [], plx = [], sekarang = 0, px = 0, py = 0, tx = 0, ty = 0, pengamat = null, berjalan = false, terbuka = false;
  var tegak = window.matchMedia('(orientation: portrait)');
  var tenang = window.matchMedia('(prefers-reduced-motion: reduce)');
  var lewatCss = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()') && CSS.supports('translate: 1px 1px'));
  if (lewatCss) document.documentElement.classList.add('sd');

  function jepit(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function el(tag, kelas, teks) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks != null) e.textContent = teks;
    return e;
  }
  function teksHal(h) { return String(typeof h === 'string' ? h : (h && h.teks) || '').trim(); }
  function gambarHal(h) { return typeof h === 'string' ? '' : String((h && h.gambar) || '').trim(); }

  function boleh(b) {
    if (!b || !b.halaman || !b.halaman.length) return false;
    if (/\bND\b/i.test(String(b.lisensi || ''))) return false;
    return b.halaman.some(function (h) { return gambarHal(h); });
  }

  // ---------- Kerangka layar penuh ----------
  function siapkanLayar() {
    if (layar) return;
    layar = el('dialog', 'plx-layar');
    layar.id = 'plxLayar';
    var bar = el('header', 'plx-bar');
    var judul = el('div', 'plx-judul');
    judulEl = el('strong');
    hitung = el('span');
    judul.appendChild(judulEl); judul.appendChild(hitung);
    tombolAsli = el('button', 'plx-pil', 'Gambar asli');
    tombolAsli.type = 'button';
    tombolAsli.setAttribute('aria-pressed', 'false');
    var tombolBiasa = el('button', 'mp-keluar');
    tombolBiasa.type = 'button';
    tombolBiasa.innerHTML = '<svg aria-hidden="true"><use href="#i-back"/></svg><span>Mode biasa</span>';
    bar.appendChild(tombolBiasa); bar.appendChild(judul); bar.appendChild(tombolAsli);
    buku = el('main', 'plx-buku');
    buku.tabIndex = 0;
    buku.setAttribute('aria-label', 'Halaman buku');
    memuat = el('div', 'plx-memuat', 'Memuat gambar…');
    // HP: halaman digeser atas-bawah. Laptop/PC: ada juga panah transparan di kiri dan kanan.
    panahKiri = el('button', 'plx-panah kiri');
    panahKanan = el('button', 'plx-panah kanan');
    [[panahKiri, 'Halaman sebelumnya', 'M15 5l-7 7 7 7'], [panahKanan, 'Halaman berikutnya', 'M9 5l7 7-7 7']].forEach(function (p) {
      p[0].type = 'button';
      p[0].setAttribute('aria-label', p[1]);
      p[0].innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + p[2] + '"/></svg>';
    });
    panahKiri.addEventListener('click', function () { ke(sekarang - 1); });
    panahKanan.addEventListener('click', function () { ke(sekarang + 1); });
    layar.appendChild(bar); layar.appendChild(buku); layar.appendChild(memuat);
    layar.appendChild(panahKiri); layar.appendChild(panahKanan);
    document.body.appendChild(layar);

    tombolBiasa.addEventListener('click', function () { tutup(false); });
    layar.addEventListener('cancel', function (e) { e.preventDefault(); tutup(false); });
    tombolAsli.addEventListener('click', function () {
      var on = !layar.classList.contains('lihat-asli');
      layar.classList.toggle('lihat-asli', on);
      tombolAsli.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    layar.addEventListener('keydown', function (e) {
      if (e.target && e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === 'ArrowDown' && !tegak.matches)) { e.preventDefault(); ke(sekarang + 1); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp' || (e.key === 'ArrowUp' && !tegak.matches)) { e.preventDefault(); ke(sekarang - 1); }
    });
    buku.addEventListener('click', ketukBenda);
    layar.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      px = (e.clientX / window.innerWidth) * 2 - 1;
      py = (e.clientY / window.innerHeight) * 2 - 1;
    });
    layar.addEventListener('mouseleave', function () { px = 0; py = 0; });
    layar.addEventListener('pointerdown', bangunkan, { capture: true, passive: true });
    layar.addEventListener('keydown', bangunkan, { capture: true, passive: true });
  }

  // ---------- Membangun halaman otomatis ----------
  // Satu kalimat satu baris.
  function kalimat(teks) {
    var hasil = [];
    teks.split(/\n+/).forEach(function (para) {
      var bagian = para.match(/[^.!?…]+(?:[.!?…]+["”’)]*|$)/g) || [para];
      bagian.forEach(function (k) { k = k.trim(); if (k) hasil.push(k); });
    });
    return hasil;
  }

  function blokTeks(teks, kelas) {
    var t = el('div', 'teks ' + kelas);
    var p = el('p');
    kalimat(teks).forEach(function (k) { p.appendChild(el('span', 'baris', k)); });
    t.appendChild(p);
    return t;
  }

  function halamanPolos(teks, n, catatan) {
    var s = el('section', 'hal polos');
    s.setAttribute('aria-label', 'Halaman ' + n);
    var isi = el('div', 'polos-isi');
    if (teks) {
      var t = el('div', 'teks polos-teks');
      teks.split(/\n+/).forEach(function (para) { if (para.trim()) t.appendChild(el('p', null, para.trim())); });
      isi.appendChild(t);
    }
    if (catatan) isi.appendChild(el('p', 'catatan', catatan));
    s.appendChild(isi);
    return s;
  }

  function halamanOtomatis(h, n, ukuran) {
    var teks = teksHal(h), src = gambarHal(h);
    if (!src) return halamanPolos(teks, n, '');
    if (!ukuran) return halamanPolos(teks, n, 'Gambar halaman ini belum bisa dimuat. Coba lihat di mode biasa.');

    var s = el('section', 'hal');
    s.setAttribute('aria-label', 'Halaman ' + n);
    var kanan = n % 2 === 0;   // sisi teks berganti tiap halaman
    var lp = lapisIni[n], dasar = 'paralaks/lapis/' + (bukuIni && bukuIni.id) + '/' + n;
    // Latar berlapis sudah diperlebar jadi 16:9, jadi gambarnya bisa memenuhi layar.
    var rasio = lp != null ? 16 / 9 : ukuran.w / ukuran.h;
    var tutup = rasio >= 1.35;   // gambar lebar menutup layar; gambar tegak/kotak dimuat utuh
    s.classList.add('plx', 'auto', tutup ? 'tutup' : 'muat');
    s.style.setProperty('--rasio', rasio.toFixed(4));
    var bingkai = el('div', 'bingkai');
    var panggung = el('div', 'panggung');
    var bel = el('div', 'lap belakang');
    // Latar yang sudah diperlebar juga dipakai untuk lapis buram, supaya tepinya menyambung.
    var kabur = el('img', 'isi kabur'); kabur.src = lp != null ? dasar + '-latar.webp' : src; kabur.alt = ''; kabur.draggable = false;
    bel.appendChild(kabur);
    var ten = el('div', 'lap tengah');
    var utama = el('img', 'isi utama'); utama.src = lp != null ? dasar + '-latar.webp' : src; utama.alt = 'Ilustrasi halaman ' + n; utama.draggable = false;
    ten.appendChild(utama);
    var dep = el('div', 'lap depan');
    if (lp != null) {
      // Tokoh dipisah dari latar, jadi bergerak sendiri di lapis depan.
      s.classList.add('berlapis');
      if (lp) s.classList.add('lapis-besar');
      var tk = el('img', 'isi utama tokoh'); tk.src = dasar + '-tokoh.webp'; tk.alt = ''; tk.draggable = false;
      // Tokohnya bisa diketuk: melompat kecil dan berbunyi.
      var tb = el('button', 'spr tokoh-ketuk');
      tb.type = 'button';
      tb.dataset.suara = 'pop'; tb.dataset.gerak = 'lompat';
      tb.setAttribute('aria-label', 'Tokoh di halaman ' + n);
      tb.appendChild(tk);
      dep.appendChild(tb);
    }
    panggung.appendChild(bel); panggung.appendChild(ten); panggung.appendChild(dep);
    bingkai.appendChild(panggung);
    s.appendChild(bingkai);

    if (teks) {
      var pendek = teks.length <= 160;
      var posisi;
      if (!tutup) posisi = kanan ? 'sisi-kanan' : 'sisi-kiri';
      else if (pendek) posisi = kanan ? 'pita atas-kanan' : 'pita atas-kiri';
      else posisi = kanan ? 'sisi-kanan' : 'sisi-kiri';
      s.classList.add(posisi.indexOf('kanan') >= 0 ? 'teks-kanan' : 'teks-kiri');
      if (tutup) dep.appendChild(el('div', 'kabut ' + (pendek ? 'atas' : (kanan ? 'kanan' : 'kiri'))));
      s.appendChild(blokTeks(teks, 'auto-teks ' + posisi));
    } else {
      s.classList.add('tanpa-teks');
    }

    var asli = el('div', 'aslinya');
    var ai = el('img'); ai.src = src; ai.alt = 'Ilustrasi asli halaman ' + n; ai.loading = 'lazy';
    asli.appendChild(ai);
    s.appendChild(asli);
    return s;
  }

  // Ukuran asli tiap gambar (untuk memilih tata letak). Gagal atau terlalu lama: null.
  function ukurGambar(src) {
    return new Promise(function (ok) {
      if (!src) { ok(null); return; }
      var im = new Image(), beres = false;
      function akhir(v) { if (!beres) { beres = true; ok(v); } }
      im.onload = function () { akhir(im.naturalWidth ? { w: im.naturalWidth, h: im.naturalHeight } : null); };
      im.onerror = function () { akhir(null); };
      setTimeout(function () { akhir(im.naturalWidth ? { w: im.naturalWidth, h: im.naturalHeight } : null); }, 12000);
      im.src = src;
    });
  }

  function muatBuatanTangan(b) {
    var alamat = BUATAN_TANGAN[b.id];
    if (!alamat || !window.fetch) return Promise.resolve([]);
    return fetch(alamat, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (html) {
      if (!html) return [];
      var dok = new DOMParser().parseFromString(html, 'text/html');
      return Array.prototype.map.call(dok.querySelectorAll('section.hal'), function (s) { return document.importNode(s, true); });
    }).catch(function () { return []; });
  }

  function bangun(b, buatan, ukuran) {
    buku.textContent = '';
    buatan.forEach(function (s) { buku.appendChild(s); });
    b.halaman.forEach(function (h, i) {
      if (i < buatan.length) return;
      buku.appendChild(halamanOtomatis(h, i + 1, ukuran[i]));
    });
    var kredit = el('footer', 'kredit');
    var asal = [b.judul, b.penulis ? 'karya ' + b.penulis : '', b.sumber ? 'sumber: ' + b.sumber : '', b.lisensi || ''].filter(Boolean).join(', ');
    kredit.appendChild(el('p', null, 'Buku asli: ' + asal + '.'));
    var cat = 'Gerak parallax ditambahkan RUBAKI tanpa mengubah gambar dan teks aslinya.';
    if (buatan.length || Object.keys(lapisIni).length) cat = 'Ilustrasi ' + (Object.keys(lapisIni).length ? '' : 'halaman 1 sampai ' + buatan.length + ' ') + 'diperluas dan dipecah jadi lapisan dengan bantuan AI. Isi gambar dan teks aslinya tidak diubah.';
    if (buatan.length) cat += ' Efek suara dari Pixabay: Dragon Studio, freesound_community, irhouen. Bunyi bebek, angsa, tali, telur, dan ketukan tokoh dibuat RUBAKI.';
    kredit.appendChild(el('p', null, cat));
    var selesai = el('button', 'plx-pil plx-pil--utama', 'Selesai membaca');
    selesai.type = 'button';
    selesai.addEventListener('click', function () { tutup(true); });
    kredit.appendChild(selesai);
    buku.appendChild(kredit);
  }

  function pasang(b, awal) {
    hals = Array.prototype.slice.call(buku.querySelectorAll('.hal'));
    plx = hals.filter(function (h) { return h.classList.contains('plx'); });
    hals.forEach(function (h) {
      h._b = h.querySelector('.bingkai') || h;
      h._t = h.querySelector('.teks');
      h._auto = h.classList.contains('auto') || h.classList.contains('polos');
      h._lapis = h.classList.contains('berlapis');
      h._fase = Math.random() * 6.28;
    });
    plx.forEach(function (h) {
      h._p = h.querySelector('.panggung');
      h._l = { belakang: h.querySelector('.belakang'), tengah: h.querySelector('.tengah'), depan: h.querySelector('.depan') };
      h._fx = parseFloat(h.dataset.fx) || 0.5;
      h._fy = parseFloat(h.dataset.fy) || 0.5;
    });
    Array.prototype.forEach.call(buku.querySelectorAll('button.spr'), function (btn) {
      btn.addEventListener('animationend', function () { btn.classList.remove('ketuk', btn.dataset.gerak); });
    });
    if (pengamat) pengamat.disconnect();
    pengamat = new IntersectionObserver(function (isi) {
      isi.forEach(function (e) { if (e.isIntersecting) setAktif(hals.indexOf(e.target)); });
    }, { root: buku, threshold: 0.55 });
    hals.forEach(function (h) { pengamat.observe(h); });
    tata();
    awal = jepit(awal || 0, 0, hals.length - 1);
    var h = hals[awal];
    buku.scrollTop = h.offsetTop;
    setAktif(awal);
    Array.prototype.forEach.call(buku.querySelectorAll('img.utama, .panggung img.isi'), function (im) {
      if (!im.complete) im.addEventListener('load', jadwalTata, { once: true });
    });
    if (!berjalan) { berjalan = true; requestAnimationFrame(bingkai); }
    buku.focus({ preventScroll: true });
  }

  // ---------- Ukuran dan tata letak ----------
  function tata() {
    if (!terbuka) return;
    plx.forEach(function (h) {
      var bw = h._b.clientWidth, bh = h._b.clientHeight;
      var st = h._p.style;
      if (h._auto) {
        st.width = bw + 'px'; st.height = bh + 'px'; st.left = '0px'; st.top = '0px';
        h._pw = bw; h._ph = bh;
        h._ruang = { kiri: 0.05 * bw, kanan: 0.05 * bw, atas: 0.05 * bh, bawah: 0.05 * bh };
        return;
      }
      var s = Math.max(bw / LEBAR, bh / TINGGI) * (tegak.matches ? 1.3 : 1.15);
      var pw = LEBAR * s, ph = TINGGI * s;
      var kiri = jepit(bw / 2 - h._fx * pw, bw - pw, 0);
      var atas = jepit(bh / 2 - h._fy * ph, bh - ph, 0);
      st.width = pw + 'px'; st.height = ph + 'px';
      st.left = kiri + 'px'; st.top = atas + 'px';
      h._pw = pw; h._ph = ph;
      h._ruang = {
        kiri: -kiri + 0.04 * pw, kanan: pw - bw + kiri + 0.04 * pw,
        atas: -atas + 0.04 * ph, bawah: ph - bh + atas + 0.04 * ph
      };
    });
    pasKalimat();
    ukur();
    cariLaju();
  }
  var tunda;
  function jadwalTata() { clearTimeout(tunda); tunda = setTimeout(tata, 80); }

  // Satu kalimat satu baris: kecilkan huruf kalau ada baris yang kepanjangan.
  // Kalau huruf sudah terlalu kecil, baris boleh turun supaya tetap terbaca.
  function pasKalimat() {
    hals.forEach(function (h) {
      var t = h._t;
      if (!t || h.classList.contains('polos')) return;
      t.classList.remove('bungkus');
      t.style.fontSize = '';
      var dasar = parseFloat(getComputedStyle(t).fontSize);
      var muat = h._auto ? t.clientWidth : (tegak.matches ? (h.clientWidth - 36) : (h.clientWidth * (parseFloat(t.dataset.lebar) || 0.5)));
      var terlebar = 0;
      t.querySelectorAll('.baris').forEach(function (b) { terlebar = Math.max(terlebar, b.offsetWidth); });
      var minimal = h._auto ? (tegak.matches ? 17 : 16) : 12;
      var ukuran = dasar;
      if (terlebar > muat) ukuran = Math.floor(dasar * muat / terlebar);
      if (ukuran < minimal) { ukuran = minimal; t.classList.add('bungkus'); }
      t.style.fontSize = ukuran + 'px';
      if (h._auto && !tegak.matches) {
        var batas = h.clientHeight * (t.classList.contains('pita') ? 0.42 : 0.86);
        var n = 0;
        // Ukur tinggi isinya saja: kotak teks samping memanjang setinggi layar.
        var tinggiIsi = function () { var j = 0; Array.prototype.forEach.call(t.children, function (c) { j += c.offsetHeight; }); return j; };
        while (tinggiIsi() > batas && ukuran > 12 && n < 30) {
          ukuran -= 1; n++;
          t.classList.add('bungkus');
          t.style.fontSize = ukuran + 'px';
        }
      }
    });
  }

  function ukur() {
    buku.style.setProperty('--W', buku.clientWidth + 'px');
    buku.style.setProperty('--H', buku.clientHeight + 'px');
    hals.forEach(function (h) {
      h.style.setProperty('--h', h.offsetHeight + 'px');
      h._x = h.offsetLeft; h._y = h.offsetTop; h._tinggi = h.offsetHeight;
    });
  }

  function laju(e) { return e ? (parseFloat(getComputedStyle(e).getPropertyValue('--k')) || 0) : 0; }
  function cariLaju() {
    hals.forEach(function (h) {
      if (h._t) h._kt = laju(h._t);
      if (h._l) h._k = { belakang: laju(h._l.belakang), tengah: laju(h._l.tengah), depan: laju(h._l.depan) };
    });
  }

  function miring(e, x, y) { if (e) e.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)'; }

  function bingkai(t) {
    if (!terbuka) { berjalan = false; return; }
    requestAnimationFrame(bingkai);
    tx += (px - tx) * 0.07; ty += (py - ty) * 0.07;
    var gerak = tenang.matches ? 0 : 1;
    var ayun = Math.sin(t / 2600) * gerak, ayun2 = Math.cos(t / 3300) * gerak;
    var tg = tegak.matches;
    var H = buku.clientHeight, sy = buku.scrollTop;

    hals.forEach(function (h) {
      var d = h._y - sy;
      if (Math.abs(d) >= (H + h._tinggi) * 1.2) return;
      if (!lewatCss) {
        if (h._t) {
          h._t.style.translate = '0 ' + (d * h._kt).toFixed(1) + 'px';
          if (!tg) h._t.style.opacity = jepit(1 - Math.max(0, Math.abs(d / H) - 0.05) * 1.6, 0, 1).toFixed(3);
        }
        if (h._l) ['belakang', 'tengah', 'depan'].forEach(function (n) {
          if (!h._l[n]) return;
          h._l[n].style.translate = '0 ' + (d * h._k[n]).toFixed(1) + 'px';
        });
      }
      if (!h._l) return;
      // Gerak kecil dari kursor dan angin, di atas gerak geser.
      // Dengan giroskop geraknya dibuat lebih terasa, sama seperti Mode Parallax buku lain.
      // Giroskop dibuat lebih kuat supaya kemiringan HP benar-benar terasa.
      var kuat = pakaiGiro ? 0.05 : 0.012;
      var Rx = kuat * h._pw, Ry = kuat * h._ph, r = h._ruang;
      var bx = -(tx * 0.8 + ayun * 0.4) * Rx, by = -(ty * 0.6 + ayun2 * 0.3) * Ry;
      bx = jepit(bx, -r.kanan, r.kiri);
      by = jepit(by, -r.bawah, r.atas);
      miring(h._l.belakang, bx, by);
      if (h._auto) miring(h._l.tengah, (tx * 0.35 + ayun * 0.2) * Rx, (ty * 0.25 + ayun2 * 0.15) * Ry);
      if (h._lapis) {
        var hb = Math.sin(t / 1900 + h._fase) * gerak;
        miring(h._l.depan, (tx * 1.3 + ayun * 0.7) * Rx, (ty * 0.9 + ayun2 * 0.5 + hb * 0.45) * Ry);
      }
      else miring(h._l.tengah, ayun * 0.05 * Rx, 0);
      if (!h._auto) miring(h._l.depan, (tx * 1.2 + ayun * 0.5) * Rx, (ty * 0.8 + ayun2 * 0.4) * Ry);
    });
  }

  function setAktif(i) {
    if (i < 0) return;
    sekarang = i;
    hals.forEach(function (h, j) { h.classList.toggle('aktif', j === i); });
    hitung.textContent = 'Halaman ' + (i + 1) + ' dari ' + hals.length;
    panahKiri.disabled = i <= 0;
  }

  function ke(i) {
    if (!hals.length) return;
    // Sesudah halaman terakhir ada catatan sumber dan tombol selesai.
    var tujuan = i >= hals.length ? buku.querySelector('.kredit') : hals[jepit(i, 0, hals.length - 1)];
    if (!tujuan) return;
    buku.scrollTo({ top: tujuan.offsetTop, behavior: 'smooth' });
  }

  // ---------- Benda yang bisa diketuk (halaman buatan tangan) ----------
  // Suara dimuat duluan dan diputar lewat Web Audio, jadi bunyinya langsung keluar saat diketuk.
  var AC = window.AudioContext || window.webkitAudioContext;
  var konteks = null, mentah = {}, siap = {}, cadangan = {};
  function muatSuara() {
    Object.keys(SUARA).forEach(function (n) {
      if (mentah[n] || !window.fetch) return;
      mentah[n] = fetch(SUARA[n]).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).catch(function () { return null; });
    });
  }
  function olah(n) {
    if (siap[n] || !konteks || !mentah[n]) return;
    siap[n] = mentah[n].then(function (buf) {
      if (!buf) return null;
      return new Promise(function (ok) { konteks.decodeAudioData(buf.slice(0), ok, function () { ok(null); }); });
    });
  }
  function bangunkan() {
    if (!AC || !buku || !buku.querySelector('button.spr')) return;
    if (!konteks) { try { konteks = new AC(); } catch (e) { konteks = null; return; } Object.keys(SUARA).forEach(olah); }
    if (konteks.state === 'suspended') konteks.resume();
  }
  function bunyiBiasa(n) {
    var a = cadangan[n];
    if (!a) { a = cadangan[n] = new Audio(SUARA[n]); a.preload = 'auto'; }
    try { a.currentTime = 0; var p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) { /* suara belum ada */ }
  }
  function bunyi(nama) {
    if (!SUARA[nama]) return;
    bangunkan();
    if (!konteks || !siap[nama]) { bunyiBiasa(nama); return; }
    siap[nama].then(function (b) {
      if (!b) { bunyiBiasa(nama); return; }
      var s = konteks.createBufferSource(); s.buffer = b;
      s.connect(konteks.destination); s.start(0);
    });
  }

  // Bagian gambar yang diketuk harus benar-benar ada isinya (bukan bagian transparan).
  var peta = new WeakMap();
  function petaAlfa(img) {
    if (peta.has(img)) return peta.get(img);
    var hasil = null;
    try {
      var w = Math.max(1, Math.round(img.naturalWidth / 4)), hh = Math.max(1, Math.round(img.naturalHeight / 4));
      var c = document.createElement('canvas'); c.width = w; c.height = hh;
      var g = c.getContext('2d'); g.drawImage(img, 0, 0, w, hh);
      hasil = { w: w, h: hh, d: g.getImageData(0, 0, w, hh).data };
    } catch (e) { hasil = null; }
    peta.set(img, hasil);
    return hasil;
  }
  function kena(btn, x, y) {
    var img = btn.querySelector('img');
    if (!img || !img.complete) return true;
    var r = img.getBoundingClientRect();
    var cocok = getComputedStyle(img).objectFit;
    if ((cocok === 'cover' || cocok === 'contain') && img.naturalWidth) {
      var sk = (cocok === 'cover' ? Math.max : Math.min)(r.width / img.naturalWidth, r.height / img.naturalHeight);
      var lw = img.naturalWidth * sk, lh = img.naturalHeight * sk;
      r = { left: r.left + (r.width - lw) / 2, top: r.top + (r.height - lh) / 2, width: lw, height: lh };
      r.right = r.left + lw; r.bottom = r.top + lh;
    }
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
    var m = petaAlfa(img);
    if (!m) return true;
    var ix = Math.floor((x - r.left) / r.width * m.w), iy = Math.floor((y - r.top) / r.height * m.h);
    for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
      var xx = jepit(ix + dx, 0, m.w - 1), yy = jepit(iy + dy, 0, m.h - 1);
      if (m.d[(yy * m.w + xx) * 4 + 3] > 40) return true;
    }
    return false;
  }
  function jalankan(btn) {
    var jenis = btn.dataset.gerak;
    btn.classList.remove('ketuk', jenis);
    void btn.offsetWidth;
    btn.classList.add('ketuk', jenis);
    bunyi(btn.dataset.suara);
  }
  function ketukBenda(e) {
    var btn = e.target.closest && e.target.closest('button.spr');
    if (!btn) return;
    if (e.detail === 0 || kena(btn, e.clientX, e.clientY)) { jalankan(btn); return; }
    var tumpuk = document.elementsFromPoint(e.clientX, e.clientY);
    for (var i = 0; i < tumpuk.length; i++) {
      var b = tumpuk[i].closest && tumpuk[i].closest('button.spr');
      if (b && b !== btn && kena(b, e.clientX, e.clientY)) { jalankan(b); return; }
    }
  }

  // ---------- Giroskop (sama seperti js/mode-parallax.js) ----------
  // Posisi HP saat mode dibuka jadi titik tengah, lalu ikut pelan kalau HP lama dipegang di sudut lain.
  var g0 = null, b0 = null, pakaiGiro = false;
  function miringHP(e) {
    if (!terbuka || e.gamma == null || e.beta == null) return;
    var sudut = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    var x = e.gamma, y = e.beta;
    if (sudut === 90) { x = e.beta; y = -e.gamma; }
    else if (sudut === -90 || sudut === 270) { x = -e.beta; y = e.gamma; }
    if (g0 === null) { g0 = x; b0 = y; }
    g0 += (x - g0) * 0.004; b0 += (y - b0) * 0.004;
    pakaiGiro = true;
    px = jepit((x - g0) / 12, -1, 1);
    py = jepit((y - b0) / 12, -1, 1);
  }
  // iPhone minta izin dulu untuk membaca kemiringan, dan izinnya harus diminta saat tombol diketuk.
  function mintaIzinGiro() {
    var D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') D.requestPermission().catch(function () {});
  }

  // ---------- Buka dan tutup ----------
  function buka(b, halamanAwal, kembali) {
    if (!boleh(b)) return;
    mintaIzinGiro();
    g0 = null; b0 = null; pakaiGiro = false; px = 0; py = 0;
    window.addEventListener('deviceorientation', miringHP, { passive: true });
    siapkanLayar();
    var no = ++giliran;
    bukuIni = b; saatTutup = kembali;
    judulEl.textContent = b.judul;
    hitung.textContent = '';
    buku.textContent = '';
    hals = []; plx = [];
    memuat.hidden = false;
    layar.classList.remove('lihat-asli');
    tombolAsli.setAttribute('aria-pressed', 'false');
    layar.setAttribute('aria-label', 'Mode parallax: ' + b.judul);
    document.documentElement.classList.add('plx-buka');
    terbuka = true;
    if (layar.showModal) { if (!layar.open) layar.showModal(); } else layar.setAttribute('open', '');
    if (BUATAN_TANGAN[b.id]) muatSuara();
    Promise.all([
      muatBuatanTangan(b),
      Promise.all(b.halaman.map(function (h) { return ukurGambar(gambarHal(h)); })),
      muatIndeksLapis()
    ]).then(function (hasil) {
      if (no !== giliran || !terbuka) return;
      memuat.hidden = true;
      lapisIni = (hasil[2] && hasil[2][b.id]) || {};
      bangun(b, hasil[0], hasil[1]);
      pasang(b, halamanAwal);
    });
  }

  function tutup(tamat) {
    if (!terbuka) return;
    terbuka = false;
    giliran++;
    var hal = sekarang, total = bukuIni ? bukuIni.halaman.length : 0;
    if (pengamat) pengamat.disconnect();
    window.removeEventListener('deviceorientation', miringHP);
    if (layar.open && layar.close) layar.close(); else layar.removeAttribute('open');
    document.documentElement.classList.remove('plx-buka');
    buku.textContent = '';
    hals = []; plx = [];
    var fungsi = saatTutup;
    saatTutup = null;
    if (fungsi) fungsi(tamat ? total : hal, !!tamat);
  }

  // Di HP, bilah alamat browser muncul-hilang waktu digeser dan itu memicu resize.
  // Halaman hanya dikembalikan ke posisinya kalau lebar layar berubah (HP diputar),
  // supaya geseran tidak ditarik balik ke halaman yang sama.
  var tungguUkur, lebarTadi = window.innerWidth;
  window.addEventListener('resize', function () {
    if (!terbuka) return;
    clearTimeout(tungguUkur);
    tungguUkur = setTimeout(function () {
      var diputar = window.innerWidth !== lebarTadi;
      lebarTadi = window.innerWidth;
      tata();
      if (diputar) ke(sekarang);
    }, 120);
  });
  tegak.addEventListener('change', function () { if (terbuka) { tata(); ke(sekarang); } });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (terbuka) tata(); });

  window.Paralaks = { boleh: boleh, buka: buka, tutup: tutup };
})();
