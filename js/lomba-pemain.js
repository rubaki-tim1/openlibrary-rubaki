/* =========================================================
   RUBAKI · js/lomba-pemain.js (halaman Membaca saat lomba)
   Aktif hanya kalau alamatnya detail.html?id=...&lomba=KODE.
   Menghitung langkah pemain lalu mengirimnya ke layar depan lewat LombaServer:
     4 langkah membaca (tiap seperempat buku) + 1 langkah per soal kuis yang dijawab.
   Pembaca biasa tidak memuat Firebase sama sekali.
   detail.html?id=...&lomba=SOLO: Puncak Petualangan main sendiri, tanpa server. Skor akhirnya dibawa ke
   papan peringkat di permainan.html?game=puncak.
   ========================================================= */
(function () {
  const kode = (new URLSearchParams(location.search).get("lomba") || "").toUpperCase();
  if (!/^[A-Z0-9]{4,12}$/.test(kode) || !window.LombaServer) { window.LombaPemain = { aktif: false }; return; }
  const S = window.LombaServer;
  const solo = kode === "SOLO";
  /* RANGKAI: dibuka di dalam ronde Puncak Main Bareng (kuis.html). Tanpa server sendiri; progres dikirim ke halaman induk */
  const rangkai = kode === "RANGKAI" && window.parent !== window;
  if (rangkai) document.documentElement.classList.add("tertanam");
  let nama = "";
  try { nama = JSON.parse(localStorage.getItem("rubaki:nama-main")) || ""; } catch { /* kosong */ }
  window.LombaPemain = { aktif: true, kode, nama };

  const st = { baca: 0, jawab: 0, total: 11, skor: 0, selesai: false, selesaiTerkirim: false, awal: 0, jeda: null };
  const langkah = () => Math.min(st.total, Math.max(st.awal, st.baca + st.jawab));

  /* strip kecil di atas buku: status lomba */
  const strip = document.createElement("div");
  strip.className = "lomba-strip";
  strip.setAttribute("role", "status");
  const main = document.querySelector("main") || document.body;
  main.prepend(strip);
  function segar() {
    const n = langkah();
    strip.innerHTML = "";
    const b = document.createElement("b");
    b.textContent = solo || rangkai ? "Puncak Petualangan" : "Lomba Peluncuran RUBAKI";
    const t = document.createElement("span");
    t.textContent = st.selesai ? `Sampai di puncak! ${st.skor} poin` : `Batu ${Math.round((n / st.total) * 11)} dari 11 · ${st.skor} poin`;
    const bar = document.createElement("i");
    bar.style.width = (n / st.total) * 100 + "%";
    strip.append(b, t, bar);
    if (solo && st.selesai) {
      const a = document.createElement("a");
      a.className = "btn btn--primary lomba-strip__papan";
      a.href = "permainan.html?game=puncak";
      a.textContent = "Kirim ke papan peringkat";
      strip.append(a);
    }
  }

  function kirim() {
    if (rangkai) { window.parent.postMessage({ rubaki: "puncak", langkah: langkah(), total: st.total, skor: st.skor, selesai: st.selesai }, location.origin); return; }
    if (solo) { if (st.selesai) try { sessionStorage.setItem("rubaki:puncak-solo", String(st.skor)); } catch { /* kosong */ } return; }
    clearTimeout(st.jeda);
    st.jeda = setTimeout(async () => {
      const data = { langkah: langkah(), total: st.total, skor: st.skor };
      if (st.selesai && !st.selesaiTerkirim) data.selesai = "sekarang";
      try {
        await S.lapor(kode, data);
        if (data.selesai) st.selesaiTerkirim = true;
      } catch {
        setTimeout(kirim, 2500);
      }
    }, 350);
  }

  document.addEventListener("rubaki:halaman", (e) => {
    const { hal, total } = e.detail;
    if (hal < 0 || !total) return;
    const b = hal >= total ? 4 : Math.floor((4 * hal) / total);
    if (b > st.baca) { st.baca = b; segar(); kirim(); }
  });
  document.addEventListener("rubaki:kuis", (e) => { st.total = Math.max(4, Math.min(20, 4 + e.detail.jumlah)); segar(); kirim(); });
  document.addEventListener("rubaki:jawab", (e) => { st.jawab += e.detail.n; st.skor += e.detail.poin; segar(); kirim(); });
  document.addEventListener("rubaki:selesai", (e) => {
    st.skor = e.detail.skor;
    st.baca = 4;
    st.jawab = st.total - 4;
    st.selesai = true;
    segar();
    kirim();
  });

  segar();
  if (rangkai) { kirim(); return; }
  if (solo) return;
  S.siap().then(async () => {
    const aku = await S.ambilAku(kode).catch(() => null);
    if (!aku) {
      strip.textContent = "Kamu belum terdaftar di lomba ini. Pindai lagi QR di layar depan.";
      window.LombaPemain.aktif = false;
      return;
    }
    if (!nama) window.LombaPemain.nama = aku.nama;
    st.awal = aku.langkah || 0;
    st.skor = Math.max(st.skor, aku.skor || 0);
    if (aku.selesai) { st.selesai = true; st.selesaiTerkirim = true; }
    segar();
    S.pantauSesi(kode, (sesi) => {
      if (sesi && sesi.status === "selesai") strip.classList.add("is-tutup"), (strip.lastChild && (strip.children[1].textContent = "Lomba sudah ditutup. Lihat layar depan!"));
    });
  }).catch(() => { strip.classList.add("is-gagal"); });
})();
