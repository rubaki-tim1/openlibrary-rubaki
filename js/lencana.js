/* RUBAKI · js/lencana.js
   Halaman lencana.html: semua lencana dari data/lencana.js. Yang sudah didapat berwarna,
   yang belum tampil abu-abu dengan cara mendapatkannya. Alamat lencana.html#id menyorot satu lencana. */
(function () {
document.addEventListener("DOMContentLoaded", function () {
  var wadah = document.getElementById("lcDaftar");
  if (!wadah || typeof LENCANA === "undefined") return;
  var punya = [];
  try { punya = JSON.parse(localStorage.getItem("rubaki-lencana")) || []; } catch (e) { /* kosong */ }
  var jumlah = LENCANA.filter(function (l) { return punya.indexOf(l.id) >= 0; }).length;
  document.getElementById("lcRingkas").textContent = "Kamu punya " + jumlah + " dari " + LENCANA.length + " lencana. Kumpulkan sisanya dari event membaca dan Peta Petualangan!";
  document.getElementById("lcBar").style.width = (jumlah / LENCANA.length) * 100 + "%";
  LENCANA.forEach(function (l, i) {
    var dapat = punya.indexOf(l.id) >= 0;
    var li = document.createElement("li");
    li.className = "lc__k" + (dapat ? " is-dapat" : "");
    li.id = l.id;
    li.style.setProperty("--tunda", (i % 8) * 0.05 + "s");
    var status = dapat ? '<span class="lc__chip lc__chip--dapat">Didapat</span>'
      : l.tautan ? '<a class="btn btn--primary lc__ikut" href="' + l.tautan + '">Ikut misinya</a>'
      : '<span class="lc__chip">Belum dibuka</span>';
    li.innerHTML = '<span class="lencana' + (dapat ? " is-dapat" : "") + '"><svg aria-hidden="true"><use href="' + l.ikon + '"/></svg></span>'
      + '<div class="lc__teks"><h2>' + l.nama + '</h2><p class="lc__event">' + l.event + '</p><p>' + l.cara + "</p>" + status + "</div>";
    wadah.appendChild(li);
  });
  var tujuan = location.hash && document.getElementById(location.hash.slice(1));
  if (tujuan) { tujuan.classList.add("is-sorot"); tujuan.scrollIntoView({ block: "center" }); }
});
})();
