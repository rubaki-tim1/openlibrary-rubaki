/* RUBAKI · js/ikon-arena.js
   Ikon kecil untuk gambar kartu Arena, digambar sendiri sebagai vektor datar tanpa garis tepi
   (warna palet RUBAKI), pengganti emoji. Ukurannya mengikuti font-size elemen, seperti emoji.
   Pakai: IKON_ARENA["📕"] berisi kode <svg>. */
(function () {
  var S = function (isi) { return '<svg class="ikon-arena" viewBox="0 0 48 48" aria-hidden="true">' + isi + "</svg>"; };
  var buku = function (sampul, punggung) {
    return S('<rect x="10" y="6" width="28" height="36" rx="4" fill="' + sampul + '"/><rect x="10" y="6" width="7" height="36" rx="3" fill="' + punggung + '"/>' +
      '<rect x="34" y="9" width="4" height="30" rx="1.5" fill="#FFF3E2"/><rect x="21" y="14" width="12" height="3" rx="1.5" fill="#fff" opacity=".7"/><rect x="21" y="20" width="9" height="3" rx="1.5" fill="#fff" opacity=".5"/>');
  };
  window.IKON_ARENA = {
    "📕": buku("#E0443A", "#B5332B"),
    "📘": buku("#2F63A8", "#244E86"),
    "📚": S('<rect x="6" y="32" width="36" height="9" rx="3" fill="#F28C28"/><rect x="6" y="32" width="5" height="9" rx="2" fill="#C96A12"/>' +
      '<rect x="9" y="22" width="32" height="9" rx="3" fill="#2F63A8"/><rect x="36" y="22" width="5" height="9" rx="2" fill="#244E86"/>' +
      '<rect x="7" y="12" width="30" height="9" rx="3" fill="#0EAC49"/><rect x="7" y="12" width="5" height="9" rx="2" fill="#0A8A3A"/>' +
      '<rect x="15" y="15" width="14" height="2.5" rx="1.2" fill="#fff" opacity=".7"/>'),
    "🌙": S('<path d="M30 6a18 18 0 1 0 12 30A15 15 0 0 1 30 6z" fill="#FFC93C"/><circle cx="20" cy="26" r="2.5" fill="#F2A91E"/><circle cx="27" cy="34" r="1.8" fill="#F2A91E"/>'),
    "⭐": S('<path d="M24 5l5.6 11.6 12.7 1.7-9.3 8.9 2.3 12.6L24 33.7 12.7 39.8 15 27.2l-9.3-8.9 12.7-1.7z" fill="#FFC93C"/><path d="M24 12l3.4 7 7.6 1-4.2 4" fill="#FFE08A"/>'),
    "🐢": S('<ellipse cx="24" cy="38" rx="14" ry="3" fill="#000" opacity=".08"/><circle cx="39" cy="27" r="5" fill="#8BC34A"/><circle cx="40.5" cy="25.5" r="1.2" fill="#3B2A1A"/>' +
      '<rect x="11" y="31" width="6" height="7" rx="3" fill="#8BC34A"/><rect x="27" y="31" width="6" height="7" rx="3" fill="#8BC34A"/>' +
      '<path d="M6 32c0-10 7-17 16-17s16 7 16 17z" fill="#2E8B57"/><path d="M15 31l4-9h6l4 9z" fill="#3FA86B"/>'),
    "🌅": S('<rect x="4" y="8" width="40" height="32" rx="8" fill="#FFE6CC"/><circle cx="24" cy="30" r="10" fill="#F28C28"/>' +
      '<rect x="4" y="30" width="40" height="10" rx="0" fill="#8EC6E8"/><path d="M4 30h40v2H4z" fill="#FFB705"/><rect x="10" y="35" width="10" height="2" rx="1" fill="#fff" opacity=".7"/><rect x="26" y="35" width="12" height="2" rx="1" fill="#fff" opacity=".7"/>'),
    "🏫": S('<path d="M8 20l16-10 16 10z" fill="#E0443A"/><rect x="10" y="20" width="28" height="20" fill="#FFE6CC"/>' +
      '<rect x="20" y="28" width="8" height="12" rx="2" fill="#B8540A"/><rect x="13" y="24" width="5" height="5" rx="1" fill="#8EC6E8"/><rect x="30" y="24" width="5" height="5" rx="1" fill="#8EC6E8"/>' +
      '<circle cx="24" cy="17" r="2.5" fill="#FFC93C"/><rect x="23" y="2" width="2" height="9" fill="#7A4A20"/><path d="M25 3h8l-2 3 2 3h-8z" fill="#2F63A8"/>'),
    "🔍": S('<rect x="27" y="29" width="7" height="16" rx="3.5" transform="rotate(-45 30.5 37)" fill="#7A4A20"/><circle cx="20" cy="20" r="13" fill="#2F63A8"/>' +
      '<circle cx="20" cy="20" r="9" fill="#CFE8F7"/><path d="M14 17a7 7 0 0 1 6-5" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>'),
    "🎀": S('<path d="M24 22L8 12c-3 8-3 12 0 20z" fill="#F06292"/><path d="M24 22l16-10c3 8 3 12 0 20z" fill="#F06292"/>' +
      '<path d="M22 24l-6 16 5-2 3 4 1-18zM26 24l6 16-5-2-3 4-1-18z" fill="#E04A7C"/><circle cx="24" cy="22" r="5" fill="#C2185B"/>'),
    "🪨": S('<path d="M8 36c-2-8 3-16 10-19 6-3 13-2 18 3 5 5 6 11 4 16z" fill="#9AA0A6"/><path d="M18 20c4-2 9-2 13 1-5 0-9 2-12 5z" fill="#BFC4C9"/><rect x="6" y="35" width="36" height="4" rx="2" fill="#7D838A"/>'),
    "🍎": S('<path d="M24 14c-4-3-14-3-16 7-2 9 4 21 10 21 3 0 4-1 6-1s3 1 6 1c6 0 12-12 10-21-2-10-12-10-16-7z" fill="#E0443A"/>' +
      '<path d="M13 22c1-4 4-6 7-6" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6" fill="none"/><rect x="23" y="5" width="3" height="10" rx="1.5" fill="#7A4A20"/><path d="M26 10c3-5 8-5 11-3-3 4-7 5-11 3z" fill="#0EAC49"/>'),
    "🌳": S('<rect x="21" y="28" width="6" height="14" rx="2" fill="#8B5A2B"/><circle cx="24" cy="18" r="13" fill="#2E8B57"/><circle cx="15" cy="24" r="8" fill="#3FA86B"/><circle cx="33" cy="24" r="8" fill="#3FA86B"/><circle cx="20" cy="13" r="4" fill="#5CC184"/>'),
    "🧒": S('<circle cx="24" cy="22" r="13" fill="#F5C9A0"/><path d="M11 20c0-9 6-13 13-13s13 4 13 13c-3-4-8-6-13-6s-10 2-13 6z" fill="#3B2A1A"/>' +
      '<circle cx="19" cy="23" r="1.8" fill="#3B2A1A"/><circle cx="29" cy="23" r="1.8" fill="#3B2A1A"/><path d="M20 29q4 3 8 0" stroke="#B8540A" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M12 44c1-6 6-9 12-9s11 3 12 9z" fill="#2F63A8"/>'),
    "⚡": S('<path d="M27 3L10 27h11l-4 18 20-26H26z" fill="#FFC93C"/><path d="M27 3l-6 14h5z" fill="#FFE08A"/>'),
    "✔": S('<path d="M10 25l9 9 19-20" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'),
    "✘": S('<path d="M13 13l22 22M35 13L13 35" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/>'),
    "🌱": S('<rect x="22" y="22" width="4" height="18" rx="2" fill="#3FA86B"/><path d="M24 26c-2-8-9-12-16-10 1 8 8 12 16 10z" fill="#5CC184"/><path d="M24 22c1-8 8-12 16-11-1 8-8 13-16 11z" fill="#3FA86B"/><rect x="12" y="38" width="24" height="6" rx="3" fill="#B8763A"/>'),
    "🏪": S('<rect x="8" y="20" width="32" height="20" fill="#FFF3E2"/><path d="M6 12h36l-2 9H8z" fill="#E0443A"/><path d="M12 12h6l-1 9h-6zM24 12h6v9h-6z" fill="#fff"/>' +
      '<rect x="13" y="26" width="9" height="14" rx="2" fill="#2F63A8"/><rect x="26" y="26" width="10" height="8" rx="2" fill="#8EC6E8"/>'),
    "🐰": S('<rect x="14" y="4" width="7" height="20" rx="3.5" fill="#EDE7E0"/><rect x="27" y="4" width="7" height="20" rx="3.5" fill="#EDE7E0"/><rect x="16" y="7" width="3" height="14" rx="1.5" fill="#F4A9B8"/><rect x="29" y="7" width="3" height="14" rx="1.5" fill="#F4A9B8"/>' +
      '<circle cx="24" cy="30" r="13" fill="#F5F1EC"/><circle cx="19" cy="29" r="1.8" fill="#3B2A1A"/><circle cx="29" cy="29" r="1.8" fill="#3B2A1A"/><path d="M22 33h4l-2 2z" fill="#F06292"/>'),
    "🦆": S('<ellipse cx="22" cy="32" rx="15" ry="9" fill="#FFC93C"/><circle cx="32" cy="18" r="8" fill="#FFC93C"/><path d="M39 18l7 2-7 3z" fill="#F28C28"/><circle cx="34" cy="16" r="1.6" fill="#3B2A1A"/><path d="M14 30c4 0 8 2 10 5-5 1-9-1-10-5z" fill="#F2A91E"/>'),
    "🚩": S('<rect x="11" y="4" width="4" height="40" rx="2" fill="#7A4A20"/><path d="M15 6h24l-6 8 6 8H15z" fill="#E0443A"/>')
  };
})();
