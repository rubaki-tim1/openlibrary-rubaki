/* =========================================================
   RUBAKI · js/papan-skor.js
   Papan peringkat main sendiri (permainan.html): tampil di akhir permainan dan dari tombol
   Papan peringkat di Arena. Ada dua papan:
   - Minggu ini   : mulai kosong lagi tiap Senin, jadi pemain baru tetap punya kesempatan juara
   - Semua waktu  : skor terbaik tiap orang sejak papan dibuka
   Tiga teratas tampil sebagai podium kecil, lalu peringkat 4 sampai 10. Kalau kamu di luar 10 besar,
   barismu tetap muncul di bawah dengan nomor peringkatnya.
   Pemain mengisi nama sekali (diingat di perangkat), skor terbaiknya dikirim lewat KuisServer.
   Kalau server belum tersambung, skor terbaik tetap disimpan di perangkat ini.
   ========================================================= */
(function () {
  const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };
  const NAMA_OK = /^[\p{L}\p{N} ]{2,16}$/u;
  const TAMPIL = 10, AMBIL = 50;
  const simpan = {
    ambil(k, d) { try { const v = localStorage.getItem("rubaki:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    taruh(k, v) { try { localStorage.setItem("rubaki:" + k, JSON.stringify(v)); } catch { /* mode privat */ } }
  };
  const HARI = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long" });
  const MAHKOTA = '<svg viewBox="0 0 24 16" aria-hidden="true"><path d="M2 14 L1 3 L7 8 L12 1 L17 8 L23 3 L22 14 Z" fill="currentColor"/></svg>';

  function baris(b, i, aku) {
    const li = el("li", "papan__baris" + (b.uid && b.uid === aku ? " aku" : ""));
    li.style.setProperty("--i", i);
    li.append(el("span", "papan__no", String(b.no)), el("span", "papan__nama", b.nama + (b.uid && b.uid === aku ? " (kamu)" : "")), el("b", "papan__skor", String(b.skor)));
    return li;
  }

  function podium(tiga, aku) {
    const ol = el("ol", "papan__podium");
    /* urutan tampil 2, 1, 3 supaya juara 1 di tengah dan paling tinggi */
    [1, 0, 2].forEach((i) => {
      const b = tiga[i];
      const li = el("li", "papan__juara papan__juara--" + (i + 1) + (b ? "" : " kosong") + (b && b.uid && b.uid === aku ? " aku" : ""));
      li.style.setProperty("--i", i);
      const mahkota = el("span", "papan__mahkota");
      if (i === 0) mahkota.innerHTML = MAHKOTA;
      li.append(mahkota, el("span", "papan__juara-nama", b ? b.nama + (b.uid && b.uid === aku ? " (kamu)" : "") : "Belum ada"), el("b", "papan__juara-skor", b ? b.skor + " poin" : "–"));
      li.append(el("span", "papan__tiang", String(i + 1)));
      ol.append(li);
    });
    return ol;
  }

  async function isiDaftar(wadah, game, minggu) {
    wadah.innerHTML = "";
    wadah.setAttribute("aria-busy", "true");
    wadah.append(el("p", "papan__kosong", "Memuat papan peringkat…"));
    let semua = [];
    try { semua = await window.KuisServer.ambilPapan(game, AMBIL, minggu); }
    catch {
      wadah.innerHTML = ""; wadah.removeAttribute("aria-busy");
      wadah.append(el("p", "papan__kosong", "Papan peringkat belum tersambung. Skor terbaikmu tetap tersimpan di perangkat ini."));
      return;
    }
    wadah.innerHTML = ""; wadah.removeAttribute("aria-busy");
    const aku = window.KuisServer.uid;
    semua = semua.map((b, i) => ({ ...b, no: i + 1 }));
    if (!semua.length) {
      wadah.append(el("p", "papan__kosong", minggu ? "Belum ada skor minggu ini. Main sekarang dan jadilah yang pertama!" : "Belum ada skor. Jadilah yang pertama!"));
      return;
    }
    wadah.append(podium(semua.slice(0, 3), aku));
    const lain = semua.slice(3, TAMPIL);
    const ol = el("ol", "papan__daftar");
    lain.forEach((b, i) => ol.append(baris(b, i, aku)));
    const saya = semua.find((b) => b.uid === aku);
    if (saya && saya.no > TAMPIL) {
      ol.append(el("li", "papan__jeda", "···"));
      ol.append(baris(saya, lain.length, aku));
    }
    if (ol.children.length) wadah.append(ol);
    const terbaik = simpan.ambil("terbaik-" + game, 0);
    if (!saya && terbaik > 0 && !minggu) wadah.append(el("p", "papan__catatan", `Skor terbaikmu ${terbaik}. Kirim skormu setelah main supaya masuk papan.`));
  }

  /* opsi.judul: false kalau judul "Papan peringkat" sudah ada di sebelahnya (dibuka dari Arena) */
  function tampil(wadah, game, skor, opsi = {}) {
    if (!wadah) return;
    wadah.innerHTML = "";
    wadah.hidden = false;
    const terbaik = simpan.ambil("terbaik-" + game, 0);
    if (skor > terbaik) simpan.taruh("terbaik-" + game, skor);
    if (opsi.judul !== false) wadah.append(el("h2", "papan__judul", "Papan peringkat"));

    /* tab Minggu ini / Semua waktu, dibuat sendiri (bukan elemen bawaan browser) */
    let minggu = simpan.ambil("papan-tab", "minggu") !== "semua";
    const tab = el("div", "papan__tab");
    tab.setAttribute("role", "tablist");
    tab.setAttribute("aria-label", "Pilih papan peringkat");
    const geser = el("span", "papan__tab-geser");
    const tMinggu = el("button", "papan__tab-tombol", "Minggu ini");
    const tSemua = el("button", "papan__tab-tombol", "Semua waktu");
    const isi = el("div", "papan__isi");
    isi.id = "papanIsi-" + game;
    isi.setAttribute("role", "tabpanel");
    const keterangan = el("p", "papan__minggu");
    [tMinggu, tSemua].forEach((t) => { t.type = "button"; t.setAttribute("role", "tab"); t.setAttribute("aria-controls", isi.id); });
    tab.append(geser, tMinggu, tSemua);

    const senin = window.MingguPapan ? window.MingguPapan.senin() : null;
    const ganti = (m, fokus) => {
      minggu = m;
      simpan.taruh("papan-tab", m ? "minggu" : "semua");
      tab.classList.toggle("is-semua", !m);
      tMinggu.setAttribute("aria-selected", String(m)); tMinggu.tabIndex = m ? 0 : -1;
      tSemua.setAttribute("aria-selected", String(!m)); tSemua.tabIndex = m ? -1 : 0;
      if (fokus) (m ? tMinggu : tSemua).focus();
      if (m && senin) { const depan = new Date(senin); depan.setDate(depan.getDate() + 7); keterangan.textContent = `Papan minggu ini mulai lagi ${HARI.format(depan)}.`; }
      else keterangan.textContent = "Skor terbaik tiap pemain sejak papan dibuka.";
      isiDaftar(isi, game, m);
    };
    tMinggu.addEventListener("click", () => minggu || ganti(true));
    tSemua.addEventListener("click", () => minggu && ganti(false));
    tab.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); ganti(!minggu, true); } });

    if (skor > 0) {
      wadah.append(el("p", "papan__skormu", `Skormu ${skor}` + (skor > terbaik && terbaik ? ", rekor baru!" : terbaik ? ` · terbaikmu ${Math.max(skor, terbaik)}` : "")));
      const form = el("form", "papan__form");
      const label = el("label", "", "Nama di papan"); label.htmlFor = "papanNama";
      const input = el("input"); input.id = "papanNama"; input.maxLength = 16; input.autocomplete = "nickname"; input.value = simpan.ambil("lomba-nama", "");
      const kirim = el("button", "btn btn--primary", "Kirim skor"); kirim.type = "submit";
      const pesan = el("p", "papan__pesan"); pesan.setAttribute("role", "status");
      const bf = el("div", "papan__baris-form"); bf.append(input, kirim);
      form.append(label, bf, pesan);
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const nama = input.value.trim().replace(/\s+/g, " ");
        if (!NAMA_OK.test(nama)) { pesan.textContent = "Nama 2 sampai 16 huruf atau angka, ya."; return; }
        simpan.taruh("lomba-nama", nama);
        kirim.disabled = true; pesan.textContent = "Mengirim…";
        try {
          const tersimpan = await window.KuisServer.kirimSkor(game, nama, skor);
          pesan.textContent = tersimpan > skor ? `Skor terbaikmu masih ${tersimpan}, jadi itu yang dipakai di papan Semua waktu.` : "Skormu sudah masuk papan!";
          isiDaftar(isi, game, minggu);
        } catch { pesan.textContent = "Belum bisa mengirim. Coba lagi sebentar lagi."; kirim.disabled = false; }
      });
      wadah.append(form);
    }
    wadah.append(tab, keterangan, isi);
    wadah.append(el("p", "papan__catatan papan__catatan--kecil", "Papan ini untuk main sendiri dan seru-seruan. Hadiah hanya untuk juara Main Bareng di event."));
    ganti(minggu);
  }

  window.PapanSkor = { tampil };
})();
