/* =========================================================
   RUBAKI · js/akun.js
   Satu pintu login Firebase untuk semua halaman yang memakai server (Arena, kuis, lomba, baca, permainan).

   - Pemain: login tamu (anonim) otomatis, tanpa layar login. Tetap seperti dulu.
   - Host Main Bareng: wajib masuk dengan akun Google. Akun tamu di perangkat itu disambungkan ke akun
     Google (linkWithPopup), jadi lomba yang sudah dibuka dari perangkat itu tetap miliknya.
     Aturan Firestore hanya menerima pembukaan lomba dari akun dengan email terverifikasi (lihat firestore.rules),
     jadi gerbang ini dijaga server, bukan cuma tampilan.
   - Yang disimpan hanya di Firebase Authentication milik RUBAKI. Nama dan email host tidak ditulis ke database.

   Dipakai lewat window.RubakiAkun:
     siap()          muat Firebase, pulihkan login yang tersimpan, kalau belum ada masuk sebagai tamu
     host()          true kalau yang masuk akun Google (email terverifikasi)
     nama()          nama tampilan host
     masukGoogle()   buka jendela login Google
     keluar()        keluar dari akun Google, kembali jadi tamu
     gerbang()       untuk layar depan: tampilkan kotak masuk sampai host masuk (resolve true), atau false kalau batal
     pantau(fn)      dipanggil setiap status login berubah
   ========================================================= */
(function () {
  if (window.RubakiAkun) return; /* sudah dimuat oleh halaman sebelumnya (pindah halaman tanpa muat ulang) */
  const FIREBASE_JS = ["vendor/firebase/app-compat.js", "vendor/firebase/auth-compat.js", "vendor/firebase/firestore-compat.js"];
  const muatSkrip = (src) => new Promise((ok, gagal) => {
    const ada = document.querySelector(`script[data-fb="${src}"]`);
    if (ada) { if (ada.dataset.siap) return ok(); ada.addEventListener("load", ok); ada.addEventListener("error", gagal); return; }
    const s = document.createElement("script");
    s.src = src; s.dataset.fb = src;
    s.onload = () => { s.dataset.siap = "1"; ok(); };
    s.onerror = () => gagal(new Error("Gagal memuat " + src));
    document.head.append(s);
  });

  let app = null, janji = null;
  const pendengar = new Set();
  const kabari = () => pendengar.forEach((f) => { try { f(); } catch { /* abaikan */ } });

  function siap() {
    if (janji) return janji;
    janji = (async () => {
      if (!(window.firebase && firebase.auth && firebase.firestore)) for (const src of FIREBASE_JS) await muatSkrip(src);
      app = firebase.apps.length ? firebase.app() : firebase.initializeApp(window.RUBAKI_FIREBASE);
      const auth = app.auth();
      /* kuis.html?...&tamu=baru: setiap tab jadi pemain baru (login tidak disimpan). Hanya untuk uji coba. */
      if (new URLSearchParams(location.search).get("tamu") === "baru") await auth.setPersistence(firebase.auth.Auth.Persistence.NONE);
      /* tunggu login yang tersimpan dipulihkan dulu. signInAnonymously() saat akun Google sedang masuk
         akan menggantinya dengan akun tamu baru, jadi hanya dipanggil kalau memang belum ada yang masuk. */
      const kini = await new Promise((ok) => { const henti = auth.onAuthStateChanged((u) => { henti(); ok(u); }); });
      if (!kini) await auth.signInAnonymously();
      auth.onAuthStateChanged(kabari);
      return auth.currentUser.uid;
    })();
    janji.catch(() => { janji = null; });
    return janji;
  }

  const pengguna = () => (app ? app.auth().currentUser : null);
  const host = () => { const u = pengguna(); return !!(u && !u.isAnonymous && u.email && u.emailVerified); };
  const nama = () => { const u = pengguna(); return (u && (u.displayName || (u.email || "").split("@")[0])) || ""; };

  async function masukGoogle() {
    await siap();
    const auth = app.auth();
    const penyedia = new firebase.auth.GoogleAuthProvider();
    penyedia.setCustomParameters({ prompt: "select_account" });
    const u = auth.currentUser;
    try {
      if (u && u.isAnonymous) await u.linkWithPopup(penyedia);
      else await auth.signInWithPopup(penyedia);
    } catch (e) {
      /* akun Google ini sudah pernah dipakai di perangkat lain: masuk ke akun itu saja */
      if (e && e.code === "auth/credential-already-in-use" && e.credential) await auth.signInWithCredential(e.credential);
      else throw e;
    }
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true); /* token baru membawa email_verified untuk aturan Firestore */
    kabari();
    return host();
  }

  async function keluar() {
    await siap();
    await app.auth().signOut();
    await app.auth().signInAnonymously();
    kabari();
  }

  /* pesan galat login yang bisa dipahami orang tua/guru */
  function pesanGalat(e) {
    const k = (e && e.code) || "";
    if (k === "auth/popup-blocked") return "Jendela login diblokir browser. Izinkan pop-up untuk situs ini, lalu coba lagi.";
    if (k === "auth/popup-closed-by-user" || k === "auth/cancelled-popup-request") return "Jendela login ditutup sebelum selesai.";
    if (k === "auth/unauthorized-domain") return "Alamat web ini belum didaftarkan di Firebase. Hubungi pengelola RUBAKI.";
    if (k === "auth/operation-not-allowed") return "Login Google belum dinyalakan di Firebase. Hubungi pengelola RUBAKI.";
    if (k === "auth/network-request-failed") return "Belum tersambung ke internet. Cek koneksi, lalu coba lagi.";
    return "Belum bisa masuk. Coba lagi sebentar.";
  }

  /* Kotak masuk host. Dipakai di Arena (tertanam) dan di layar depan (menutupi halaman). */
  function kotakMasuk(opsi = {}) {
    const f = document.createElement("form");
    f.className = "masuk-host" + (opsi.melayang ? " masuk-host--melayang" : "");
    f.noValidate = true;
    f.innerHTML = `
      ${opsi.melayang ? '<img src="img/maskot-kecil.png" alt="" width="72" height="72">' : ""}
      ${opsi.judul ? `<h2 class="masuk-host__judul">${opsi.judul}</h2>` : ""}
      <p class="masuk-host__teks">Layar depan Main Bareng dipegang orang dewasa: orang tua, guru, atau kakak pendamping. Masuk dengan akun Google untuk jadi host. Anak-anak tetap ikut tanpa akun, cukup lewat QR atau kode.</p>
      <label class="saklar masuk-host__setuju"><input type="checkbox" role="switch" required><span class="saklar__jalur" aria-hidden="true"><span class="saklar__bulat"></span></span><span class="saklar__teks">Saya orang dewasa (orang tua, guru, atau kakak pendamping) yang mendampingi anak-anak</span></label>
      <button class="btn btn--primary masuk-host__tombol" type="submit" disabled>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        Masuk dengan Google</button>
      <p class="masuk-host__err" role="alert"></p>
      <p class="masuk-host__catatan">Nama dan email tidak ditampilkan ke pemain dan tidak disimpan di data lomba.</p>
      ${opsi.melayang ? '<a class="masuk-host__balik" href="arena.html">Bukan host? Kembali ke Arena</a>' : ""}`;
    const cek = f.querySelector("input"), tombol = f.querySelector("button"), err = f.querySelector(".masuk-host__err");
    cek.addEventListener("change", () => { tombol.disabled = !cek.checked; });
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!cek.checked) return;
      tombol.disabled = true; err.textContent = "";
      try {
        if (await masukGoogle()) { if (opsi.berhasil) opsi.berhasil(); }
        else err.textContent = "Akun ini belum terverifikasi emailnya. Pakai akun Google lain.";
      } catch (x) { err.textContent = pesanGalat(x); }
      tombol.disabled = !cek.checked;
    });
    return f;
  }

  /* Layar depan (kuis.html?layar=, lomba.html?layar=): tutupi halaman sampai host masuk. */
  async function gerbang() {
    try { await siap(); } catch { return true; /* tanpa internet: biarkan halaman menampilkan pesan koneksinya sendiri */ }
    if (host()) return true;
    return new Promise((ok) => {
      const latar = document.createElement("div");
      latar.className = "masuk-host-latar";
      latar.append(kotakMasuk({ melayang: true, judul: "Khusus host dewasa", berhasil: () => { latar.remove(); ok(true); } }));
      document.body.append(latar);
      latar.querySelector("input").focus();
    });
  }

  window.RubakiAkun = { siap, host, nama, masukGoogle, keluar, gerbang, kotakMasuk, pesanGalat, pantau: (f) => { pendengar.add(f); return () => pendengar.delete(f); }, get uid() { const u = pengguna(); return u ? u.uid : null; } };
})();
