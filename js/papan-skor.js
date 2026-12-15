/* =========================================================
   RUBAKI · js/papan-skor.js
   Papan peringkat main sendiri, tampil di akhir permainan (permainan.html).
   Pemain mengisi nama sekali (diingat di perangkat), skor terbaiknya dikirim lewat KuisServer.
   Kalau server belum tersambung, skor terbaik tetap disimpan di perangkat ini.
   ========================================================= */
(function () {
  const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks != null) e.textContent = teks; return e; };
  const NAMA_OK = /^[\p{L}\p{N} ]{2,16}$/u;
  const simpan = {
    ambil(k, d) { try { const v = localStorage.getItem("rubaki:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    taruh(k, v) { try { localStorage.setItem("rubaki:" + k, JSON.stringify(v)); } catch { /* mode privat */ } }
  };

  async function daftar(ul, game, sorot) {
    ul.innerHTML = "";
    ul.append(el("li", "papan__kosong", "Memuat papan peringkat…"));
    let baris = [];
    try { baris = await window.KuisServer.ambilPapan(game, 3); }
    catch { ul.innerHTML = ""; ul.append(el("li", "papan__kosong", "Papan peringkat belum tersambung. Skor terbaikmu tetap tersimpan di perangkat ini.")); return; }
    ul.innerHTML = "";
    if (!baris.length) { ul.append(el("li", "papan__kosong", "Belum ada skor. Jadilah yang pertama!")); return; }
    /* cukup 3 teratas, tiap baris diberi bar sinyal: juara 1 tiga batang penuh, juara 3 satu batang */
    baris.slice(0, 3).forEach((b, i) => {
      const li = el("li", "papan__baris" + (b.uid === sorot ? " aku" : ""));
      li.style.setProperty("--i", i);
      const sinyal = el("span", "papan__sinyal"); sinyal.setAttribute("aria-hidden", "true");
      for (let k = 0; k < 3; k++) sinyal.append(el("i", k < 3 - i ? "isi" : ""));
      li.append(sinyal, el("span", "papan__no", String(i + 1)), el("span", "papan__nama", b.nama), el("b", "papan__skor", String(b.skor)));
      ul.append(li);
    });
  }

  function tampil(wadah, game, skor) {
    if (!wadah) return;
    wadah.innerHTML = "";
    wadah.hidden = false;
    const terbaik = simpan.ambil("terbaik-" + game, 0);
    if (skor > terbaik) simpan.taruh("terbaik-" + game, skor);
    wadah.append(el("h2", "papan__judul", "Papan peringkat"));
    wadah.append(el("p", "papan__catatan", "Papan ini untuk main sendiri dan seru-seruan. Hadiah hanya untuk juara Main Bareng di event."));
    if (skor > 0) {
      wadah.append(el("p", "papan__skormu", `Skormu ${skor}` + (skor > terbaik && terbaik ? ", rekor baru!" : terbaik ? ` · terbaikmu ${Math.max(skor, terbaik)}` : "")));
      const form = el("form", "papan__form");
      const label = el("label", "", "Nama di papan"); label.htmlFor = "papanNama";
      const input = el("input"); input.id = "papanNama"; input.maxLength = 16; input.autocomplete = "nickname"; input.value = simpan.ambil("lomba-nama", "");
      const kirim = el("button", "btn btn--primary", "Kirim skor"); kirim.type = "submit";
      const pesan = el("p", "papan__pesan"); pesan.setAttribute("role", "status");
      const baris = el("div", "papan__baris-form"); baris.append(input, kirim);
      form.append(label, baris, pesan);
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const nama = input.value.trim().replace(/\s+/g, " ");
        if (!NAMA_OK.test(nama)) { pesan.textContent = "Nama 2 sampai 16 huruf atau angka, ya."; return; }
        simpan.taruh("lomba-nama", nama);
        kirim.disabled = true; pesan.textContent = "Mengirim…";
        try {
          const tersimpan = await window.KuisServer.kirimSkor(game, nama, skor);
          pesan.textContent = tersimpan > skor ? `Skor terbaikmu masih ${tersimpan}, jadi itu yang dipakai di papan.` : "Skormu sudah masuk papan!";
          daftar(ul, game, window.KuisServer.uid);
        } catch { pesan.textContent = "Belum bisa mengirim. Coba lagi sebentar lagi."; kirim.disabled = false; }
      });
      wadah.append(form);
    }
    const ul = el("ol", "papan__daftar");
    wadah.append(ul);
    daftar(ul, game, null);
  }

  window.PapanSkor = { tampil };
})();
