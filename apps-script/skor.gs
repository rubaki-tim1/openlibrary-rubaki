/**
 * RUBAKI · Papan skor dan review "Selesai baca!"
 * Dipasang di Google Sheet TERSENDIRI (bukan sheet katalog yang di-publish ke web),
 * supaya nama dan kalimat review tidak ikut terbuka untuk umum.
 * Cara pasang ada di apps-script/README.md.
 *
 * POST (body JSON, dikirim sebagai text/plain):
 *   { buku, nama, urut, lengkapi, skor, bintang, rasa, kalimat }
 * GET  ?buku=id-buku
 *   -> { ok, skor: [{nama, skor}] 10 besar (skor terbaik tiap nama), review: {jumlah, rata, rasa} }
 * GET  ?buku=id-1,id-2&dari=2026-12-15&sampai=2026-12-15
 *   -> papan gabungan beberapa buku dalam rentang tanggal (untuk event tantangan)
 *
 * Seperti Kahoot/Quizizz: tanpa login, boleh main lagi pakai nama lain.
 * Pengaman: skor harus masuk akal, nama dan teks dibatasi, jumlah kiriman per menit dibatasi.
 * Kalimat review TIDAK pernah dikirim balik ke situs; tim membacanya di tab Review.
 */

var RASA = ['Senang', 'Seru', 'Lucu', 'Terharu', 'Penasaran', 'Biasa saja'];
var BATAS_PER_MENIT = 60;   // semua pemain digabung, mencegah spam bot
var ZONA = 'Asia/Jakarta';

function tab_(nama, kepala) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(nama);
  if (!sh) {
    sh = ss.insertSheet(nama);
    sh.appendRow(kepala);
    sh.setFrozenRows(1);
  }
  return sh;
}
var tabSkor_ = function () { return tab_('Skor', ['waktu', 'tanggal', 'buku', 'nama', 'skor', 'urut', 'lengkapi']); };
var tabReview_ = function () { return tab_('Review', ['waktu', 'tanggal', 'buku', 'nama', 'bintang', 'rasa', 'kalimat']); };

function jawab_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* teks yang diawali = + - @ diberi tanda kutip supaya tidak dibaca sebagai rumus */
function aman_(t) {
  t = String(t == null ? '' : t).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}

function angka_(v, min, maks, kelipatan) {
  var n = Number(v);
  if (!isFinite(n) || n !== Math.floor(n) || n < min || n > maks) return null;
  if (kelipatan && n % kelipatan !== 0) return null;
  return n;
}

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    var buku = String(d.buku || '');
    var nama = String(d.nama || '').replace(/\s+/g, ' ').trim();
    var urut = angka_(d.urut, 0, 40, 10);
    var lengkapi = angka_(d.lengkapi, 0, 30, 10);
    var bintang = angka_(d.bintang, 1, 5);
    var rasa = RASA.indexOf(d.rasa) >= 0 ? d.rasa : '';
    var kalimat = String(d.kalimat || '').slice(0, 120);

    if (!/^[a-z0-9-]{2,80}$/.test(buku)) return jawab_({ ok: false, pesan: 'buku tidak dikenal' });
    if (!/^[\p{L}\p{N} ]{2,16}$/u.test(nama)) return jawab_({ ok: false, pesan: 'nama tidak sesuai' });
    if (urut === null || lengkapi === null || bintang === null || Number(d.skor) !== urut + lengkapi) {
      return jawab_({ ok: false, pesan: 'skor tidak masuk akal' });
    }

    var cache = CacheService.getScriptCache();
    var menit = 'menit-' + Math.floor(Date.now() / 60000);
    var ganda = 'kirim-' + buku + '-' + nama.toLowerCase();
    var kunci = LockService.getScriptLock();
    kunci.waitLock(10000);
    try {
      var jumlah = Number(cache.get(menit) || 0);
      if (jumlah >= BATAS_PER_MENIT) return jawab_({ ok: false, pesan: 'terlalu ramai, coba sebentar lagi' });
      if (cache.get(ganda)) return jawab_({ ok: false, pesan: 'tunggu sebentar sebelum mengirim lagi' });
      cache.put(menit, String(jumlah + 1), 120);
      cache.put(ganda, '1', 15);

      var kini = new Date();
      var tgl = Utilities.formatDate(kini, ZONA, 'yyyy-MM-dd');
      tabSkor_().appendRow([kini, tgl, buku, aman_(nama), urut + lengkapi, urut, lengkapi]);
      tabReview_().appendRow([kini, tgl, buku, aman_(nama), bintang, rasa, aman_(kalimat)]);
      cache.remove('papan-' + buku);
    } finally {
      kunci.releaseLock();
    }
    return jawab_({ ok: true });
  } catch (err) {
    return jawab_({ ok: false, pesan: 'gagal menyimpan' });
  }
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var daftar = String(p.buku || '').split(',').filter(function (b) { return /^[a-z0-9-]{2,80}$/.test(b); }).slice(0, 20);
  if (!daftar.length) return jawab_({ ok: false, pesan: 'buku kosong' });
  var tglOk = function (t) { return /^\d{4}-\d{2}-\d{2}$/.test(t || '') ? t : ''; };
  var dari = tglOk(p.dari), sampai = tglOk(p.sampai);

  var cache = CacheService.getScriptCache();
  var kunciCache = 'papan-' + daftar.join(',') + '|' + dari + '|' + sampai;
  var simpanan = cache.get(kunciCache);
  if (simpanan) return ContentService.createTextOutput(simpanan).setMimeType(ContentService.MimeType.JSON);

  /* Sheets bisa mengubah teks tanggal jadi objek Date, jadi dibaca ulang dalam format yyyy-MM-dd */
  var teksTgl = function (v) { return v instanceof Date ? Utilities.formatDate(v, ZONA, 'yyyy-MM-dd') : String(v); };
  var cocok = function (buku, tgl) {
    tgl = teksTgl(tgl);
    return daftar.indexOf(buku) >= 0 && (!dari || tgl >= dari) && (!sampai || tgl <= sampai);
  };

  var terbaik = {};
  var skor = tabSkor_().getDataRange().getValues().slice(1);
  skor.forEach(function (r) {
    if (!cocok(r[2], r[1])) return;
    var nama = String(r[3]).replace(/^'/, '');
    var k = nama.toLowerCase();
    if (!terbaik[k] || terbaik[k].skor < r[4]) terbaik[k] = { nama: nama, skor: Number(r[4]) };
  });

  var jumlah = 0, total = 0, rasa = {};
  tabReview_().getDataRange().getValues().slice(1).forEach(function (r) {
    if (!cocok(r[2], r[1])) return;
    jumlah++;
    total += Number(r[4]) || 0;
    if (r[5]) rasa[r[5]] = (rasa[r[5]] || 0) + 1;
  });
  var rasaTop = Object.keys(rasa).sort(function (a, b) { return rasa[b] - rasa[a]; })[0] || '';

  var hasil = JSON.stringify({
    ok: true,
    skor: Object.keys(terbaik).map(function (k) { return terbaik[k]; })
      .sort(function (a, b) { return b.skor - a.skor; }).slice(0, 10),
    review: { jumlah: jumlah, rata: jumlah ? total / jumlah : 0, rasa: rasaTop }
  });
  cache.put(kunciCache, hasil, 20);
  return ContentService.createTextOutput(hasil).setMimeType(ContentService.MimeType.JSON);
}
