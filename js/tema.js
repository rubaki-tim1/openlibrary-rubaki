/* RUBAKI · js/tema.js
   Memasang tema terang/gelap sebelum halaman tergambar, supaya tidak berkedip.
   Dimuat di <head> tanpa defer. Dulu berupa skrip inline; dipindah ke file supaya
   Content-Security-Policy bisa melarang semua skrip inline. */

/* Pindahan dari alamat lama (rubaki-tim1.github.io). Halaman penerus di alamat lama membaca
   favorit, progres, lencana, dan level dari browser, lalu mengirimnya lewat #pindah=... di alamat.
   Di sini isinya disalin ke browser, hanya kunci milik RUBAKI dan hanya yang belum ada,
   lalu #pindah dihapus dari alamat. */
(function () {
  var h = location.hash;
  if (h.indexOf("#pindah=") !== 0) return;
  try {
    var b64 = h.slice(8).replace(/-/g, "+").replace(/_/g, "/");
    var teks = decodeURIComponent(escape(atob(b64)));
    var data = JSON.parse(teks);
    Object.keys(data).forEach(function (k) {
      if (!/^(rubaki[-:]|papan:)/.test(k) || typeof data[k] !== "string") return;
      if (localStorage.getItem(k) === null) localStorage.setItem(k, data[k]);
    });
  } catch (e) { /* data rusak atau localStorage diblokir: lewati saja */ }
  history.replaceState(null, "", location.pathname + location.search);
})();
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
