/* =========================================================
   RUBAKI · js/lomba-server.js
   Penghubung lomba naik bukit ke server. Halaman lain cukup memanggil window.LombaServer.

   SAKLAR SERVER
   - "firestore" : dipakai saat demo dan acara ramai (real-time, kuat untuk ratusan pemain).
   - "lokal"     : untuk uji coba di satu browser (beberapa tab), tanpa internet.
   Ganti satu baris di bawah ini saja. Halaman lain tidak perlu diubah.

   Data di Firestore
     sesi/{kode}                 { host, status: lobi|main|selesai, buku, judul, mulai, dibuat }
     sesi/{kode}/pemain/{uid}    { nama, warna, aksesori, aksen, langkah, total, skor, selesai, masuk }
   Tiap pemain hanya bisa menulis dokumennya sendiri (login tamu Firebase, tanpa layar login).
   ========================================================= */
(function () {
  const SERVER = new URLSearchParams(location.search).get("server") === "lokal" ? "lokal" : "firestore";

  const FIREBASE_JS = ["vendor/firebase/app-compat.js", "vendor/firebase/auth-compat.js", "vendor/firebase/firestore-compat.js"];

  const muatSkrip = (src) => new Promise((ok, gagal) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = () => gagal(new Error("Gagal memuat " + src));
    document.head.append(s);
  });

  /* ---------- Firestore ---------- */
  function buatFirestore() {
    let db = null, uid = null, siapJanji = null;

    function siap() {
      if (siapJanji) return siapJanji;
      siapJanji = (async () => {
        for (const src of FIREBASE_JS) await muatSkrip(src);
        const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(window.RUBAKI_FIREBASE);
        db = app.firestore();
        const kredensial = await app.auth().signInAnonymously();
        uid = kredensial.user.uid;
        return uid;
      })();
      return siapJanji;
    }

    const sesiRef = (kode) => db.collection("sesi").doc(kode);
    const waktu = () => firebase.firestore.FieldValue.serverTimestamp();
    const keMs = (t) => (t && t.toMillis ? t.toMillis() : t || null);

    return {
      nama: "firestore",
      siap,
      get uid() { return uid; },
      async buatSesi(kode, data) {
        await siap();
        await sesiRef(kode).set({ host: uid, status: "lobi", buku: data.buku, judul: data.judul || "", mulai: null, dibuat: waktu() });
      },
      async ambilSesi(kode) {
        await siap();
        const d = await sesiRef(kode).get();
        return d.exists ? { ...d.data(), mulai: keMs(d.data().mulai) } : null;
      },
      pantauSesi(kode, cb) {
        let henti = () => {};
        siap().then(() => {
          henti = sesiRef(kode).onSnapshot((d) => cb(d.exists ? { ...d.data(), mulai: keMs(d.data().mulai) } : null), () => cb(null));
        });
        return () => henti();
      },
      async ubahSesi(kode, data) {
        await siap();
        const isi = { ...data };
        if (isi.mulai === "sekarang") isi.mulai = waktu();
        await sesiRef(kode).update(isi);
      },
      async gabung(kode, p) {
        await siap();
        await sesiRef(kode).collection("pemain").doc(uid).set({
          nama: p.nama, warna: p.warna, aksesori: p.aksesori, aksen: p.aksen,
          langkah: 0, total: p.total || 11, skor: 0, selesai: null, masuk: waktu()
        });
      },
      async ambilAku(kode) {
        await siap();
        const d = await sesiRef(kode).collection("pemain").doc(uid).get();
        return d.exists ? d.data() : null;
      },
      async lapor(kode, data) {
        await siap();
        const isi = { ...data };
        if (isi.selesai === "sekarang") isi.selesai = waktu();
        await sesiRef(kode).collection("pemain").doc(uid).update(isi);
      },
      pantauPemain(kode, cb) {
        let henti = () => {};
        siap().then(() => {
          henti = sesiRef(kode).collection("pemain").onSnapshot((qs) => {
            cb(qs.docs.map((d) => ({ uid: d.id, ...d.data(), selesai: keMs(d.data().selesai), masuk: keMs(d.data().masuk) })));
          });
        });
        return () => henti();
      },
      async keluarkan(kode, id) {
        await siap();
        await sesiRef(kode).collection("pemain").doc(id).delete();
      }
    };
  }

  /* ---------- Lokal (uji coba antar-tab di satu browser) ---------- */
  function buatLokal() {
    const kanal = "BroadcastChannel" in window ? new BroadcastChannel("rubaki-lomba") : null;
    let uid = sessionStorage.getItem("lomba-uid");
    if (!uid) { uid = "u" + Math.random().toString(36).slice(2, 10); sessionStorage.setItem("lomba-uid", uid); }
    const kunci = (kode) => "lomba:" + kode;
    const baca = (kode) => { try { return JSON.parse(localStorage.getItem(kunci(kode))) || null; } catch { return null; } };
    const tulis = (kode, d) => { localStorage.setItem(kunci(kode), JSON.stringify(d)); if (kanal) kanal.postMessage(kode); dengar.forEach((f) => f(kode)); };
    const dengar = new Set();
    const pasang = (f) => {
      const h = (e) => f(e.data);
      const s = (e) => { if (e.key && e.key.startsWith("lomba:")) f(e.key.slice(6)); };
      if (kanal) kanal.addEventListener("message", h);
      window.addEventListener("storage", s);
      dengar.add(f);
      return () => { if (kanal) kanal.removeEventListener("message", h); window.removeEventListener("storage", s); dengar.delete(f); };
    };
    return {
      nama: "lokal",
      siap: async () => uid,
      get uid() { return uid; },
      async buatSesi(kode, data) { tulis(kode, { sesi: { host: uid, status: "lobi", buku: data.buku, judul: data.judul || "", mulai: null }, pemain: {} }); },
      async ambilSesi(kode) { const d = baca(kode); return d ? d.sesi : null; },
      pantauSesi(kode, cb) { cb((baca(kode) || {}).sesi || null); return pasang((k) => { if (k === kode) cb((baca(kode) || {}).sesi || null); }); },
      async ubahSesi(kode, data) { const d = baca(kode); if (!d) return; Object.assign(d.sesi, data); if (data.mulai === "sekarang") d.sesi.mulai = Date.now(); tulis(kode, d); },
      async gabung(kode, p) { const d = baca(kode); if (!d) throw new Error("Sesi tidak ada"); d.pemain[uid] = { ...p, langkah: 0, total: p.total || 11, skor: 0, selesai: null, masuk: Date.now() }; tulis(kode, d); },
      async ambilAku(kode) { const d = baca(kode); return d ? d.pemain[uid] || null : null; },
      async lapor(kode, data) { const d = baca(kode); if (!d || !d.pemain[uid]) return; const isi = { ...data }; if (isi.selesai === "sekarang") isi.selesai = Date.now(); Object.assign(d.pemain[uid], isi); tulis(kode, d); },
      pantauPemain(kode, cb) {
        const kirim = () => { const d = baca(kode); cb(d ? Object.entries(d.pemain).map(([id, p]) => ({ uid: id, ...p })) : []); };
        kirim();
        return pasang((k) => { if (k === kode) kirim(); });
      },
      async keluarkan(kode, id) { const d = baca(kode); if (!d) return; delete d.pemain[id]; tulis(kode, d); }
    };
  }

  window.LombaServer = SERVER === "lokal" ? buatLokal() : buatFirestore();
})();
