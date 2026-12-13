/* RUBAKI · js/rubah-lomba.js
   Rubah pemain di lomba. Ini RUBA yang asli: gambar resmi img/maskot.png dipakai apa adanya,
   bentuk dan warna bulunya tidak diubah. Yang bisa dipilih pemain:
   - warna sampul buku yang dibawa RUBA (sampul biru di gambar asli diwarnai ulang)
   - aksesori kepala: topi, headphone, kacamata, bandana (mahkota khusus juara 1)
   Hasilnya digabung di kanvas jadi satu gambar PNG, lalu disimpan supaya ratusan rubah tetap ringan.

   Pakai: RubahLomba.gambar({ buku: "hijau", aksesori: ["topi"] }).then((src) => img.src = src) */
(function () {
  /* koordinat di bawah mengikuti gambar asli 482 x 615 */
  const W = 482, H = 615, TEPI = 34;
  const BUKU = {
    biru:   "#9AC3DD",
    oranye: "#F6B26B",
    hijau:  "#8FCB8B",
    pink:   "#F2A7BF",
    ungu:   "#B9A3E3",
    kuning: "#F5D36B"
  };
  const WARNA_AKS = { topi: "#2F63A8", headphone: "#C8436A", kacamata: "#3A2418", bandana: "#3E9B5B" };

  const gelap = (hex, f = 0.78) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, "0")).join("");

  /* kepala RUBA agak miring (mata kanan lebih tinggi), aksesori ikut dimiringkan */
  const MIRING = "rotate(-4 272 230)";
  const AKSESORI = {
    topi: (w) => `<g transform="${MIRING}">
      <path d="M150 196 C146 118 200 72 272 72 C344 72 398 118 394 186 Q272 160 150 196 Z" fill="${w}"/>
      <path d="M272 74 V170" stroke="${gelap(w, 0.7)}" stroke-width="4"/>
      <circle cx="272" cy="76" r="9" fill="${gelap(w, 0.7)}"/>
      <path d="M200 128 a72 46 0 0 1 144 0" fill="none" stroke="#fff" stroke-width="6" opacity=".7"/>
      <path d="M138 196 Q272 158 406 186 Q426 214 378 216 Q272 194 168 222 Q118 222 138 196 Z" fill="${gelap(w)}"/></g>`,
    headphone: (w) => `<g transform="${MIRING}">
      <path d="M76 262 C70 118 160 56 272 56 C384 56 474 112 468 250" fill="none" stroke="#3B3F4A" stroke-width="16" stroke-linecap="round"/>
      <rect x="52" y="214" width="50" height="86" rx="24" fill="${w}"/>
      <rect x="444" y="200" width="50" height="86" rx="24" fill="${w}"/>
      <rect x="64" y="230" width="18" height="54" rx="9" fill="#fff" opacity=".35"/>
      <rect x="456" y="216" width="18" height="54" rx="9" fill="#fff" opacity=".35"/></g>`,
    kacamata: (w) => `<g transform="${MIRING}">
      <circle cx="200" cy="264" r="42" fill="#fff" fill-opacity=".16" stroke="${w}" stroke-width="9"/>
      <circle cx="340" cy="264" r="42" fill="#fff" fill-opacity=".16" stroke="${w}" stroke-width="9"/>
      <path d="M242 258 Q270 240 298 258" fill="none" stroke="${w}" stroke-width="9"/>
      <path d="M158 256 L118 244 M382 256 L424 242" stroke="${w}" stroke-width="8" stroke-linecap="round"/></g>`,
    bandana: (w) => `<g transform="${MIRING}">
      <path d="M104 214 Q272 108 440 192 L436 224 Q272 144 110 234 Z" fill="${w}"/>
      <circle cx="180" cy="184" r="6" fill="#fff"/><circle cx="272" cy="156" r="6" fill="#fff"/><circle cx="364" cy="178" r="6" fill="#fff"/>
      <path d="M432 202 L480 174 L476 234 Z M434 212 L470 250 L436 234 Z" fill="${gelap(w, 0.85)}"/></g>`,
    mahkota: () => `<g transform="${MIRING}">
      <path d="M196 132 L208 64 L240 108 L272 46 L304 108 L336 64 L348 132 Z" fill="#F7C531" stroke="#C98F1C" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="272" cy="104" r="10" fill="#C8436A"/><circle cx="214" cy="118" r="6" fill="#3E9B5B"/><circle cx="330" cy="118" r="6" fill="#2F63A8"/></g>`
  };

  let dasarJanji = null;
  function muatDasar() {
    if (dasarJanji) return dasarJanji;
    dasarJanji = new Promise((ok, gagal) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = gagal;
      i.src = "img/maskot.png";
    });
    return dasarJanji;
  }

  /* sampul biru: piksel yang birunya jelas lebih kuat dari merahnya. Terangnya dipertahankan, jadi punggung buku tetap lebih gelap */
  function warnaiBuku(ctx, target) {
    if (target === BUKU.biru) return;
    const d = ctx.getImageData(TEPI, TEPI, W, H);
    const p = d.data;
    const t = [1, 3, 5].map((i) => parseInt(target.slice(i, i + 2), 16));
    const dasarL = 154 * 0.3 + 195 * 0.59 + 221 * 0.11;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], g = p[i + 1], b = p[i + 2];
      if (p[i + 3] < 8 || b < r + 35 || b < g) continue;
      const f = (r * 0.3 + g * 0.59 + b * 0.11) / dasarL;
      p[i] = Math.min(255, t[0] * f);
      p[i + 1] = Math.min(255, t[1] * f);
      p[i + 2] = Math.min(255, t[2] * f);
    }
    ctx.putImageData(d, TEPI, TEPI);
  }

  const muatSvg = (svg) => new Promise((ok, gagal) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = gagal;
    i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });

  const cache = new Map();
  function gambar(opsi = {}) {
    const buku = BUKU[opsi.buku] ? opsi.buku : "biru";
    const aks = (opsi.aksesori || []).filter((a) => AKSESORI[a]);
    const kunci = buku + "|" + aks.join("+");
    if (cache.has(kunci)) return cache.get(kunci);
    const janji = (async () => {
      const dasar = await muatDasar();
      const c = document.createElement("canvas");
      c.width = W + TEPI * 2;
      c.height = H + TEPI;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(dasar, TEPI, TEPI, W, H);
      warnaiBuku(ctx, BUKU[buku]);
      if (aks.length) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W + TEPI * 2}" height="${H + TEPI}" viewBox="${-TEPI} ${-TEPI} ${W + TEPI * 2} ${H + TEPI}">`
          + aks.map((a) => AKSESORI[a](WARNA_AKS[a] || "#2F63A8")).join("") + `</svg>`;
        ctx.drawImage(await muatSvg(svg), 0, 0);
      }
      return c.toDataURL("image/png");
    })();
    cache.set(kunci, janji);
    return janji;
  }

  window.RubahLomba = {
    gambar,
    BUKU,
    AKSESORI: Object.keys(AKSESORI).filter((a) => a !== "mahkota")
  };
})();
