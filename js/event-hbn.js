/* RUBAKI · js/event-hbn.js (versi mentah)
   Pekan Hari Buku Nasional: 3 misi (tamatkan 2 dari 3 buku, kuis, huruf berserakan) lalu Lencana Sahabat Buku.
   Semua tersimpan di browser (localStorage "rubaki-event-hbn" dan "rubaki-lencana"), tanpa akun.
   Status event dihitung dari tanggal: buka 10 sampai 24 Mei. Di luar tanggal itu misi tetap bisa dicoba
   (mode coba) supaya bisa didemokan kapan saja. Tambah ?status=datang|jalan|selesai untuk simulasi. */
(function () {
  function mulai() {
    var $ = function (s) { return document.querySelector(s); };
    if (!$("#aktBaca")) return;

    /* satu halaman untuk dua event bermisi: Pekan Hari Buku Nasional (bawaan) dan Peluncuran RUBAKI (?event=peluncuran) */
    var EV = {
      hbn: { judul: "Pekan Hari Buku Nasional", buka: [4, 10], tutup: [4, 24], tahunTetap: null, lencana: "sahabat-buku", namaLencana: "Lencana Sahabat Buku",
        fakta: "17 Mei dipilih karena Perpustakaan Nasional RI berdiri pada 17 Mei 1980 dan IKAPI pada 17 Mei 1950. Ayo rayakan dengan menamatkan buku!" },
      peluncuran: { judul: "Misi Peluncuran RUBAKI", buka: [11, 15], tutup: [11, 20], tahunTetap: 2026, lencana: "penjelajah-pertama", namaLencana: "Lencana Penjelajah Pertama",
        fakta: "RUBAKI resmi dibuka 15 Desember 2026. Jadilah penjelajah pertama: tamatkan buku, jawab kuis, dan susun huruf bareng Ruba!" }
    };
    var idEv = new URLSearchParams(location.search).get("event") === "peluncuran" ? "peluncuran" : "hbn", E = EV[idEv];
    var KUNCI = idEv === "hbn" ? "rubaki-event-hbn" : "rubaki-event-" + idEv, KUNCI_LENCANA = "rubaki-lencana";
    document.title = E.judul + " · RUBAKI";
    $("#hbn-title").textContent = E.judul;
    $(".hbn-fakta").textContent = E.fakta;
    document.querySelectorAll(".hbn-misi__lencana b, #dlgLencana p b").forEach(function (b) { b.textContent = E.namaLencana; });
    var pDlg = $("#dlgLencana p"); if (pDlg) pDlg.firstChild.textContent = "Kamu menyelesaikan semua misi " + E.judul + ". ";
    var ambil = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
    var taruh = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* mode privat */ } };
    var data = ambil(KUNCI, { kuis: false, game: false });
    var simpan = function () { taruh(KUNCI, data); };
    var el = function (tag, kelas, teks) { var e = document.createElement(tag); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };

    /* ---------- status dan tanggal ---------- */
    var BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    var kini = new Date(), th = E.tahunTetap || kini.getFullYear();
    var buka = new Date(th, E.buka[0], E.buka[1]), tutup = new Date(th, E.tutup[0], E.tutup[1], 23, 59);
    if (!E.tahunTetap && kini > tutup) { buka = new Date(th + 1, E.buka[0], E.buka[1]); tutup = new Date(th + 1, E.tutup[0], E.tutup[1], 23, 59); }
    var status = kini >= buka && kini <= tutup ? "jalan" : kini > tutup ? "selesai" : "datang";
    var paksa = new URLSearchParams(location.search).get("status");
    if (paksa === "datang" || paksa === "jalan" || paksa === "selesai") status = paksa;
    $("#hbnTanggal").textContent = buka.getDate() + " sampai " + tutup.getDate() + " " + BULAN[tutup.getMonth()] + " " + buka.getFullYear();
    $("#hbnStatus").textContent = status === "jalan" ? "Sedang berlangsung" : status === "selesai" ? "Sudah berakhir" : "Akan datang";
    $("#hbnStatus").dataset.status = status;
    var hari = Math.ceil((buka - kini) / 864e5);
    $("#hbnPengumuman").textContent = status === "jalan" ? "Event sedang buka! Selesaikan 3 misi sebelum " + tutup.getDate() + " " + BULAN[tutup.getMonth()] + "."
      : status === "selesai" ? "Event sudah berakhir. Lencana yang sudah didapat tetap tersimpan di Rak Lencanaku."
      : "Event ini buka " + hari + " hari lagi. Misinya bisa dimainkan mulai tanggal itu, ya!";
    /* misi hanya bisa dimainkan saat event berlangsung */
    var terkunci = status !== "jalan";
    document.querySelector(".hbn-akt").classList.toggle("is-kunci", terkunci);
    $("#hbnUlang").hidden = terkunci;

    /* ---------- Misi 1: tantangan baca ---------- */
    var bukuMisi = [];
    function tamat(b) {
      var p = (ambil("rubaki-progres", {}) || {})[b.id];
      return b.halaman && b.halaman.length && p != null && p >= b.halaman.length;
    }
    function gambarBuku() {
      var ul = $("#aktBuku"); ul.innerHTML = "";
      if (!bukuMisi.length) { ul.append(el("li", "hint", "Buku belum bisa dimuat. Coba muat ulang halaman.")); return; }
      bukuMisi.forEach(function (b) {
        var li = el("li", "akt-buku__item" + (tamat(b) ? " is-tamat" : ""));
        li.append(el("span", "akt-buku__judul", b.judul));
        var a = el("a", "btn " + (tamat(b) ? "btn--ghost" : "btn--soft"), tamat(b) ? "Tamat ✓" : "Baca");
        a.href = "detail.html?id=" + encodeURIComponent(b.id);
        li.append(a); ul.append(li);
      });
    }
    var bacaBeres = function () { return bukuMisi.filter(tamat).length >= 2; };
    if (typeof muatKoleksiSheet === "function") {
      muatKoleksiSheet().then(function (semua) {
        var flip = semua.filter(function (b) { return b.halaman && b.halaman.length; });
        var suka = ["aku-sayang-ibu", "apakah-sudah-asin"];
        flip.sort(function (a, b) { return (suka.indexOf(b.id) >= 0) - (suka.indexOf(a.id) >= 0); });
        bukuMisi = flip.slice(0, 3);
        gambarBuku(); segar();
      }).catch(function () { gambarBuku(); });
    }

    /* ---------- Misi 2: kuis ---------- */
    var SOAL = idEv === "peluncuran" ? [
      { t: "Apa kepanjangan RUBAKI?", p: ["Ruang Baca Kita", "Rumah Buku Kita", "Rak Buku Kita"], b: 0 },
      { t: "Siapa nama maskot RUBAKI?", p: ["Rubah", "Ruba", "Kiki"], b: 1 },
    ] : [
      { t: "Tanggal berapa Hari Buku Nasional diperingati?", p: ["17 Mei", "2 Mei", "17 Agustus"], b: 0 },
      { t: "Perpustakaan Nasional RI berdiri pada tahun…", p: ["1945", "1980", "2002"], b: 1 },
    ];
    SOAL = SOAL.concat([
      { t: "Kalau membagikan cerita, apa yang perlu disebut?", p: ["Nama penulis dan sumbernya", "Harga bukunya", "Warna sampulnya"], b: 0 },
      { t: "Jenjang A di RUBAKI cocok untuk…", p: ["Pembaca dini", "Pembaca semenjana", "Orang dewasa"], b: 0 },
      { t: "Apa yang sebaiknya dilakukan setelah selesai membaca satu buku di layar?", p: ["Langsung baca 5 buku lagi", "Istirahatkan mata sebentar", "Mematikan lampu"], b: 1 }
    ]);
    function gambarKuis() {
      var w = $("#kuis"); w.innerHTML = "";
      if (data.kuis) { w.append(el("p", "akt-beres", "Kuis selesai! Kamu lolos.")); return; }
      var i = 0, benar = 0;
      (function soal() {
        w.innerHTML = "";
        if (i >= SOAL.length) {
          if (benar >= 4) { data.kuis = true; simpan(); gambarKuis(); segar(); return; }
          w.append(el("p", "", "Benar " + benar + " dari " + SOAL.length + ". Butuh minimal 4 benar."));
          var u = el("button", "btn btn--primary", "Coba lagi"); u.type = "button";
          u.addEventListener("click", function () { i = 0; benar = 0; soal(); }); w.append(u); return;
        }
        var s = SOAL[i];
        w.append(el("p", "hbn-kuis__no", "Soal " + (i + 1) + " dari " + SOAL.length), el("p", "hbn-kuis__tanya", s.t));
        var box = el("div", "hbn-kuis__pilihan");
        s.p.forEach(function (teks, k) {
          var b = el("button", "btn btn--soft", teks); b.type = "button";
          b.addEventListener("click", function () {
            [].forEach.call(box.children, function (x) { x.disabled = true; });
            b.classList.add(k === s.b ? "is-benar" : "is-salah");
            box.children[s.b].classList.add("is-benar");
            if (k === s.b) benar++;
            setTimeout(function () { i++; soal(); }, 900);
          });
          box.append(b);
        });
        w.append(box);
      })();
    }

    /* ---------- Misi 3: huruf berserakan ---------- */
    var KATA = ["BUKU", "BACA", "CERITA", "RAK"];
    function acak(k) { var a = k.split(""); do { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } } while (a.join("") === k); return a; }
    function gambarGame() {
      var w = $("#game"); w.innerHTML = "";
      if (data.game) { w.append(el("p", "akt-beres", "Semua kata tersusun. Hebat!")); return; }
      var n = 0;
      (function kata() {
        w.innerHTML = "";
        if (n >= KATA.length) { data.game = true; simpan(); gambarGame(); segar(); return; }
        var target = KATA[n], jawab = "";
        w.append(el("p", "hbn-kuis__no", "Kata " + (n + 1) + " dari " + KATA.length + " · ketuk hurufnya berurutan"));
        var hasil = el("p", "hbn-game__hasil", "_ ".repeat(target.length).trim());
        var box = el("div", "hbn-game__huruf");
        acak(target).forEach(function (h) {
          var b = el("button", "hbn-game__btn", h); b.type = "button";
          b.addEventListener("click", function () {
            jawab += h; b.disabled = true;
            hasil.textContent = (jawab + "_".repeat(target.length - jawab.length)).split("").join(" ");
            if (jawab.length === target.length) {
              if (jawab === target) { hasil.classList.add("is-benar"); setTimeout(function () { n++; kata(); }, 700); }
              else { hasil.classList.add("is-salah"); setTimeout(kata, 800); }
            }
          });
          box.append(b);
        });
        var ulang = el("button", "btn btn--ghost", "Ulang kata ini"); ulang.type = "button"; ulang.addEventListener("click", kata);
        w.append(hasil, box, ulang);
      })();
    }

    /* ---------- progres misi dan lencana ---------- */
    function segar() {
      var beres = [bacaBeres(), data.kuis, data.game];
      var jml = beres.filter(Boolean).length;
      $("#cekBaca").classList.toggle("is-beres", beres[0]);
      $("#cekKuis").classList.toggle("is-beres", beres[1]);
      $("#cekGame").classList.toggle("is-beres", beres[2]);
      $("#hbnMisiTeks").textContent = jml + " dari 3 misi selesai";
      $("#hbnBar").style.width = (jml / 3) * 100 + "%";
      var lencana = ambil(KUNCI_LENCANA, []);
      var punya = lencana.indexOf(E.lencana) >= 0;
      if (jml === 3 && !punya) {
        lencana.push(E.lencana); taruh(KUNCI_LENCANA, lencana); punya = true;
        var d = $("#dlgLencana"); if (d && d.showModal) d.showModal();
      }
      $("#hbnLencana").classList.toggle("is-dapat", punya);
      $("#hbnLencanaKet").textContent = punya ? "Sudah kamu dapatkan!" : "Selesaikan 3 misi untuk mendapatkannya.";
    }
    $("#hbnUlang").addEventListener("click", function () {
      data = { kuis: false, game: false }; simpan();
      taruh(KUNCI_LENCANA, ambil(KUNCI_LENCANA, []).filter(function (x) { return x !== E.lencana; }));
      gambarKuis(); gambarGame(); segar();
    });

    gambarBuku(); segar();
    if (terkunci) {
      ["#kuis", "#game"].forEach(function (id) { $(id).innerHTML = ""; $(id).append(el("p", "hint", "Terkunci sampai event dibuka.")); });
    } else { gambarKuis(); gambarGame(); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mulai); else mulai();
})();
