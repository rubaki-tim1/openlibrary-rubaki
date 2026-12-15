/* RUBAKI · js/rubah-lomba.js
   RUBA untuk lomba. Gambarnya dari img/ruba/ (dibuat di Gemini dari maskot asli):
   - img/ruba/badan/<outfit>-<tampak>.png  RUBA berdiri dengan pakaiannya
   - img/ruba/aks/<aksesori>-<tampak>.png  aksesori kepala, sudah di posisi yang pas
   Semua gambar berukuran sama (198 x 312) dan posisinya sudah sejajar, jadi cukup ditumpuk.
   Warna bulu bisa diganti: piksel oranye bulu diwarnai ulang di kanvas, baju tidak ikut berubah.
   Tampak: "depan" untuk lobi dan podium, "serong" untuk jalur naik gunung.

   Pakai: RubahLomba.gambar({ outfit: "batik", warna: "salju", aksesori: ["kacamata"], tampak: "depan" })
            .then((src) => img.src = src) */
(function () {
  const W = 198, H = 312;
  const OUTFIT = {
    "polos": "Polos",
    "pustakawan": "Pustakawan",
    "petualang": "Petualang",
    "santai": "Santai",
    "batik": "Batik",
    "pramuka": "Pramuka",
    "pesta-peluncuran": "Pesta",
    "anak-sekolah": "Sekolah",
    "pendongeng": "Pendongeng"
  };
  /* warna bulu: hsv null berarti oranye asli. [hue 0-1, saturasi, terang] */
  const WARNA = {
    oranye: { nama: "Oranye", hsv: null, contoh: "#F08C39" },
    merah: { nama: "Merah", hsv: [0.0, 0.72, 0.86], contoh: "#DB3D3D" },
    cokelat: { nama: "Cokelat", hsv: [0.07, 0.55, 0.62], contoh: "#9E6A47" },
    emas: { nama: "Emas", hsv: [0.11, 0.70, 0.93], contoh: "#EDB447" },
    salju: { nama: "Salju", hsv: [0.58, 0.06, 0.92], contoh: "#DCE3EA" },
    abu: { nama: "Abu", hsv: [0.75, 0.08, 0.60], contoh: "#928D99" }
  };
  const AKSESORI = {
    "topi-cap": "Topi",
    "headphone": "Headphone",
    "kacamata": "Kacamata",
    "bandana": "Bandana",
    "peci": "Peci",
    "mahkota": "Mahkota"
  };
  /* penyesuaian posisi aksesori yang gambarnya kurang pas di kepala: [skala x, skala y, titik jangkar x, y, geser x, y] */
  const PAS = {
    "headphone-depan": [1.04, 0.86, 98, 40, 0, -2],
    "headphone-serong": [0.98, 0.86, 100, 36, 20, -2],
    "mahkota-depan": [1.25, 1.25, 99, 91, 0, 5],
    "mahkota-serong": [1.25, 1.25, 104, 92, 2, 5]
  };
  /* urutan tumpukan: kacamata paling bawah, mahkota paling atas */
  const URUT = ["kacamata", "headphone", "bandana", "peci", "topi-cap", "mahkota"];

  const muat = (src) => new Promise((ok, gagal) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = gagal;
    i.src = src;
  });
  const cacheGambar = new Map();
  const ambil = (src) => {
    if (!cacheGambar.has(src)) cacheGambar.set(src, muat(src));
    return cacheGambar.get(src);
  };

  function hsvKeRgb(h, s, v) {
    const i = Math.floor(h * 6), f = h * 6 - i;
    const p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
    return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
  }

  /* bulu RUBA bernada oranye (hue sekitar 16-34 derajat). Baju kuning, merah, dan cokelat berada di luar rentang ini. */
  function warnaiBulu(ctx, hsv) {
    const d = ctx.getImageData(0, 0, W, H);
    const p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      if (p[i + 3] < 10) continue;
      const r = p[i] / 255, g = p[i + 1] / 255, b = p[i + 2] / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mx !== r || mx < 0.45 || (mx - mn) / mx < 0.5) continue;
      const hue = ((g - b) / (mx - mn)) * 60;
      if (hue < 16 || hue > 34) continue;
      const [nr, ng, nb] = hsvKeRgb(hsv[0], hsv[1], Math.min(1, hsv[2] * mx / 0.94));
      p[i] = nr * 255; p[i + 1] = ng * 255; p[i + 2] = nb * 255;
    }
    ctx.putImageData(d, 0, 0);
  }

  const hasil = new Map();
  function gambar(opsi = {}) {
    const outfit = OUTFIT[opsi.outfit] ? opsi.outfit : "polos";
    const warna = WARNA[opsi.warna] ? opsi.warna : "oranye";
    const tampak = opsi.tampak === "serong" ? "serong" : "depan";
    const aks = URUT.filter((a) => (opsi.aksesori || []).includes(a));
    const kunci = [outfit, warna, tampak, aks.join("+")].join("|");
    if (hasil.has(kunci)) return hasil.get(kunci);
    const janji = (async () => {
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(await ambil(`img/ruba/badan/${outfit}-${tampak}.png`), 0, 0);
      if (WARNA[warna].hsv) warnaiBulu(ctx, WARNA[warna].hsv);
      for (const a of aks) {
        const g = await ambil(`img/ruba/aks/${a}-${tampak}.png`), k = PAS[`${a}-${tampak}`];
        if (!k) { ctx.drawImage(g, 0, 0); continue; }
        const [sx, sy, ax, ay, dx, dy] = k;
        ctx.drawImage(g, ax - ax * sx + dx, ay - ay * sy + dy, W * sx, H * sy);
      }
      return c.toDataURL("image/png");
    })();
    hasil.set(kunci, janji);
    return janji;
  }

  window.RubahLomba = {
    gambar,
    OUTFIT,
    WARNA,
    AKSESORI,
    PILIHAN_AKSESORI: Object.keys(AKSESORI).filter((a) => a !== "mahkota")
  };
})();
