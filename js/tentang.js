/* =========================================================
   RUBAKI · js/tentang.js (halaman Tentang, cerita bergulir)
   Isi: navbar bening di posisi paling atas, gerak muncul saat digulir, jalan setapak dengan rubah kecil,
   rak nilai, bab maskot (obrolan, hiasan yang bisa ditangkap, efek suara), avatar tim, dan FAQ akordeon.
   Semua dibungkus satu blok, jadi aman dijalankan ulang oleh js/navigasi.js.
   ========================================================= */
/* Seluruh isi dibungkus fungsi supaya aman dijalankan ulang saat pindah halaman (js/navigasi.js). */
(function () {
{
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const akar = document.documentElement;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- navbar bening saat posisi paling atas (sama seperti Beranda dan Koleksi) ---------- */
const topbar = $(".topbar");
function aturNavbar() { if (topbar) topbar.classList.toggle("topbar--bening", scrollY < 8); }
addEventListener("scroll", aturNavbar, { passive: true });
aturNavbar();

/* ---------- gerak: mengikuti pengaturan "kurangi gerakan" di perangkat ---------- */
const mediaTenang = matchMedia("(prefers-reduced-motion: reduce)");
const bolehGerak = () => !mediaTenang.matches;
function pasangGerak() {
  /* pendengar ini tidak ikut dicabut navigasi.js, jadi lepas sendiri kalau halaman sudah berganti */
  if (!$("#bab-maskot")) { mediaTenang.removeEventListener("change", pasangGerak); return; }
  const g = bolehGerak();
  akar.classList.toggle("gerak", g);
  akar.classList.toggle("gerak-mati", !g);
  if (!g) { $$("[data-gerak]").forEach((el) => el.classList.add("tampil")); $$("[data-parallax]").forEach((l) => { l.style.transform = ""; }); }
  aturGulir();
}
mediaTenang.addEventListener("change", pasangGerak);

/* muncul sekali saat pertama terlihat; isi satu grup diberi jeda berurutan */
const pengamatGerak = new IntersectionObserver((entri) => {
  const masuk = entri.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
  const hitungGrup = new Map();
  masuk.forEach((e) => {
    const el = e.target, grup = el.parentElement && el.parentElement.closest("[data-gerak-grup]");
    const i = grup ? (hitungGrup.get(grup) || 0) : 0;
    if (grup) hitungGrup.set(grup, i + 1);
    el.style.setProperty("--tunda", Math.min(i, 8) * 110 + "ms");
    el.classList.add("tampil");
    pengamatGerak.unobserve(el);
  });
}, { rootMargin: "0px 0px -14% 0px", threshold: 0.15 });

/* angka menghitung naik; angka akhir sudah tertulis di HTML */
const pengamatAngka = new IntersectionObserver((entri) => entri.forEach((e) => {
  if (!e.isIntersecting) return;
  pengamatAngka.unobserve(e.target);
  const el = e.target, akhir = +el.dataset.hitung;
  if (!bolehGerak()) return;
  const mulai = performance.now();
  (function langkah(t) { const p = Math.min(1, (t - mulai) / 900); el.textContent = Math.round(akhir * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(langkah); })(mulai);
}), { threshold: 0.6 });

/* ---------- gulir: parallax pembuka, bilah baca, jalan cerita ---------- */
const jalan = $("#jalan"), jalanIsi = $("#jalanIsi"), jalanFox = $("#jalanFox");
/* Jalan cerita digambar ulang dalam ukuran piksel layar setiap ukurannya berubah (viewBox = ukuran kotak),
   jadi panjang garis oranye dan posisi rubah dihitung dari jalur yang sama persis. Dulu SVG ditarik
   tidak proporsional dan garisnya memakai non-scaling-stroke, sehingga rubah dan ujung garis tidak pas. */
const svgJalan = $(".jalan__garis"), jalanJejak = $(".jalan__jejak");
const dAsli = jalanIsi.getAttribute("d");
svgJalan.removeAttribute("preserveAspectRatio");
[jalanIsi, jalanJejak].forEach((el) => el.removeAttribute("pathLength"));
let ukuranJalan = "", panjangJalan = 0;
function ukurJalan(w, h) {
  if (ukuranJalan === w + "x" + h || !w || !h) return;
  ukuranJalan = w + "x" + h;
  let i = 0;
  const d = dAsli.replace(/-?\d+(\.\d+)?/g, (n) => (i++ % 2 === 0 ? (n / 100) * w : (n / 300) * h).toFixed(1));
  svgJalan.setAttribute("viewBox", `0 0 ${w} ${h}`);
  jalanIsi.setAttribute("d", d); jalanJejak.setAttribute("d", d);
  panjangJalan = jalanIsi.getTotalLength();
  jalanIsi.style.strokeDasharray = `${panjangJalan} ${panjangJalan}`;
}
let jadwal = false;
function aturGulir() {
  jadwal = false;
  const y = scrollY, tinggi = innerHeight;
  const maks = document.documentElement.scrollHeight - tinggi;
  $("#bilah").style.setProperty("--p", maks > 0 ? Math.min(1, y / maks).toFixed(4) : 0);
  if (bolehGerak() && y < tinggi * 1.3) $$("[data-parallax]").forEach((l) => { l.style.transform = `translateY(${(y * l.dataset.parallax).toFixed(1)}px)`; });
  /* jalan setapak tergambar mengikuti gulir; rubah kecil berjalan di ujungnya, di jalur tengah antara kartu */
  const r = jalan.getBoundingClientRect();
  const p = bolehGerak() ? Math.max(0, Math.min(1, (tinggi * 0.62 - r.top) / r.height)) : 1;
  const garis = svgJalan.getBoundingClientRect();
  ukurJalan(Math.round(garis.width), Math.round(garis.height));
  jalanIsi.style.strokeDashoffset = (panjangJalan * (1 - p)).toFixed(1);
  const titik = jalanIsi.getPointAtLength(panjangJalan * p);
  jalanFox.style.transform = `translate(${titik.x}px, ${titik.y}px)`;
  jalanFox.style.opacity = bolehGerak() && p > 0 && p < 1 ? 1 : 0;
}
addEventListener("scroll", () => { if (!jadwal) { jadwal = true; requestAnimationFrame(aturGulir); } }, { passive: true });
addEventListener("resize", aturGulir);

/* bab yang sedang dibaca menyala di jejak samping */
const pengamatBab = new IntersectionObserver((entri) => entri.forEach((e) => {
  if (!e.isIntersecting) return;
  $$("#rel a").forEach((a) => { const on = a.dataset.bab === e.target.dataset.babIsi; a.classList.toggle("aktif", on); if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
}), { rootMargin: "-45% 0px -50% 0px" });
$$("[data-bab-isi]").forEach((b) => pengamatBab.observe(b));

/* ---------- rak nilai ---------- */
const NILAI = [
  ["Ramah anak", "Bahasa sederhana, huruf besar, tombol yang mudah diketuk, dan maskot yang menemani."],
  ["Terbuka", "Setiap cerita mencantumkan penulis, sumber, dan lisensinya. Kita belajar menghargai pembuat cerita."],
  ["Aman", "Tanpa iklan, tanpa akun, dan tanpa data pribadi. Favorit dan progres hanya disimpan di browser."],
  ["Sesuai jenjang", "Buku diberi jenjang A, B1, B2, B3, dan C, dari pembaca dini sampai pembaca semenjana."]
];
/* warna balon mengikuti warna punggung buku yang dipilih */
const WARNA_NILAI = ["#F28C28", "#FFB705", "#8CC75A", "#F4A08C"];
const punggung = $$(".punggung"), balonNilai = $("#nilaiIsi");
/* ganti teks seperti di Panduan: keluar memudar ke atas, masuk dari bawah, tinggi balon menyesuaikan pelan */
let antreNilai = 0;
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
const duaFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
async function gantiTeks(kotak, isi) {
  const el = $(".ganti", kotak);
  if (!bolehGerak()) { isi(); return; }
  const no = ++antreNilai, hAwal = kotak.offsetHeight;
  el.classList.add("keluar");
  await tunggu(150);
  if (no !== antreNilai) return;
  isi();
  el.classList.remove("keluar"); el.classList.add("masuk");
  kotak.style.height = "auto";
  const hAkhir = kotak.offsetHeight;
  kotak.style.height = hAwal + "px";
  await duaFrame();
  if (no !== antreNilai) return;
  kotak.style.height = hAkhir + "px";
  el.classList.remove("masuk");
  await tunggu(280);
  if (no === antreNilai) kotak.style.height = "";
}
/* ekor balon menunjuk ke tengah buku yang dipilih */
function geserEkor() {
  const b = punggung.find((x) => x.getAttribute("aria-selected") === "true");
  if (!b || !balonNilai.isConnected) return;
  const x = b.getBoundingClientRect().left + b.offsetWidth / 2 - balonNilai.getBoundingClientRect().left - 9;
  balonNilai.style.setProperty("--ekor", Math.max(14, x) + "px");
}
const pantauRak = new ResizeObserver(() => { if (!balonNilai.isConnected) { pantauRak.disconnect(); return; } geserEkor(); });
pantauRak.observe(balonNilai);
function pilihNilai(i, fokus, awal) {
  punggung.forEach((b, j) => { b.setAttribute("aria-selected", String(i === j)); b.tabIndex = i === j ? 0 : -1; });
  if (!awal && bolehGerak()) { const b = punggung[i]; b.classList.remove("tarik"); void b.offsetWidth; b.classList.add("tarik"); }
  balonNilai.style.setProperty("--warna", WARNA_NILAI[i]);
  geserEkor();
  const tulis = () => { $(".ganti", balonNilai).innerHTML = `<b>${esc(NILAI[i][0])}</b><p>${esc(NILAI[i][1])}</p>`; };
  if (awal) tulis(); else gantiTeks(balonNilai, tulis);
  if (fokus) punggung[i].focus();
}
/* tiap buku di rak berbunyi glockenspiel rekaman asli (VCSL), nadanya naik dari kiri ke kanan: G5, C6, G6, C7 */
const NADA_RAK = [["bintang-1", 1], ["bintang-2", 1], ["bintang-3", 1], ["bintang-3", 1.335]];
function bunyiRak(i) { const [n, laju] = NADA_RAK[i]; bunyiFile(`audio/sfx/${n}.mp3`, .55, laju); }
punggung.forEach((b, i) => {
  b.addEventListener("click", () => { bunyiRak(i); if (b.getAttribute("aria-selected") !== "true") pilihNilai(i); });
  b.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); bunyiRak((i + 1) % 4); pilihNilai((i + 1) % 4, true); }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); bunyiRak((i + 3) % 4); pilihNilai((i + 3) % 4, true); }
  });
});
pilihNilai(0, false, true);

/* ---------- maskot: ngobrol + hiasan hidup + suara ---------- */
const panggung = $("#panggung"), badan = $(".panggung__badan");
const kanvas = () => $(".rh-kanvas", badan);
const MULUT = [[0, "A"], [0.16, "M"], [0.22, "O"], [0.42, "M"], [0.5, "A"], [0.66, null]];
/* obrol: kalimat pembuka tiap langkah; balas: [tombol, jawaban rubah]; tangkap: ucapan saat semua hiasan tertangkap */
const TEKS = {
  sapa:    { obrol: "Halo! Aku Ruba. Coba tangkap bintang di sekitarku!", balas: [["Halo juga, Ruba!", "Senang kenalan! Ketuk Lanjut, ya. Aku mau cerita tentang diriku."], ["Namamu siapa?", "Panggil saja aku Ruba. Namaku diambil dari RUBAKI, lho."]], tangkap: "Wah, semua bintangku tertangkap! Kamu cepat sekali." },
  telinga: { obrol: "Telingaku langsung berdiri kalau ada yang mendongeng. Kamu suka dibacakan cerita?", balas: [["Suka!", "Asyik! Ketuk not-not itu, kita main musik sebentar."], ["Lebih suka baca sendiri", "Keren! Pilih buku sesuai jenjangmu, ya."]], tangkap: "Lagunya jadi! Telingaku senang sekali." },
  mata:    { obrol: "Aku suka membaca pelan-pelan, huruf demi huruf. Bantu aku mengeja A, B, C?", balas: [["Ayo!", "Ketuk hurufnya satu per satu, nanti aku ikut membaca."]], tangkap: "A, B, C! Kamu sudah jadi teman membacaku.", salah: "Eits, bukan yang itu! Urutannya A dulu, lalu B, lalu C. Ayo ulang dari A, ya!" },
  buku:    { obrol: "Ini buku favoritku! Hatinya tanda aku membaca karena suka.", balas: [["Aku juga punya!", "Simpan buku favoritmu dengan tombol hati di Koleksi."], ["Buku apa itu?", "Rahasia! Tapi ada banyak cerita seru di rak Koleksi."]], tangkap: "Semua hatinya kamu kumpulkan. Terima kasih sudah suka membaca!" },
  ekor:    { obrol: "Ikuti ekorku! Daun-daun ini jatuh dari pohon dekat rak buku.", balas: [["Ayo cari buku!", "Yuk! Rak bukunya ada di Koleksi."]], tangkap: "Daunnya terkumpul semua. Petualangan siap dimulai!" }
};
const BENTUK = {
  not: '<svg viewBox="0 0 24 24"><path class="h-not" d="M9 18V5l11-2v12.5a3 3 0 1 1-2-2.8V6.2l-7 1.3V18a3 3 0 1 1-2-2.8z"/></svg>',
  hati: '<svg viewBox="0 0 24 24"><path class="h-hati" d="M12 21s-8-5-9.6-9.8C1.2 7.6 3.6 4 7 4c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.8 3.6 4.6 7.2C20 16 12 21 12 21z"/></svg>',
  bintang: '<svg viewBox="0 0 24 24"><path class="h-bintang" d="m12 2.5 2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>',
  daun: '<svg viewBox="0 0 24 24"><path class="h-daun" d="M4 20C4 10 10 4 21 3c-1 11-7 17-17 17zm0 0 9-9"/></svg>',
  huruf: (h) => `<svg viewBox="0 0 24 24"><text class="h-huruf" x="12" y="20" text-anchor="middle">${h}</text></svg>`
};
const NAMA_HIAS = { not: "not musik", hati: "hati", bintang: "bintang", daun: "daun" };
/* [bentuk, x%, y%, jeda animasi, putaran] dalam persen kotak gambar rubah */
const HIAS = {
  sapa:    [["bintang", 16, 14, 0, -10], ["bintang", 92, 30, .8, 20], ["bintang", 6, 44, 1.5, -15]],
  telinga: [["not", 96, 4, 0, 10], ["not", 14, 4, .9, -12], ["not", 100, 26, 1.7, 6]],
  mata:    [["huruf:A", 30, 64, 0], ["huruf:B", 54, 62, .7], ["huruf:C", 78, 64, 1.4]],
  buku:    [["hati", 56, 68, 0], ["hati", 86, 60, .9, 12], ["hati", 34, 74, 1.6, -10]],
  ekor:    [["daun", 4, 66, 0, -20], ["daun", 22, 98, .8, 30], ["daun", -4, 90, 1.6, 0]]
};

/* --- suara: efek lembut (kotak musik, kalimba, marimba kayu, desir daun) di audio/sfx/, dibuat untuk RUBAKI.
   Suara selalu menyala tanpa panel pengaturan; browser baru mengizinkan bunyi setelah pengunjung mengetuk sesuatu. --- */
const suaraKenalan = new Audio("audio/rubah-kenalan.mp3?v=2");
suaraKenalan.preload = "none";
const efekNyala = true, vol = 0.6;
let ctx = null;
const buffer = {}, terakhir = {};
function audio() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
/* bintang, hore, dan muncul di bab Maskot tetap memakai bunyi lama buatan RUBAKI (audio/sfx/kenalan/);
   file dengan nama sama di audio/sfx/ sudah diganti rekaman alat musik khusus untuk permainan Arena */
const EFEK_KENALAN = new Set(["bintang-1", "bintang-2", "bintang-3", "hore", "muncul"]);
function muat(nama) {
  if (!buffer[nama]) {
    const a = audio(); if (!a) return Promise.reject();
    buffer[nama] = fetch(`audio/sfx/${EFEK_KENALAN.has(nama) ? "kenalan/" : ""}${nama}.mp3?v=2`).then((r) => r.arrayBuffer()).then((b) => new Promise((ok, gagal) => a.decodeAudioData(b, ok, gagal)));
  }
  return buffer[nama];
}
/* putar satu efek; efek yang sama tidak diulang lebih rapat dari 150 ms supaya tidak ramai */
function bunyi(nama, kuat = 1) {
  if (!efekNyala) return;
  const kini = performance.now();
  if (kini - (terakhir[nama] || 0) < 150) return;
  terakhir[nama] = kini;
  muat(nama).then((buf) => {
    const a = audio(), s = a.createBufferSource(), g = a.createGain();
    s.buffer = buf; g.gain.value = vol * kuat;
    s.connect(g).connect(a.destination); s.start();
  }).catch(() => {});
}

/* putar file suara mana saja lewat Web Audio; laju > 1 menaikkan nada (dipakai rak nilai) */
const bufferFile = {};
function bunyiFile(jalur, kuat = 1, laju = 1) {
  const a = audio(); if (!a) return;
  if (!bufferFile[jalur]) bufferFile[jalur] = fetch(jalur).then((r) => r.arrayBuffer()).then((b) => new Promise((ok, gagal) => a.decodeAudioData(b, ok, gagal)));
  bufferFile[jalur].then((buf) => {
    const s = a.createBufferSource(), g = a.createGain();
    s.buffer = buf; s.playbackRate.value = laju; g.gain.value = vol * kuat;
    s.connect(g).connect(a.destination); s.start();
  }).catch(() => { delete bufferFile[jalur]; });
}

const SEMUA_EFEK = ["bintang-1", "bintang-2", "bintang-3", "not-1", "not-2", "not-3", "huruf-1", "huruf-2", "huruf-3", "hati-1", "hati-2", "hati-3", "daun-1", "daun-2", "daun-3", "hore", "balas", "muncul"];
/* garis waktu mulut tiap rekaman, diisi dari naik-turun suaranya: kunci = nama file di audio/rubah/ */
const SUARA = {"mata-salah":[[0.0,"E"],[0.29,"I"],[0.58,"M"],[0.77,"U"],[0.84,"A"],[1.14,"I"],[1.39,"U"],[1.64,"M"],[2.28,"U"],[2.58,"A"],[3.16,"U"],[3.48,"M"],[3.88,"A"],[4.04,"U"],[4.2,"M"],[4.52,"M"],[4.86,"A"],[4.97,"U"],[5.08,"M"],[5.8,"A"],[5.98,"O"],[6.16,"M"],[6.28,"U"],[6.4,"A"],[6.6,"I"],[6.68,"A"],[7.16,null]],"sapa-obrol":[[0.0,"A"],[0.14,"O"],[0.28,"M"],[0.76,"A"],[0.87,"U"],[1.14,"M"],[1.22,"A"],[1.38,"M"],[1.8,"O"],[1.96,"M"],[2.04,"A"],[2.48,"M"],[2.6,"I"],[2.78,"A"],[2.96,"I"],[3.08,"E"],[3.23,"I"],[3.38,"A"],[3.53,"U"],[3.72,null]],"sapa-balas-1":[[0.0,"E"],[0.18,"A"],[0.36,"E"],[0.52,"A"],[0.84,"M"],[1.46,"E"],[1.57,"U"],[1.68,"A"],[1.88,"U"],[2.08,"A"],[2.3,"M"],[2.74,"A"],[2.87,"U"],[3.0,"M"],[3.03,"A"],[3.13,"U"],[3.22,"E"],[3.37,"I"],[3.51,"A"],[3.66,"E"],[3.79,"A"],[3.92,"I"],[4.29,"U"],[4.52,null]],"sapa-balas-2":[[0.0,"M"],[0.04,"A"],[0.17,"I"],[0.3,"A"],[0.76,"U"],[1.1,"M"],[1.2,"A"],[1.4,"M"],[1.54,"A"],[1.78,"M"],[1.88,"A"],[2.24,"U"],[2.36,"I"],[2.49,"A"],[2.62,"M"],[2.73,"I"],[2.86,"A"],[2.93,"I"],[3.0,"U"],[3.17,"M"],[3.25,"A"],[3.43,"I"],[3.6,"O"],[3.88,null]],"sapa-tangkap":[[0.0,"A"],[0.34,"E"],[0.47,"M"],[0.52,"U"],[0.65,"A"],[0.78,"M"],[0.84,"I"],[1.02,"A"],[1.2,"U"],[1.38,"E"],[1.63,"A"],[2.13,"M"],[2.24,"M"],[2.52,"A"],[2.68,"M"],[2.74,"U"],[2.9,"E"],[3.01,"M"],[3.05,"A"],[3.16,"E"],[3.27,"A"],[3.37,"I"],[3.52,null]],"telinga-obrol":[[0.0,"M"],[0.04,"A"],[0.15,"I"],[0.26,"A"],[0.39,"U"],[0.52,"A"],[0.68,"U"],[0.84,"M"],[0.91,"E"],[1.11,"I"],[1.52,"A"],[1.72,"U"],[1.82,"A"],[2.18,"M"],[2.27,"E"],[2.52,"O"],[2.77,"E"],[3.03,"A"],[3.38,"M"],[3.42,"U"],[3.7,"A"],[3.88,"I"],[4.02,"M"],[4.08,"A"],[4.5,"E"],[4.65,"I"],[4.81,"A"],[5.0,null]],"telinga-balas-1":[[0.0,"A"],[0.32,"I"],[0.64,"M"],[0.98,"E"],[1.14,"U"],[1.62,"I"],[1.79,"U"],[1.96,"M"],[2.24,"I"],[2.34,"A"],[2.44,"M"],[2.48,"A"],[2.58,"I"],[2.68,"M"],[2.73,"U"],[2.88,"I"],[3.02,"E"],[3.15,"M"],[3.2,"E"],[3.33,"A"],[3.5,null]],"telinga-balas-2":[[0.0,"E"],[0.64,"M"],[1.08,"I"],[1.4,"M"],[1.44,"U"],[1.64,"E"],[1.73,"U"],[1.82,"A"],[1.91,"I"],[2.0,"E"],[2.17,"A"],[2.34,"M"],[2.41,"U"],[2.58,"A"],[2.8,null]],"telinga-tangkap":[[0.0,"A"],[0.14,"U"],[0.28,"A"],[0.67,"I"],[0.92,"M"],[1.42,"E"],[1.54,"I"],[1.65,"A"],[1.77,"U"],[1.88,"E"],[2.15,"A"],[2.42,"E"],[2.5,"A"],[2.58,"I"],[2.7,null]],"mata-obrol":[[0.0,"A"],[0.11,"U"],[0.42,"A"],[0.62,"M"],[0.67,"E"],[0.8,"M"],[0.92,"A"],[1.18,"M"],[1.23,"E"],[1.36,"A"],[1.5,"M"],[1.57,"E"],[1.79,"A"],[2.0,"U"],[2.74,"E"],[2.82,"M"],[2.86,"I"],[2.94,"U"],[3.52,"M"],[3.62,"A"],[3.9,"U"],[4.18,"A"],[4.29,"U"],[4.4,"M"],[4.46,"E"],[4.82,"A"],[5.8,"M"],[6.2,null]],"mata-balas-1":[[0.0,"E"],[0.14,"U"],[0.56,"A"],[0.83,"U"],[0.96,"M"],[1.02,"E"],[1.19,"A"],[1.35,"U"],[1.52,"M"],[1.88,"A"],[2.08,"I"],[2.28,"A"],[2.43,"U"],[2.58,"I"],[2.72,"U"],[2.86,"M"],[2.9,"E"],[3.0,"M"],[3.09,"A"],[3.34,null]],"mata-tangkap":[[0.02,"A"],[0.36,"M"],[0.6,"E"],[0.94,"M"],[1.26,"E"],[1.5,"M"],[1.9,"A"],[2.06,"M"],[2.12,"U"],[2.38,"A"],[2.6,"I"],[2.72,"E"],[2.88,"M"],[2.96,"A"],[3.12,"M"],[3.15,"E"],[3.24,"M"],[3.32,"A"],[3.5,"U"],[3.86,null]],"buku-obrol":[[0.0,"I"],[0.2,"M"],[0.24,"U"],[0.5,"A"],[0.69,"O"],[0.88,"I"],[1.07,"U"],[1.26,"M"],[1.68,"A"],[1.85,"I"],[2.03,"A"],[2.69,"U"],[2.8,"M"],[2.85,"E"],[2.99,"M"],[3.12,"A"],[3.48,"E"],[3.56,"A"],[3.64,"U"],[3.82,"A"],[4.04,null]],"buku-balas-1":[[0.0,"I"],[0.14,"M"],[0.26,"A"],[0.4,"M"],[0.44,"U"],[0.64,"A"],[0.79,"O"],[0.95,"I"],[1.1,"M"],[1.17,"U"],[1.32,"E"],[1.44,"A"],[1.56,"O"],[1.73,"M"],[1.89,"O"],[2.06,"A"],[2.26,"I"],[2.54,"O"],[2.7,"E"],[2.86,"I"],[3.06,null]],"buku-balas-2":[[0.0,"A"],[0.31,"I"],[0.46,"A"],[0.62,"M"],[1.22,"A"],[1.42,"M"],[1.5,"I"],[1.7,"A"],[2.0,"M"],[2.07,"A"],[2.5,"E"],[2.67,"I"],[2.83,"A"],[3.0,"E"],[3.17,"U"],[3.34,"I"],[3.46,"A"],[3.63,"O"],[3.8,"E"],[3.97,"I"],[4.18,null]],"buku-tangkap":[[0.0,"E"],[0.11,"M"],[0.16,"U"],[0.27,"A"],[0.52,"I"],[0.66,"A"],[0.91,"M"],[0.97,"U"],[1.24,"M"],[1.39,"U"],[1.56,"A"],[1.72,"M"],[2.04,"E"],[2.15,"I"],[2.26,"M"],[2.31,"A"],[2.6,"I"],[2.78,"U"],[2.9,"A"],[3.02,"U"],[3.13,"A"],[3.24,"M"],[3.29,"E"],[3.42,"M"],[3.55,"A"],[3.86,null]],"ekor-obrol":[[0.0,"I"],[0.1,"U"],[0.2,"I"],[0.3,"E"],[0.5,"O"],[0.7,"U"],[0.9,"M"],[1.28,"A"],[1.43,"U"],[1.58,"A"],[1.7,"U"],[1.82,"I"],[2.14,"A"],[2.43,"U"],[2.72,"A"],[2.81,"I"],[2.9,"M"],[2.97,"O"],[3.34,"E"],[3.48,"A"],[3.78,"M"],[3.84,"U"],[4.24,null]],"ekor-balas-1":[[0.0,"U"],[0.2,"M"],[0.52,"A"],[0.68,"M"],[0.75,"U"],[1.08,"A"],[1.5,"I"],[1.64,"O"],[1.79,"E"],[1.93,"I"],[2.12,null]],"ekor-tangkap":[[0.0,"A"],[0.14,"U"],[0.28,"A"],[0.42,"E"],[0.55,"U"],[0.69,"M"],[0.81,"U"],[0.94,"E"],[1.05,"M"],[1.1,"U"],[1.21,"A"],[1.32,"M"],[1.78,"E"],[1.9,"U"],[2.02,"A"],[2.38,"I"],[2.62,"A"],[2.85,"M"],[2.96,"I"],[3.07,"M"],[3.12,"U"],[3.24,"A"],[3.35,"I"],[3.5,null]]};

/* --- suara rubah untuk setiap kalimat (ElevenLabs, suara Azka) di audio/rubah/. Satu suara diputar pada satu waktu. --- */
let suaraKini = null;
function diam() { if (suaraKini) { suaraKini.pause(); suaraKini = null; } suaraKenalan.pause(); }
function ucap(kunci) {
  diam();
  if (!kunci || !SUARA[kunci]) return null;
  const a = new Audio(`audio/rubah/${kunci}.mp3?v=2`);
  a.volume = 0.9; suaraKini = a;
  const p = a.play(); if (p && p.catch) p.catch(() => {});
  return a;
}

/* --- obrolan: teks muncul huruf demi huruf dengan tempo baca yang tenang; mulut ikut bergerak --- */
let jedaKetik = 0, tokenKetik = 0, terakhirMuncul = 0;
function lompat() { badan.classList.remove("hop"); void badan.offsetWidth; badan.classList.add("hop"); }
/* telinga dan ekor diam; baru bergerak sebentar saat rubah diketuk atau diajak bicara */
let jedaGoyang = 0;
function goyang() {
  if (!bolehGerak()) return;
  badan.classList.remove("goyang"); void badan.offsetWidth; badan.classList.add("goyang");
  clearTimeout(jedaGoyang); jedaGoyang = setTimeout(() => badan.classList.remove("goyang"), 1800);
}
/* keterangan di bawah rubah memakai gambar hiasan yang sedang melayang, bukan kata "hiasan" */
function pasangKetuk(k) {
  const [b] = HIAS[k][0], huruf = b.startsWith("huruf:");
  $("#ketukIkon").innerHTML = (huruf ? BENTUK.huruf("A") : BENTUK[b]) + `<span class="sr">${huruf ? "huruf" : NAMA_HIAS[b]}</span>`;
  $("#ketukIkon").dataset.bentuk = huruf ? "huruf" : b;
}
function angguk() { badan.classList.remove("angguk"); void badan.offsetWidth; badan.classList.add("angguk"); }
function bicara(a, kunci) { if (window.RubahHidup && bolehGerak()) RubahHidup.bicara(kanvas(), a && SUARA[kunci] ? SUARA[kunci] : MULUT, a); }
function obrol(teks, balas, selesai, kunci) {
  const el = $("#obrolanTeks"), wadah = $("#obrolanBalas"), tok = ++tokenKetik;
  clearTimeout(jedaKetik);
  wadah.innerHTML = "";
  const tombol = () => { if (tok !== tokenKetik) return; wadah.innerHTML = (balas || []).map(([t], i) => `<button type="button" data-balas="${i}">${esc(t)}</button>`).join(""); if (selesai) selesai(); };
  $("#obrolan").classList.remove("ganti"); void $("#obrolan").offsetWidth; $("#obrolan").classList.add("ganti");
  const a = ucap(kunci);
  if (!a && performance.now() - terakhirMuncul > 2000) { bunyi("muncul", .6); terakhirMuncul = performance.now(); }
  if (!bolehGerak()) { el.textContent = teks; tombol(); return; }
  let i = 0; el.textContent = ""; bicara(a, kunci);
  const langkah = () => {
    if (tok !== tokenKetik) return;
    i++; el.textContent = teks.slice(0, i);
    const c = teks[i - 1];
    if (!a && i % 24 === 0) bicara();
    if (i < teks.length) jedaKetik = setTimeout(langkah, /[.!?]/.test(c) ? 320 : c === "," ? 180 : 34);
    else tombol();
  };
  langkah();
}

/* --- hiasan: bisa diketuk; tiap ketukan ada balasan yang jelas --- */
const tertangkap = {}, selesai = new Set();
const WARNA_PERCIK = { bintang: "#FFB705", not: "#346FB6", huruf: "#BF5C0A", hati: "#ED1A26", daun: "#0EAC49" };
function gambarHias(k) {
  tertangkap[k] = new Set();
  $("#hias").innerHTML = HIAS[k].map(([b, x, y, d, r], i) => {
    const huruf = b.startsWith("huruf:") ? b.slice(6) : "";
    const svg = huruf ? BENTUK.huruf(huruf) : BENTUK[b];
    const label = huruf ? `Ketuk huruf ${huruf}` : `Tangkap ${NAMA_HIAS[b]}`;
    return `<button type="button" class="hias__benda" data-i="${i}" aria-label="${label}" style="left:${x}%;top:${y}%;--d:${-d}s;--r:${r || 0}deg">${svg}</button>`;
  }).join("");
  pasangKetuk(k);
}
function percik(el, warna, teks) {
  if (!bolehGerak()) return;
  const wadah = $("#hias");
  for (let j = 0; j < 8; j++) {
    const p = document.createElement("span");
    p.className = "percik"; p.style.left = el.style.left; p.style.top = el.style.top;
    p.style.setProperty("--a", (j * 45 + Math.random() * 20) + "deg");
    p.style.background = j % 2 ? warna : "#FFB705";
    wadah.appendChild(p); setTimeout(() => p.remove(), 700);
  }
  const t = document.createElement("span");
  t.className = "plus"; t.textContent = teks; t.style.left = el.style.left; t.style.top = el.style.top;
  wadah.appendChild(t); setTimeout(() => t.remove(), 1000);
}
$("#hias").addEventListener("click", (e) => {
  const b = e.target.closest(".hias__benda"); if (!b || b.classList.contains("pecah")) return;
  const k = panggung.dataset.pose, i = +b.dataset.i, [bentuk] = HIAS[k][i];
  const jenis = bentuk.startsWith("huruf:") ? "huruf" : bentuk, urutan = tertangkap[k].size + 1;
  /* huruf harus diketuk berurutan A, B, C; salah urutan membuat Ruba cemberut lalu mengulang dari A */
  if (jenis === "huruf" && i !== tertangkap[k].size) { salahUrut(k); return; }
  b.classList.add("pecah");
  percik(b, WARNA_PERCIK[jenis], jenis === "huruf" ? bentuk.slice(6) + "!" : "+1");
  bunyi(`${jenis}-${Math.min(3, urutan)}`);
  angguk();
  tertangkap[k].add(i);
  if (tertangkap[k].size === HIAS[k].length) {
    selesai.add(k);
    setTimeout(() => {
      if (panggung.dataset.pose !== k) return;
      bunyi("hore"); lompat(); goyang(); obrol(TEKS[k].tangkap, [], () => setelahKlik(k), `${k}-tangkap`);
      setTimeout(() => { if (panggung.dataset.pose === k) gambarHias(k); }, 4200);
    }, 450);
  } else {
    setTimeout(() => b.classList.remove("pecah"), 4000);   /* muncul lagi, tapi sudah dihitung */
  }
});

let jedaCemberut = 0;
function cemberut() {
  badan.classList.remove("cemberut"); void badan.offsetWidth; badan.classList.add("cemberut");
  clearTimeout(jedaCemberut); jedaCemberut = setTimeout(() => badan.classList.remove("cemberut"), 2600);
}
function salahUrut(k) {
  cemberut();
  tertangkap[k] = new Set();
  $$(".hias__benda", $("#hias")).forEach((x) => x.classList.remove("pecah"));
  obrol(TEKS[k].salah, [], () => setelahKlik(k), `${k}-salah`);
}

function pose(k) {
  if (panggung.dataset.pose === k) return;
  panggung.dataset.pose = k;
  badan.classList.toggle("menyapa", k === "mata" || k === "sapa");
  if (k === "sapa") lompat();
  goyang();
  obrol(TEKS[k].obrol, TEKS[k].balas, null, `${k}-obrol`);
  gambarHias(k);
}
$("#obrolanBalas").addEventListener("click", (e) => {
  const l = e.target.closest("[data-lanjut]");
  if (l) { bunyi("balas"); const n = berikut(); if (n >= 0) keLangkah(n); return; }
  const b = e.target.closest("[data-balas]"); if (!b) return;
  const k = panggung.dataset.pose, jawab = TEKS[k].balas[+b.dataset.balas][1];
  bunyi("balas"); obrol(jawab, [], () => setelahKlik(k), `${k}-balas-${+b.dataset.balas + 1}`); lompat(); goyang();
});
/* bab maskot setinggi satu layar: satu langkah tampil, pindah langkah lewat tombol, bukan lewat gulir */
const daftarLangkah = () => $$(".langkah");
const urutanPose = () => daftarLangkah().map((l) => l.dataset.langkah);
function berikut() { const u = urutanPose(), i = u.indexOf(panggung.dataset.pose); return i >= 0 && i < u.length - 1 ? i + 1 : -1; }
/* setelah jawaban rubah habis diketik, muncul tombol ke langkah berikutnya di gelembung */
function setelahKlik(k) {
  const n = berikut();
  if (panggung.dataset.pose !== k || n < 0) return;
  const judul = daftarLangkah()[n].querySelector("h3").textContent;
  $("#obrolanBalas").insertAdjacentHTML("beforeend", `<button type="button" data-lanjut aria-label="Lanjut ke ${esc(judul)}">Lanjut →</button>`);
}
const nav = document.createElement("div");
nav.className = "langkah-nav";
nav.innerHTML = `<button type="button" class="mundur" aria-label="Langkah sebelumnya">←</button><span class="langkah-titik" aria-hidden="true">${daftarLangkah().map(() => "<span></span>").join("")}</span>`;
$(".langkah-daftar").appendChild(nav);
function keLangkah(i) {
  const l = daftarLangkah();
  i = Math.max(0, Math.min(l.length - 1, i));
  l.forEach((x, j) => x.classList.toggle("aktif", j === i));
  $$(".langkah-titik span", nav).forEach((s, j) => s.classList.toggle("on", j === i));
  $(".mundur", nav).disabled = i === 0;
  pose(l[i].dataset.langkah);
}
$(".mundur", nav).addEventListener("click", () => { bunyi("balas"); keLangkah(urutanPose().indexOf(panggung.dataset.pose) - 1); });
keLangkah(0);
badan.classList.add("menyapa");
$("#obrolanTeks").textContent = TEKS.sapa.obrol;
$("#obrolanBalas").innerHTML = TEKS.sapa.balas.map(([t], i) => `<button type="button" data-balas="${i}">${esc(t)}</button>`).join("");
gambarHias("sapa");
/* mulai mengetik saat bab maskot pertama kali terlihat */
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); const k = panggung.dataset.pose; obrol(TEKS[k].obrol, TEKS[k].balas, null, `${k}-obrol`); SEMUA_EFEK.forEach((n) => muat(n).catch(() => {})); } }, { threshold: .4 }).observe(panggung);

/* ketuk rubah: sapaan rekaman dari website. Mengetuk = izin bersuara, jadi efek ikut dinyalakan */
$("#foxBtn").addEventListener("click", () => {
  obrol("Kenalan yuk! Aku Ruba, teman membacamu.", []);
  clearTimeout(jedaKetik);
  $("#obrolanTeks").textContent = "Kenalan yuk! Aku Ruba, teman membacamu.";
  lompat(); goyang();
  try { suaraKenalan.volume = 0.9; suaraKenalan.currentTime = 0; const p = suaraKenalan.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  if (window.RubahHidup) RubahHidup.bicara(kanvas(), RubahHidup.garisWaktu("audio/rubah-kenalan.mp3?v=2"), suaraKenalan);
});

/* ---------- tim: foto dan divisi dari data halaman Kontributor ---------- */
/* [foto, nama panggilan, kunci warna divisi]; warna sama dengan warna kartu di halaman Kontributor */
const ORANG = {
  "01-zahra": ["Zahra", "pimpinan"], "02-neshadzira": ["Neshadzira", "riset"], "03-shahia": ["Shahia", "riset"], "04-hasna": ["Hasna", "riset"], "05-rahmi": ["Rahmi", "riset"],
  "06-widya": ["Widya", "konten"], "07-fadzhyra": ["Fadzhyra", "konten"], "08-aqila": ["Aqila", "konten"],
  "09-hanifa-t": ["Hanifa", "kode"], "10-nurfa": ["Nurfa", "kode"], "11-tazqia": ["Tazqia", "kode"], "12-mughny": ["Mughny", "kode"], "13-fauzan": ["Fauzan", "kode"], "14-abdan-syakura-zidan": ["Zidan", "kode"],
  "15-zunita": ["Zunita", "jaringan"], "16-hilyah": ["Hilyah", "jaringan"], "17-afifah": ["Afifah", "jaringan"], "18-saihan": ["Saihan", "jaringan"], "19-febrian": ["Febrian", "jaringan"]
};
const FOTO = Object.keys(ORANG);
/* ketua divisi dan pimpinan berdiri paling depan (posisinya tetap, hanya lapisannya di atas yang lain) */
const KETUA = new Set(["01-zahra", "05-rahmi", "07-fadzhyra", "12-mughny", "15-zunita"]);
const PERAN = (f, dv) => dv === "pimpinan" ? "Pimpinan Project" : (KETUA.has(f) ? "Ketua " : "Anggota ") + NAMA_DIVISI[dv];
const URUT = [2, 9, 15, 6, 12, 1, 17, 4, 10, 0, 13, 7, 16, 3, 11, 18, 5, 14, 8];   /* selang-seling warna hoodie, pimpinan (0) tepat di tengah */
const IKON = {
  pimpinan: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  riset: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/>',
  konten: '<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M14 6l4 4"/>',
  kode: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 5l-4 14"/>',
  jaringan: '<circle cx="12" cy="12" r="2.5"/><circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M10 10.2L6.5 7.5M14 10.2l3.5-2.7M10 13.8l-3.5 2.7M14 13.8l3.5 2.7"/>'
};
const DIVISI = [
  ["Pimpinan Project", "pimpinan", "Memimpin dan mengoordinasi seluruh divisi."],
  ["Divisi Riset", "riset", "Mencari dan menyeleksi cerita anak dari sumber terbuka."],
  ["Divisi Konten", "konten", "Menyusun isi cerita dan data buku."],
  ["Divisi HTML & CSS", "kode", "Membangun tampilan website."],
  ["Divisi Jaringan", "jaringan", "Mengelola jaringan dan hosting website."]
];
const NAMA_DIVISI = Object.fromEntries(DIVISI.map(([n, k]) => [k, n]));
/* di laptop semua tampil satu deretan menurut URUT (CSS order), di HP jadi tiga baris bertingkat 5, 6, 8
   seperti trapesium: pimpinan di tengah baris paling belakang */
const BARIS = [URUT.slice(7, 12), [...URUT.slice(4, 7), ...URUT.slice(12, 15)], [...URUT.slice(0, 4), ...URUT.slice(15)]];
$("#pagarKepala").innerHTML = BARIS.map((b, r) => `<div class="pagar__baris pagar__baris--${r + 1}">` + b.map((i) => {
  const f = FOTO[i], [nama, dv] = ORANG[f], k = URUT.indexOf(i), turun = k % 2 ? " turun" : "";
  return `<button type="button" class="ava dv-${dv}${turun}${KETUA.has(f) ? " ketua" : ""}" data-foto="${f}" aria-label="${nama}, ${PERAN(f, dv)}" style="order:${k};--tunda:${Math.abs(k - 9) * 45}ms"><img src="img/${f}.png" alt="" loading="lazy"></button>`;
}).join("") + `</div>`).join("");
let jedaNama = 0;
/* balon nama di bawah avatar. Dipakai saat avatar diketuk, dan saat kartu divisi diketuk (balon ketuanya).
   Ketua divisi dan pimpinan: garis tepi balon menyala berputar sekali. */
function tampilNama(b, suara) {
  const [nama, dv] = ORANG[b.dataset.foto], el = $("#pagarNama");
  $$(".ava.pilih").forEach((x) => x.classList.remove("pilih"));
  b.classList.add("pilih");
  /* pindah dari avatar satu ke avatar lain: balon tidak hilang dulu, tapi bergeser halus ke avatar baru
     sambil warnanya berganti, dan isinya berganti dengan pudar singkat */
  const sudahTampil = el.classList.contains("on");
  el.className = `pagar__nama dv-${dv}` + (sudahTampil ? " on geser" : "");
  el.innerHTML = `<b>${esc(nama)}</b><span>${esc(PERAN(b.dataset.foto, dv))}</span>`;
  if (sudahTampil) { el.classList.remove("ganti"); void el.offsetWidth; el.classList.add("ganti"); }
  /* balon muncul di pagar, di bawah badan avatar yang diketuk, tetap di dalam lebar pagar */
  const pagarKotak = $(".pagar").getBoundingClientRect(), r = b.getBoundingClientRect();
  const tengah = r.left + r.width / 2 - pagarKotak.left, separuh = el.offsetWidth / 2;
  const x = Math.max(separuh + 4, Math.min(pagarKotak.width - separuh - 4, tengah));
  el.style.left = x + "px";
  el.style.top = ($(".pagar__kayu").getBoundingClientRect().top - pagarKotak.top + 14) + "px";
  el.style.setProperty("--ekor", (tengah - x + separuh) + "px");
  if (!sudahTampil) { void el.offsetWidth; el.classList.add("on"); }
  if (suara) bunyi("balas", .7);
  clearTimeout(jedaNama);
  jedaNama = setTimeout(sembunyiNama, 3500);
}
/* langsung hilang, tanpa menunggu jeda */
function sembunyiNama() {
  clearTimeout(jedaNama);
  $("#pagarNama").classList.remove("on", "geser", "nyala");
  $$(".ava.pilih").forEach((x) => x.classList.remove("pilih"));
}
$("#pagarKepala").addEventListener("click", (e) => { const b = e.target.closest(".ava"); if (b) { hapusBalonDivisi(); tampilNama(b, true); } });

/* kursor mendekat: avatar di dekatnya sedikit terangkat dan condong ke arah kursor (tanpa suara) */
if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const kepala = $("#pagarKepala");
  kepala.addEventListener("pointermove", (e) => {
    if (!bolehGerak()) return;
    $$(".ava").forEach((a) => {
      const r = a.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), jarak = Math.abs(dx), batas = r.width * 1.8;
      const kuat = Math.max(0, 1 - jarak / batas);
      a.style.setProperty("--condong", (Math.sign(dx) * kuat * 6).toFixed(2) + "deg");
      a.style.setProperty("--angkat", (-kuat * 8).toFixed(1) + "px");
    });
  });
  kepala.addEventListener("pointerleave", () => $$(".ava").forEach((a) => { a.style.setProperty("--condong", "0deg"); a.style.setProperty("--angkat", "0px"); }));
}
$("#divisi").innerHTML = DIVISI.map(([n, i, d]) => `<li class="dv-${i}" data-gerak="naik"><button type="button" class="divisi__kartu" data-dv="${i}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true">${IKON[i]}</svg><b>${esc(n)}</b><span>${esc(d)}</span></button></li>`).join("");

/* ketuk kartu divisi: anggota divisi itu berdiri dari balik pagar ("ini aku!"), yang lain meredup.
   Avatarnya tetap bisa diketuk untuk melihat nama. Ketuk kartu yang sama lagi untuk duduk kembali. */
const pagarEl = $(".pagar");
let dvBuka = null;
/* Balon nama untuk semua anggota satu divisi sekaligus: ketua tertulis "Ketua Divisi …" (pimpinan "Pimpinan Project"),
   lainnya "Anggota Divisi …". Balon yang bertabrakan turun ke baris berikutnya supaya tidak saling menutupi. */
function hapusBalonDivisi() {
  $$(".pagar__nama--grup").forEach((b) => { b.classList.remove("on"); setTimeout(() => b.remove(), 260); });
  const p = $(".pagar"); if (p) p.style.paddingBottom = "";
}
function balonDivisi(dv) {
  hapusBalonDivisi();
  const pagar = $(".pagar"), pk = pagar.getBoundingClientRect();
  const atas = $(".pagar__kayu").getBoundingClientRect().top - pk.top + 14;
  const baris = [];   // tepi kanan terakhir di tiap baris
  $$(".ava").filter((a) => ORANG[a.dataset.foto][1] === dv)
    .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
    .forEach((a, i) => {
      const [nama] = ORANG[a.dataset.foto];
      const b = document.createElement("div");
      b.className = `pagar__nama pagar__nama--grup dv-${dv}` + (KETUA.has(a.dataset.foto) ? " ketua" : "");
      b.innerHTML = `<b>${esc(nama)}</b><span>${esc(PERAN(a.dataset.foto, dv))}</span>`;
      pagar.appendChild(b);
      const r = a.getBoundingClientRect(), tengah = r.left + r.width / 2 - pk.left, separuh = b.offsetWidth / 2;
      const x = Math.max(separuh + 4, Math.min(pk.width - separuh - 4, tengah));
      let n = 0; while (baris[n] != null && baris[n] > x - separuh - 6) n++;
      baris[n] = x + separuh;
      b.style.left = x + "px";
      b.style.top = (atas + n * (b.offsetHeight + 12)) + "px";
      b.style.setProperty("--ekor", (tengah - x + separuh) + "px");
      b.style.transitionDelay = (i * 70) + "ms";
      void b.offsetWidth; b.classList.add("on");
    });
  /* beri ruang di bawah pagar setinggi balon supaya tidak menutupi kartu divisi */
  const bawah = Math.max(0, ...$$(".pagar__nama--grup").map((b) => b.offsetTop + b.offsetHeight)) - pagar.offsetHeight + 16;
  pagar.style.paddingBottom = Math.max(6, bawah + 6) + "px";
}
function sorotDivisi(dv) {
  dvBuka = dvBuka === dv ? null : dv;
  sembunyiNama();
  hapusBalonDivisi();
  $$(".divisi__kartu").forEach((k) => k.setAttribute("aria-pressed", String(k.dataset.dv === dvBuka)));
  pagarEl.classList.toggle("sorot", !!dvBuka);
  let urut = 0;
  $$(".ava").forEach((a) => {
    const ikut = !!dvBuka && ORANG[a.dataset.foto][1] === dvBuka;
    a.classList.remove("berdiri");
    if (ikut) { a.style.setProperty("--tunda-berdiri", (urut++ * 90) + "ms"); void a.offsetWidth; a.classList.add("berdiri"); }
  });
  $("#divisiInfo").textContent = dvBuka ? `${NAMA_DIVISI[dvBuka]}: ${FOTO.filter((f) => ORANG[f][1] === dvBuka).map((f) => ORANG[f][0]).join(", ")}` : "";
  if (dvBuka) {
    bunyi("balas", .7);
    /* balon nama semua anggota divisi ikut muncul, berurutan setelah mereka berdiri */
    const dv = dvBuka;
    setTimeout(() => { if (dvBuka === dv) balonDivisi(dv); }, 300);
    const r = pagarEl.getBoundingClientRect();
    if (r.top < 70 || r.bottom > innerHeight) pagarEl.scrollIntoView({ behavior: bolehGerak() ? "smooth" : "auto", block: "center" });
  }
}
$("#divisi").addEventListener("click", (e) => { const k = e.target.closest(".divisi__kartu"); if (k) sorotDivisi(k.dataset.dv); });

/* ---------- FAQ akordeon (pola PR #25): satu terbuka, yang lain menutup halus ---------- */
(function () {
  const faq = $("#faq");
  /* kelas "terbuka", bukan "buka": .buka sudah dipakai bab pembuka, jadi FAQ yang terbuka ikut melebar setinggi layar */
  const lipat = (d, buka) => {
    const p = d.querySelector("p");
    d.classList.toggle("terbuka", buka);
    if (!bolehGerak() || !p.animate) { d.open = buka; return; }
    const dari = d.open ? p.offsetHeight : 0;
    const pbDari = d.open ? getComputedStyle(p).paddingBottom : "0px";
    if (d._anim) d._anim.cancel();
    d.open = true;
    const penuh = p.scrollHeight, pbPenuh = getComputedStyle(p).paddingBottom;
    p.style.overflow = "hidden";
    const anim = p.animate([
      { height: dari + "px", paddingBottom: pbDari, opacity: dari ? 1 : 0 },
      { height: (buka ? penuh : 0) + "px", paddingBottom: buka ? pbPenuh : "0px", opacity: buka ? 1 : 0 }
    ], { duration: 260, easing: "cubic-bezier(.2,.7,.3,1)" });
    d._anim = anim;
    anim.onfinish = () => { d._anim = null; p.style.overflow = ""; if (!buka) d.open = false; };
  };
  $$("details", faq).forEach((d) => d.querySelector("summary").addEventListener("click", (e) => {
    e.preventDefault();
    const buka = !d.classList.contains("terbuka");
    if (buka) $$("details.terbuka", faq).forEach((x) => { if (x !== d) lipat(x, false); });
    lipat(d, buka);
  }));
})();

/* ---------- sambutan: bunyi "cring" lalu Ruba di atas menyapa "Haii!" (sekali per kunjungan) ----------
   Browser sering menahan suara sebelum pengunjung menyentuh halaman. Kalau tertahan, sambutan diputar
   pada ketukan atau tombol pertama, selama pengunjung masih di bagian atas halaman. */
(function sambutan() {
  const fox = $(".buka__fox"), KUNCI = "rubaki-sambut-kenalan";
  if (!fox) return;
  try { if (sessionStorage.getItem(KUNCI)) return; } catch (e) { /* mode privat: tetap menyapa */ }
  const cring = new Audio("audio/sfx/muncul.mp3?v=2"), haii = new Audio("audio/rubah-haii.mp3?v=1");
  cring.volume = 0.55; haii.volume = 0.9; cring.preload = haii.preload = "auto";
  /* sebelum rekaman "Haii!" ada di repo, Ruba memakai rekaman "Halo!" yang sudah ada */
  const garis = () => RubahHidup.garisWaktu(haii.src.includes("rubah-halo") ? "rubah-halo.mp3" : "rubah-haii.mp3");
  let sudah = false, bicaraMulai = false;
  function ucapHaii() {
    if (!fox.isConnected) return;
    bicaraMulai = true;
    haii.muted = false; haii.currentTime = 0;
    const p = haii.play(); if (p && p.catch) p.catch(() => {});
    const kanvas = fox.querySelector(".rh-kanvas");
    if (window.RubahHidup && kanvas) RubahHidup.bicara(kanvas, garis(), haii);
  }
  haii.addEventListener("error", () => {
    if (haii.src.includes("rubah-halo")) return;
    haii.src = "audio/rubah-halo.mp3?v=2";
    if (bicaraMulai) ucapHaii();
  });
  function sapa() {
    if (sudah) return;
    sudah = true;
    try { sessionStorage.setItem(KUNCI, "1"); } catch (e) {}
    setTimeout(() => {
      if (!fox.isConnected) return;
      ucapHaii();
      if (bolehGerak()) fox.animate([{ transform: "translateY(0)" }, { transform: "translateY(-14px)" }, { transform: "translateY(0)" }], { duration: 420, easing: "cubic-bezier(.3,1.4,.5,1)" });
    }, 450);
  }
  function tunggu() {
    const coba = () => {
      document.removeEventListener("pointerdown", coba, true); document.removeEventListener("keydown", coba, true);
      if (!fox.isConnected || sudah || scrollY > innerHeight) return;
      const p = cring.play(); if (p && p.catch) p.catch(() => {});
      /* iPhone hanya mengizinkan suara yang mulai di dalam ketukan, jadi "Haii!" dibuka dulu di sini lalu diputar sebentar lagi */
      haii.muted = true;
      const h = haii.play(); if (h && h.then) h.then(() => { if (!bicaraMulai) { haii.pause(); haii.currentTime = 0; } haii.muted = false; }).catch(() => { haii.muted = false; });
      sapa();
    };
    document.addEventListener("pointerdown", coba, true); document.addEventListener("keydown", coba, true);
  }
  const p = cring.play();
  if (p && p.then) p.then(sapa, tunggu); else sapa();
})();

/* ---------- mulai ---------- */
pasangGerak();
$$("[data-gerak]").forEach((el) => { if (!el.classList.contains("tampil")) pengamatGerak.observe(el); });
$$("[data-hitung]").forEach((el) => pengamatAngka.observe(el));
/* avatar tim: naik serempak dari tengah begitu pagar mulai terlihat */
const pagar = $(".pagar");
if (bolehGerak()) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { pagar.classList.add("tampil", "naik"); o.disconnect(); setTimeout(() => pagar.classList.remove("naik"), 1600); } }, { threshold: 0.2 }).observe(pagar);
else pagar.classList.add("tampil");
}
})();
