/* RUBAKI · js/rubah-lomba.js
   Rubah berdiri untuk lomba naik bukit, digambar mengikuti maskot resmi (img/maskot.png):
   telinga tinggi bertepi krem, pipi berjumbai, topeng muka krem yang bertemu di hidung,
   mata cokelat besar berkilau, mulut terbuka dengan lidah merah muda.
   Warna bulu dan aksesori bisa diganti, jadi tiap pemain punya rubah sendiri tanpa gambar tambahan.
   Aksesori dibagi dua lapis: "badan" digambar sebelum kepala, "kepala" sesudahnya. */
(function () {
  const WARNA = {
    oranye: { bulu: "#EF8B3A", gelap: "#D46E22", krem: "#FBEFD8" },
    merah:  { bulu: "#D9572B", gelap: "#B23F18", krem: "#FCEBDD" },
    cokelat:{ bulu: "#A8693A", gelap: "#865027", krem: "#F6E6D2" },
    salju:  { bulu: "#DCE3EA", gelap: "#B7C2CC", krem: "#FFFFFF" },
    emas:   { bulu: "#E9B33A", gelap: "#C98F1C", krem: "#FFF4D6" },
    abu:    { bulu: "#8E8A94", gelap: "#6F6B75", krem: "#EEE9F0" }
  };
  /* warna aksen yang lebih gelap untuk bagian bayangan (celana, pet topi) */
  const gelap = (hex) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.78).toString(16).padStart(2, "0")).join("");
  const AKSEN = ["#2F63A8", "#3E9B5B", "#C8436A", "#7A4DB8", "#E0A21B", "#1F8A8A"];

  const EKOR = `
    <path d="M118 216 C178 220 198 170 182 126 C176 112 160 110 156 122 C172 152 158 188 116 198 Z" fill="var(--bulu)"/>
    <path d="M182 126 C176 112 160 110 156 122 C158 128 160 134 161 140 L168 136 L170 146 L178 142 C184 138 184 132 182 126 Z" fill="var(--krem)"/>`;

  const KAKI = `
    <path d="M78 206 L78 236 Q78 242 86 242 L94 242 Q98 242 98 236 L98 206 Z" fill="var(--bulu)"/>
    <path d="M102 206 L102 236 Q102 242 106 242 L114 242 Q122 242 122 236 L122 206 Z" fill="var(--bulu)"/>
    <ellipse cx="87" cy="243" rx="14" ry="7" fill="var(--krem)"/>
    <ellipse cx="113" cy="243" rx="14" ry="7" fill="var(--krem)"/>
    <path d="M82 241 V246 M92 241 V246 M108 241 V246 M118 241 V246" stroke="var(--bulu-gelap)" stroke-width="1.6" stroke-linecap="round"/>`;

  const BADAN = `
    <path d="M70 156 Q60 220 100 222 Q140 220 130 156 Q100 146 70 156 Z" fill="var(--bulu)"/>
    <path d="M86 164 Q80 212 100 214 Q120 212 114 164 Q100 158 86 164 Z" fill="var(--krem)"/>`;

  const TANGAN = `
    <path d="M74 164 Q56 180 58 200 Q68 208 76 198 Q76 184 86 172 Z" fill="var(--bulu)"/>
    <path d="M126 164 Q144 180 142 200 Q132 208 124 198 Q124 184 114 172 Z" fill="var(--bulu)"/>
    <ellipse cx="66" cy="201" rx="9" ry="7.5" fill="var(--krem)"/>
    <ellipse cx="134" cy="201" rx="9" ry="7.5" fill="var(--krem)"/>
    <path d="M62 200 V205 M70 200 V205 M130 200 V205 M138 200 V205" stroke="var(--bulu-gelap)" stroke-width="1.4" stroke-linecap="round"/>`;

  /* kepala: sama bentuknya dengan maskot di Beranda */
  const KEPALA = `
    <path d="M48 94 C38 62 34 34 46 12 C62 20 82 40 96 64 Z" fill="var(--bulu)"/>
    <path d="M56 82 C50 60 48 40 53 26 C64 34 76 48 86 64 Z" fill="var(--krem)"/>
    <path d="M152 94 C162 62 166 34 154 12 C138 20 118 40 104 64 Z" fill="var(--bulu)"/>
    <path d="M144 82 C150 60 152 40 147 26 C136 34 124 48 114 64 Z" fill="var(--krem)"/>
    <path d="M100 50 C136 50 160 66 168 94 L184 100 L171 108 L183 120 L165 124 C157 150 131 168 100 168 C69 168 43 150 35 124 L17 120 L29 108 L16 100 L32 94 C40 66 64 50 100 50 Z" fill="var(--bulu)"/>
    <path d="M84 56 L90 40 L97 52 L104 38 L109 52 L116 44 L116 58 Z" fill="var(--bulu)"/>
    <path d="M100 124 C94 104 84 92 68 92 C50 92 40 106 38 122 L48 127 L41 134 C52 156 76 166 100 166 C124 166 148 156 159 134 L152 127 L162 122 C160 106 150 92 132 92 C116 92 106 104 100 124 Z" fill="var(--krem)"/>
    <path d="M60 97 Q69 90 79 95" fill="none" stroke="var(--garis)" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M121 95 Q131 90 140 97" fill="none" stroke="var(--garis)" stroke-width="3.6" stroke-linecap="round"/>
    <ellipse cx="70" cy="117" rx="10.5" ry="12.5" fill="var(--garis)"/>
    <ellipse cx="130" cy="117" rx="10.5" ry="12.5" fill="var(--garis)"/>
    <circle cx="74" cy="111.5" r="3.8" fill="#fff"/>
    <circle cx="134" cy="111.5" r="3.8" fill="#fff"/>
    <path d="M89 130 Q100 123 111 130 Q109 140 100 141 Q91 140 89 130 Z" fill="var(--garis)"/>
    <path d="M100 141 V145" stroke="var(--garis)" stroke-width="2.4"/>
    <path d="M84 145 Q100 150 116 145 Q114 163 100 164 Q86 163 84 145 Z" fill="var(--garis)"/>
    <path d="M90 156 Q100 150 110 156 Q106 164 100 164 Q94 164 90 156 Z" fill="#EE7C6E"/>`;

  const BADAN_LENGKAP = (w) => EKOR + KAKI + BADAN + TANGAN;

  /* lapis "badan" digambar setelah tubuh tapi sebelum kepala, lapis "kepala" paling atas */
  const AKSESORI = {
    polos: { lapis: "badan", g: () => "" },
    baju: { lapis: "badan", g: (a) => `
      <path d="M72 158 Q66 190 70 206 L130 206 Q134 190 128 158 Q100 148 72 158 Z" fill="${a}"/>
      <path d="M74 162 Q58 172 56 184 L70 190 Q74 180 82 172 Z M126 162 Q142 172 144 184 L130 190 Q126 180 118 172 Z" fill="${a}"/>
      <path d="M88 158 Q100 170 112 158" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linecap="round"/>
      <path d="M94 184 l6 -6 l6 6 l-6 6 Z" fill="rgba(255,255,255,.7)"/>` },
    celana: { lapis: "badan", g: (a) => `
      <path d="M70 198 Q70 210 74 220 L98 222 L100 214 L102 222 L126 220 Q130 210 130 198 Z" fill="${gelap(a)}"/>
      <path d="M76 222 L76 228 L98 228 L98 222 Z M102 222 L102 228 L124 228 L124 222 Z" fill="${gelap(a)}"/>
      <path d="M100 204 V214" stroke="rgba(0,0,0,.25)" stroke-width="2"/>` },
    sepatu: { lapis: "badan", g: (a) => `
      <path d="M72 238 Q72 232 80 232 L96 232 Q100 232 100 238 L100 246 Q100 250 94 250 L74 250 Q70 250 72 244 Z" fill="${a}"/>
      <path d="M100 238 Q100 232 104 232 L120 232 Q128 232 128 238 L128 244 Q130 250 126 250 L106 250 Q100 250 100 246 Z" fill="${a}"/>
      <path d="M72 246 H100 M100 246 H128" stroke="#fff" stroke-width="3"/>
      <path d="M82 236 L90 236 M110 236 L118 236" stroke="#fff" stroke-width="2" stroke-linecap="round"/>` },
    syal: { lapis: "badan", g: (a) => `
      <path d="M66 154 Q100 174 134 154 L136 168 Q100 188 64 168 Z" fill="${a}"/>
      <path d="M116 166 L126 200 L112 202 L106 170 Z" fill="${a}"/>
      <path d="M114 192 L127 194 M115 198 L126 200" stroke="#fff" stroke-width="2" opacity=".6"/>` },
    topi: { lapis: "kepala", g: (a) => `
      <path d="M58 76 C58 44 80 30 100 30 C120 30 142 44 142 76 Q100 66 58 76 Z" fill="${a}"/>
      <path d="M100 30 V70" stroke="rgba(0,0,0,.2)" stroke-width="2"/>
      <circle cx="100" cy="31" r="4" fill="${gelap(a)}"/>
      <path d="M56 76 Q100 64 144 76 Q150 88 132 90 Q100 82 68 90 Q50 88 56 76 Z" fill="${gelap(a)}"/>
      <path d="M86 50 a14 10 0 0 1 28 0" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>` },
    headphone: { lapis: "kepala", g: (a) => `
      <path d="M30 108 C30 52 62 34 100 34 C138 34 170 52 170 108" fill="none" stroke="#3B3F4A" stroke-width="7" stroke-linecap="round"/>
      <rect x="18" y="96" width="22" height="34" rx="10" fill="${a}"/>
      <rect x="160" y="96" width="22" height="34" rx="10" fill="${a}"/>
      <rect x="24" y="102" width="10" height="22" rx="5" fill="rgba(255,255,255,.35)"/>
      <rect x="166" y="102" width="10" height="22" rx="5" fill="rgba(255,255,255,.35)"/>` },
    kacamata: { lapis: "kepala", g: (a) => `
      <circle cx="70" cy="117" r="16" fill="rgba(255,255,255,.18)" stroke="${a}" stroke-width="4"/>
      <circle cx="130" cy="117" r="16" fill="rgba(255,255,255,.18)" stroke="${a}" stroke-width="4"/>
      <path d="M86 114 Q100 106 114 114" fill="none" stroke="${a}" stroke-width="4"/>` },
    bandana: { lapis: "kepala", g: (a) => `
      <path d="M38 84 Q100 50 162 84 L158 96 Q100 68 42 96 Z" fill="${a}"/>
      <circle cx="70" cy="80" r="2.5" fill="#fff"/><circle cx="100" cy="70" r="2.5" fill="#fff"/><circle cx="130" cy="80" r="2.5" fill="#fff"/>
      <path d="M160 88 L178 78 L176 100 Z" fill="${a}"/>` },
    mahkota: { lapis: "kepala", g: () => `
      <path d="M70 58 L76 26 L90 46 L100 18 L110 46 L124 26 L130 58 Z" fill="#F7C531" stroke="#C98F1C" stroke-width="2"/>
      <circle cx="100" cy="42" r="4" fill="#C8436A"/>` }
  };

  function svg(opsi = {}) {
    const w = WARNA[opsi.warna] || WARNA.oranye;
    const a = opsi.aksen || AKSEN[0];
    const pilih = (opsi.aksesori || []).filter((k) => AKSESORI[k]);
    const lapis = (nama) => pilih.filter((k) => AKSESORI[k].lapis === nama).map((k) => AKSESORI[k].g(a)).join("");
    const gaya = `--bulu:${w.bulu};--bulu-gelap:${w.gelap};--krem:${w.krem};--garis:#3A2418`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 260" class="rubah-lomba" style="${gaya}" aria-hidden="true">`
      + BADAN_LENGKAP(w) + lapis("badan") + KEPALA + lapis("kepala") + `</svg>`;
  }

  window.RubahLomba = { svg, WARNA, AKSEN, AKSESORI: Object.keys(AKSESORI) };
})();
