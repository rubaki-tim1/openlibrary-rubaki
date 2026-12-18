/* =========================================================
   RUBAKI · js/kuis-server.js
   Penghubung lomba kuis live (kuis.html) dan daftar lomba yang sedang dibuka (arena.html) ke Firestore.

   Data (di Firestore menumpang koleksi "sesi", lihat catatan di bawah)
     kuis    { host, jenis: "kuis", paket, status: lobi|soal|hasil|selesai, nomor, mulai, dibuat }
     pemain  { nama, warna, skor, benar, nomor, jawab, masuk }
     papan   papan peringkat main sendiri, skor terbaik per orang
   Pemain cuma bisa menulis dokumennya sendiri. Login tamu Firebase, tanpa layar login.
   ========================================================= */
(function () {
  /* Minggu papan peringkat, dihitung dengan jam perangkat (WIB untuk pemain di Indonesia):
     minggu ISO, mulai Senin 00.00. kode() = "2651" untuk minggu ke-51 tahun 2026. */
  window.MingguPapan = {
    senin(t = new Date()) { const d = new Date(t.getFullYear(), t.getMonth(), t.getDate()); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; },
    kode(t = new Date()) {
      const k = new Date(t.getFullYear(), t.getMonth(), t.getDate());
      k.setDate(k.getDate() + 3 - ((k.getDay() + 6) % 7)); /* Kamis di minggu ini menentukan tahunnya */
      const awal = new Date(k.getFullYear(), 0, 4);
      const ke = 1 + Math.round(((k - awal) / 864e5 - 3 + ((awal.getDay() + 6) % 7)) / 7);
      return String(k.getFullYear() % 100).padStart(2, "0") + String(ke).padStart(2, "0");
    }
  };
  const FIREBASE_JS = ["vendor/firebase/app-compat.js", "vendor/firebase/auth-compat.js", "vendor/firebase/firestore-compat.js"];
  const muatSkrip = (src) => new Promise((ok, gagal) => {
    if (document.querySelector(`script[data-fb="${src}"]`)) return ok();
    const s = document.createElement("script");
    s.src = src; s.dataset.fb = src;
    s.onload = ok;
    s.onerror = () => gagal(new Error("Gagal memuat " + src));
    document.head.append(s);
  });

  let db = null, uid = null, siapJanji = null;
  /* kuis.html?...&tamu=baru: setiap tab jadi pemain baru (login tamu tidak disimpan). Hanya untuk uji coba. */
  const tamuBaru = new URLSearchParams(location.search).get("tamu") === "baru";
  function siap() {
    if (siapJanji) return siapJanji;
    siapJanji = (async () => {
      for (const src of FIREBASE_JS) if (!window.firebase || !firebase.firestore) await muatSkrip(src);
      const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(window.RUBAKI_FIREBASE);
      db = app.firestore();
      if (tamuBaru) await app.auth().setPersistence(firebase.auth.Auth.Persistence.NONE);
      const k = await app.auth().signInAnonymously();
      uid = k.user.uid;
      return uid;
    })();
    siapJanji.catch(() => { siapJanji = null; });
    return siapJanji;
  }
  /* Semua data menumpang di koleksi "sesi" milik lomba Puncak, supaya cukup memakai aturan Firestore
     yang sudah terpasang. Aturan itu hanya mengenal status lobi, main, selesai dan membatasi skor pemain
     sampai 200, jadi:
       sesi/{kode}        jenis "kuis", status lobi|main|selesai, fase soal|hasil (dipakai saat main)
       pemain             skor tetap 0, poin lomba disimpan di "poin"; langkah 0 dan total 20 hanya pemenuh aturan
       papan peringkat    sesi/PP<NAMAGAME> jenis "papan", tiap pemain satu dokumen dengan poin terbaiknya */
  const ref = (kode) => db.collection("sesi").doc(kode);
  const waktu = () => firebase.firestore.FieldValue.serverTimestamp();
  const ms = (t) => (t && t.toMillis ? t.toMillis() : t || null);
  const keSesi = (d) => {
    const x = d.data();
    return { ...x, status: x.status === "main" ? (x.fase || "soal") : x.status, dibuat: ms(x.dibuat) };
  };
  const kePemain = (d) => { const x = d.data(); return { uid: d.id, ...x, skor: x.poin || 0 }; };
  const isiPemain = (nama, warna) => ({ nama, warna, langkah: 0, total: 20, skor: 0, aksesori: [], poin: 0, benar: 0, nomor: -1, jawab: "", masuk: waktu() });

  /* Papan peringkat main sendiri: satu papan sepanjang masa (PP<GAME>) dan satu papan per minggu
     (W<tahun><minggu><GAME>, misalnya W2651EJA). Papan mingguan otomatis mulai kosong tiap Senin,
     tanpa perlu menghapus apa pun dan tanpa mengubah aturan Firestore. */
  const hurufGame = (game) => game.replace(/[^a-z]/gi, "").toUpperCase();
  const kodePapan = (game) => ("PP" + hurufGame(game)).slice(0, 12);
  const kodeMinggu = (game) => ("W" + window.MingguPapan.kode() + hurufGame(game)).slice(0, 12);
  async function siapkanPapan(kode, game) {
    const r = ref(kode);
    const d = await r.get();
    if (!d.exists) { try { await r.set({ host: uid, status: "lobi", jenis: "papan", game, dibuat: waktu() }); } catch { /* sudah dibuat orang lain */ } }
    return r;
  }
  /* skor dikirim ke papan sepanjang masa dan papan minggu ini; yang dikembalikan skor terbaik sepanjang masa */
  async function kirimSkor(game, nama, skor) {
    await siap();
    const [semua] = await Promise.all([kirimKe(kodePapan(game), game, nama, skor), kirimKe(kodeMinggu(game), game, nama, skor).catch(() => skor)]);
    return semua;
  }
  async function kirimKe(kode, game, nama, skor) {
    const r = (await siapkanPapan(kode, game)).collection("pemain").doc(uid);
    const lama = await r.get();
    if (lama.exists) {
      const p = lama.data();
      if ((p.poin || 0) >= skor && p.nama === nama) return p.poin;
      const terbaik = Math.max(p.poin || 0, skor);
      if (p.nama === nama) { await r.update({ poin: terbaik, waktu: waktu() }); return terbaik; }
      await r.delete(); /* ganti nama: aturan tidak mengizinkan nama diubah, jadi dibuat ulang */
      await r.set({ ...isiPemain(nama, "oranye"), poin: terbaik });
      return terbaik;
    }
    await r.set({ ...isiPemain(nama, "oranye"), poin: skor });
    return skor;
  }
  async function ambilPapan(game, n = 10, minggu = false) {
    await siap();
    const q = await ref(minggu ? kodeMinggu(game) : kodePapan(game)).collection("pemain").orderBy("poin", "desc").limit(n).get();
    return q.docs.map((d) => ({ uid: d.id, nama: d.data().nama, skor: d.data().poin || 0 }));
  }

  window.KuisServer = {
    siap,
    kirimSkor, ambilPapan,
    get uid() { return uid; },
    async buka(kode, paket, atur) {
      await siap();
      await ref(kode).set({ host: uid, jenis: "kuis", paket, atur: atur || "", status: "lobi", fase: "", nomor: -1, mulai: null, dibuat: waktu() });
    },
    async ambil(kode) {
      await siap();
      const d = await ref(kode).get();
      return d.exists && d.data().jenis === "kuis" ? keSesi(d) : null;
    },
    async ubah(kode, data) {
      await siap();
      const isi = { ...data };
      if (isi.status === "soal" || isi.status === "hasil") { isi.fase = isi.status; isi.status = "main"; }
      await ref(kode).update(isi);
    },
    pantau(kode, f) {
      return ref(kode).onSnapshot((d) => d.exists && f(keSesi(d)));
    },
    pantauPemain(kode, f) {
      return ref(kode).collection("pemain").onSnapshot((q) => f(q.docs.map(kePemain)));
    },
    async gabung(kode, nama, warna) {
      await siap();
      const r = ref(kode).collection("pemain").doc(uid);
      const ada = await r.get();
      if (ada.exists) return kePemain(ada);
      await r.set(isiPemain(nama, warna));
      return kePemain(await r.get());
    },
    async aku(kode) {
      await siap();
      const d = await ref(kode).collection("pemain").doc(uid).get();
      return d.exists ? kePemain(d) : null;
    },
    pantauAku(kode, f) {
      return ref(kode).collection("pemain").doc(uid).onSnapshot((d) => d.exists && f(kePemain(d)));
    },
    async jawab(kode, nomor, jawab, tambahSkor, benar) {
      await siap();
      await ref(kode).collection("pemain").doc(uid).update({
        nomor, jawab: String(jawab),
        poin: firebase.firestore.FieldValue.increment(tambahSkor),
        benar: firebase.firestore.FieldValue.increment(benar ? 1 : 0)
      });
    },
    /* host mengeluarkan pemain: dicatat di sesi supaya tidak bisa masuk lagi, lalu dokumennya dihapus */
    async keluarkan(kode, u) {
      await siap();
      await ref(kode).update({ diusir: firebase.firestore.FieldValue.arrayUnion(u) });
      await ref(kode).collection("pemain").doc(u).delete();
    },
    /* progres ronde Puncak di rangkaian: batu ke berapa, disimpan di field langkah */
    async progres(kode, langkah, total) {
      await siap();
      await ref(kode).collection("pemain").doc(uid).update({ langkah, total });
    },
    /* host menutup lomba dari Arena. Aturan Firestore hanya mengizinkan perangkat yang membuka sesi (host). */
    async tutup(kode) {
      await siap();
      await ref(kode).update({ status: "selesai" });
    },
    /* lomba yang sedang dibuka (6 jam terakhir), untuk halaman Arena */
    async yangDibuka() {
      await siap();
      const batas = Date.now() - 6 * 3600 * 1000;
      const q = await db.collection("sesi").where("status", "in", ["lobi", "main"]).get();
      return q.docs.map((d) => ({ kode: d.id, ...keSesi(d), jenis: d.data().jenis === "kuis" ? "kuis" : d.data().jenis || "puncak" }))
        .filter((x) => x.jenis !== "papan" && (x.dibuat || 0) > batas)
        .sort((a, b) => b.dibuat - a.dibuat);
    }
  };
  /* Mode uji lokal (kuis.html?...&server=lokal): beberapa tab di satu browser, tanpa internet. */
  if (new URLSearchParams(location.search).get("server") === "lokal") {
    const kanal = "BroadcastChannel" in window ? new BroadcastChannel("rubaki-kuis") : null;
    let id = sessionStorage.getItem("kuis-uid");
    if (!id) { id = "u" + Math.random().toString(36).slice(2, 10); sessionStorage.setItem("kuis-uid", id); }
    const kunci = (k) => "kuis:" + k;
    const baca = (k) => { try { return JSON.parse(localStorage.getItem(kunci(k))) || null; } catch { return null; } };
    const dengar = new Set();
    const tulis = (k, d) => { localStorage.setItem(kunci(k), JSON.stringify(d)); if (kanal) kanal.postMessage(k); dengar.forEach((f) => f(k)); };
    const pasang = (f) => { const h = (e) => f(e.data); const st = (e) => { if (e.key && e.key.startsWith("kuis:")) f(e.key.slice(5)); };
      if (kanal) kanal.addEventListener("message", h); window.addEventListener("storage", st); dengar.add(f); };
    window.KuisServer = {
      siap: async () => id, get uid() { return id; },
      async buka(k, paket, atur) { tulis(k, { sesi: { host: id, paket, atur: atur || "", status: "lobi", nomor: -1, mulai: null, dibuat: Date.now() }, pemain: {} }); },
      async ambil(k) { const d = baca(k); return d ? d.sesi : null; },
      async ubah(k, data) { const d = baca(k); Object.assign(d.sesi, data); tulis(k, d); },
      pantau(k, f) { const kirim = () => { const d = baca(k); if (d) f(d.sesi); }; kirim(); pasang((x) => x === k && kirim()); },
      pantauPemain(k, f) { const kirim = () => { const d = baca(k); f(d ? Object.entries(d.pemain).map(([u, p]) => ({ uid: u, ...p })) : []); }; kirim(); pasang((x) => x === k && kirim()); },
      async gabung(k, nama, warna) { const d = baca(k); d.pemain[id] = d.pemain[id] || { nama, warna, skor: 0, benar: 0, nomor: -1, jawab: "", masuk: Date.now() }; tulis(k, d); return d.pemain[id]; },
      async aku(k) { const d = baca(k); return d ? d.pemain[id] || null : null; },
      pantauAku(k, f) { const kirim = () => { const d = baca(k); if (d && d.pemain[id]) f(d.pemain[id]); }; kirim(); pasang((x) => x === k && kirim()); },
      async jawab(k, nomor, jawab, tambah, benar) { const d = baca(k); const p = d.pemain[id]; Object.assign(p, { nomor, jawab: String(jawab), skor: p.skor + tambah, benar: p.benar + (benar ? 1 : 0) }); tulis(k, d); },
      async keluarkan(k, u) { const d = baca(k); d.sesi.diusir = [...(d.sesi.diusir || []), u]; delete d.pemain[u]; tulis(k, d); },
      async progres(k, langkah, total) { const d = baca(k); Object.assign(d.pemain[id], { langkah, total }); tulis(k, d); },
      async kirimSkor(game, nama, skor) {
        const kirim = (k) => { const p = JSON.parse(localStorage.getItem(k) || "{}"); const lama = p[id]; if (!lama || lama.skor < skor) p[id] = { nama, skor }; else p[id].nama = nama; localStorage.setItem(k, JSON.stringify(p)); return p[id].skor; };
        kirim("papan:" + kodeMinggu(game));
        return kirim("papan:" + game);
      },
      async ambilPapan(game, n = 10, minggu = false) { const p = JSON.parse(localStorage.getItem("papan:" + (minggu ? kodeMinggu(game) : game)) || "{}"); return Object.entries(p).map(([u, v]) => ({ uid: u, ...v })).sort((a, b) => b.skor - a.skor).slice(0, n); },
      async tutup(k) { const d = baca(k); if (d) { d.sesi.status = "selesai"; tulis(k, d); } },
      async yangDibuka() { return Object.keys(localStorage).filter((x) => x.startsWith("kuis:")).map((x) => ({ kode: x.slice(5), jenis: "kuis", ...baca(x.slice(5)).sesi })).filter((x) => x.status !== "selesai"); }
    };
  }
})();
