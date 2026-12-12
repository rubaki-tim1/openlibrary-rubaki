/* RUBAKI · js/kontributor.js. Script khusus halaman ini, fungsi umum ada di js/main.js. */
/* Seluruh isi dibungkus fungsi supaya aman dijalankan ulang saat pindah halaman (js/navigasi.js). */
(function () {

/* ---------- Navbar bening saat posisi paling atas (sama seperti Beranda dan Koleksi) ---------- */
(function () {
  const topbar = document.querySelector(".topbar");
  function aturNavbar() { if (topbar) topbar.classList.toggle("topbar--bening", window.scrollY < 8); }
  window.addEventListener("scroll", aturNavbar, { passive: true });
  aturNavbar();
})();
})();
