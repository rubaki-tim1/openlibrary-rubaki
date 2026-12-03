/* RUBAKI · js/event.js
   Menampilkan daftar dari data/event.js. Kalau alamat punya #id (dari kartu di Beranda),
   halaman langsung menggulir ke event itu dan menyorotnya. */
document.addEventListener("DOMContentLoaded", function () {
  var wadah = document.getElementById("daftarEvent");
  if (!wadah || typeof EVENT === "undefined") return;

  var BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  var hariIni = new Date(); hariIni.setHours(0, 0, 0, 0);

  function berikutnya(ev) {
    var d = new Date(hariIni.getFullYear(), ev.bulan - 1, ev.hari);
    if (d < hariIni) d.setFullYear(d.getFullYear() + 1);
    return d;
  }
  function el(tag, kelas, teks) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks) e.textContent = teks;
    return e;
  }

  var terdekat = EVENT.slice().sort(function (a, b) { return berikutnya(a) - berikutnya(b); })[0];
  var urutKalender = EVENT.slice().sort(function (a, b) { return a.bulan - b.bulan || a.hari - b.hari; });

  urutKalender.forEach(function (ev) {
    var li = el("li", "event-card event-card--" + ev.kategori.toLowerCase());
    li.id = ev.id;
    li.tabIndex = -1;

    var tgl = el("div", "event-card__tgl");
    tgl.appendChild(el("b", "", String(ev.hari)));
    tgl.appendChild(el("span", "", BULAN[ev.bulan - 1]));

    var badan = el("div", "event-card__badan");
    var atas = el("div", "event-card__atas");
    atas.appendChild(el("span", "chip event-card__kategori", ev.kategori));
    if (ev === terdekat) atas.appendChild(el("span", "chip event-card__dekat", "Berikutnya"));
    badan.appendChild(atas);
    badan.appendChild(el("h2", "event-card__nama", ev.nama));
    badan.appendChild(el("p", "event-card__isi", ev.isi));
    if (ev.dasar) {
      var dasar = el("p", "event-card__dasar");
      dasar.appendChild(el("strong", "", "Dasar penetapan "));
      dasar.appendChild(document.createTextNode(ev.dasar));
      badan.appendChild(dasar);
    }

    li.appendChild(tgl);
    li.appendChild(badan);
    wadah.appendChild(li);
  });

  function sorot() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    var target = document.getElementById(id);
    if (!target || !wadah.contains(target)) return;
    wadah.querySelectorAll(".is-sorot").forEach(function (x) { x.classList.remove("is-sorot"); });
    target.classList.add("is-sorot");
    var gerakHalus = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: gerakHalus ? "smooth" : "auto", block: "center" });
    target.focus({ preventScroll: true });
  }
  sorot();
  window.addEventListener("hashchange", sorot);
});
