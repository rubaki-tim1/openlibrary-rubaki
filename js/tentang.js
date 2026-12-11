/* =========================================================
   RUBAKI · js/tentang.js (halaman Tentang)
   Isi: navbar bening saat halaman di posisi paling atas.
   ========================================================= */

/* ---------- Navbar bening saat posisi paling atas (sama seperti Beranda dan Koleksi) ---------- */
(function () {
  const topbar = document.querySelector(".topbar");
  function aturNavbar() { if (topbar) topbar.classList.toggle("topbar--bening", window.scrollY < 8); }
  window.addEventListener("scroll", aturNavbar, { passive: true });
  aturNavbar();
})();
