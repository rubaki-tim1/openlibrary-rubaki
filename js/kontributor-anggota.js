/* RUBAKI · js/kontributor-anggota.js
   Data dan kartu anggota tim di bagian Kontributor halaman Tentang. Dulu skrip inline di kontributor.html;
   dipindah ke file supaya Content-Security-Policy bisa melarang semua skrip inline. */
(function () {
     var DIVISI = [
      { nama: "Pimpinan Project", warna: "krem", ikon: "pimpinan", desc: "Memimpin dan mengoordinasi seluruh divisi." },
    { nama: "Divisi Riset", warna: "biru", ikon: "riset", desc: "Mencari dan menyeleksi cerita anak dari sumber terbuka." },
    { nama: "Divisi Konten", warna: "hijau", ikon: "konten", desc: "Menyusun isi cerita dan data buku." },
    { nama: "Divisi HTML & CSS", warna: "oranye", ikon: "kode", desc: "Membangun tampilan website." },
    { nama: "Divisi Jaringan", warna: "kuning", ikon: "jaringan", desc: "Mengelola jaringan dan hosting website." }
  ];

  var IKON = {
    pimpinan: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
    riset: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/>',
    konten: '<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M14 6l4 4"/>',
    kode: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 5l-4 14"/>',
    jaringan: '<circle cx="12" cy="12" r="2.5"/><circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M10 10.2L6.5 7.5M14 10.2l3.5-2.7M10 13.8l-3.5 2.7M14 13.8l3.5 2.7"/>'
  };
var WARNA_HOODIE = {
    "01-zahra.png": "oranye",
    "02-neshadzira.png": "hijau", "03-shahia.png": "hijau",
    "04-hasna.png": "hijau", "05-rahmi.png": "hijau",
    "06-widya.png": "kuning", "07-fadzhyra.png": "kuning", "08-aqila.png": "kuning",
    "09-hanifa-t.png": "abu", "10-nurfa.png": "abu", "11-tazqia.png": "abu",
    "12-mughny.png": "abu", "13-fauzan.png": "abu", "14-abdan-syakura-zidan.png": "abu",
    "15-zunita.png": "biru", "16-hilyah.png": "biru", "17-afifah.png": "biru",
    "18-saihan.png": "biru", "19-febrian.png": "biru"
  };
  var ANGGOTA = [
    {
      nama: "Zahra Fadhilatunnisa",
      peran: "Ketua",
      jabatan: "Pimpinan", // tulisan di badge, menggantikan "Ketua"
      divisi: "Pimpinan Project",
      foto: "01-zahra.png",
      tugas: "Memimpin project, rapat dengan dosen, dan menilai para ketua."
    },
    {
      nama: "Rahmi Nur'arifah",
      peran: "Ketua",
      divisi: "Divisi Riset",
      foto: "05-rahmi.png",
      tugas: "Memimpin riset web perpustakaan nasional dan internasional."
    },
    {
      nama: "Neshadzira Assyifa Yudha",
      peran: "Anggota",
      divisi: "Divisi Riset",
      foto: "02-neshadzira.png",
      tugas: "Meriset web perpustakaan lain sebagai rujukan RUBAKI."
    },
    {
      nama: "Hasna Syakiran Jamaludin",
      peran: "Anggota",
      divisi: "Divisi Riset",
      foto: "04-hasna.png",
      tugas: "Ikut menyeleksi cerita anak dari sumber terbuka."
    },
    {
      nama: "Shahia Athifa Zarra",
      peran: "Anggota",
      divisi: "Divisi Riset",
      foto: "03-shahia.png",
      tugas: "Membantu memasukkan koleksi hasil riset ke data RUBAKI."
    },
    {
      nama: "Fadzhyra Naurha Ramadhani Saputra",
      baris: ["Fadzhyra Naurha", "Ramadhani Saputra"], // tampil 2 baris di kartu
      peran: "Ketua",
      divisi: "Divisi Konten",
      foto: "07-fadzhyra.png",
      tugas: "Mengoordinasi divisi, membuat logo, teks, dan animasi pembuka."
    },
    {
      nama: "Widya Pitaloka",
      peran: "Anggota",
      divisi: "Divisi Konten",
      foto: "06-widya.png",
      tugas: "Mengumpulkan koleksi beserta metadata dan mengedit dokumentasi."
    },
    {
      nama: "Aqila Naufal Rafif",
      peran: "Anggota",
      divisi: "Divisi Konten",
      foto: "08-aqila.png",
      tugas: "Membuat palet warna, ikon, avatar tim, dan poster demonstrasi."
    },
    {
      nama: "Muhammad Mughny Assyidiqi",
      peran: "Ketua",
      divisi: "Divisi HTML & CSS",
      foto: "12-mughny.png",
      tugas: "Mengarahkan pembagian halaman, merevisi, dan menggabungkan hasil."
    },
    {
      nama: "Muhamad Fauzan Habibie",
      peran: "Anggota",
      divisi: "Divisi HTML & CSS",
      foto: "13-fauzan.png",
      tugas: "Membangun Beranda dan mengubah isi koleksi jadi buku yang bisa dibalik."
    },
    {
      nama: "Hanifa Tazkiyah",
      peran: "Anggota",
      divisi: "Divisi HTML & CSS",
      foto: "09-hanifa-t.png",
      tugas: "Menyusun aturan tampilan, CSS global, dan data buku."
    },
    {
      nama: "Nur Fadillah Azzakiyah",
      peran: "Anggota",
      divisi: "Divisi HTML & CSS",
      foto: "10-nurfa.png",
      tugas: "Menyusun Panduan Orang Tua dan Guru serta bagian Kontributor."
    },
    {
      nama: "Tazqia Dewi Stepani",
      peran: "Anggota",
      divisi: "Divisi HTML & CSS",
      foto: "11-tazqia.png",
      tugas: "Membangun halaman Detail Koleksi berisi info lengkap tiap buku."
    },
    {
      nama: "Abdan Syakura Zidan",
      peran: "Anggota",
      divisi: "Divisi HTML & CSS",
      foto: "14-abdan-syakura-zidan.png",
      tugas: "Membangun halaman Koleksi dengan pencarian dan filter jenjang."
    },
    {
      nama: "Zunita Rafa Ayu Cintya",
      peran: "Ketua",
      divisi: "Divisi Jaringan",
      foto: "15-zunita.png",
      tugas: "Memimpin hosting dan mengisi halaman buku satu per satu di Sheet."
    },
    {
      nama: "Muhamad Febrian Azhar",
      peran: "Anggota",
      divisi: "Divisi Jaringan",
      foto: "19-febrian.png",
      tugas: "Membantu menayangkan web RUBAKI lewat hosting divisi."
    },
    {
      nama: "Nur Afifah Ainul Mardhiyah",
      peran: "Anggota",
      divisi: "Divisi Jaringan",
      foto: "17-afifah.png",
      tugas: "Ikut menjaga jaringan dan hosting supaya RUBAKI bisa dibuka."
    },
    {
      nama: "Hilyah Ajrillah",
      peran: "Anggota",
      divisi: "Divisi Jaringan",
      foto: "16-hilyah.png",
      tugas: "Mendukung kerja Divisi Jaringan dalam menayangkan web."
    },
    {
      nama: "Saihan Nawawi Alghifari",
      peran: "Anggota",
      divisi: "Divisi Jaringan",
      foto: "18-saihan.png",
      tugas: "Ikut mengecek web RUBAKI setelah tayang di internet."
    }
  ];

  (function () {
    var root = document.getElementById("daftar-kontributor");

    if (!root) return;

    var jenisSentuh = "mouse";
    function tutupSemua() {
      root.querySelectorAll(".kartu-orang.nongol, .kartu-orang.laci-buka").forEach(function (k) {
        k.classList.remove("nongol", "laci-buka");
        k.setAttribute("aria-expanded", "false");
        k.style.marginBottom = "";
      });
    }
    // Ketuk di luar kartu juga mengembalikan avatar
    document.addEventListener("click", function (e) {
      if (!e.target.closest || !e.target.closest(".kartu-orang")) tutupSemua();
    });

    DIVISI.forEach(function (d) {
      var sec = document.createElement("section");
      sec.className = "divisi";

      var h = document.createElement("h2");
      h.textContent = d.nama;

      var p = document.createElement("p");
      p.className = "divisi-desc";
      p.textContent = d.desc;

      var ul = document.createElement("ul");
      ul.className = "grid-orang";

      // Mengambil anggota sesuai divisi
      // Ketua selalu ditempatkan paling awal
      var anggotaDivisi = ANGGOTA
        .filter(function (a) {
          return a.divisi === d.nama;
        })
        .sort(function (a, b) {
          return (a.peran === "Ketua" ? 0 : 1) -
                 (b.peran === "Ketua" ? 0 : 1);
        });

      anggotaDivisi.forEach(function (a) {
        var li = document.createElement("li");
        li.className = "kartu-orang hd-" + (WARNA_HOODIE[a.foto] || "biru"); 

       // Simbol divisi besar di pojok kanan atas
        var ik = document.createElement("span");
        ik.className = "ikon-besar";
        ik.setAttribute("aria-hidden", "true");
        ik.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + IKON[d.ikon] + '</svg>';

        // Foto avatar
        var img = document.createElement("img");
        img.className = "avatar-orang";
        img.src = "img/" + a.foto;
        img.alt = "Avatar " + a.nama;
        img.loading = "lazy";

        // Bingkai yang memotong badan di pinggir bawah kartu,
        // tapi membiarkan kepala keluar lewat atas
        var bingkai = document.createElement("span");
        bingkai.className = "ava-bingkai";
        bingkai.appendChild(img);

        // Nama anggota
        var n = document.createElement("span");
        n.className = "nama-orang";
        if (a.baris) {
          // Nama dipecah sesuai data, satu span per baris
          a.baris.forEach(function (t) {
            var bs = document.createElement("span");
            bs.className = "nama-baris";
            bs.textContent = t;
            n.appendChild(bs);
          });
        } else {
          n.textContent = a.nama;
        }

        li.appendChild(ik);
        li.appendChild(bingkai);
        li.appendChild(n);

        // Badge ketua
        if (a.peran === "Ketua") {
          var b = document.createElement("span");
          b.className = "badge-ketua";
          b.textContent = a.jabatan || "Ketua";
          li.appendChild(b);
        }
        // Laci keterangan: tersembunyi di bawah kartu, keluar saat kartu diklik atau diketuk.
        // Posisinya absolut, jadi kartu lain tidak bergeser.
        if (a.tugas) {
          var t = document.createElement("p");
          t.className = "laci-orang";
          t.id = "laci-" + a.foto.replace(/\W+/g, "-");
          t.textContent = a.tugas;
          li.appendChild(t);
          li.tabIndex = 0;
          li.setAttribute("role", "button");
          li.setAttribute("aria-expanded", "false");
          li.setAttribute("aria-controls", t.id);
          li.setAttribute("aria-label", a.nama + ", lihat apa yang dikerjakan");
        }
        // Efek 3D: avatar miring mengikuti kursor (mouse saja,
        // supaya tidak mengganggu geser layar di HP)
        li.addEventListener("pointermove", function (e) {
          if (e.pointerType !== "mouse") return;
          var r = li.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width - 0.5;
          var y = (e.clientY - r.top) / r.height - 0.5;
          img.style.setProperty("--ry", (x * 24) + "deg");
          img.style.setProperty("--rx", (-y * 16) + "deg");
        });
        li.addEventListener("pointerleave", function () {
          img.style.setProperty("--ry", "0deg");
          img.style.setProperty("--rx", "0deg");
        });

        li.addEventListener("pointerdown", function (e) { jenisSentuh = e.pointerType; });
        // Klik atau ketuk: laci keterangan keluar, klik lagi untuk menutup.
        // Di layar sentuh avatar ikut nongol, karena tidak ada hover.
        function bukaTutup() {
          var buka = !li.classList.contains("laci-buka");
          tutupSemua();
          if (!buka) return;
          li.classList.add("laci-buka");
          li.setAttribute("aria-expanded", "true");
          // HP (satu kolom): beri ruang setinggi laci supaya kartu di bawahnya ikut turun
          if (matchMedia("(max-width: 599px)").matches) li.style.marginBottom = (t.offsetHeight + 6) + "px";
          if (jenisSentuh !== "mouse") li.classList.add("nongol");
        }
        li.addEventListener("click", bukaTutup);
        li.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); jenisSentuh = "mouse"; bukaTutup(); }
          if (e.key === "Escape") tutupSemua();
        });

        ul.appendChild(li);
      });

      sec.appendChild(h);
      sec.appendChild(p);
      sec.appendChild(ul);

      root.appendChild(sec);
    });

    /* Hemat tenaga di HP: avatar hanya melayang saat kartunya terlihat di layar */
    var semuaKartu = root.querySelectorAll(".kartu-orang");
    if ("IntersectionObserver" in window) {
      var pengamatKartu = new IntersectionObserver(function (isi) {
        isi.forEach(function (x) { x.target.classList.toggle("di-layar", x.isIntersecting); });
      });
      semuaKartu.forEach(function (k) { pengamatKartu.observe(k); });
    } else {
      semuaKartu.forEach(function (k) { k.classList.add("di-layar"); });
    }
  })();
})();
