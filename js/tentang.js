/* =========================================================
   RUBAKI · js/tentang.js (halaman Tentang)
   Isi: navbar bening saat halaman di posisi paling atas,
   dan FAQ "Yang sering ditanyakan" sebagai akordeon.
   ========================================================= */

/* ---------- Navbar bening saat posisi paling atas (sama seperti Beranda dan Koleksi) ---------- */
(function () {
  const topbar = document.querySelector(".topbar");
  function aturNavbar() { if (topbar) topbar.classList.toggle("topbar--bening", window.scrollY < 8); }
  window.addEventListener("scroll", aturNavbar, { passive: true });
  aturNavbar();
})();

/* ---------- FAQ: satu terbuka, yang lain otomatis menutup (pola sama dengan FAQ lisensi di Panduan) ----------
   Gerak buka/tutup mulai dari tinggi saat ini, jadi bisa dibalik di tengah jalan tanpa loncat.
   Tanda +/− langsung berganti saat diketuk. Gerak dimatikan kalau pengunjung memilih "kurangi gerakan". */
(function () {
  const faq = document.getElementById("faq");
  if (!faq) return;
  const tenang = matchMedia("(prefers-reduced-motion: reduce)");
  const DURASI = 260;

  /* tanda +/− ikut kelas .buka, bukan atribut open (yang baru hilang setelah gerak tutup selesai) */
  if (!document.getElementById("faq-gaya")) {
    const gaya = document.createElement("style");
    gaya.id = "faq-gaya";
    gaya.textContent =
      "#faq.dikelola details summary::after{content:'+'}" +
      "#faq.dikelola details.buka summary::after{content:'\\2212'}";
    document.head.appendChild(gaya);
  }
  faq.classList.add("dikelola");

  const lipat = (d, buka) => {
    const p = d.querySelector("p");
    d.classList.toggle("buka", buka);
    if (tenang.matches || !p.animate) { d.open = buka; return; }
    const dari = d.open ? p.offsetHeight : 0;
    const pbDari = d.open ? getComputedStyle(p).paddingBottom : "0px";
    const opDari = d.open ? getComputedStyle(p).opacity : "0";
    if (d._anim) d._anim.cancel();
    d.open = true;
    const penuh = p.scrollHeight;
    const pbPenuh = getComputedStyle(p).paddingBottom;
    p.style.overflow = "hidden";
    const anim = p.animate([
      { height: dari + "px", paddingBottom: pbDari, opacity: opDari },
      { height: (buka ? penuh : 0) + "px", paddingBottom: buka ? pbPenuh : "0px", opacity: buka ? 1 : 0 }
    ], { duration: DURASI, easing: "cubic-bezier(.2,.7,.3,1)" });
    d._anim = anim;
    anim.onfinish = () => {
      d._anim = null;
      p.style.overflow = "";
      if (!buka) d.open = false;
    };
  };

  faq.querySelectorAll("details").forEach((d) => {
    d.classList.toggle("buka", d.open);
    d.querySelector("summary").addEventListener("click", (e) => {
      e.preventDefault();
      if (d.classList.contains("buka")) { lipat(d, false); return; }
      faq.querySelectorAll("details.buka").forEach((x) => lipat(x, false));
      lipat(d, true);
    });
  });
})();
