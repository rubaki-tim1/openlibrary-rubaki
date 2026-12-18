/* RUBAKI · js/peta-kembali.js
   Dipakai permainan.html. Kalau permainan dibuka dari Peta Petualangan (permainan.html?...&peta=<idTahap>),
   tombol kembali dan tombol di layar hasil diarahkan ke peta, bukan ke Arena.
   Tidak mengubah jalannya permainan: kelulusan tahap dibaca sendiri oleh js/peta.js. */
(function () {
  var idTahap = new URLSearchParams(location.search).get("peta");
  if (!idTahap || typeof PETA === "undefined") return;
  var wilayah = null;
  PETA.forEach(function (w) { w.tahap.forEach(function (t) { if (t.id === idTahap) wilayah = w; }); });
  if (!wilayah) return;
  var alamat = "peta.html#" + wilayah.id;

  var balik = document.querySelector(".game__balik");
  if (balik) {
    balik.href = alamat;
    var teks = balik.querySelector("span"); if (teks) teks.textContent = "Peta";
  }
  /* di layar hasil: "Pilih permainan lain" diganti "Kembali ke peta" */
  var lain = document.querySelector(".game__selesai-tombol a[href='arena.html']");
  if (lain) { lain.href = alamat; lain.textContent = "Kembali ke peta"; }
})();
