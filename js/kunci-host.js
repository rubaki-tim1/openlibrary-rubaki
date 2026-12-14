/* =========================================================
   RUBAKI · js/kunci-host.js
   "Kode nuklir" untuk layar depan: lomba.html?layar=... dan kuis.html?layar=... hanya terbuka
   setelah PIN host diisi. Penonton tidak terpengaruh, mereka tetap masuk dengan kode lomba.
   Yang disimpan di sini cuma sidik SHA-256 dari "rubaki:" + PIN, bukan PIN-nya.
   Ganti PIN: jalankan  printf "rubaki:PINBARU" | sha256sum  lalu tempel hasilnya ke SIDIK.
   Catatan: web ini statis, jadi kunci ini penghalang untuk penonton biasa, bukan pengaman server.
   ========================================================= */
(function () {
  const SIDIK = "d8eb8a73f102b0f2f113c467e076761130b56ffbf88c0a7b9c16cc7558689658";
  const KUNCI = "rubaki:host-ok";
  async function sidik(pin) {
    const data = new TextEncoder().encode("rubaki:" + pin);
    const h = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  const sudah = () => { try { return sessionStorage.getItem(KUNCI) === SIDIK; } catch { return false; } };

  /* Menampilkan kotak PIN di atas halaman. Selesai (resolve true) setelah PIN benar. */
  function minta() {
    if (sudah()) return Promise.resolve(true);
    return new Promise((ok) => {
      const latar = document.createElement("div");
      latar.className = "kunci-host";
      latar.innerHTML = `
        <form class="kunci-host__kotak" novalidate>
          <img src="img/maskot-kecil.png" alt="" width="72" height="72">
          <h1 class="kunci-host__judul">Khusus host</h1>
          <p class="kunci-host__teks">Layar depan lomba hanya dibuka panitia. Masukkan PIN host.</p>
          <label class="sr-only" for="pinHost">PIN host</label>
          <input id="pinHost" type="password" inputmode="numeric" autocomplete="off" maxlength="20" placeholder="PIN host">
          <p class="kunci-host__err" role="alert"></p>
          <button class="btn btn--primary" type="submit">Buka layar depan</button>
          <a class="kunci-host__balik" href="arena.html">Bukan host? Kembali ke Arena</a>
        </form>`;
      document.body.append(latar);
      const input = latar.querySelector("input"), err = latar.querySelector(".kunci-host__err");
      input.focus();
      /* "Bukan host?": di Arena cukup tutup kotaknya; di layar depan pindah ke Arena. Kotak selalu dibuang,
         karena pindah halaman lewat js/navigasi.js tidak mengganti isi <body> di luar <main>. */
      const diArena = document.body.dataset.halaman === "arena";
      const tutup = (e) => { latar.remove(); document.removeEventListener("keydown", esc); if (diArena) { if (e) e.preventDefault(); ok(false); } };
      const esc = (e) => { if (e.key === "Escape" && diArena) tutup(e); };
      latar.querySelector(".kunci-host__balik").addEventListener("click", tutup);
      document.addEventListener("keydown", esc);
      latar.querySelector("form").addEventListener("submit", async (e) => {
        e.preventDefault();
        if ((await sidik(input.value.trim())) === SIDIK) {
          try { sessionStorage.setItem(KUNCI, SIDIK); } catch { /* mode privat: tetap lanjut */ }
          latar.remove(); document.removeEventListener("keydown", esc); ok(true);
        } else { err.textContent = "PIN salah. Tanya ketua tim, ya."; input.select(); }
      });
    });
  }
  window.KunciHost = { minta, sudah };
})();
