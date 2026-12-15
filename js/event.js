/* RUBAKI · js/event.js
   Menampilkan daftar dari data/event.js. Kalau alamat punya #id (dari kartu di Beranda),
   halaman langsung menggulir ke event itu dan menyorotnya. */
/* Seluruh isi dibungkus fungsi supaya aman dijalankan ulang saat pindah halaman (js/navigasi.js). */
(function () {
document.addEventListener("DOMContentLoaded", function () {
  /* Rak Lencanaku: tujuh lencana pertama dari data/lencana.js. Yang belum didapat tampil abu-abu,
     lalu satu lingkaran titik-titik "Lencana lainnya" membuka halaman lencana.html. */
  var rak = document.getElementById("evRak");
  if (rak && typeof LENCANA !== "undefined") {
    var punya = [];
    try { punya = JSON.parse(localStorage.getItem("rubaki-lencana")) || []; } catch (e) { /* kosong */ }
    LENCANA.slice(0, 7).forEach(function (l) {
      var dapat = punya.indexOf(l.id) >= 0;
      var li = document.createElement("li");
      var tujuan = l.tautan || "lencana.html#" + l.id;
      li.innerHTML = '<a href="' + tujuan + '" class="lencana' + (dapat ? " is-dapat" : "") + '" aria-label="' + l.nama + (dapat ? ", sudah didapat" : ", belum didapat") + '"><svg aria-hidden="true"><use href="' + l.ikon + '"/></svg></a><span>' + l.nama + '</span><small>' + (dapat ? "Didapat" : l.tautan ? "Bisa didapat" : "Belum") + "</small>";
      rak.appendChild(li);
    });
    var lain = document.createElement("li");
    lain.className = "ev-rak__lain";
    lain.innerHTML = '<a href="lencana.html" class="lencana lencana--rahasia" aria-label="Lihat semua lencana"><span aria-hidden="true">+' + Math.max(0, LENCANA.length - 7) + '</span></a><span>Lencana lainnya</span><small>Lihat semua</small>';
    rak.appendChild(lain);
  }
  var wadah = document.getElementById("daftarEvent");
  var sudahBuka = false;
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

  /* Kalau ada event beraktivitas dalam 7 hari ke depan (misalnya lomba saat demo), tampilkan di paling atas */
  var segera = urutKalender.find(function (ev) { return ev.tautan && berikutnya(ev) - hariIni <= 7 * 864e5; });
  var cara = document.querySelector(".ev-cara");
  if (segera && cara) {
    var tglSegera = berikutnya(segera), hariH = tglSegera.getTime() === hariIni.getTime();
    /* di hari H tulisannya Berlangsung, dan garis tepinya menyala berputar */
    var kotak = el("section", "ev-sorot ev-sorot--segera" + (hariH ? " ev-sorot--jalan" : ""));
    kotak.setAttribute("aria-label", hariH ? "Event yang sedang berlangsung" : "Event terdekat");
    var teks = el("div");
    teks.appendChild(el("p", "chip", (hariH ? "Berlangsung · " : "Segera · ") + segera.hari + " " + BULAN[segera.bulan - 1] + " " + tglSegera.getFullYear()));
    teks.appendChild(el("h2", "", segera.nama));
    teks.appendChild(el("p", "", segera.ringkas || segera.isi));
    var tombol = el("a", "btn btn--primary", segera.tombol || "Ikut");
    tombol.href = segera.tautan;
    kotak.appendChild(teks);
    var aksi = el("div", "ev-sorot__aksi");
    aksi.appendChild(tombol);
    if (segera.misi) { var misi = el("a", "btn btn--soft", segera.misiTombol || "Misi event"); misi.href = segera.misi; aksi.appendChild(misi); }
    kotak.appendChild(aksi);
    cara.parentNode.insertBefore(kotak, cara);
  }

  /* Kalender hari peringatan (seperti preview konsep): satu baris ringkas per hari.
     Hari yang punya aktivitas (ada tombol ikut) diberi tanda dan tombolnya selalu terlihat.
     Penjelasan dan dasar penetapan disimpan di dalam baris yang bisa dibuka. */
  urutKalender.forEach(function (ev) {
    var adaAktivitas = !!ev.tautan;
    var li = el("li", "kal" + (adaAktivitas ? " kal--aktif" : "") + (ev === terdekat ? " kal--dekat" : ""));
    li.id = ev.id;
    li.tabIndex = -1;

    var det = document.createElement("details");
    /* hanya satu baris terbuka: awalnya acara beraktivitas yang paling dekat */
    if (adaAktivitas && !wadah.querySelector("details[open]") && !sudahBuka) { det.open = true; sudahBuka = true; }
    det.addEventListener("toggle", function () {
      if (!det.open) return;
      wadah.querySelectorAll("details[open]").forEach(function (x) { if (x !== det) x.open = false; });
    });
    var ring = el("summary", "kal__ring");
    var tgl = el("span", "kal__tgl");
    tgl.appendChild(el("b", "", String(ev.hari)));
    tgl.appendChild(el("span", "", BULAN[ev.bulan - 1].slice(0, 3)));
    var judul = el("span", "kal__judul");
    judul.appendChild(el("span", "kal__nama", ev.nama));
    var tanda = el("span", "kal__tanda");
    tanda.appendChild(el("span", "chip kal__kategori", ev.kategori));
    if (adaAktivitas) tanda.appendChild(el("span", "chip kal__chip-aktif", "Ada aktivitas"));
    if (ev === terdekat) tanda.appendChild(el("span", "chip kal__chip-dekat", "Berikutnya"));
    judul.appendChild(tanda);
    ring.appendChild(tgl);
    ring.appendChild(judul);
    /* tombol Ikuti kecil di sebelah panah, supaya baris tetap ringkas */
    if (adaAktivitas) {
      var ikuti = el("a", "btn btn--primary kal__ikuti", "Ikuti");
      ikuti.href = ev.tautan;
      ikuti.setAttribute("aria-label", (ev.tombol || "Ikuti") + ": " + ev.nama);
      ikuti.addEventListener("click", function (e) { e.stopPropagation(); });
      ring.appendChild(ikuti);
    }
    ring.appendChild(el("span", "kal__panah"));
    det.appendChild(ring);

    var isi = el("div", "kal__isi");
    isi.appendChild(el("p", "", ev.isi));
    if (ev.dasar) {
      var dasar = el("p", "kal__dasar");
      dasar.appendChild(el("strong", "", "Dasar penetapan "));
      dasar.appendChild(document.createTextNode(ev.dasar));
      isi.appendChild(dasar);
    }
    det.appendChild(isi);
    li.appendChild(det);

    wadah.appendChild(li);
  });

  function sorot() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    var target = document.getElementById(id);
    if (!target || !wadah.contains(target)) return;
    wadah.querySelectorAll(".is-sorot").forEach(function (x) { x.classList.remove("is-sorot"); });
    target.classList.add("is-sorot");
    var d = target.querySelector("details"); if (d) d.open = true;
    var gerakHalus = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: gerakHalus ? "smooth" : "auto", block: "center" });
    target.focus({ preventScroll: true });
  }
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
