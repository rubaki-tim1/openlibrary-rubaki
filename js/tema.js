/* RUBAKI · js/tema.js
   Memasang tema terang/gelap sebelum halaman tergambar, supaya tidak berkedip.
   Dimuat di <head> tanpa defer. Dulu berupa skrip inline; dipindah ke file supaya
   Content-Security-Policy bisa melarang semua skrip inline. */
(function () {
  var t = null;
  try { t = JSON.parse(localStorage.getItem("rubaki-tema")); } catch (e) {}
  document.documentElement.dataset.tema = t || (matchMedia("(prefers-color-scheme: dark)").matches ? "gelap" : "terang");
})();

/* Pengunjung pertama kali yang membuka Beranda dibawa dulu ke "Kenalan dengan RUBAKI" (pembuka.html).
   Tandanya "rubaki-sudah-kenalan" di localStorage, dipasang begitu pembuka.html dibuka (dari mana pun).
   Tidak dialihkan kalau: sudah pernah kenalan, datang dari halaman RUBAKI sendiri, alamat memakai
   ?beranda, atau yang membuka mesin pencari/pratinjau tautan (supaya Google tetap membaca Beranda). */
(function () {
  var KUNCI = "rubaki-sudah-kenalan";
  var p = location.pathname;
  try {
    if (/\/pembuka\.html$/.test(p)) { localStorage.setItem(KUNCI, "1"); return; }
    if (!/\/(index\.html)?$/.test(p)) return;
    if (localStorage.getItem(KUNCI)) return;
    if (/[?&]beranda\b/.test(location.search)) return;
    if (/bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|lighthouse|headless/i.test(navigator.userAgent)) return;
    if (document.referrer && document.referrer.indexOf(location.origin + p.replace(/index\.html$/, "")) === 0) return;
    location.replace("pembuka.html");
  } catch (e) { /* localStorage diblokir (mode privat ketat): biarkan di Beranda */ }
})();
