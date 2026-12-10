/* ==========================================================================
   EDITOR CROP â€” alat crop interaktif untuk gambar cover karya
   --------------------------------------------------------------------------
   Dipakai di tambah.html. Menyediakan:
     - pilih rasio (16:9, 4:3, 1:1, 21:9, 3:4, atau "asli")
     - drag kotak crop untuk menggeser area
     - drag sudut kotak crop untuk mengubah ukuran
     - menyimpan hasil crop sebagai data URL (base64) ke input gambar

   Hasil akhir disimpan di content.js lewat field "gambar".
   ========================================================================== */

(function () {
  "use strict";

  var stage = document.getElementById("cropStage");
  var img = document.getElementById("cropImg");
  var box = document.getElementById("cropBox");
  var rasioSelect = document.getElementById("cropRasio");
  var resetBtn = document.getElementById("cropReset");
  var hint = document.getElementById("cropHint");
  var inputGambar = document.getElementById("gambar");

  if (!stage || !img || !box || !rasioSelect) return;

  var MIN_SIZE = 24;

  /* state crop dalam piksel gambar asli */
  var crop = { x: 0, y: 0, w: 0, h: 0 };
  var asli = { w: 0, h: 0 };
  var rasioKunci = ""; /* "" = bebas */

  /* ---------- helper ---------- */

  function parsedRatio(str) {
    if (!str) return 0;
    var parts = String(str).split("/");
    var a = parseFloat(parts[0]);
    var b = parseFloat(parts[1]);
    if (!a || !b) return 0;
    return a / b;
  }

  /* ---------- gambar dimuat ---------- */

  function muatGambar(src) {
    if (!src) {
      stage.hidden = true;
      img.removeAttribute("src");
      asli.w = 0;
      asli.h = 0;
      return;
    }
    stage.hidden = false;
    img.onload = function () {
      asli.w = img.naturalWidth || img.width;
      asli.h = img.naturalHeight || img.height;
      resetCrop();
      gambarMuat();
      /* tampilkan crop awal tanpa langsung memotong ulang */
      terapkanCrop();
    };
    img.onerror = function () {
      stage.hidden = true;
    };
    img.src = src;
  }

  /* ---------- crop box ----------
     Panggung (stage) berukuran tetap; gambar di object-fit:contain sehingga
     bisa ada letterbox. Semua koordinat crop dipetakan relatif terhadap
     RECT GAMBAR YANG TERLIHAT, bukan terhadap panggung. */

  /* rect gambar yang terlihat di dalam panggung (dalam px layar) */
  function rectGambar() {
    var sw = stage.clientWidth;
    var sh = stage.clientHeight;
    if (!sw || !sh || !asli.w || !asli.h) {
      return { x: 0, y: 0, w: sw || 0, h: sh || 0, s: 1 };
    }
    var skala = Math.min(sw / asli.w, sh / asli.h);
    var w = asli.w * skala;
    var h = asli.h * skala;
    return {
      x: (sw - w) / 2,
      y: (sh - h) / 2,
      w: w,
      h: h,
      s: skala,
    };
  }

  /* skala: piksel layar per piksel gambar asli */
  function skalaTampil() {
    var r = rectGambar();
    return r.s || 1;
  }

  function gambarKeLayar() {
    var r = rectGambar();
    var s = r.s || 1;
    return {
      x: r.x + crop.x * s,
      y: r.y + crop.y * s,
      w: crop.w * s,
      h: crop.h * s,
    };
  }

  /* konversi titik layar -> koordinat gambar asli */
  function layarKeGambar(px, py) {
    var r = rectGambar();
    var s = r.s || 1;
    return {
      x: (px - r.x) / s,
      y: (py - r.y) / s,
    };
  }

  function gambarMuat() {
    var g = gambarKeLayar();
    box.style.left = g.x + "px";
    box.style.top = g.y + "px";
    box.style.width = g.w + "px";
    box.style.height = g.h + "px";
  }

  function resetCrop() {
    if (!asli.w) return;
    var r = parsedRatio(rasioKunci);
    if (r > 0) {
      /* cari area terbesar dengan rasio itu */
      var w = asli.w;
      var h = w / r;
      if (h > asli.h) {
        h = asli.h;
        w = h * r;
      }
      crop.w = Math.round(w);
      crop.h = Math.round(h);
    } else {
      crop.w = asli.w;
      crop.h = asli.h;
    }
    crop.x = Math.round((asli.w - crop.w) / 2);
    crop.y = Math.round((asli.h - crop.h) / 2);
    gambarMuat();
  }

  /* ---------- interaksi drag ---------- */

  var drag = null;

  function titikClient(ev) {
    var r = stage.getBoundingClientRect();
    var cx = (ev.touches && ev.touches[0] ? ev.touches[0].clientX : ev.clientX) - r.left;
    var cy = (ev.touches && ev.touches[0] ? ev.touches[0].clientY : ev.clientY) - r.top;
    return { x: cx, y: cy };
  }

  function mulaiDrag(ev) {
    var target = ev.target;
    var handle = target && target.getAttribute ? target.getAttribute("data-h") : null;
    if (!handle && target !== box && !(box.contains && box.contains(target))) return;

    var p = titikClient(ev);
    drag = {
      handle: handle || "move",
      startX: p.x,
      startY: p.y,
      orig: { x: crop.x, y: crop.y, w: crop.w, h: crop.h },
    };
    stage.classList.add("is-active");
    ev.preventDefault();
  }

  function geserDrag(ev) {
    if (!drag) return;
    ev.preventDefault();

    var p = titikClient(ev);
    var dx = p.x - drag.startX;
    var dy = p.y - drag.startY;
    var s = skalaTampil();
    /* konversi delta layar -> delta piksel gambar asli */
    var dxs = dx / s;
    var dys = dy / s;

    var o = drag.orig;

    if (drag.handle === "move") {
      crop.x = Math.max(0, Math.min(o.x + dxs, asli.w - o.w));
      crop.y = Math.max(0, Math.min(o.y + dys, asli.h - o.h));
    } else {
      var x1 = o.x;
      var y1 = o.y;
      var x2 = o.x + o.w;
      var y2 = o.y + o.h;
      var hasW = drag.handle.indexOf("w") !== -1;
      var hasE = drag.handle.indexOf("e") !== -1;
      var hasN = drag.handle.indexOf("n") !== -1;
      var hasS = drag.handle.indexOf("s") !== -1;

      if (hasW) x1 = Math.max(0, Math.min(o.x + dxs, x2 - MIN_SIZE));
      if (hasE) x2 = Math.min(asli.w, Math.max(o.x + o.w + dxs, x1 + MIN_SIZE));
      if (hasN) y1 = Math.max(0, Math.min(o.y + dys, y2 - MIN_SIZE));
      if (hasS) y2 = Math.min(asli.h, Math.max(o.y + o.h + dys, y1 + MIN_SIZE));

      var nw = x2 - x1;
      var nh = y2 - y1;

      /* kalau rasio dikunci, jaga proporsi dan pastikan tidak keluar batas */
      var r = parsedRatio(rasioKunci);
      if (r > 0) {
        nh = nw / r;
        var maxW = hasW ? x2 : (asli.w - x1);
        var maxH = hasN ? y2 : (asli.h - y1);
        if (nh > maxH) {
          nh = maxH;
          nw = nh * r;
        }
        if (nw > maxW) {
          nw = maxW;
          nh = nw / r;
        }
        if (nw < MIN_SIZE) {
          nw = MIN_SIZE;
          nh = nw / r;
        }
        if (hasW) x1 = x2 - nw;
        if (hasN) y1 = y2 - nh;
      }

      crop.x = Math.max(0, Math.min(x1, asli.w - nw));
      crop.y = Math.max(0, Math.min(y1, asli.h - nh));
      crop.w = Math.min(nw, asli.w - crop.x);
      crop.h = Math.min(nh, asli.h - crop.y);
    }

    gambarMuat();
  }

  window.addEventListener("resize", function () {
    if (!stage.hidden && asli.w) gambarMuat();
  });

  function selesaiDrag() {
    if (!drag) return;
    drag = null;
    stage.classList.remove("is-active");
    terapkanCrop();
  }

  ["mousedown", "touchstart"].forEach(function (n) {
    stage.addEventListener(n, mulaiDrag, { passive: false });
  });
  ["mousemove", "touchmove"].forEach(function (n) {
    stage.addEventListener(n, geserDrag, { passive: false });
  });
  ["mouseup", "mouseleave", "touchend", "touchcancel"].forEach(function (n) {
    stage.addEventListener(n, selesaiDrag);
  });
  window.addEventListener("mouseup", selesaiDrag);

  /* ---------- terapkan crop ke gambar ---------- */

  /* src yang dipakai sebagai sumber crop (gambar asli sebelum di-crop).
     Dipisah dari isi input supaya hasil crop tidak di-crop ulang. */
  var sumberSrc = "";
  var abaikanInput = false;

  function terapkanCrop() {
    if (!asli.w || !img.naturalWidth) return;
    if (!rasioKunci && crop.w >= asli.w - 1 && crop.h >= asli.h - 1) {
      /* tidak ada crop -> kembalikan gambar asli apa adanya */
      tulisInput(sumberSrc);
      if (hint) hint.textContent = "Belum ada area yang dipotong. Pilih rasio atau tarik kotak crop.";
      return;
    }

    var cw = Math.max(1, Math.round(crop.w));
    var ch = Math.max(1, Math.round(crop.h));

    var canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    var ctx = canvas.getContext("2d");
    ctx.drawImage(
      img,
      Math.round(crop.x), Math.round(crop.y), cw, ch,
      0, 0, cw, ch
    );

    var data = canvas.toDataURL("image/webp", 0.85);
    if (data.indexOf("data:image/") !== 0) data = canvas.toDataURL("image/jpeg", 0.85);

    tulisInput(data);
    if (hint) {
      hint.textContent =
        "Area crop tersimpan (" + cw + "×" + ch + " px). Geser kotak lagi kalau mau berubah.";
    }
  }

  /* tulis ke input tanpa memicu crop ulang */
  function tulisInput(nilai) {
    if (!inputGambar || inputGambar.value === nilai) return;
    abaikanInput = true;
    terakhirSrc = nilai;
    inputGambar.value = nilai;
    /* beri tahu tambah.js supaya pratinjau & output ikut update */
    if (inputGambar.dispatchEvent) {
      inputGambar.dispatchEvent(new Event("input", { bubbles: true }));
    }
    abaikanInput = false;
  }

  /* ---------- rasio ---------- */

  function terapkanRasio() {
    rasioKunci = rasioSelect.value || "";
    resetCrop();
    terapkanCrop();
  }

  rasioSelect.addEventListener("change", function () {
    rasioKunci = rasioSelect.value || "";
    if (!asli.w) return;
    resetCrop();
    terapkanCrop();
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      resetCrop();
      terapkanCrop();
    });
  }

  /* ---------- pantau input gambar ---------- */

  var terakhirSrc = "";

  /* muat gambar baru dari luar (upload / path manual) */
  function muatDariInput() {
    var v = (inputGambar.value || "").trim();
    if (v === terakhirSrc) return;
    terakhirSrc = v;
    sumberSrc = v;
    if (v) muatGambar(v);
    else {
      stage.hidden = true;
      asli.w = 0;
      asli.h = 0;
    }
  }

  if (inputGambar) {
    inputGambar.addEventListener("input", function () {
      /* perubahan dari editor crop sendiri -> jangan muat ulang */
      if (abaikanInput) return;
      muatDariInput();
    });
    /* dipanggil dari luar (tambah.js) setelah upload gambar baru */
    window.__TAMBAH_MUAT_CROP = function () {
      terakhirSrc = ""; /* paksa dianggap baru */
      muatDariInput();
    };
  }

  /* mulai: muat gambar yang sudah ada */
  var awal = (inputGambar ? inputGambar.value : "").trim();
  if (awal) {
    terakhirSrc = awal;
    sumberSrc = awal;
    muatGambar(awal);
  }
})();
