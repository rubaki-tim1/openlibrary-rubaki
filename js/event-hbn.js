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

    /* ---------- Misi 1: tantangan baca ---------- */
    var bukuMisi = [];
    function tamat(b) {
      var p = (ambil("rubaki-progres", {}) || {})[b.id];
      return b.halaman && b.halaman.length && p != null && p >= b.halaman.length;
    }
    function gambarBuku() {
      var ul = $("#aktBuku"); ul.innerHTML = ""; ul.removeAttribute("aria-busy");
      if (!bukuMisi.length) { ul.append(el("li", "hint", "Buku belum bisa dimuat. Coba muat ulang halaman.")); return; }
      /* kerangka abu-abu diganti daftar buku yang muncul halus satu per satu, tanpa tulisan memuat */
      bukuMisi.forEach(function (b, i) {
        var li = el("li", "akt-buku__item akt-buku__muncul" + (tamat(b) ? " is-tamat" : ""));
        li.style.setProperty("--i", i);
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

    /* ---------- Misi 2 dan 3: main game Arena yang terkait ----------
       Selesai kalau game itu sudah dimainkan sampai akhir sejak event dibuka
       (js/permainan.js mencatat waktu selesai di localStorage "rubaki:selesai-<game>"). */
    var GAME_MISI = {
      kuis: { id: "kuis-kilat", ajak: "Jawab kuis cepat tentang buku-buku di rak RUBAKI." },
      game: { id: "eja", ajak: "Susun huruf jadi nama benda dari cerita bareng Ruba." }
    };
    function selesaiGame(id) {
      var t = 0; try { t = +localStorage.getItem("rubaki:selesai-" + id) || 0; } catch (e) { /* kosong */ }
      return t >= buka.getTime();
    }
    data.kuis = selesaiGame(GAME_MISI.kuis.id);
    data.game = selesaiGame(GAME_MISI.game.id);
    function gambarMisiGame(wadah, m, beres) {
      var w = $(wadah); w.innerHTML = "";
      var isi = el("div", "akt-main");
      isi.append(el("p", beres ? "akt-beres" : "", beres ? "Misi selesai! Mau main lagi?" : m.ajak));
      var a = el("a", "btn " + (beres ? "btn--soft" : "btn--primary"), beres ? "Main lagi" : "Main sekarang");
      a.href = "permainan.html?game=" + m.id;
      isi.append(a); w.append(isi);
    }
    function gambarKuis() { gambarMisiGame("#kuis", GAME_MISI.kuis, data.kuis); }
    function gambarGame() { gambarMisiGame("#game", GAME_MISI.game, data.game); }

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

    gambarBuku(); segar();
    if (terkunci) {
      ["#kuis", "#game"].forEach(function (id) { $(id).innerHTML = ""; $(id).append(el("p", "hint", "Terkunci sampai event dibuka.")); });
    } else { gambarKuis(); gambarGame(); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mulai); else mulai();
})();
