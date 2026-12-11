/* ==========================================================================
   EDITOR VISUAL (CANVA-STYLE) — edit.js
   --------------------------------------------------------------------------
   Menampilkan seluruh index.html di dalam iframe (?editor=1), lalu memberi:
     - Edit teks langsung di halaman (klik teks -> ketik)
     - Drag & drop stiker/maskot/badge + handle resize sudut di kanvas
     - Tambah elemen/stiker baru (pose Jane, upload gambar, atau stiker teks)
     - Hapus elemen / item daftar
     - Undo / Redo (Ctrl+Z / Ctrl+Y)
     - Simpan langsung ke content.js atau Download content.js lewat simpan.js
   ========================================================================== */

(function () {
  "use strict";

  var KEY_DRAFT = "editVisualPortoDraft";
  var KEY_DRAFT_BASE = "editVisualPortoDraftBase";
  var MAX_UNDO = 50;
  var MAKS_FILE = 15 * 1024 * 1024;
  var BATAS_DATA = 700 * 1024;

  var JANE_PRESETS = [
    { label: "Peace", src: "assets/jane/3-peace.webp" },
    { label: "Mouse", src: "assets/jane/4-mouse.webp" },
    { label: "Sleepy", src: "assets/jane/2-sleepy.webp" },
    { label: "Crying", src: "assets/jane/1-crying.webp" },
    { label: "Question", src: "assets/jane/5-question.webp" },
    { label: "Trembling", src: "assets/jane/6-trembling.webp" },
  ];

  var frame = document.getElementById("canvasFrame");
  if (!frame) return;

  var el = {
    canvasWrap: document.getElementById("canvasWrap"),
    canvasStage: document.getElementById("canvasStage"),
    vpZoomLabel: document.getElementById("vpZoomLabel"),
    undoBtn: document.getElementById("undoBtn"),
    redoBtn: document.getElementById("redoBtn"),
    addElemBtn: document.getElementById("addElemBtn"),
    delBtn: document.getElementById("delBtn"),
    status: document.getElementById("editSaveStatus"),
    optGhost: document.getElementById("optGhost"),
    reloadFileBtn: document.getElementById("reloadFileBtn"),
    resetAllBtn: document.getElementById("resetAllBtn"),

    insEmpty: document.getElementById("insEmpty"),
    emptyMobileBanner: document.getElementById("emptyMobileBanner"),
    mobileHiddenWrap: document.getElementById("mobileHiddenWrap"),
    mobileHiddenList: document.getElementById("mobileHiddenList"),
    insDeco: document.getElementById("insDeco"),
    insText: document.getElementById("insText"),

    insDecoTag: document.getElementById("insDecoTag"),
    insDecoTitle: document.getElementById("insDecoTitle"),
    insMobileBanner: document.getElementById("insMobileBanner"),
    insDecoTextWrap: document.getElementById("insDecoTextWrap"),
    insBadgeText: document.getElementById("insBadgeText"),
    insDecoColorWrap: document.getElementById("insDecoColorWrap"),
    insBadgeColor: document.getElementById("insBadgeColor"),
    insDecoPosWrap: document.getElementById("insDecoPosWrap"),
    insSectionWrap: document.getElementById("insSectionWrap"),
    insSection: document.getElementById("insSection"),
    insX: document.getElementById("insX"),
    insXVal: document.getElementById("insXVal"),
    insY: document.getElementById("insY"),
    insYVal: document.getElementById("insYVal"),
    insSizeRange: document.getElementById("insSizeRange"),
    insSize: document.getElementById("insSize"),
    insRot: document.getElementById("insRot"),
    insRotVal: document.getElementById("insRotVal"),
    insLayerWrap: document.getElementById("insLayerWrap"),
    insZ: document.getElementById("insZ"),
    insZVal: document.getElementById("insZVal"),
    layerBackBtn: document.getElementById("layerBackBtn"),
    layerDownBtn: document.getElementById("layerDownBtn"),
    layerUpBtn: document.getElementById("layerUpBtn"),
    layerFrontBtn: document.getElementById("layerFrontBtn"),
    insFlipWrap: document.getElementById("insFlipWrap"),
    insFlip: document.getElementById("insFlip"),
    insImgWrap: document.getElementById("insImgWrap"),
    insPresets: document.getElementById("insPresets"),
    insUploadBtn: document.getElementById("insUploadBtn"),
    insFileInput: document.getElementById("insFileInput"),
    insMobileWrap: document.getElementById("insMobileWrap"),
    insMobileTampil: document.getElementById("insMobileTampil"),
    insResetMobileBtn: document.getElementById("insResetMobileBtn"),
    insDeleteBtn: document.getElementById("insDeleteBtn"),

    insTextPath: document.getElementById("insTextPath"),
    insTextInput: document.getElementById("insTextInput"),
    insListActions: document.getElementById("insListActions"),
    insAddItemBtn: document.getElementById("insAddItemBtn"),
    insDelItemBtn: document.getElementById("insDelItemBtn"),
    insDoneTextBtn: document.getElementById("insDoneTextBtn"),

    addModal: document.getElementById("addModal"),
    closeAddModal: document.getElementById("closeAddModal"),
    addSection: document.getElementById("addSection"),
    addTabGambar: document.getElementById("addTabGambar"),
    addTabTeks: document.getElementById("addTabTeks"),
    addPresets: document.getElementById("addPresets"),
    addUploadBtn: document.getElementById("addUploadBtn"),
    addFileInput: document.getElementById("addFileInput"),
    addBadgeText: document.getElementById("addBadgeText"),
    addBadgeColor: document.getElementById("addBadgeColor"),
    addConfirmTextBtn: document.getElementById("addConfirmTextBtn"),
  };

  /* ---------- state & undo/redo ---------- */

  function klon(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function defaultDekorasi() {
    return {
      hero: {
        karakter: { gambar: "assets/jane/3-peace.webp", x: 50, y: 52, tinggi: "94%", rotasi: 0, tampil: true },
        stiker: { gambar: "assets/jane/4-mouse.webp", x: 92, y: 82, lebar: "22%", rotasi: 7, tampil: true },
        ghost: true,
      },
      game: { gambar: "assets/jane/2-sleepy.webp", x: 96, y: 92, tinggi: "150px", rotasi: -8, tampil: true },
      tentang: { gambar: "assets/jane/6-trembling.webp", tampil: true },
      galeri: { gambar: "assets/jane/1-crying.webp", x: 7, y: 90, tinggi: "118px", rotasi: 6, tampil: true },
      kontak: [
        { gambar: "assets/jane/5-question.webp", x: 97, y: 8, tinggi: "132px", rotasi: 6, tampil: true },
        { gambar: "assets/jane/6-trembling.webp", x: 95, y: 95, tinggi: "92px", rotasi: -5, tampil: true },
      ],
      tambahan: [],
    };
  }

  function siapkanState(dasar) {
    var s = klon(dasar || {});
    var def = defaultDekorasi();
    if (!s.dekorasi || typeof s.dekorasi !== "object") s.dekorasi = def;
    else {
      if (!s.dekorasi.hero) s.dekorasi.hero = def.hero;
      if (!s.dekorasi.hero.karakter) s.dekorasi.hero.karakter = def.hero.karakter;
      if (!s.dekorasi.hero.stiker) s.dekorasi.hero.stiker = def.hero.stiker;
      if (!s.dekorasi.game) s.dekorasi.game = def.game;
      if (!s.dekorasi.tentang) s.dekorasi.tentang = def.tentang;
      if (!s.dekorasi.galeri) s.dekorasi.galeri = def.galeri;
      if (!Array.isArray(s.dekorasi.kontak)) s.dekorasi.kontak = def.kontak;
      if (!Array.isArray(s.dekorasi.tambahan)) s.dekorasi.tambahan = [];
    }
    return s;
  }

  function muatAwal() {
    var dariFile = typeof konten !== "undefined" && konten ? konten : {};
    var fileJson = JSON.stringify(dariFile);
    try {
      var raw = localStorage.getItem(KEY_DRAFT);
      if (raw) {
        var parsed = JSON.parse(raw);
        var baseRaw = localStorage.getItem(KEY_DRAFT_BASE);
        if (parsed && typeof parsed === "object") {
          if (JSON.stringify(parsed) === fileJson) {
            localStorage.removeItem(KEY_DRAFT);
            localStorage.removeItem(KEY_DRAFT_BASE);
            return siapkanState(dariFile);
          }
          /* Jika content.js berubah dari luar (mis. lewat tambah.html), sinkronkan
             bagian yang berubah di file agar karya baru tidak tertimpa draft lama. */
          if (!baseRaw || baseRaw !== fileJson) {
            var baseObj = null;
            try { baseObj = baseRaw ? JSON.parse(baseRaw) : null; } catch (e) { baseObj = null; }
            if (!baseObj) {
              /* Draft lama sebelum tracking base: sinkronkan daftar game dari content.js */
              if (Array.isArray(dariFile.game)) parsed.game = klon(dariFile.game);
            } else {
              ["identitas", "pembuka", "statistik", "game", "tentang", "galeri", "dekorasi", "kontak", "footer"].forEach(function (k) {
                if (JSON.stringify(dariFile[k]) !== JSON.stringify(baseObj[k]) &&
                    JSON.stringify(parsed[k]) === JSON.stringify(baseObj[k])) {
                  parsed[k] = klon(dariFile[k]);
                }
              });
            }
          }
          return siapkanState(parsed);
        }
      }
    } catch (err) {
      /* abaikan */
    }
    return siapkanState(dariFile);
  }

  var state = muatAwal();
  var undoStack = [];
  var redoStack = [];
  var selected = null; /* { kind: "deco", slot } | { kind: "text", path } */
  var sliderBefore = null;
  var vpMode = "desktop";

  function isMobileEdit() {
    return vpMode === "mobile" || vpMode === "mobile360";
  }

  function simpanDraft() {
    try {
      localStorage.setItem(KEY_DRAFT, JSON.stringify(state));
      if (typeof konten !== "undefined" && konten) {
        localStorage.setItem(KEY_DRAFT_BASE, JSON.stringify(konten));
      }
    } catch (err) {
      /* abaikan kalau penuh */
    }
  }

  function setStatus(teks, kind) {
    if (!el.status) return;
    el.status.textContent = teks || "";
    el.status.className = "ed-status" + (kind ? " is-" + kind : "");
  }

  function updateUndoButtons() {
    el.undoBtn.disabled = undoStack.length === 0;
    el.redoBtn.disabled = redoStack.length === 0;
  }

  function catatUndo(sebelum) {
    if (!sebelum) return;
    if (JSON.stringify(sebelum) === JSON.stringify(state)) return;
    undoStack.push(sebelum);
    if (undoStack.length > MAX_UNDO) undoStack.shift();
    redoStack = [];
    updateUndoButtons();
    simpanDraft();
  }

  function undo() {
    if (!undoStack.length) return;
    redoStack.push(klon(state));
    state = undoStack.pop();
    updateUndoButtons();
    simpanDraft();
    renderKanvas();
    perbaruiInspector();
    setStatus("Undo dilakukan.");
  }

  function redo() {
    if (!redoStack.length) return;
    undoStack.push(klon(state));
    state = redoStack.pop();
    updateUndoButtons();
    simpanDraft();
    renderKanvas();
    perbaruiInspector();
    setStatus("Redo dilakukan.");
  }

  /* ---------- akses data dekorasi & path teks ---------- */

  function ambilDeco(slot) {
    var d = state.dekorasi;
    if (slot === "hero.karakter") return d.hero.karakter;
    if (slot === "hero.stiker") return d.hero.stiker;
    if (slot === "game" || slot === "tentang" || slot === "galeri") return d[slot];
    var mk = /^kontak\.(\d+)$/.exec(slot);
    if (mk) return d.kontak[Number(mk[1])];
    var mt = /^tambahan\.(\d+)$/.exec(slot);
    if (mt) return d.tambahan[Number(mt[1])];
    return null;
  }

  function namaSlot(slot) {
    if (slot === "hero.karakter") return "Hero — Karakter Utama";
    if (slot === "hero.stiker") return "Hero — Stiker Pojok";
    if (slot === "game") return "Section Game — Hiasan";
    if (slot === "tentang") return "Section Tentang — Maskot";
    if (slot === "galeri") return "Section Galeri — Hiasan";
    var mk = /^kontak\.(\d+)$/.exec(slot);
    if (mk) return "Section Kontak — Hiasan " + (Number(mk[1]) + 1);
    var mt = /^tambahan\.(\d+)$/.exec(slot);
    if (mt) {
      var it = ambilDeco(slot);
      return "Elemen Tambahan (" + ((it && it.section) || "hero").toUpperCase() + ")";
    }
    return slot;
  }

  var SEC_LIST = [
    { key: "hero", id: "atas" },
    { key: "game", id: "game" },
    { key: "tentang", id: "tentang" },
    { key: "galeri", id: "galeri" },
    { key: "kontak", id: "kontak" },
  ];

  function defaultZUntukSlot(slot, it) {
    if (slot === "hero.karakter") return 4;
    if (slot === "hero.stiker") return 6;
    if (/^tambahan\./.test(slot)) return it && it.jenis === "teks" ? 6 : 5;
    return 3;
  }

  function ambilZ(slot, it) {
    if (it && it.z != null && it.z !== "" && !isNaN(Number(it.z))) {
      return Number(it.z);
    }
    return defaultZUntukSlot(slot, it);
  }

  function labelLapisan(z) {
    if (z <= 1) return z + " · Belakang teks";
    if (z === 2) return z + " · Sejajar konten";
    return z + " · Depan konten";
  }

  function semuaSlotDeco() {
    var d = state.dekorasi;
    var out = [
      { slot: "hero.karakter", it: d.hero.karakter },
      { slot: "hero.stiker", it: d.hero.stiker },
      { slot: "game", it: d.game },
      { slot: "tentang", it: d.tentang },
      { slot: "galeri", it: d.galeri },
    ];
    d.kontak.forEach(function (it, i) { out.push({ slot: "kontak." + i, it: it }); });
    d.tambahan.forEach(function (it, i) { out.push({ slot: "tambahan." + i, it: it }); });
    return out;
  }

  function bacaDecoAktif(slot) {
    var it = ambilDeco(slot);
    if (!it) return null;
    if (isMobileEdit() && it.mobile && typeof it.mobile === "object") {
      return Object.assign({}, it, it.mobile);
    }
    return it;
  }

  function ukuranVisualMobileSaatIni(slot, it) {
    var d = docFrame();
    var w = winFrame();
    var node = d && d.querySelector('[data-deco="' + slot + '"]');
    if (!node) {
      if (it.jenis === "teks") return it.ukuran || "16px";
      return it.lebar || it.tinggi || "66px";
    }
    if (it.jenis === "teks") {
      var fs = w && w.getComputedStyle ? parseFloat(w.getComputedStyle(node).fontSize) : 16;
      return Math.max(12, Math.round(fs || 16)) + "px";
    }
    var r = node.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      if (it.lebar) {
        if (/%$/.test(String(it.lebar))) {
          var wadah = cariWadah(node);
          var wr = wadah ? wadah.getBoundingClientRect() : { width: 390 };
          return Math.max(5, Math.round((r.width / (wr.width || 390)) * 100)) + "%";
        }
        return Math.max(24, Math.round(r.width)) + "px";
      }
      return Math.max(24, Math.round(r.height)) + "px";
    }
    return it.lebar || it.tinggi || "66px";
  }

  function pastikanMobile(it, slot) {
    if (!it.mobile || typeof it.mobile !== "object") {
      var sz = ukuranVisualMobileSaatIni(slot, it);
      var baseX = it.x == null ? 50 : Number(it.x);
      if (slot !== "hero.karakter" && slot !== "hero.stiker" && slot !== "tentang") {
        baseX = Math.max(6, Math.min(94, baseX));
      }
      var mob = {
        x: baseX,
        y: it.y == null ? 50 : Number(it.y),
        rotasi: it.rotasi == null ? 0 : Number(it.rotasi),
        z: ambilZ(slot, it),
        tampil: it.tampil !== false,
      };
      if (it.jenis === "teks") {
        mob.ukuran = sz;
      } else if (it.lebar) {
        mob.lebar = sz;
      } else {
        mob.tinggi = sz;
      }
      if (it.flip) mob.flip = true;
      it.mobile = mob;
    }
    return it.mobile;
  }

  function ambilTargetEdit(slot, createMobile) {
    var it = ambilDeco(slot);
    if (!it) return null;
    if (isMobileEdit()) {
      if (createMobile || (it.mobile && typeof it.mobile === "object")) {
        return pastikanMobile(it, slot);
      }
    }
    return it;
  }

  function maksZSemua() {
    var list = semuaSlotDeco().map(function (entry) {
      return ambilZ(entry.slot, bacaDecoAktif(entry.slot));
    });
    return Math.max.apply(null, list);
  }

  function getByPath(obj, path) {
    var parts = String(path).split(".");
    var cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (cur == null) return "";
      cur = cur[parts[i]];
    }
    return cur == null ? "" : String(cur);
  }

  function setByPath(obj, path, val) {
    var parts = String(path).split(".");
    var cur = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      if (cur[parts[i]] == null) return;
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = val;
  }

  /* ---------- upload & kecilkan gambar ---------- */

  function kecilkanGambar(file) {
    return new Promise(function (selesai, gagal) {
      if (!file || !file.type || file.type.indexOf("image/") !== 0) {
        gagal(new Error("File itu bukan gambar."));
        return;
      }
      if (file.size > MAKS_FILE) {
        gagal(new Error("Ukuran gambar lebih dari 15 MB."));
        return;
      }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var w0 = img.naturalWidth || img.width;
        var h0 = img.naturalHeight || img.height;
        var langkah = [[900, 0.84], [700, 0.74], [520, 0.65]];
        var hasil = null;
        for (var i = 0; i < langkah.length; i++) {
          var skala = Math.min(1, langkah[i][0] / w0);
          var w = Math.max(1, Math.round(w0 * skala));
          var h = Math.max(1, Math.round(h0 * skala));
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
        gagal(new Error("Gambar tidak bisa dibaca."));
      };
      img.src = url;
    });
  }

  /* ---------- render & interaksi di dalam iframe kanvas ---------- */

  var drag = null;
  var resizeHandle = null;

  function docFrame() {
    try {
      return frame.contentDocument || (frame.contentWindow && frame.contentWindow.document) || null;
    } catch (err) {
      return null;
    }
  }

  function winFrame() {
    try {
      return frame.contentWindow || null;
    } catch (err) {
      return null;
    }
  }

  function cekAksesIframe() {
    if (window.location && window.location.protocol === "file:") {
      setStatus(
        "Editor visual butuh server lokal (mis. http://127.0.0.1:8055/edit.html), tidak bisa lewat file://.",
        "error"
      );
      return false;
    }
    return true;
  }

  function sinkronKelasKanvas() {
    var d = docFrame();
    if (!d || !d.documentElement) return;
    d.documentElement.classList.toggle("is-mobile-canvas", isMobileEdit());
  }

  function renderKanvas() {
    var w = winFrame();
    var d = docFrame();
    if (!w || !d || typeof w.__PORTO_RENDER !== "function") return;
    sinkronKelasKanvas();
    var scrollY = w.scrollY || d.documentElement.scrollTop || 0;
    w.__PORTO_RENDER(state);
    w.scrollTo(0, scrollY);
    pasangOverlayKanvas();
    tandaiTerpilih();
  }

  function tandaiTerpilih() {
    var d = docFrame();
    if (!d) return;
    Array.prototype.forEach.call(d.querySelectorAll("[data-deco].is-selected"), function (n) {
      n.classList.remove("is-selected");
    });

    if (resizeHandle && resizeHandle.parentNode) {
      resizeHandle.parentNode.removeChild(resizeHandle);
    }

    if (!selected || selected.kind !== "deco") return;
    var node = d.querySelector('[data-deco="' + selected.slot + '"]');
    if (!node) {
      selected = null;
      perbaruiInspector();
      return;
    }
    node.classList.add("is-selected");
    if (selected.slot !== "tentang") {
      posisikanHandle(node);
    }
  }

  function posisikanHandle(node) {
    var d = docFrame();
    if (!d || !node) return;
    if (!resizeHandle || resizeHandle.ownerDocument !== d) {
      resizeHandle = d.createElement("span");
      resizeHandle.title = "Tarik untuk ubah ukuran";
      resizeHandle.style.cssText =
        "position:fixed;z-index:99999;width:16px;height:16px;background:#E8452C;" +
        "border:2.5px solid #fff;box-shadow:0 0 0 1.5px #23272A;cursor:nwse-resize;" +
        "transform:translate(-50%,-50%);touch-action:none;";
      resizeHandle.addEventListener("pointerdown", mulaiResize);
    }
    if (!resizeHandle.parentNode) d.body.appendChild(resizeHandle);
    var r = node.getBoundingClientRect();
    resizeHandle.style.left = r.right + "px";
    resizeHandle.style.top = r.bottom + "px";
  }

  function cariWadah(node) {
    return node.offsetParent || node.parentElement;
  }

  function mulaiResize(ev) {
    ev.preventDefault();
    ev.stopPropagation();
    if (!selected || selected.kind !== "deco") return;
    var d = docFrame();
    var node = d && d.querySelector('[data-deco="' + selected.slot + '"]');
    var baseIt = ambilDeco(selected.slot);
    if (!node || !baseIt) return;

    var target = ambilTargetEdit(selected.slot, true);
    var eff = bacaDecoAktif(selected.slot) || baseIt;
    if (isMobileEdit()) node.setAttribute("data-has-mobile", "1");

    var r = node.getBoundingClientRect();
    var isTeks = baseIt.jenis === "teks";
    var useWidth = !isTeks && !!eff.lebar;
    var rawVal = isTeks ? (eff.ukuran || "22px") : (useWidth ? eff.lebar : (eff.tinggi || "120px"));
    var isPct = /%$/.test(String(rawVal));
    var num = parseFloat(rawVal) || (isTeks ? 22 : 120);
    var wadah = cariWadah(node);
    var wr = wadah ? wadah.getBoundingClientRect() : { width: 800, height: 600 };

    drag = {
      mode: "resize",
      slot: selected.slot,
      node: node,
      it: target,
      isTeks: isTeks,
      before: klon(state),
      startX: ev.clientX,
      startY: ev.clientY,
      startW: r.width,
      startH: r.height,
      useWidth: useWidth,
      isPct: isPct,
      startNum: num,
      wadahW: wr.width || 800,
    };
  }

  function ikatKanvas() {
    var d = docFrame();
    var w = winFrame();
    if (!d || !w) return;

    if (d.__ED_BOUND) return;
    d.__ED_BOUND = true;

    /* cegah navigasi tautan & drag-ghost gambar bawaan browser saat mengedit */
    d.addEventListener("click", function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest("a") : null;
      if (a) ev.preventDefault();
    });
    d.addEventListener("dragstart", function (ev) {
      ev.preventDefault();
    });

    /* shortcut Ctrl+Z / Ctrl+Y / Delete juga aktif saat fokus di dalam iframe */
    d.addEventListener("keydown", function (ev) {
      var target = ev.target;
      var inText = target && (target.isContentEditable || target.tagName === "INPUT" || target.tagName === "TEXTAREA");
      if (!inText) tanganiShortcut(ev);
    });

    w.addEventListener("scroll", function () {
      if (selected && selected.kind === "deco" && selected.slot !== "tentang") {
        var node = d.querySelector('[data-deco="' + selected.slot + '"]');
        if (node) posisikanHandle(node);
      }
    });

    d.addEventListener("pointerdown", function (ev) {
      var decoEl = ev.target && ev.target.closest ? ev.target.closest("[data-deco]") : null;
      if (decoEl) {
        ev.preventDefault();
        var slot = decoEl.getAttribute("data-deco");
        selected = { kind: "deco", slot: slot };
        tandaiTerpilih();
        perbaruiInspector();

        if (slot === "tentang") return;
        var baseIt = ambilDeco(slot);
        var wadah = cariWadah(decoEl);
        if (!baseIt || !wadah) return;

        var target = ambilTargetEdit(slot, true);
        if (isMobileEdit()) decoEl.setAttribute("data-has-mobile", "1");
        var wr = wadah.getBoundingClientRect();
        drag = {
          mode: "move",
          slot: slot,
          isTambahan: !isMobileEdit() && /^tambahan\.\d+$/.test(slot),
          node: decoEl,
          it: target,
          isTeks: baseIt.jenis === "teks",
          before: klon(state),
          startX: ev.clientX,
          startY: ev.clientY,
          origX: Number(target.x == null ? 50 : target.x),
          origY: Number(target.y == null ? 50 : target.y),
          wr: wr,
        };
        return;
      }

      var textEl = ev.target && ev.target.closest ? ev.target.closest("[data-edit-text]") : null;
      if (textEl) {
        var path = textEl.getAttribute("data-edit-text");
        selected = { kind: "text", path: path };
        tandaiTerpilih();
        perbaruiInspector();

        if (!textEl.isContentEditable) {
          var before = klon(state);
          textEl.contentEditable = "true";
          textEl.focus();

          var onInput = function () {
            var baru = (textEl.textContent || "").replace(/\s+/g, " ").trim();
            setByPath(state, path, baru);
            el.insTextInput.value = baru;
            /* sinkron elemen lain dengan path sama (mis. pembuka.label) */
            Array.prototype.forEach.call(d.querySelectorAll('[data-edit-text="' + path + '"]'), function (other) {
              if (other !== textEl) other.textContent = baru;
            });
          };
          var onKey = function (kev) {
            if (kev.key === "Escape") {
              kev.preventDefault();
              textEl.blur();
            } else if (kev.key === "Enter" && textEl.tagName !== "P") {
              kev.preventDefault();
              textEl.blur();
            }
          };
          var onBlur = function () {
            textEl.contentEditable = "false";
            textEl.removeEventListener("input", onInput);
            textEl.removeEventListener("keydown", onKey);
            textEl.removeEventListener("blur", onBlur);
            catatUndo(before);
          };
          textEl.addEventListener("input", onInput);
          textEl.addEventListener("keydown", onKey);
          textEl.addEventListener("blur", onBlur);
        }
        return;
      }

      /* klik ruang kosong -> lepas pilihan */
      if (ev.target !== resizeHandle) {
        selected = null;
        tandaiTerpilih();
        perbaruiInspector();
      }
    });

    d.addEventListener("pointermove", function (ev) {
      if (!drag) return;
      ev.preventDefault();
      var dx = ev.clientX - drag.startX;
      var dy = ev.clientY - drag.startY;

      if (drag.mode === "move") {
        var nx = drag.origX + (dx / (drag.wr.width || 1)) * 100;
        var ny = drag.origY + (dy / (drag.wr.height || 1)) * 100;

        /* Jika stiker tambahan diseret melewati batas atas/bawah section,
           pindahkan otomatis ke section di bawah pointer (Canva-style). */
        if (drag.isTambahan && (ny < -2 || ny > 102)) {
          for (var si = 0; si < SEC_LIST.length; si++) {
            var candKey = SEC_LIST[si].key;
            if (candKey === drag.it.section) continue;
            var candSec = d.getElementById(SEC_LIST[si].id);
            if (!candSec) continue;
            var cr = candSec.getBoundingClientRect();
            if (cr.height > 0 && ev.clientY >= cr.top && ev.clientY <= cr.bottom) {
              var candWadah = candSec.querySelector('[data-deco-sec="' + candKey + '"]');
              if (candWadah && candWadah.appendChild) {
                var rOld = drag.node.getBoundingClientRect();
                var oldCx = rOld.left + rOld.width / 2;
                var oldCy = rOld.top + rOld.height / 2;
                candWadah.appendChild(drag.node);
                drag.it.section = candKey;
                drag.wr = candWadah.getBoundingClientRect();
                drag.origX = ((oldCx - drag.wr.left) / (drag.wr.width || 1)) * 100;
                drag.origY = ((oldCy - drag.wr.top) / (drag.wr.height || 1)) * 100;
                drag.startX = ev.clientX;
                drag.startY = ev.clientY;
                nx = drag.origX;
                ny = drag.origY;
                el.insSection.value = candKey;
                el.insDecoTitle.textContent = namaSlot(drag.slot);
              }
              break;
            }
          }
        }

        nx = Math.round(Math.max(-150, Math.min(250, nx)) * 10) / 10;
        ny = Math.round(Math.max(-150, Math.min(250, ny)) * 10) / 10;
        drag.it.x = nx;
        drag.it.y = ny;
        drag.node.style.left = nx + "%";
        drag.node.style.top = ny + "%";
        el.insX.value = Math.max(-50, Math.min(150, nx));
        el.insY.value = Math.max(-50, Math.min(150, ny));
        el.insXVal.textContent = nx + "%";
        el.insYVal.textContent = ny + "%";
        posisikanHandle(drag.node);
      } else if (drag.mode === "resize") {
        var delta = Math.max(dx, dy);
        var nilai;
        if (drag.isTeks) {
          var pxTeks = Math.max(12, Math.min(96, Math.round(drag.startNum + delta * 0.25)));
          nilai = pxTeks + "px";
          drag.it.ukuran = nilai;
          drag.node.style.fontSize = nilai;
        } else if (drag.isPct) {
          var pct = Math.max(5, Math.min(150, Math.round(drag.startNum + (delta / drag.wadahW) * 100)));
          nilai = pct + "%";
          if (drag.useWidth) {
            drag.it.lebar = nilai;
            drag.node.style.width = nilai;
          } else {
            drag.it.tinggi = nilai;
            drag.node.style.height = nilai;
          }
        } else {
          var px = Math.max(24, Math.min(600, Math.round(drag.startNum + delta)));
          nilai = px + "px";
          if (drag.useWidth) {
            drag.it.lebar = nilai;
            drag.node.style.width = nilai;
          } else {
            drag.it.tinggi = nilai;
            drag.node.style.height = nilai;
          }
        }
        el.insSize.value = nilai;
        el.insSizeRange.value = parseFloat(nilai) || 120;
        posisikanHandle(drag.node);
      }
    });

    function selesaiDrag() {
      if (!drag) return;
      var before = drag.before;
      drag = null;
      catatUndo(before);
    }

    d.addEventListener("pointerup", selesaiDrag);
    d.addEventListener("pointercancel", selesaiDrag);
    window.addEventListener("pointerup", selesaiDrag);
  }

  function pasangOverlayKanvas() {
    ikatKanvas();
  }

  function inisialisasiKanvas() {
    if (!cekAksesIframe()) return;
    var w = winFrame();
    var d = docFrame();
    if (w && d && typeof w.__PORTO_RENDER === "function") {
      renderKanvas();
      perbaruiInspector();
    }
  }

  frame.addEventListener("load", inisialisasiKanvas);
  inisialisasiKanvas();

  /* ---------- panel inspector kanan ---------- */

  function renderPresetGrid(container, onPick) {
    container.innerHTML = JANE_PRESETS.map(function (p) {
      return '<button type="button" class="ed-preset" data-src="' + p.src + '" title="' + p.label + '">' +
        '<img src="' + p.src + '" alt="' + p.label + '" /></button>';
    }).join("");
    container.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-src]") : null;
      if (btn) onPick(btn.getAttribute("data-src"));
    });
  }

  function perbaruiDaftarHiddenMobile() {
    if (!el.mobileHiddenWrap || !el.mobileHiddenList) return;
    if (!isMobileEdit()) {
      el.mobileHiddenWrap.hidden = true;
      el.mobileHiddenList.innerHTML = "";
      return;
    }
    var hiddenList = semuaSlotDeco().filter(function (entry) {
      return entry.it && entry.it.tampil !== false && entry.it.mobile && entry.it.mobile.tampil === false;
    });
    if (!hiddenList.length) {
      el.mobileHiddenWrap.hidden = true;
      el.mobileHiddenList.innerHTML = "";
      return;
    }
    el.mobileHiddenWrap.hidden = false;
    el.mobileHiddenList.innerHTML = hiddenList.map(function (entry) {
      return '<div class="ed-hidden-item"><span>' + namaSlot(entry.slot) + '</span>' +
        '<button type="button" class="ed-btn" data-show-mobile="' + entry.slot + '">Tampilkan</button></div>';
    }).join("");
  }

  function perbaruiInspector() {
    el.optGhost.checked = state.dekorasi.hero.ghost !== false;
    el.delBtn.disabled = !selected || selected.kind !== "deco";
    if (el.emptyMobileBanner) el.emptyMobileBanner.hidden = !isMobileEdit();

    if (!selected) {
      el.insEmpty.hidden = false;
      el.insDeco.hidden = true;
      el.insText.hidden = true;
      perbaruiDaftarHiddenMobile();
      return;
    }

    if (selected.kind === "text") {
      el.insEmpty.hidden = true;
      el.insDeco.hidden = true;
      el.insText.hidden = false;
      el.insTextPath.textContent = selected.path;
      el.insTextInput.value = getByPath(state, selected.path);
      var isList = /^(statistik|tentang\.paragraf|tentang\.keahlian)\.\d+/.test(selected.path);
      el.insListActions.hidden = !isList;
      return;
    }

    var it = ambilDeco(selected.slot);
    if (!it) {
      selected = null;
      perbaruiInspector();
      return;
    }
    var eff = bacaDecoAktif(selected.slot) || it;

    el.insEmpty.hidden = true;
    el.insText.hidden = true;
    el.insDeco.hidden = false;

    var isTentang = selected.slot === "tentang";
    var isTeksBadge = it.jenis === "teks";
    var isTambahan = /^tambahan\.\d+$/.test(selected.slot);

    el.insDecoTag.textContent = isTeksBadge ? "Stiker Teks" : isTentang ? "Maskot Panel" : "Stiker / Maskot";
    el.insDecoTitle.textContent = namaSlot(selected.slot);
    if (el.insMobileBanner) el.insMobileBanner.hidden = !isMobileEdit();
    if (el.insMobileWrap) el.insMobileWrap.hidden = !isMobileEdit();
    if (el.insMobileTampil) el.insMobileTampil.checked = eff.tampil !== false;
    if (el.insResetMobileBtn) el.insResetMobileBtn.hidden = !(isMobileEdit() && it.mobile);

    el.insDecoPosWrap.hidden = isTentang;
    el.insSectionWrap.hidden = !isTambahan || isMobileEdit();
    el.insImgWrap.hidden = isTeksBadge;
    el.insDecoTextWrap.hidden = !isTeksBadge;
    el.insDecoColorWrap.hidden = !isTeksBadge;
    el.insFlipWrap.hidden = isTeksBadge;
    el.insDeleteBtn.textContent = isMobileEdit() ? "Sembunyikan di HP" : "Hapus Elemen Ini";

    if (isTambahan) {
      el.insSection.value = it.section || "hero";
    }

    if (isTeksBadge) {
      el.insBadgeText.value = it.teks || "POP OUT!";
      el.insBadgeColor.value = it.warna || "spot";
    }

    if (!isTentang) {
      var x = Number(eff.x == null ? 50 : eff.x);
      var y = Number(eff.y == null ? 50 : eff.y);
      var rot = Number(eff.rotasi == null ? 0 : eff.rotasi);
      var z = ambilZ(selected.slot, eff);
      var sz = isTeksBadge ? (eff.ukuran || "22px") : (eff.lebar || eff.tinggi || "120px");
      el.insX.value = Math.max(-50, Math.min(150, x));
      el.insY.value = Math.max(-50, Math.min(150, y));
      el.insXVal.textContent = x + "%";
      el.insYVal.textContent = y + "%";
      el.insRot.value = rot;
      el.insRotVal.textContent = rot + "°";
      el.insZ.value = Math.max(0, Math.min(30, z));
      el.insZVal.textContent = labelLapisan(z);
      el.insSize.value = sz;
      el.insSizeRange.value = parseFloat(sz) || 120;
      el.insFlip.checked = !!eff.flip;
    }
  }

  /* ---------- event inspector ---------- */

  el.optGhost.addEventListener("change", function () {
    var before = klon(state);
    state.dekorasi.hero.ghost = el.optGhost.checked;
    catatUndo(before);
    renderKanvas();
  });

  function ikatSlider(input, onApply) {
    input.addEventListener("pointerdown", function () {
      sliderBefore = klon(state);
    });
    input.addEventListener("input", function () {
      if (!sliderBefore) sliderBefore = klon(state);
      onApply();
      renderKanvas();
    });
    input.addEventListener("change", function () {
      if (sliderBefore) {
        catatUndo(sliderBefore);
        sliderBefore = null;
      }
    });
  }

  ikatSlider(el.insX, function () {
    var target = selected && ambilTargetEdit(selected.slot, true);
    if (!target) return;
    target.x = Number(el.insX.value);
    el.insXVal.textContent = target.x + "%";
  });

  ikatSlider(el.insY, function () {
    var target = selected && ambilTargetEdit(selected.slot, true);
    if (!target) return;
    target.y = Number(el.insY.value);
    el.insYVal.textContent = target.y + "%";
  });

  ikatSlider(el.insRot, function () {
    var target = selected && ambilTargetEdit(selected.slot, true);
    if (!target) return;
    target.rotasi = Number(el.insRot.value);
    el.insRotVal.textContent = target.rotasi + "°";
  });

  ikatSlider(el.insSizeRange, function () {
    var baseIt = selected && ambilDeco(selected.slot);
    var eff = selected && bacaDecoAktif(selected.slot);
    var target = selected && ambilTargetEdit(selected.slot, true);
    if (!baseIt || !eff || !target) return;
    var cur = String(el.insSize.value || "120px").trim();
    var unit = /%$/.test(cur) ? "%" : "px";
    var val = el.insSizeRange.value + unit;
    el.insSize.value = val;
    if (baseIt.jenis === "teks") target.ukuran = val;
    else if (eff.lebar) target.lebar = val;
    else target.tinggi = val;
  });

  el.insSize.addEventListener("change", function () {
    var baseIt = selected && ambilDeco(selected.slot);
    var eff = selected && bacaDecoAktif(selected.slot);
    var target = selected && ambilTargetEdit(selected.slot, true);
    if (!baseIt || !eff || !target) return;
    var before = klon(state);
    var v = (el.insSize.value || "").trim() || "120px";
    if (/^\d+(\.\d+)?$/.test(v)) v += "px";
    el.insSize.value = v;
    if (baseIt.jenis === "teks") target.ukuran = v;
    else if (eff.lebar) target.lebar = v;
    else target.tinggi = v;
    catatUndo(before);
    renderKanvas();
    perbaruiInspector();
  });

  el.insSection.addEventListener("change", function () {
    var it = selected && ambilDeco(selected.slot);
    if (!it || !/^tambahan\.\d+$/.test(selected.slot)) return;
    var before = klon(state);
    it.section = el.insSection.value || "hero";
    it.x = 50;
    it.y = 50;
    catatUndo(before);
    renderKanvas();
    perbaruiInspector();
    lompatKeSection(it.section);
  });

  ikatSlider(el.insZ, function () {
    var target = selected && ambilTargetEdit(selected.slot, true);
    if (!target) return;
    target.z = Number(el.insZ.value);
    el.insZVal.textContent = labelLapisan(target.z);
  });

  function aturLapisan(fnHitung) {
    if (!selected || selected.kind !== "deco") return;
    var eff = bacaDecoAktif(selected.slot);
    var target = ambilTargetEdit(selected.slot, true);
    if (!eff || !target) return;
    var before = klon(state);
    var cur = ambilZ(selected.slot, eff);
    var baru = Math.max(0, Math.min(30, fnHitung(cur)));
    target.z = baru;
    catatUndo(before);
    renderKanvas();
    perbaruiInspector();
    setStatus("Lapisan diubah ke " + labelLapisan(baru) + ".");
  }

  el.layerBackBtn.addEventListener("click", function () {
    aturLapisan(function () { return 1; });
  });
  el.layerDownBtn.addEventListener("click", function () {
    aturLapisan(function (cur) { return cur - 1; });
  });
  el.layerUpBtn.addEventListener("click", function () {
    aturLapisan(function (cur) { return cur + 1; });
  });
  el.layerFrontBtn.addEventListener("click", function () {
    aturLapisan(function () { return Math.min(30, Math.max(6, maksZSemua() + 1)); });
  });

  el.insFlip.addEventListener("change", function () {
    var target = selected && ambilTargetEdit(selected.slot, true);
    if (!target) return;
    var before = klon(state);
    target.flip = el.insFlip.checked;
    catatUndo(before);
    renderKanvas();
    perbaruiInspector();
  });

  if (el.insMobileTampil) {
    el.insMobileTampil.addEventListener("change", function () {
      var target = selected && ambilTargetEdit(selected.slot, true);
      if (!target) return;
      var before = klon(state);
      target.tampil = el.insMobileTampil.checked;
      catatUndo(before);
      renderKanvas();
      perbaruiInspector();
    });
  }

  if (el.insResetMobileBtn) {
    el.insResetMobileBtn.addEventListener("click", function () {
      var it = selected && ambilDeco(selected.slot);
      if (!it || !it.mobile) return;
      var before = klon(state);
      delete it.mobile;
      catatUndo(before);
      renderKanvas();
      perbaruiInspector();
      setStatus("Posisi Portrait HP disamakan kembali dengan Desktop.", "ok");
    });
  }

  if (el.mobileHiddenList) {
    el.mobileHiddenList.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-show-mobile]") : null;
      if (!btn) return;
      var slot = btn.getAttribute("data-show-mobile");
      var it = ambilDeco(slot);
      if (!it || !it.mobile) return;
      var before = klon(state);
      it.mobile.tampil = true;
      selected = { kind: "deco", slot: slot };
      catatUndo(before);
      renderKanvas();
      perbaruiInspector();
      setStatus("Elemen ditampilkan kembali di Portrait HP.", "ok");
    });
  }

  el.insBadgeText.addEventListener("input", function () {
    var it = selected && ambilDeco(selected.slot);
    if (!it) return;
    it.teks = el.insBadgeText.value;
    renderKanvas();
  });
  el.insBadgeText.addEventListener("change", function () {
    simpanDraft();
  });

  el.insBadgeColor.addEventListener("change", function () {
    var it = selected && ambilDeco(selected.slot);
    if (!it) return;
    var before = klon(state);
    it.warna = el.insBadgeColor.value;
    catatUndo(before);
    renderKanvas();
  });

  renderPresetGrid(el.insPresets, function (src) {
    var it = selected && ambilDeco(selected.slot);
    if (!it) return;
    var before = klon(state);
    it.gambar = src;
    it.tampil = true;
    catatUndo(before);
    renderKanvas();
  });

  el.insUploadBtn.addEventListener("click", function () {
    el.insFileInput.click();
  });

  el.insFileInput.addEventListener("change", function () {
    var f = el.insFileInput.files && el.insFileInput.files[0];
    el.insFileInput.value = "";
    if (!f || !selected || selected.kind !== "deco") return;
    kecilkanGambar(f).then(
      function (dataUrl) {
        var it = ambilDeco(selected.slot);
        if (!it) return;
        var before = klon(state);
        it.gambar = dataUrl;
        it.tampil = true;
        catatUndo(before);
        renderKanvas();
        setStatus("Gambar elemen diperbarui.", "ok");
      },
      function (err) {
        setStatus(err.message, "error");
      }
    );
  });

  /* ---------- edit teks lewat panel inspector ---------- */

  el.insTextInput.addEventListener("focus", function () {
    sliderBefore = klon(state);
  });

  el.insTextInput.addEventListener("input", function () {
    if (!selected || selected.kind !== "text") return;
    if (!sliderBefore) sliderBefore = klon(state);
    setByPath(state, selected.path, el.insTextInput.value);
    renderKanvas();
  });

  el.insTextInput.addEventListener("blur", function () {
    if (sliderBefore) {
      catatUndo(sliderBefore);
      sliderBefore = null;
    }
  });

  el.insDoneTextBtn.addEventListener("click", function () {
    selected = null;
    tandaiTerpilih();
    perbaruiInspector();
  });

  el.insAddItemBtn.addEventListener("click", function () {
    if (!selected || selected.kind !== "text") return;
    var before = klon(state);
    if (/^statistik\.\d+/.test(selected.path)) {
      state.statistik.push({ angka: "1", label: "Item baru" });
      selected = { kind: "text", path: "statistik." + (state.statistik.length - 1) + ".label" };
    } else if (/^tentang\.paragraf\.\d+/.test(selected.path)) {
      state.tentang.paragraf.push("Paragraf baru — klik untuk edit.");
      selected = { kind: "text", path: "tentang.paragraf." + (state.tentang.paragraf.length - 1) };
    } else if (/^tentang\.keahlian\.\d+/.test(selected.path)) {
      state.tentang.keahlian.push("Skill Baru");
      selected = { kind: "text", path: "tentang.keahlian." + (state.tentang.keahlian.length - 1) };
    }
    catatUndo(before);
    renderKanvas();
    perbaruiInspector();
  });

  el.insDelItemBtn.addEventListener("click", function () {
    if (!selected || selected.kind !== "text") return;
    var m = /^(statistik|tentang\.paragraf|tentang\.keahlian)\.(\d+)/.exec(selected.path);
    if (!m) return;
    var idx = Number(m[2]);
    var before = klon(state);
    if (m[1] === "statistik" && state.statistik.length > 1) state.statistik.splice(idx, 1);
    else if (m[1] === "tentang.paragraf" && state.tentang.paragraf.length > 1) state.tentang.paragraf.splice(idx, 1);
    else if (m[1] === "tentang.keahlian" && state.tentang.keahlian.length > 1) state.tentang.keahlian.splice(idx, 1);
    else {
      setStatus("Minimal harus menyisakan 1 item.", "error");
      return;
    }
    selected = null;
    catatUndo(before);
    renderKanvas();
    perbaruiInspector();
  });

  /* ---------- hapus elemen terpilih ---------- */

  function hapusTerpilih() {
    if (!selected || selected.kind !== "deco") return;
    var slot = selected.slot;
    var before = klon(state);

    if (isMobileEdit()) {
      var targetIt = ambilDeco(slot);
      if (targetIt) {
        var mob = pastikanMobile(targetIt, slot);
        mob.tampil = false;
      }
      selected = null;
      catatUndo(before);
      renderKanvas();
      perbaruiInspector();
      setStatus("Disembunyikan di mode Portrait HP (Desktop tetap aman). Tekan Undo untuk kembalikan.", "ok");
      return;
    }

    var mt = /^tambahan\.(\d+)$/.exec(slot);
    var mk = /^kontak\.(\d+)$/.exec(slot);
    if (mt) {
      state.dekorasi.tambahan.splice(Number(mt[1]), 1);
    } else if (mk) {
      state.dekorasi.kontak.splice(Number(mk[1]), 1);
    } else {
      var it = ambilDeco(slot);
      if (it) it.tampil = false;
    }

    selected = null;
    catatUndo(before);
    renderKanvas();
    perbaruiInspector();
    setStatus("Elemen dihapus (tekan Undo / Ctrl+Z kalau mau kembalikan).", "ok");
  }

  el.delBtn.addEventListener("click", hapusTerpilih);
  el.insDeleteBtn.addEventListener("click", hapusTerpilih);

  /* ---------- modal tambah stiker / elemen ---------- */

  function deteksiSectionTerlihat() {
    var d = docFrame();
    var w = winFrame();
    if (!d || !w) return "hero";
    var ids = [
      ["atas", "hero"],
      ["game", "game"],
      ["tentang", "tentang"],
      ["galeri", "galeri"],
      ["kontak", "kontak"],
    ];
    var tengah = (w.innerHeight || 600) * 0.4;
    for (var i = 0; i < ids.length; i++) {
      var sec = d.getElementById(ids[i][0]);
      if (!sec) continue;
      var r = sec.getBoundingClientRect();
      if (r.top <= tengah && r.bottom >= tengah) return ids[i][1];
    }
    return "hero";
  }

  function tutupModal() {
    el.addModal.hidden = true;
  }

  function posisiTengahLayarUntukSection(secKey) {
    var map = { hero: "atas", game: "game", tentang: "tentang", galeri: "galeri", kontak: "kontak" };
    var d = docFrame();
    var w = winFrame();
    var sec = d && d.getElementById(map[secKey] || secKey);
    if (!sec || !w) return { x: 50, y: 50 };
    var r = sec.getBoundingClientRect();
    if (!r.height || !r.width) return { x: 50, y: 50 };
    var vh = w.innerHeight || 600;
    if (r.bottom > 40 && r.top < vh - 40) {
      var visTop = Math.max(r.top, 0);
      var visBot = Math.min(r.bottom, vh);
      var targetY = (visTop + visBot) / 2;
      var pctY = Math.round(((targetY - r.top) / r.height) * 1000) / 10;
      return { x: 50, y: Math.max(10, Math.min(90, pctY)) };
    }
    return { x: 50, y: 35 };
  }

  function tambahElemenBaru(item) {
    var pos = posisiTengahLayarUntukSection(item.section);
    item.x = pos.x;
    item.y = pos.y;
    if (isMobileEdit()) {
      item.mobile = {
        x: pos.x,
        y: pos.y,
        rotasi: item.rotasi || 0,
        z: item.z || 5,
        tampil: true,
      };
      if (item.jenis === "teks") item.mobile.ukuran = "16px";
      else item.mobile.tinggi = "72px";
    }
    var before = klon(state);
    state.dekorasi.tambahan.push(item);
    var idx = state.dekorasi.tambahan.length - 1;
    selected = { kind: "deco", slot: "tambahan." + idx };
    catatUndo(before);
    tutupModal();
    renderKanvas();
    perbaruiInspector();
    var d = docFrame();
    var node = d && d.querySelector('[data-deco="tambahan.' + idx + '"]');
    if (node && node.scrollIntoView) {
      node.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
      lompatKeSection(item.section);
    }
    setStatus("Elemen ditambahkan — silakan geser ke mana saja & atur lapisannya.", "ok");
  }

  el.addElemBtn.addEventListener("click", function () {
    el.addSection.value = deteksiSectionTerlihat();
    el.addModal.hidden = false;
  });

  el.closeAddModal.addEventListener("click", tutupModal);
  el.addModal.addEventListener("click", function (ev) {
    if (ev.target === el.addModal) tutupModal();
  });

  Array.prototype.forEach.call(document.querySelectorAll("[data-add-tab]"), function (tab) {
    tab.addEventListener("click", function () {
      var mode = tab.getAttribute("data-add-tab");
      Array.prototype.forEach.call(document.querySelectorAll("[data-add-tab]"), function (t) {
        t.classList.toggle("is-active", t === tab);
      });
      el.addTabGambar.hidden = mode !== "gambar";
      el.addTabTeks.hidden = mode !== "teks";
    });
  });

  renderPresetGrid(el.addPresets, function (src) {
    tambahElemenBaru({
      jenis: "gambar",
      section: el.addSection.value || "hero",
      gambar: src,
      x: 50,
      y: 50,
      tinggi: "130px",
      rotasi: 0,
      z: 5,
      tampil: true,
    });
  });

  el.addUploadBtn.addEventListener("click", function () {
    el.addFileInput.click();
  });

  el.addFileInput.addEventListener("change", function () {
    var f = el.addFileInput.files && el.addFileInput.files[0];
    el.addFileInput.value = "";
    if (!f) return;
    kecilkanGambar(f).then(
      function (dataUrl) {
        tambahElemenBaru({
          jenis: "gambar",
          section: el.addSection.value || "hero",
          gambar: dataUrl,
          x: 50,
          y: 50,
          tinggi: "140px",
          rotasi: 0,
          z: 5,
          tampil: true,
        });
      },
      function (err) {
        setStatus(err.message, "error");
      }
    );
  });

  el.addConfirmTextBtn.addEventListener("click", function () {
    var teks = (el.addBadgeText.value || "").trim() || "POP OUT!";
    tambahElemenBaru({
      jenis: "teks",
      section: el.addSection.value || "hero",
      teks: teks,
      warna: el.addBadgeColor.value || "spot",
      x: 50,
      y: 50,
      ukuran: "22px",
      rotasi: -5,
      z: 6,
      tampil: true,
    });
  });

  /* ---------- navigasi lompat section ---------- */

  function lompatKeSection(sec) {
    var map = { hero: "#atas", game: "#game", tentang: "#tentang", galeri: "#galeri", kontak: "#kontak" };
    var sel = map[sec] || sec;
    var d = docFrame();
    var target = d && d.querySelector(sel);
    if (target && target.scrollIntoView) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-jump]"), function (btn) {
    btn.addEventListener("click", function () {
      lompatKeSection(btn.getAttribute("data-jump"));
    });
  });

  function aturSkalaKanvas() {
    if (!el.canvasWrap || !el.canvasStage) return;
    var cw = el.canvasWrap.clientWidth || 0;
    var ch = el.canvasWrap.clientHeight || 0;
    if (cw <= 40 || ch <= 40) return;
    var availW = cw - 28;
    var availH = ch - 28;

    sinkronKelasKanvas();
    if (vpMode === "full") {
      el.canvasStage.style.width = "100%";
      el.canvasStage.style.height = "100%";
      frame.style.width = "100%";
      frame.style.height = "100%";
      frame.style.transform = "";
      if (el.vpZoomLabel) el.vpZoomLabel.textContent = Math.round(availW) + "px · 100%";
      return;
    }

    var targetW = vpMode === "mobile" ? 390 : vpMode === "mobile360" ? 360 : 1280;
    var scale = Math.min(1, availW / targetW);
    var stageW = Math.round(targetW * scale);
    var frameH = Math.max(200, Math.round(availH / scale));

    el.canvasStage.style.width = stageW + "px";
    el.canvasStage.style.height = availH + "px";
    frame.style.width = targetW + "px";
    frame.style.height = frameH + "px";
    frame.style.transform = scale < 1 ? "scale(" + scale.toFixed(4) + ")" : "";
    if (el.vpZoomLabel) {
      el.vpZoomLabel.textContent = targetW + "px · " + Math.round(scale * 100) + "%";
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-vp]"), function (btn) {
    btn.addEventListener("click", function () {
      vpMode = btn.getAttribute("data-vp") || "desktop";
      Array.prototype.forEach.call(document.querySelectorAll("[data-vp]"), function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      aturSkalaKanvas();
      renderKanvas();
      perbaruiInspector();
      window.setTimeout(function () {
        renderKanvas();
        perbaruiInspector();
      }, 60);
    });
  });

  window.addEventListener("resize", aturSkalaKanvas);
  if (typeof ResizeObserver === "function" && el.canvasWrap) {
    new ResizeObserver(aturSkalaKanvas).observe(el.canvasWrap);
  }
  aturSkalaKanvas();

  /* ---------- toolbar aksi ---------- */

  el.undoBtn.addEventListener("click", undo);
  el.redoBtn.addEventListener("click", redo);

  el.reloadFileBtn.addEventListener("click", function () {
    if (!window.confirm("Muat ulang dari content.js? Perubahan yang belum disimpan akan diganti.")) return;
    var before = klon(state);
    try { localStorage.removeItem(KEY_DRAFT); } catch (err) { /* abaikan */ }
    state = siapkanState(typeof konten !== "undefined" ? konten : {});
    selected = null;
    catatUndo(before);
    renderKanvas();
    perbaruiInspector();
    setStatus("Data dimuat ulang dari content.js.", "ok");
  });

  el.resetAllBtn.addEventListener("click", function () {
    if (!window.confirm("Reset draft lokal editor ini?")) return;
    try { localStorage.removeItem(KEY_DRAFT); } catch (err) { /* abaikan */ }
    state = siapkanState(typeof konten !== "undefined" ? konten : {});
    undoStack = [];
    redoStack = [];
    selected = null;
    updateUndoButtons();
    renderKanvas();
    perbaruiInspector();
    setStatus("Draft direset.");
  });

  /* ---------- shortcut keyboard ---------- */

  function tanganiShortcut(ev) {
    var target = ev.target;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
      return;
    }
    var ctrl = ev.ctrlKey || ev.metaKey;
    if (ctrl && !ev.shiftKey && ev.key.toLowerCase() === "z") {
      ev.preventDefault();
      undo();
    } else if ((ctrl && ev.key.toLowerCase() === "y") || (ctrl && ev.shiftKey && ev.key.toLowerCase() === "z")) {
      ev.preventDefault();
      redo();
    } else if ((ev.key === "Delete" || ev.key === "Backspace") && selected && selected.kind === "deco") {
      ev.preventDefault();
      hapusTerpilih();
    } else if (ev.key === "Escape" && !el.addModal.hidden) {
      tutupModal();
    }
  }

  window.addEventListener("keydown", tanganiShortcut);

  /* ---------- serialisasi untuk simpan.js ---------- */

  function fmtJs(nilai, indent) {
    var sp = "  ".repeat(indent);
    var spDalam = "  ".repeat(indent + 1);
    if (nilai === null) return "null";
    if (typeof nilai === "string" || typeof nilai === "number" || typeof nilai === "boolean") {
      return JSON.stringify(nilai);
    }
    if (Array.isArray(nilai)) {
      if (!nilai.length) return "[]";
      return "[\n" + nilai.map(function (item) {
        return spDalam + fmtJs(item, indent + 1) + ",";
      }).join("\n") + "\n" + sp + "]";
    }
    if (typeof nilai === "object") {
      var kunci = Object.keys(nilai).filter(function (k) {
        return nilai[k] !== undefined;
      });
      if (!kunci.length) return "{}";
      return "{\n" + kunci.map(function (k) {
        var keyStr = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
        return spDalam + keyStr + ": " + fmtJs(nilai[k], indent + 1) + ",";
      }).join("\n") + "\n" + sp + "}";
    }
    return "null";
  }

  function buatPetaKode() {
    var bagian = ["identitas", "pembuka", "statistik", "game", "tentang", "galeri", "dekorasi", "kontak", "footer"];
    var peta = {};
    bagian.forEach(function (k) {
      if (state[k] !== undefined) {
        peta[k] = "  " + k + ": " + fmtJs(state[k], 1) + ",";
      }
    });
    return peta;
  }

  /* dihubungkan ke tombol Simpan & Download oleh simpan.js */
  window.__EDIT_KODE_MAP = buatPetaKode;
  window.__EDIT_ON_SAVED = function () {
    try {
      localStorage.removeItem(KEY_DRAFT);
      localStorage.removeItem(KEY_DRAFT_BASE);
    } catch (err) { /* abaikan */ }
  };

  /* update tombol undo/redo awal */
  updateUndoButtons();
})();
