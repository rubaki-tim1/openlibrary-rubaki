/* =========================================================
   RUBAKI · js/selesai.js (bagian "Selesai baca!" di halaman Membaca)
   Muncul setelah pembaca sampai di halaman Tamat. Isinya:
     1. Urutkan cerita: 4 potongan dari buku itu diacak, pembaca menyusunnya lagi.
     2. Lengkapi kalimat: 3 kalimat dari buku itu, masing-masing hilang satu kata.
     3. Review: bintang 1-5, perasaan, satu kalimat (boleh kosong), lalu nama untuk papan skor.
   Soal dibuat otomatis dari teks halaman (sheet "Halaman"), tim tidak perlu menulis soal.
   Buku yang halamannya cuma gambar memakai gambar halaman untuk urutkan cerita,
   tanpa lengkapi kalimat.

   Papan skor dan review
   - Dikirim ke Apps Script (lihat apps-script/README.md). Alamatnya ditaruh di SKOR_URL.
   - Selama SKOR_URL masih kosong atau Apps Script tidak bisa dihubungi, skor disimpan
     di browser ini saja, jadi bagian ini tetap bisa dipakai.
   - Seperti Kahoot/Quizizz: tanpa login, boleh main lagi pakai nama lain.
   - Kalimat review tidak ditampilkan di situs; tim mengeceknya di sheet.

   Dipanggil dari js/detail.js: SelesaiBaca.siapkan(buku) saat buku dimuat,
   SelesaiBaca.tampilkan() saat pembaca sampai di halaman Tamat.
   ========================================================= */
(function () {
  /* Tempel alamat Web App Apps Script di sini (berakhiran /exec). Kosong = simpan di browser saja. */
  const SKOR_URL = "";

  /* mode lomba Hari Lahir RUBAKI (js/lomba-pemain.js): skor juga dikirim ke layar depan */
  const lomba = () => !!(window.LombaPemain && window.LombaPemain.aktif);
  const kabar = (nama, detail) => document.dispatchEvent(new CustomEvent(nama, { detail }));

  const RASA = ["Senang", "Seru", "Lucu", "Terharu", "Penasaran", "Biasa saja"];
  const POIN = 10;

  /* suara ala game (marimba kayu, sama dengan Arena) */
  const bunyi = (nama, vol) => { try { const a = new Audio(`audio/sfx/${nama}.mp3`); a.volume = vol || 0.5; a.play().catch(() => {}); } catch (e) { /* tanpa suara */ } };
  const ketuk = () => bunyi(`ketuk-${1 + (Math.random() * 3 | 0)}`, 0.35);
  const gerakPelan = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const acak = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };

  /* ---------- Membuat soal dari halaman buku ---------- */
  /* halaman penutup (tentang buku, hak cipta, penerbit) tidak dipakai untuk soal */
  const BELAKANG = /^(tentang buku ini|mengenal lebih dekat|judul:|penulis|cerita ini|buku ini)|https?:|lisensi|penerjemah|ilustrator|\bthe\b|©|hak cipta|<span|yayasan|pembuat cerita|diterjemahkan/i;
  const KATA_LEMAH = new Set(["yang", "dengan", "untuk", "tidak", "sudah", "akan", "juga", "dari", "pada", "dalam", "mereka", "kalian", "kamu", "saya", "sangat", "lebih", "karena", "tetapi", "namun", "lalu", "kemudian", "sambil", "ketika", "setelah", "sebelum", "agar", "bisa", "harus", "masih", "semua", "sekali", "begitu", "itulah", "inilah"]);

  const rapikan = (t) => String(t || "").replace(/\s+/g, " ").trim();
  const kalimat = (t) => (t.match(/[^.!?…]+[.!?…]*/g) || []).map((s) => s.trim()).filter(Boolean);
  const kataKunci = (k) => (k.match(/[A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)?/g) || [])
    .filter((w, i) => w.length >= 4 && i > 0 && !KATA_LEMAH.has(w.toLowerCase()));

  function potongan(t) {
    let s = "";
    for (const k of kalimat(t)) { if ((s + " " + k).length > 150 && s) break; s = (s + " " + k).trim(); }
    if (s.length > 160) s = s.slice(0, 157).replace(/\s+\S*$/, "") + "…";
    return s;
  }

  /* halaman isi cerita: { teks, gambar }, tanpa halaman penutup */
  function halamanCerita(buku) {
    return (buku.halaman || [])
      .map((h) => (typeof h === "string" ? { teks: rapikan(h), gambar: "" } : { teks: rapikan(h.teks), gambar: h.gambar || "" }))
      .filter((h) => (h.teks.length >= 12 && !BELAKANG.test(h.teks)) || (!h.teks && h.gambar));
  }

  function soalUrut(hal) {
    const pakaiTeks = hal.filter((h) => h.teks).length >= 4;
    const calonSemua = hal.filter((h) => (pakaiTeks ? h.teks : h.gambar));
    if (calonSemua.length < 4) return [];
    const pilih = [];
    for (let q = 0; q < 4; q++) {
      const a = Math.floor(calonSemua.length * q / 4);
      const b = Math.max(a + 1, Math.floor(calonSemua.length * (q + 1) / 4));
      const calon = [];
      for (let i = a; i < b; i++) if (!pakaiTeks || potongan(calonSemua[i].teks).split(" ").length >= 7) calon.push(i);
      pilih.push(calon.length ? calon[Math.random() * calon.length | 0] : a + (Math.random() * (b - a) | 0));
    }
    return pilih.map((i, n) => pakaiTeks
      ? { teks: potongan(calonSemua[i].teks), posisi: n }
      : { gambar: calonSemua[i].gambar, posisi: n });
  }

  function soalLengkapi(hal) {
    const teks = hal.map((h) => h.teks).filter(Boolean);
    const kosakata = [...new Set(teks.flatMap((t) => kataKunci(t).map((w) => w.toLowerCase())))];
    const calon = acak(teks.flatMap((t) => kalimat(t)).filter((k) => k.length >= 25 && k.length <= 140 && kataKunci(k).length));
    const isi = [], dipakai = new Set();
    for (const k of calon) {
      if (isi.length === 3) break;
      const jawab = kataKunci(k).sort((x, y) => y.length - x.length)[0];
      const kecil = jawab.toLowerCase();
      if (dipakai.has(kecil)) continue;
      const mirip = kosakata.filter((w) => w !== kecil && Math.abs(w.length - jawab.length) <= 3 && !k.toLowerCase().includes(w));
      const awalan = kecil.slice(0, 2);
      const pengecoh = [...acak(mirip.filter((w) => w.startsWith(awalan))), ...acak(mirip.filter((w) => !w.startsWith(awalan)))].slice(0, 2);
      if (pengecoh.length < 2) continue;
      dipakai.add(kecil);
      const pos = k.indexOf(jawab);
      isi.push({ depan: k.slice(0, pos), belakang: k.slice(pos + jawab.length), jawab: kecil, opsi: acak([kecil, ...pengecoh]) });
    }
    return isi.length === 3 ? isi : [];
  }

  /* ---------- Papan skor ---------- */
  const lokal = {
    kunci: (id) => "selesai-" + id,
    ambil: (id) => simpan.ambil("selesai-" + id, { skor: {}, review: [] }),
    kirim(data) {
      const d = this.ambil(data.buku);
      const k = data.nama.toLowerCase();
      if (!d.skor[k] || d.skor[k].s < data.skor) d.skor[k] = { n: data.nama, s: data.skor };
      d.review.push({ b: data.bintang, r: data.rasa });
      simpan.taruh(this.kunci(data.buku), d);
    },
    papan(id) {
      const d = this.ambil(id);
      const rasa = {};
      d.review.forEach((r) => { if (r.r) rasa[r.r] = (rasa[r.r] || 0) + 1; });
      return {
        skor: Object.values(d.skor).sort((a, b) => b.s - a.s).slice(0, 10).map((r) => ({ nama: r.n, skor: r.s })),
        review: {
          jumlah: d.review.length,
          rata: d.review.length ? d.review.reduce((s, r) => s + r.b, 0) / d.review.length : 0,
          rasa: (Object.entries(rasa).sort((a, b) => b[1] - a[1])[0] || [""])[0]
        }
      };
    }
  };

  async function kirimSkor(data) {
    if (!SKOR_URL) { lokal.kirim(data); return { online: false }; }
    try {
      /* text/plain supaya browser tidak mengirim preflight CORS yang ditolak Apps Script */
      const res = await fetch(SKOR_URL, { method: "POST", body: JSON.stringify(data) });
      const hasil = await res.json();
      if (!hasil.ok) throw new Error(hasil.pesan || "ditolak");
      return { online: true };
    } catch (err) {
      lokal.kirim(data);
      return { online: false, gagal: true };
    }
  }

  async function ambilPapan(id, online) {
    if (SKOR_URL && online) {
      try {
        const res = await fetch(SKOR_URL + "?buku=" + encodeURIComponent(id));
        const hasil = await res.json();
        if (hasil.ok) return hasil;
      } catch { /* jatuh ke papan lokal */ }
    }
    return lokal.papan(id);
  }

  /* ---------- Tampilan ---------- */
  let buku = null, main = null, bagian = null;

  function langkah(n) {
    $$("[data-sb-langkah]", bagian).forEach((s) => {
      const tampil = +s.dataset.sbLangkah === n;
      s.hidden = !tampil;
      if (tampil) { s.classList.remove("sb-masuk"); void s.offsetWidth; s.classList.add("sb-masuk"); }
    });
    if (n === 4) bunyi("hore", 0.6);
    $$(".sb-jejak li", bagian).forEach((li) => {
      const l = +li.dataset.l;
      li.classList.toggle("is-aktif", l === n);
      li.classList.toggle("is-beres", l < n || n === 4);
      if (l === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    const h = $(`[data-sb-langkah="${n}"] h3`, bagian);
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    bagian.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }

  function mulaiMain() {
    const hal = halamanCerita(buku);
    main = { urut: soalUrut(hal), isi: soalLengkapi(hal), urutanKu: [], skorUrut: 0, skorIsi: 0, dijawab: 0, bintang: 0, rasa: "" };
    let nomor = 0;
    $$(".sb-jejak li", bagian).forEach((li) => {
      const l = +li.dataset.l;
      li.hidden = (l === 1 && !main.urut.length) || (l === 2 && !main.isi.length);
      if (!li.hidden) $("b", li).textContent = ++nomor;
    });
    gambarUrut();
    gambarLengkapi();
    gambarReview();
    kabar("rubaki:kuis", { jumlah: main.urut.length + main.isi.length });
    if (lomba() && !main.urut.length && !main.isi.length) return selesaiLomba();
    langkah(main.urut.length ? 1 : main.isi.length ? 2 : 3);
  }
  const lanjutDari = (n) => (n === 1 && main.isi.length ? 2 : 3);
  function lanjut(n) {
    const ke = lanjutDari(n);
    if (ke === 3 && lomba()) return selesaiLomba();
    langkah(ke);
  }

  /* saat lomba: tanpa review, langsung ke hasil, dan layar depan diberi tahu */
  function selesaiLomba() {
    const nama = window.LombaPemain.nama || "Kamu";
    const skor = main.skorUrut + main.skorIsi;
    kabar("rubaki:selesai", { skor });
    gambarHasil({ nama, skor, bintang: 0 }, { skor: [], review: { jumlah: 0 } }, { online: true });
    $("#sbMaks").textContent = "Kamu sampai di puncak! Lihat layar depan untuk tahu posisimu.";
    $$("#sbRincian li").forEach((li) => { if (/Review/.test(li.textContent)) li.remove(); });
    $("#sbUlang").hidden = true;
    $("#sbGantiNama").hidden = true;
    const papan = $(".sb-papan", bagian);
    if (papan) papan.hidden = true;
    langkah(4);
  }

  function gambarUrut() {
    const ul = $("#sbPotong");
    ul.textContent = "";
    $("#sbUmpan1").textContent = "";
    $("#sbLanjut1").hidden = true;
    $("#sbCekUrut").hidden = false;
    main.urutSelesai = false;
    ul.classList.toggle("sb-potongan--gambar", main.urut.some((p) => p.gambar));
    acak(main.urut).forEach((p) => {
      const li = el("li");
      const b = el("button", "sb-potong" + (p.gambar ? " sb-potong--gambar" : ""));
      b.type = "button";
      const nomor = el("i");
      const isi = el("span");
      if (p.gambar) {
        const img = el("img");
        img.src = p.gambar;
        img.alt = "Gambar halaman dari buku ini";
        img.loading = "lazy";
        isi.append(img);
      } else isi.textContent = p.teks;
      b.append(nomor, isi);
      b.addEventListener("click", () => {
        if (main.urutSelesai) return;
        const ada = main.urutanKu.indexOf(p);
        if (ada >= 0) main.urutanKu.splice(ada, 1); else main.urutanKu.push(p);
        ketuk();
        segarUrut();
      });
      p.tombol = b; p.nomor = nomor; p.isi = isi;
      li.append(b);
      ul.append(li);
    });
    segarUrut();
  }

  function segarUrut() {
    main.urut.forEach((p) => {
      const i = main.urutanKu.indexOf(p);
      p.nomor.textContent = i >= 0 ? i + 1 : "";
      p.tombol.classList.toggle("is-dipilih", i >= 0);
      p.tombol.setAttribute("aria-label", (i >= 0 ? "Urutan " + (i + 1) + ": " : "Belum diurutkan: ") + (p.teks || "gambar halaman"));
    });
    $("#sbCekUrut").disabled = main.urutSelesai || main.urutanKu.length !== main.urut.length;
  }

  function cekUrut() {
    /* sekali dicek, urutan dikunci: tombol tidak bisa diketuk lagi (skor tidak bertambah dua kali) */
    const tombolCek = $("#sbCekUrut");
    if (main.urutSelesai || tombolCek.disabled) return;
    main.urutSelesai = true;
    tombolCek.disabled = true;
    let benar = 0;
    /* setelah dicek: kotak meluncur ke urutan yang benar, nomornya jadi nomor yang benar,
       dan kotak yang tadinya salah tempat diberi tahu ditaruh di urutan ke berapa */
    const ul = $("#sbPotong");
    const awal = new Map(main.urut.map((p) => [p, p.tombol.getBoundingClientRect()]));
    main.urutanKu.forEach((p, i) => {
      const ok = p.posisi === i;
      if (ok) benar++;
      p.tombol.classList.add(ok ? "is-benar" : "is-salah");
      p.tombol.disabled = true;
      p.nomor.textContent = p.posisi + 1;
      p.isi.append(el("small", "", ok ? "Tepat!" : "Tadi kamu taruh di urutan ke-" + (i + 1)));
    });
    main.urut.slice().sort((a, b) => a.posisi - b.posisi).forEach((p) => ul.append(p.tombol.parentNode));
    if (!gerakPelan()) main.urut.forEach((p, k) => {
      const a = awal.get(p), b = p.tombol.getBoundingClientRect();
      p.tombol.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }],
        { duration: 520, delay: k * 60, easing: "cubic-bezier(.3, 1.2, .5, 1)", fill: "backwards" });
    });
    bunyi(benar >= 3 ? "benar" : "salah", 0.5);
    main.skorUrut = benar * POIN;
    kabar("rubaki:jawab", { n: main.urut.length, poin: main.skorUrut });
    const u = $("#sbUmpan1");
    u.textContent = benar === 4 ? `Urutannya pas semua! +${main.skorUrut}` : `${benar} dari 4 di tempat yang benar. +${main.skorUrut}`;
    u.className = "sb-umpan " + (benar >= 2 ? "is-ok" : "is-no");
    $("#sbCekUrut").hidden = true;
    $("#sbLanjut1").hidden = false;
  }

  function gambarLengkapi() {
    const w = $("#sbSoal");
    w.textContent = "";
    $("#sbLanjut2").hidden = true;
    main.isi.forEach((s, n) => {
      const kotak = el("div", "sb-soal");
      const p = el("p");
      const lubang = el("span", "sb-lubang", "____");
      p.append(document.createTextNode(`${n + 1}. ${s.depan}`), lubang, document.createTextNode(s.belakang));
      const opsi = el("div", "sb-opsi");
      opsi.setAttribute("role", "group");
      opsi.setAttribute("aria-label", `Pilihan kata untuk kalimat ${n + 1}`);
      s.opsi.forEach((o) => {
        const b = el("button", "", o);
        b.type = "button";
        b.addEventListener("click", () => {
          const ok = o === s.jawab;
          $$("button", opsi).forEach((x) => {
            x.disabled = true;
            if (x.textContent === s.jawab) x.classList.add("is-benar");
            else if (x === b) x.classList.add("is-salah");
          });
          lubang.textContent = s.jawab;
          lubang.classList.add(ok ? "is-ok" : "is-no");
          bunyi(ok ? "benar" : "salah", 0.5);
          $$("button", opsi).forEach((x) => { if (!x.classList.contains("is-benar") && !x.classList.contains("is-salah")) x.classList.add("is-redup"); });
          if (ok) main.skorIsi += POIN;
          main.dijawab++;
          kabar("rubaki:jawab", { n: 1, poin: ok ? POIN : 0 });
          if (main.dijawab === main.isi.length) $("#sbLanjut2").hidden = false;
        });
        opsi.append(b);
      });
      kotak.append(p, opsi);
      w.append(kotak);
    });
  }

  function gambarReview() {
    const bw = $("#sbBintang");
    bw.textContent = "";
    for (let i = 1; i <= 5; i++) {
      const b = el("button", "", "★");
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-label", i + " bintang");
      b.addEventListener("click", () => { main.bintang = i; segarBintang(); $("#sbErr").textContent = ""; });
      bw.append(b);
    }
    segarBintang();
    const rw = $("#sbRasa");
    rw.textContent = "";
    RASA.forEach((r) => {
      const b = el("button", "", r);
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => {
        main.rasa = main.rasa === r ? "" : r;
        $$("button", rw).forEach((x) => x.setAttribute("aria-pressed", String(x.textContent === main.rasa)));
      });
      rw.append(b);
    });
    $("#sbKalimat").value = "";
    $("#sbHitung").textContent = "0/120";
    $("#sbNama").value = simpan.ambil("nama-main", "");
    $("#sbErr").textContent = "";
    $("#sbKirim").disabled = false;
  }

  function segarBintang() {
    $$("#sbBintang button").forEach((b, i) => {
      b.classList.toggle("is-nyala", i < main.bintang);
      b.setAttribute("aria-checked", String(i + 1 === main.bintang));
    });
  }

  async function kirim() {
    const nama = $("#sbNama").value.trim().replace(/\s+/g, " ");
    const err = $("#sbErr");
    if (!main.bintang) { err.textContent = "Pilih bintangnya dulu, ya."; return; }
    if (!/^[\p{L}\p{N} ]{2,16}$/u.test(nama)) { err.textContent = "Isi namamu: 2 sampai 16 huruf atau angka."; $("#sbNama").focus(); return; }
    err.textContent = "";
    simpan.taruh("nama-main", nama);
    const tombol = $("#sbKirim");
    tombol.disabled = true;
    tombol.textContent = "Mengirim…";
    const data = {
      buku: buku.id, nama,
      urut: main.skorUrut, lengkapi: main.skorIsi, skor: main.skorUrut + main.skorIsi,
      bintang: main.bintang, rasa: main.rasa,
      kalimat: $("#sbKalimat").value.trim().slice(0, 120)
    };
    const hasil = await kirimSkor(data);
    tombol.textContent = "Kirim skor & review";
    const papan = await ambilPapan(buku.id, hasil.online);
    gambarHasil(data, papan, hasil);
    langkah(4);
  }

  function gambarHasil(data, papan, hasil) {
    const maks = main.urut.length * POIN + main.isi.length * POIN;
    $("#sbNamaHasil").textContent = data.nama;
    $("#sbTotal").textContent = data.skor;
    $("#sbMaks").textContent = maks ? `dari ${maks} poin untuk buku ini` : "Terima kasih sudah memberi review!";
    const rin = $("#sbRincian");
    rin.textContent = "";
    const baris = [];
    if (main.urut.length) baris.push(["Urutkan cerita", `${main.skorUrut}/${main.urut.length * POIN}`]);
    if (main.isi.length) baris.push(["Lengkapi kalimat", `${main.skorIsi}/${main.isi.length * POIN}`]);
    baris.push(["Review", `${data.bintang} bintang`]);
    baris.forEach(([a, b]) => { const li = el("li"); li.append(el("span", "", a), el("b", "", b)); rin.append(li); });

    const ol = $("#sbPapan");
    ol.textContent = "";
    const k = data.nama.toLowerCase();
    papan.skor.forEach((r) => {
      const li = el("li", String(r.nama).toLowerCase() === k ? "is-aku" : "");
      li.append(el("span", "", r.nama), el("b", "", r.skor));
      ol.append(li);
    });
    if (!papan.skor.length) ol.append(el("li", "", "Belum ada skor."));
    const rv = papan.review;
    $("#sbRangkum").textContent = rv.jumlah
      ? `Rata-rata ${rv.rata.toFixed(1).replace(".", ",")} bintang dari ${rv.jumlah} pembaca${rv.rasa ? `. Paling banyak merasa ${rv.rasa.toLowerCase()}.` : "."}`
      : "";
    $("#sbCatatan").textContent = hasil.online ? ""
      : hasil.gagal ? "Papan skor online sedang tidak bisa dihubungi, jadi skormu disimpan di browser ini dulu."
      : "Papan skor ini masih tersimpan di browser ini saja.";
  }

  /* ---------- Dipanggil dari detail.js ---------- */
  function siapkan(b) {
    buku = b;
    bagian = $("#selesaiBaca");
    if (!bagian || bagian.dataset.siap) return;
    bagian.dataset.siap = "1";
    $("#sbMulai").addEventListener("click", mulaiMain);
    $("#sbCekUrut").addEventListener("click", cekUrut);
    $("#sbLanjut1").addEventListener("click", () => lanjut(1));
    $("#sbLanjut2").addEventListener("click", () => lanjut(2));
    $("#sbKalimat").addEventListener("input", (e) => { $("#sbHitung").textContent = e.target.value.length + "/120"; });
    $("#sbKirim").addEventListener("click", kirim);
    $("#sbUlang").addEventListener("click", mulaiMain);
    $("#sbGantiNama").addEventListener("click", () => { simpan.taruh("nama-main", ""); mulaiMain(); });
  }

  function tampilkan(gulir) {
    if (!bagian || !buku) return;
    const pertama = bagian.hidden;
    bagian.hidden = false;
    $("#sbJudulBuku").textContent = buku.judul;
    /* saat lomba kuis langsung dimulai begitu buku tamat */
    if (lomba() && pertama) {
      const chip = $('[data-l="3"]', bagian);
      if (chip) chip.style.display = "none";
      mulaiMain();
      gulir = true;
    }
    if (gulir) bagian.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    return pertama;
  }

  window.SelesaiBaca = { siapkan, tampilkan, _uji: { halamanCerita, soalUrut, soalLengkapi } };
})();
