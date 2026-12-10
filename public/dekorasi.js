/* ==========================================================================
   EDITOR DEKORASI — tab "Dekorasi" di tambah.html
   --------------------------------------------------------------------------
   Mengatur posisi / ukuran / rotasi dekorasi & maskot, dengan pratinjau
   langsung. Hasilnya berupa blok "dekorasi: { ... }" yang tinggal ditempel
   ke content.js. Halaman ini tidak mengubah file apa pun.

   Data awal dibaca dari konten.dekorasi (content.js). Kalau kosong, dipakai
   default yang sama dengan yang ada di index.html.
   ========================================================================== */

(function () {
  "use strict";

  var form = document.getElementById("dekoForm");
  if (!form) return;

  /* ---------- default (sama dengan index.html) ---------- */
  function defaultData() {
    return {
      hero: {
        karakter: {
          gambar: "assets/jane/3-peace.webp",
          x: 50, y: 56, tinggi: "100%", rotasi: 0, tampil: true,
        },
        stiker: {
          gambar: "assets/jane/4-mouse.webp",
          x: 92, y: 82, lebar: "22%", rotasi: 7, tampil: true,
        },
        ghost: true,
      },
      game: {
        gambar: "assets/jane/2-sleepy.webp",
        x: 96, y: 92, tinggi: "150px", rotasi: -8, tampil: true,
      },
      tentang: {
        gambar: "assets/jane/6-trembling.webp",
      },
      galeri: {
        gambar: "assets/jane/1-crying.webp",
        x: 6, y: 90, tinggi: "118px", rotasi: 6, tampil: true,
      },
      kontak: [
        { gambar: "assets/jane/5-question.webp", x: 97, y: 8, tinggi: "132px", rotasi: 6, tampil: true },
        { gambar: "assets/jane/6-trembling.webp", x: 95, y: 95, tinggi: "92px", rotasi: -5, tampil: true },
      ],
    };
  }

  var KEY = "tambahPortoDekorasi";
  var BATAS_DATA = 700 * 1024;
  var MAKS_FILE = 15 * 1024 * 1024;

  var data = muatData();

  /* ---------- elemen ---------- */
  var el = {
    slot: document.getElementById("dekoSlot"),
    ghostField: document.getElementById("dekoGhostField"),
    ghost: document.getElementById("dekoGhost"),
    spriteFields: document.getElementById("dekoSpriteFields"),
    gambar: document.getElementById("dekoGambar"),
    drop: document.getElementById("dekoDrop"),
    dropInner: document.getElementById("dekoDropInner"),
    dropPreview: document.getElementById("dekoDropPreview"),
    file: document.getElementById("dekoFile"),
    x: document.getElementById("dekoX"),
    y: document.getElementById("dekoY"),
    xVal: document.getElementById("dekoXVal"),
    yVal: document.getElementById("dekoYVal"),
    size: document.getElementById("dekoSize"),
    rotasi: document.getElementById("dekoRotasi"),
    rotVal: document.getElementById("dekoRotVal"),
    flip: document.getElementById("dekoFlip"),
    tampil: document.getElementById("dekoTampil"),
    reset: document.getElementById("dekoReset"),
    stage: document.getElementById("dekoStage"),
    output: document.getElementById("dekoOutput"),
    copy: document.getElementById("dekoCopy"),
  };

  var slotAktif = el.slot.value;

  /* ---------- penyimpanan lokal ---------- */

  function gabungDekorasi(target, src) {
    if (!src || typeof src !== "object") return target;
    if (src.hero && typeof src.hero === "object") {
      if (src.hero.karakter) Object.assign(target.hero.karakter, src.hero.karakter);
      if (src.hero.stiker) Object.assign(target.hero.stiker, src.hero.stiker);
      if (typeof src.hero.ghost === "boolean") target.hero.ghost = src.hero.ghost;
    }
    ["game", "galeri"].forEach(function (k) {
      if (src[k] && typeof src[k] === "object") Object.assign(target[k], src[k]);
    });
    /* tentang hanya gambar, jangan merge field posisi */
    if (src.tentang && src.tentang.gambar) {
      target.tentang = { gambar: src.tentang.gambar };
    }
    if (Array.isArray(src.kontak) && src.kontak.length) {
      target.kontak = src.kontak.map(function (it) { return Object.assign({}, it); });
    }
    return target;
  }

  function muatData() {
    var awal = defaultData();
    /* 1. Baca dari content.js (konten.dekorasi) terlebih dahulu */
    if (typeof konten !== "undefined" && konten && konten.dekorasi) {
      gabungDekorasi(awal, konten.dekorasi);
    }
    /* 2. Timpa dengan draft tersimpan di browser jika ada */
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return awal;
      var parsed = JSON.parse(raw);
      return gabungDekorasi(awal, parsed);
    } catch (err) {
      return awal;
    }
  }

  function simpanData() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (err) {
      /* gambar terlalu besar — abaikan, kode tetap bisa disalin */
    }
  }

  /* ---------- ambil / set item berdasarkan slot ---------- */

  function ambilItem(slot) {
    if (slot === "hero.karakter") return data.hero.karakter;
    if (slot === "hero.stiker") return data.hero.stiker;
    var m = /^kontak\[(\d+)\]$/.exec(slot);
    if (m) return data.kontak[Number(m[1])];
    return data[slot];
  }

  function setItem(slot, item) {
    if (slot === "hero.karakter") { data.hero.karakter = item; return; }
    if (slot === "hero.stiker") { data.hero.stiker = item; return; }
    var m = /^kontak\[(\d+)\]$/.exec(slot);
    if (m) { data.kontak[Number(m[1])] = item; return; }
    data[slot] = item;
  }

  /* ---------- form <-> data ---------- */

  /* Slot "tentang" hanya mengatur gambar (maskot mengisi panel penuh),
     tidak ada posisi/ukuran/rotasi. */
  var SLOT_GAMBAR_ONLY = { tentang: true };

  function isiForm() {
    var isGhost = slotAktif === "hero.ghost";
    var gambarOnly = !!SLOT_GAMBAR_ONLY[slotAktif];

    el.ghostField.hidden = !isGhost;
    el.spriteFields.hidden = isGhost;

    /* sembunyikan baris slider yang tidak relevan untuk slot gambar-only */
    var posisiFields = document.querySelectorAll("#dekoSpriteFields .field-grid");
    Array.prototype.forEach.call(posisiFields, function (f) { f.hidden = gambarOnly; });
    var checks = document.querySelectorAll("#dekoSpriteFields .check");
    Array.prototype.forEach.call(checks, function (c) { c.hidden = gambarOnly; });
    var sizeField = document.getElementById("dekoSize");
    if (sizeField) sizeField.parentElement.hidden = gambarOnly;

    if (isGhost) {
      el.ghost.checked = data.hero.ghost !== false;
      render();
      return;
    }

    var it = ambilItem(slotAktif) || {};
    el.gambar.value = it.gambar || "";
    if (gambarOnly) {
      render();
      return;
    }
    el.x.value = it.x == null ? 50 : it.x;
    el.y.value = it.y == null ? 50 : it.y;
    el.size.value = it.lebar || it.tinggi || "";
    el.rotasi.value = it.rotasi == null ? 0 : it.rotasi;
    el.flip.checked = !!it.flip;
    el.tampil.checked = it.tampil !== false;

    sinkronLabel();
    render();
  }

  function dariForm() {
    var it = ambilItem(slotAktif) || {};
    var gambarOnly = !!SLOT_GAMBAR_ONLY[slotAktif];

    it.gambar = (el.gambar.value || "").trim();

    if (gambarOnly) {
      /* buang sisa field posisi supaya config tetap rapi */
      delete it.x;
      delete it.y;
      delete it.tinggi;
      delete it.lebar;
      delete it.rotasi;
      delete it.flip;
      delete it.tampil;
      setItem(slotAktif, it);
      return it;
    }

    var ukuran = (el.size.value || "").trim();
    it.x = Number(el.x.value);
    it.y = Number(el.y.value);
    it.rotasi = Number(el.rotasi.value);
    it.flip = el.flip.checked;
    it.tampil = el.tampil.checked;

    /* tentukan apakah ukuran itu lebar atau tinggi */
    delete it.lebar;
    delete it.tinggi;
    if (ukuran) {
      if (/%$/.test(ukuran) && slotAktif === "hero.stiker") it.lebar = ukuran;
      else if (slotAktif === "hero.stiker") it.lebar = ukuran;
      else it.tinggi = ukuran;
    } else {
      it.tinggi = "120px";
    }

    setItem(slotAktif, it);
    return it;
  }

  function sinkronLabel() {
    el.xVal.textContent = el.x.value;
    el.yVal.textContent = el.y.value;
    el.rotVal.textContent = el.rotasi.value;
  }

  /* ---------- pratinjau ---------- */

  function styleItem(it) {
    if (!it || !it.gambar || it.tampil === false) return null;
    var x = Number(it.x == null ? 50 : it.x);
    var y = Number(it.y == null ? 50 : it.y);
    var ukuran = it.lebar ? "width:" + it.lebar + ";" : "height:" + (it.tinggi || "120px") + ";";
    var flip = it.flip ? "scaleX(-1) " : "";
    var rot = Number(it.rotasi == null ? 0 : it.rotasi);
    return "left:" + x + "%;top:" + y + "%;transform:" + flip +
      "translate(-50%,-50%) rotate(" + rot + "deg);" + ukuran;
  }

  function render() {
    var isGhost = slotAktif === "hero.ghost";
    var it = isGhost ? null : ambilItem(slotAktif);
    var s = isGhost ? null : styleItem(it);

    el.stage.innerHTML = s
      ? '<img src="' + String(it.gambar).replace(/"/g, "&quot;") + '" alt="" style="' + s + '" />'
      : isGhost
        ? '<div style="position:absolute;inset:20% 30%;background:var(--ink);opacity:.18;' +
          "clip-path:polygon(50% 0,100% 30%,85% 100%,15% 100%,0 30%);\"></div>"
        : "";

    /* pratinjau gambar di kotak drop */
    if (!isGhost) {
      var g = (el.gambar.value || "").trim();
      if (g) {
        el.dropPreview.hidden = false;
        if (el.dropPreview.getAttribute("src") !== g) el.dropPreview.src = g;
        el.drop.classList.add("has-image");
        el.dropInner.hidden = true;
      } else {
        el.dropPreview.hidden = true;
        el.dropPreview.removeAttribute("src");
        el.drop.classList.remove("has-image");
        el.dropInner.hidden = false;
      }
    }

    tulisKode();
  }

  /* ---------- hasil kode ---------- */

  function q(v) {
    return String(v).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  }

  function itemKode(it, indent) {
    var sp = indent || "      ";
    var baris = [sp + "{"];
    baris.push(sp + '  gambar: "' + q(it.gambar || "") + '",');
    baris.push(sp + "  x: " + Number(it.x == null ? 50 : it.x) + ",");
    baris.push(sp + "  y: " + Number(it.y == null ? 50 : it.y) + ",");
    if (it.lebar) baris.push(sp + '  lebar: "' + q(it.lebar) + '",');
    else baris.push(sp + '  tinggi: "' + q(it.tinggi || "120px") + '",');
    baris.push(sp + "  rotasi: " + Number(it.rotasi == null ? 0 : it.rotasi) + ",");
    if (it.flip) baris.push(sp + "  flip: true,");
    if (it.tampil === false) baris.push(sp + "  tampil: false,");
    baris.push(sp + "},");
    return baris.join("\n");
  }

  /* Slot yang isinya cuma gambar (tanpa posisi). */
  function gambarKode(it, indent) {
    var sp = indent || "    ";
    return sp + "{\n" + sp + '  gambar: "' + q(it.gambar || "") + '",\n' + sp + "},";
  }

  function buildKode() {
    var out = ["  dekorasi: {", "    hero: {", "      karakter: " +
      itemKode(data.hero.karakter, "      ").trim().replace(/,$/, "") + ",",
      "      stiker: " + itemKode(data.hero.stiker, "      ").trim().replace(/,$/, "") + ",",
      "      ghost: " + (data.hero.ghost !== false) + ",",
      "    },"];
    out.push("    game: " + itemKode(data.game, "    ").trim().replace(/,$/, "") + ",");
    out.push("    tentang: " + gambarKode(data.tentang, "    ").trim().replace(/,$/, "") + ",");
    out.push("    galeri: " + itemKode(data.galeri, "    ").trim().replace(/,$/, "") + ",");
    out.push("    kontak: [");
    data.kontak.forEach(function (it) {
      out.push(itemKode(it, "      "));
    });
    out.push("    ],");
    out.push("  },");
    return out.join("\n");
  }

  function tulisKode() {
    el.output.textContent = buildKode();
  }

  /* Ekspor untuk modul simpan otomatis (simpan.js) */
  window.__DEKO_KODE = buildKode;

  /* ---------- upload gambar ---------- */

  function kecilkan(file) {
    return new Promise(function (selesai, gagal) {
      if (!file || !file.type || file.type.indexOf("image/") !== 0) {
        gagal(new Error("File itu bukan gambar."));
        return;
      }
      if (file.size > MAKS_FILE) {
        gagal(new Error("Gambarnya lebih dari 15 MB."));
        return;
      }

      var url = URL.createObjectURL(file);
      var img = new Image();

      img.onload = function () {
        var lebar = img.naturalWidth || img.width;
        var tinggi = img.naturalHeight || img.height;
        var langkah = [[900, 0.82], [700, 0.72], [520, 0.64]];
        var hasil = null;

        for (var i = 0; i < langkah.length; i++) {
          var skala = Math.min(1, langkah[i][0] / lebar);
          var w = Math.max(1, Math.round(lebar * skala));
          var h = Math.max(1, Math.round(tinggi * skala));
          var canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d").drawImage(img, 0, 0, w, h);

          var d = canvas.toDataURL("image/webp", langkah[i][1]);
          if (d.indexOf("data:image/") !== 0) d = canvas.toDataURL("image/png");
          hasil = d;
          if (d.length <= BATAS_DATA) break;
        }

        URL.revokeObjectURL(url);
        selesai(hasil);
      };

      img.onerror = function () {
        URL.revokeObjectURL(url);
        gagal(new Error("Gambarnya tidak bisa dibaca."));
      };

      img.src = url;
    });
  }

  function pakaiFile(file) {
    kecilkan(file).then(
      function (d) {
        el.gambar.value = d;
        dariForm();
        render();
        simpanData();
      },
      function (err) {
        window.alert(err.message);
      }
    );
  }

  /* ---------- event ---------- */

  el.slot.addEventListener("change", function () {
    slotAktif = el.slot.value;
    isiForm();
  });

  el.ghost.addEventListener("change", function () {
    data.hero.ghost = el.ghost.checked;
    simpanData();
    render();
  });

  ["input", "change"].forEach(function (ev) {
    form.addEventListener(ev, function (e) {
      if (slotAktif === "hero.ghost") return;
      if (e.target === el.slot) return;
      dariForm();
      sinkronLabel();
      render();
      simpanData();
    });
  });

  el.drop.addEventListener("click", function () { el.file.click(); });
  el.drop.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      el.file.click();
    }
  });
  ["dragenter", "dragover"].forEach(function (n) {
    el.drop.addEventListener(n, function (ev) {
      ev.preventDefault();
      el.drop.classList.add("is-drag");
    });
  });
  ["dragleave", "dragend"].forEach(function (n) {
    el.drop.addEventListener(n, function () {
      el.drop.classList.remove("is-drag");
    });
  });
  el.drop.addEventListener("drop", function (ev) {
    ev.preventDefault();
    el.drop.classList.remove("is-drag");
    var f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
    if (f) pakaiFile(f);
  });

  el.file.addEventListener("change", function () {
    var f = el.file.files && el.file.files[0];
    if (f) pakaiFile(f);
    el.file.value = "";
  });

  el.reset.addEventListener("click", function () {
    var def = defaultData();
    if (slotAktif === "hero.ghost") {
      data.hero.ghost = def.hero.ghost;
    } else if (slotAktif === "hero.karakter") {
      data.hero.karakter = def.hero.karakter;
    } else if (slotAktif === "hero.stiker") {
      data.hero.stiker = def.hero.stiker;
    } else {
      var m = /^kontak\[(\d+)\]$/.exec(slotAktif);
      if (m) data.kontak[Number(m[1])] = def.kontak[Number(m[1])];
      else data[slotAktif] = def[slotAktif];
    }
    simpanData();
    isiForm();
  });

  el.copy.addEventListener("click", function () {
    var kode = buildKode();
    function selesai() {
      el.copy.innerHTML = "<span>Tersalin ✓</span>";
      window.setTimeout(function () {
        el.copy.innerHTML = "<span>Salin kode dekorasi</span>";
      }, 2000);
    }
    function manual() {
      var ta = document.createElement("textarea");
      ta.value = kode;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
      document.body.removeChild(ta);
      if (ok) selesai();
      else window.alert("Browser memblokir penyalinan. Salin manual dari kotak kode.");
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(kode).then(selesai, manual);
    } else {
      manual();
    }
  });

  /* ---------- tab ---------- */

  var tabBtns = document.querySelectorAll(".tab-btn");
  var panelKarya = document.getElementById("panel-karya");
  var panelDeko = document.getElementById("panel-dekorasi");

  Array.prototype.forEach.call(tabBtns, function (btn) {
    btn.addEventListener("click", function () {
      var tab = btn.getAttribute("data-tab");
      Array.prototype.forEach.call(tabBtns, function (b) {
        var on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      panelKarya.hidden = tab !== "karya";
      panelDeko.hidden = tab !== "dekorasi";
      if (tab === "dekorasi") render();
    });
  });

  /* ---------- mulai ---------- */
  isiForm();
})();
