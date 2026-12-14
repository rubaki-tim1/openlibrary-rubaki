/* RUBAKI · js/event.js
   Menampilkan daftar dari data/event.js. Kalau alamat punya #id (dari kartu di Beranda),
   halaman langsung menggulir ke event itu dan menyorotnya. */
/* Seluruh isi dibungkus fungsi supaya aman dijalankan ulang saat pindah halaman (js/navigasi.js). */
(function () {
document.addEventListener("DOMContentLoaded", function () {
  /* Rak Lencanaku: lencana yang sudah didapat dari event bermisi (lihat js/event-hbn.js) */
  var rak = document.getElementById("evRak");
  if (rak) {
    var LENCANA = [{ id: "sahabat-buku", nama: "Sahabat Buku", event: "Pekan Hari Buku Nasional", ikon: "#i-book", tautan: "event-hbn.html" }];
    var punya = [];
    try { punya = JSON.parse(localStorage.getItem("rubaki-lencana")) || []; } catch (e) { /* kosong */ }
    LENCANA.forEach(function (l) {
      var dapat = punya.indexOf(l.id) >= 0;
      var li = document.createElement("li");
      li.innerHTML = '<a href="' + l.tautan + '" class="lencana' + (dapat ? " is-dapat" : "") + '" aria-label="' + l.nama + (dapat ? ", sudah didapat" : ", belum didapat") + '"><svg aria-hidden="true"><use href="' + l.ikon + '"/></svg></a><span>' + l.nama + '</span><small>' + (dapat ? "Didapat" : "Belum") + "</small>";
      rak.appendChild(li);
    });
  }
  var wadah = document.getElementById("daftarEvent");
  if (!wadah) return;

  /* data/event.js gagal dimuat atau isinya kosong: beri tahu, jangan biarkan halaman kosong */
  var dataAda = typeof EVENT !== "undefined" && Array.isArray(EVENT);
  if (!dataAda || EVENT.length === 0) {
    var pesan = document.createElement("li");
    pesan.className = "event-kosong";
    pesan.innerHTML = dataAda
      ? '<p class="event-kosong__judul">Belum ada event baru.</p><p class="event-kosong__teks">Ruba sedang menyiapkan hari-hari seru berikutnya. Mampir lagi nanti, ya!</p>'
      : '<p class="event-kosong__judul">Daftar event belum bisa dimuat.</p><p class="event-kosong__teks">Coba muat ulang halaman ini.</p>';
    wadah.appendChild(pesan);
    return;
  }

  var BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  var hariIni = new Date(); hariIni.setHours(0, 0, 0, 0);

  function berikutnya(ev) {
    if (ev.tahun) return new Date(ev.tahun, ev.bulan - 1, ev.hari);   /* event sekali jalan */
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

  /* event sekali jalan yang tanggalnya sudah lewat tidak ditampilkan lagi */
  EVENT = EVENT.filter(function (ev) { return !ev.tahun || berikutnya(ev) >= hariIni; });
  var terdekat = EVENT.slice().sort(function (a, b) { return berikutnya(a) - berikutnya(b); })[0];
  /* urut dari yang paling dekat, supaya event yang sebentar lagi (misalnya lomba saat demo) ada di paling atas */
  var urutKalender = EVENT.slice().sort(function (a, b) { return berikutnya(a) - berikutnya(b) || (b.tautan ? 1 : 0) - (a.tautan ? 1 : 0); });

  urutKalender.forEach(function (ev) {
    var li = el("li", "event-card" + (ev === terdekat ? " event-card--dekat" : ""));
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

    if (ev.tautan) {
      var ajak = el("a", "btn btn--primary event-card__ajak", ev.tombol || "Ikut");
      ajak.href = ev.tautan;
      badan.appendChild(ajak);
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
  /* kisi bertumpuk: setiap kartu memakai baris setinggi isinya (baris kisi = 1px) */
  function tataKisi() {
    var gaya = getComputedStyle(wadah);
    var satuKolom = gaya.gridTemplateColumns.split(" ").length < 2;
    wadah.querySelectorAll(".event-card").forEach(function (kartu) {
      if (satuKolom) { kartu.style.gridRowEnd = ""; return; }
      var jarak = parseFloat(getComputedStyle(kartu).marginBottom) || 0;
      kartu.style.gridRowEnd = "span " + Math.ceil(kartu.getBoundingClientRect().height + jarak);
    });
  }
  tataKisi();
  if (window.ResizeObserver) {
    var pengamat = new ResizeObserver(function () { tataKisi(); });
    wadah.querySelectorAll(".event-card").forEach(function (k) { pengamat.observe(k); });
  } else {
    window.addEventListener("resize", tataKisi);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(tataKisi);

  sorot();
  window.addEventListener("hashchange", sorot);
});

/* ---------- Navbar bening saat posisi paling atas (sama seperti Beranda dan Koleksi) ---------- */
(function () {
  const topbar = document.querySelector(".topbar");
  function aturNavbar() { if (topbar) topbar.classList.toggle("topbar--bening", window.scrollY < 8); }
  window.addEventListener("scroll", aturNavbar, { passive: true });
  aturNavbar();
})();
})();
