/* RUBAKI · js/pembuka.js
   Kunjungan pertama ke Beranda dalam satu sesi dibuka dulu dengan halaman pembuka (pembuka.html) sebagai pengantar.
   Dipasang di <head> index.html supaya Beranda tidak sempat tampil. index.html?langsung melewati pengantar. */
(function () {
  try {
    var sudah = sessionStorage.getItem("rubaki:pembuka");
    var dariSitus = document.referrer && new URL(document.referrer).origin === location.origin;
    if (!sudah && !dariSitus && !/[?&]langsung/.test(location.search)) {
      sessionStorage.setItem("rubaki:pembuka", "1");
      location.replace("pembuka.html" + location.hash);
    }
  } catch (e) { /* tanpa sessionStorage: langsung ke Beranda */ }
})();
