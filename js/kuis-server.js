/* =========================================================
   RUBAKI · js/kuis-server.js
   Penghubung lomba kuis live (kuis.html) dan daftar lomba yang sedang dibuka (arena.html) ke Firestore.

   Data
     papan/{game}/skor/{uid}   { nama, skor, waktu }  papan peringkat main sendiri, skor terbaik per orang
     kuis/{kode}               { host, paket, status: lobi|soal|hasil|selesai, nomor, mulai, dibuat }
     kuis/{kode}/pemain/{uid}  { nama, warna, skor, benar, nomor, jawab, masuk }
   Pemain cuma bisa menulis dokumennya sendiri. Login tamu Firebase, tanpa layar login.
   ========================================================= */
(function () {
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
  function siap() {
    if (siapJanji) return siapJanji;
    siapJanji = (async () => {
      for (const src of FIREBASE_JS) if (!window.firebase || !firebase.firestore) await muatSkrip(src);
      const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(window.RUBAKI_FIREBASE);
      db = app.firestore();
      const k = await app.auth().signInAnonymously();
      uid = k.user.uid;
      return uid;
    })();
    return siapJanji;
  }
  const ref = (kode) => db.collection("kuis").doc(kode);
  const waktu = () => firebase.firestore.FieldValue.serverTimestamp();
  const ms = (t) => (t && t.toMillis ? t.toMillis() : t || null);

  /* Papan peringkat main sendiri: papan/{game}/skor/{uid} { nama, skor, waktu }. Satu baris per orang,
     yang disimpan hanya skor terbaiknya. */
  const papanRef = (game) => db.collection("papan").doc(game).collection("skor");
  async function kirimSkor(game, nama, skor) {
    await siap();
    const r = papanRef(game).doc(uid);
    const lama = await r.get();
    if (lama.exists && (lama.data().skor || 0) >= skor) { if (lama.data().nama !== nama) await r.update({ nama }); return lama.data().skor; }
    await r.set({ nama, skor, waktu: waktu() });
    return skor;
  }
  async function ambilPapan(game, n = 10) {
    await siap();
    const q = await papanRef(game).orderBy("skor", "desc").limit(n).get();
    return q.docs.map((d) => ({ uid: d.id, ...d.data() }));
  }

  window.KuisServer = {
    siap,
    kirimSkor, ambilPapan,
    get uid() { return uid; },
    async buka(kode, paket) {
      await siap();
      await ref(kode).set({ host: uid, paket, status: "lobi", nomor: -1, mulai: null, dibuat: waktu() });
    },
    async ambil(kode) {
      await siap();
      const d = await ref(kode).get();
      return d.exists ? { ...d.data(), dibuat: ms(d.data().dibuat) } : null;
    },
    async ubah(kode, data) {
      await siap();
      await ref(kode).update(data);
    },
    pantau(kode, f) {
      return ref(kode).onSnapshot((d) => d.exists && f({ ...d.data(), dibuat: ms(d.data().dibuat) }));
    },
    pantauPemain(kode, f) {
      return ref(kode).collection("pemain").onSnapshot((q) => f(q.docs.map((d) => ({ uid: d.id, ...d.data() }))));
    },
    async gabung(kode, nama, warna) {
      await siap();
      const r = ref(kode).collection("pemain").doc(uid);
      const ada = await r.get();
      if (ada.exists) return ada.data();
      const data = { nama, warna, skor: 0, benar: 0, nomor: -1, jawab: "", masuk: waktu() };
      await r.set(data);
      return data;
    },
    async aku(kode) {
      await siap();
      const d = await ref(kode).collection("pemain").doc(uid).get();
      return d.exists ? d.data() : null;
    },
    pantauAku(kode, f) {
      return ref(kode).collection("pemain").doc(uid).onSnapshot((d) => d.exists && f(d.data()));
    },
    async jawab(kode, nomor, jawab, tambahSkor, benar) {
      await siap();
      await ref(kode).collection("pemain").doc(uid).update({
        nomor, jawab: String(jawab),
        skor: firebase.firestore.FieldValue.increment(tambahSkor),
        benar: firebase.firestore.FieldValue.increment(benar ? 1 : 0)
      });
    },
    /* lomba yang sedang dibuka (6 jam terakhir), untuk halaman Arena */
    async yangDibuka() {
      await siap();
      const batas = Date.now() - 6 * 3600 * 1000;
      const [k, s] = await Promise.all([
        db.collection("kuis").where("status", "in", ["lobi", "soal", "hasil"]).get(),
        db.collection("sesi").where("status", "in", ["lobi", "main"]).get()
      ]);
      const ambil = (q, jenis) => q.docs.map((d) => ({ kode: d.id, jenis, ...d.data(), dibuat: ms(d.data().dibuat) }))
        .filter((x) => (x.dibuat || 0) > batas);
      return [...ambil(k, "kuis"), ...ambil(s, "puncak")].sort((a, b) => b.dibuat - a.dibuat);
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
      async buka(k, paket) { tulis(k, { sesi: { host: id, paket, status: "lobi", nomor: -1, mulai: null, dibuat: Date.now() }, pemain: {} }); },
      async ambil(k) { const d = baca(k); return d ? d.sesi : null; },
      async ubah(k, data) { const d = baca(k); Object.assign(d.sesi, data); tulis(k, d); },
      pantau(k, f) { const kirim = () => { const d = baca(k); if (d) f(d.sesi); }; kirim(); pasang((x) => x === k && kirim()); },
      pantauPemain(k, f) { const kirim = () => { const d = baca(k); f(d ? Object.entries(d.pemain).map(([u, p]) => ({ uid: u, ...p })) : []); }; kirim(); pasang((x) => x === k && kirim()); },
      async gabung(k, nama, warna) { const d = baca(k); d.pemain[id] = d.pemain[id] || { nama, warna, skor: 0, benar: 0, nomor: -1, jawab: "", masuk: Date.now() }; tulis(k, d); return d.pemain[id]; },
      async aku(k) { const d = baca(k); return d ? d.pemain[id] || null : null; },
      pantauAku(k, f) { const kirim = () => { const d = baca(k); if (d && d.pemain[id]) f(d.pemain[id]); }; kirim(); pasang((x) => x === k && kirim()); },
      async jawab(k, nomor, jawab, tambah, benar) { const d = baca(k); const p = d.pemain[id]; Object.assign(p, { nomor, jawab: String(jawab), skor: p.skor + tambah, benar: p.benar + (benar ? 1 : 0) }); tulis(k, d); },
      async kirimSkor(game, nama, skor) { const k = "papan:" + game; const p = JSON.parse(localStorage.getItem(k) || "{}"); const lama = p[id]; if (!lama || lama.skor < skor) p[id] = { nama, skor }; else p[id].nama = nama; localStorage.setItem(k, JSON.stringify(p)); return p[id].skor; },
      async ambilPapan(game, n = 10) { const p = JSON.parse(localStorage.getItem("papan:" + game) || "{}"); return Object.entries(p).map(([u, v]) => ({ uid: u, ...v })).sort((a, b) => b.skor - a.skor).slice(0, n); },
      async yangDibuka() { return Object.keys(localStorage).filter((x) => x.startsWith("kuis:")).map((x) => ({ kode: x.slice(5), jenis: "kuis", ...baca(x.slice(5)).sesi })).filter((x) => x.status !== "selesai"); }
    };
  }
})();
