/* =========================================================
   RUBAKI · js/lomba-tunggu.js
   Anak yang memindai QR sebelum layar depan membuka lomba tidak langsung ditolak.
   Halaman menunggu sampai sesinya dibuat, lalu lanjut ke pendaftaran seperti biasa.
   Hanya berlaku di HP pemain (lomba.html?kode=...), bukan di layar depan.
   ========================================================= */
(function () {
  const q = new URLSearchParams(location.search);
  const S = window.LombaServer;
  if (!S || q.has("layar") || !q.get("kode")) return;

  const ambilAsli = S.ambilSesi.bind(S);
  S.ambilSesi = async function (kode) {
    const sesi = await ambilAsli(kode);
    if (sesi) return sesi;
    document.getElementById("judulPesan").textContent = "Lombanya belum dibuka";
    document.getElementById("teksPesan").textContent = "Tunggu kakak panitia membuka lomba di layar depan ya. Halaman ini masuk sendiri, tidak perlu memindai ulang.";
    return new Promise((ok) => {
      let beres = false;
      let henti = null;
      henti = S.pantauSesi(kode, (s) => {
        if (!s || beres) return;
        beres = true;
        setTimeout(() => { if (henti) henti(); }, 0);
        ok(s);
      });
    });
  };
})();
