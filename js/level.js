/* =========================================================
   RUBAKI · js/level.js
   Level 1 sampai 5 tiap permainan, tersimpan di perangkat (localStorage), tanpa server.
   Dipakai permainan.js (bar level dan hasil), arena.js (level di kartu), dan Peta Petualangan.

     RubaLevel.MAKS                    5
     RubaLevel.level(game)             level yang sedang dimainkan: ?level=N di URL kalau ada,
                                       kalau tidak level terbuka tertinggi. Bisa diganti lewat pakai().
     RubaLevel.pakai(game, n)          tetapkan level yang sedang dimainkan (dipanggil permainan.js)
     RubaLevel.bintang(game, n)        bintang terbaik di level n, 0 sampai 3
     RubaLevel.levelTerbuka(game)      level tertinggi yang boleh dimainkan, 1 sampai 5
     RubaLevel.terbuka(game, n)        true kalau level n sudah terbuka
     RubaLevel.totalBintang(game)      jumlah bintang terbaik semua level, 0 sampai 15
     RubaLevel.simpan(game, n, b)      catat hasil; bintang hanya naik, tidak pernah turun.
                                       Hasil: { bintang, baru, terbuka } (terbuka = level berikut baru terbuka)
     RubaLevel.hitungBintang(hasil)    bintang dari hasil permainan: tanpa salah 3, salah 1 kali 2,
                                       lebih dari itu 1, nyawa habis 0

   Level n+1 terbuka kalau level n dapat minimal 2 bintang (SYARAT).
   Kunci: "rubaki:level-<game>" berisi {"b":[b1,b2,b3,b4,b5]}.
   ========================================================= */
(function () {
  const MAKS = 5, SYARAT = 2;
  const kunci = (game) => "rubaki:level-" + game;
  const aktif = {};

  function baca(game) {
    let b = [];
    try { b = (JSON.parse(localStorage.getItem(kunci(game)) || "{}").b) || []; } catch { b = []; }
    return Array.from({ length: MAKS }, (_, i) => Math.max(0, Math.min(3, Math.round(+b[i] || 0))));
  }
  function tulis(game, b) {
    try { localStorage.setItem(kunci(game), JSON.stringify({ b })); } catch { /* mode privat: progres hanya untuk sesi ini */ }
  }
  const rapikan = (n) => Math.max(1, Math.min(MAKS, Math.round(+n) || 1));

  function levelTerbuka(game) {
    const b = baca(game);
    let n = 1;
    while (n < MAKS && b[n - 1] >= SYARAT) n++;
    return n;
  }
  function dariUrl() {
    const q = new URLSearchParams(location.search).get("level");
    return q == null || q === "" ? 0 : rapikan(q);
  }

  window.RubaLevel = {
    MAKS, SYARAT,
    level(game) { return aktif[game] || dariUrl() || levelTerbuka(game); },
    pakai(game, n) { aktif[game] = rapikan(n); return aktif[game]; },
    bintang(game, n) { return baca(game)[rapikan(n) - 1]; },
    levelTerbuka,
    terbuka(game, n) { return rapikan(n) <= levelTerbuka(game); },
    totalBintang(game) { return baca(game).reduce((a, x) => a + x, 0); },
    simpan(game, n, bintang) {
      n = rapikan(n);
      const b = baca(game), lama = b[n - 1], bukaLama = levelTerbuka(game);
      const nilai = Math.max(0, Math.min(3, Math.round(+bintang) || 0));
      if (nilai > lama) { b[n - 1] = nilai; tulis(game, b); }
      const bukaBaru = levelTerbuka(game);
      return { bintang: nilai, baru: nilai > lama, terbuka: bukaBaru > bukaLama ? bukaBaru : 0 };
    },
    hitungBintang(hasil) {
      if (!hasil || hasil.gagal) return 0;
      const s = +hasil.salah || 0;
      return s === 0 ? 3 : s === 1 ? 2 : 1;
    }
  };
})();
