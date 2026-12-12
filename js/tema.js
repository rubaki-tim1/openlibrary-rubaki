/* RUBAKI · js/tema.js
   Memasang tema terang/gelap sebelum halaman tergambar, supaya tidak berkedip.
   Dimuat di <head> tanpa defer. Dulu berupa skrip inline; dipindah ke file supaya
   Content-Security-Policy bisa melarang semua skrip inline. */
(function () {
  var t = null;
  try { t = JSON.parse(localStorage.getItem("rubaki-tema")); } catch (e) {}
  document.documentElement.dataset.tema = t || (matchMedia("(prefers-color-scheme: dark)").matches ? "gelap" : "terang");
})();
