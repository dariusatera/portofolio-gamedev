/* ==========================================================================
   SIMPAN OTOMATIS KE CONTENT.JS — untuk tambah.html (tab Karya & Dekorasi)
   --------------------------------------------------------------------------
   Menghilangkan keharusan salin-tempel manual ke content.js:
     1. "Simpan ke content.js" (Chrome/Edge desktop):
        Memilih file content.js sekali saja lewat File System Access API,
        lalu langsung menimpa blok game:[...] / dekorasi:{...} di dalam file
        secara aman (komentar & bagian lain tetap utuh).
     2. "Download content.js" (semua browser & HP):
        Mengunduh file content.js utuh yang sudah diperbarui, siap ditimpa
        atau di-upload ke GitHub / Vercel.
   ========================================================================== */

(function () {
  "use strict";

  var fileHandle = null;
  var dukungSimpanLangsung = typeof window.showOpenFilePicker === "function";

  /* ---------- scanner JS aman untuk mengganti satu blok di content.js ---------- */

  function lewatiKomentarDanSpasi(src, i) {
    var n = src.length;
    while (i < n) {
      var c = src[i];
      if (c === " " || c === "\t" || c === "\r" || c === "\n") {
        i++;
        continue;
      }
      if (c === "/" && src[i + 1] === "/") {
        i += 2;
        while (i < n && src[i] !== "\n") i++;
        continue;
      }
      if (c === "/" && src[i + 1] === "*") {
        i += 2;
        while (i < n && !(src[i] === "*" && src[i + 1] === "/")) i++;
        i += 2;
        continue;
      }
      break;
    }
    return i;
  }

  function lewatiString(src, i) {
    var q = src[i];
    var n = src.length;
    i++;
    while (i < n) {
      var c = src[i];
      if (c === "\\") {
        i += 2;
        continue;
      }
      if (c === q) return i + 1;
      i++;
    }
    return n;
  }

  function lewatiNilai(src, i) {
    var n = src.length;
    var c = src[i];
    if (c === "{" || c === "[") {
      var depth = 0;
      while (i < n) {
        c = src[i];
        if (c === '"' || c === "'" || c === "`") {
          i = lewatiString(src, i);
          continue;
        }
        if (c === "/" && src[i + 1] === "/") {
          i += 2;
          while (i < n && src[i] !== "\n") i++;
          continue;
        }
        if (c === "/" && src[i + 1] === "*") {
          i += 2;
          while (i < n && !(src[i] === "*" && src[i + 1] === "/")) i++;
          i += 2;
          continue;
        }
        if (c === "{" || c === "[") depth++;
        else if (c === "}" || c === "]") {
          depth--;
          if (depth === 0) return i + 1;
        }
        i++;
      }
      return n;
    }
    if (c === '"' || c === "'" || c === "`") {
      return lewatiString(src, i);
    }
    while (i < n) {
      c = src[i];
      if (c === '"' || c === "'" || c === "`") {
        i = lewatiString(src, i);
        continue;
      }
      if (c === "," || c === "}" || c === "\n") return i;
      i++;
    }
    return n;
  }

  function awalBaris(src, idx) {
    var p = idx;
    while (p > 0 && src[p - 1] !== "\n") {
      var ch = src[p - 1];
      if (ch !== " " && ch !== "\t") return idx;
      p--;
    }
    return p;
  }

  function cariObjekKonten(src) {
    var n = src.length;
    var i = 0;
    while (i < n) {
      i = lewatiKomentarDanSpasi(src, i);
      if (i >= n) break;
      var c = src[i];
      if (c === '"' || c === "'" || c === "`") {
        i = lewatiString(src, i);
        continue;
      }
      if (/[A-Za-z_$]/.test(c)) {
        var s = i;
        while (i < n && /[A-Za-z0-9_$]/.test(src[i])) i++;
        var kata = src.slice(s, i);
        if (kata === "konten") {
          var j = lewatiKomentarDanSpasi(src, i);
          if (src[j] === "=") {
            j = lewatiKomentarDanSpasi(src, j + 1);
            if (src[j] === "{") return j;
          }
        }
        continue;
      }
      i++;
    }
    return -1;
  }

  function patchContentJs(teksAsli, bagian, kodeBaru) {
    var openBrace = cariObjekKonten(teksAsli);
    if (openBrace < 0) {
      throw new Error("Blok 'const konten = { ... }' tidak ditemukan di content.js.");
    }

    var n = teksAsli.length;
    var i = openBrace + 1;
    var kontakStart = -1;

    while (i < n) {
      i = lewatiKomentarDanSpasi(teksAsli, i);
      if (i >= n) break;
      if (teksAsli[i] === "}") {
        /* akhir objek konten */
        if (bagian === "dekorasi") {
          var sisipPos = kontakStart >= 0 ? kontakStart : awalBaris(teksAsli, i);
          var sisip =
            teksAsli.slice(0, sisipPos) +
            kodeBaru +
            "\n\n" +
            teksAsli.slice(sisipPos);
          validasiJs(sisip);
          return sisip;
        }
        throw new Error('Bagian "' + bagian + '" tidak ditemukan di content.js.');
      }

      /* baca nama properti */
      var keyStart = i;
      var key = "";
      if (teksAsli[i] === '"' || teksAsli[i] === "'") {
        var afterStr = lewatiString(teksAsli, i);
        key = teksAsli.slice(i + 1, afterStr - 1);
        i = afterStr;
      } else if (/[A-Za-z_$]/.test(teksAsli[i])) {
        while (i < n && /[A-Za-z0-9_$]/.test(teksAsli[i])) i++;
        key = teksAsli.slice(keyStart, i);
      } else {
        i++;
        continue;
      }

      var afterKey = lewatiKomentarDanSpasi(teksAsli, i);
      if (teksAsli[afterKey] !== ":") {
        i = afterKey + 1;
        continue;
      }

      var valStart = lewatiKomentarDanSpasi(teksAsli, afterKey + 1);
      var valEnd = lewatiNilai(teksAsli, valStart);

      var afterVal = valEnd;
      while (afterVal < n && (teksAsli[afterVal] === " " || teksAsli[afterVal] === "\t")) {
        afterVal++;
      }
      if (teksAsli[afterVal] === ",") afterVal++;

      var lineStart = awalBaris(teksAsli, keyStart);
      if (key === "kontak") kontakStart = lineStart;

      if (key === bagian) {
        var hasil =
          teksAsli.slice(0, lineStart) + kodeBaru + teksAsli.slice(afterVal);
        validasiJs(hasil);
        return hasil;
      }

      i = afterVal;
    }

    throw new Error('Struktur content.js tidak lengkap (kurung tutup tidak ditemukan).');
  }

  function validasiJs(kode) {
    try {
      var fn = new Function(kode + "\n;return typeof konten === 'object' ? konten : null;");
      var obj = fn();
      if (!obj || typeof obj !== "object") {
        throw new Error("Objek konten tidak valid.");
      }
      return obj;
    } catch (err) {
      throw new Error("Kode hasil perubahan gagal divalidasi: " + err.message);
    }
  }

  /* ---------- ambil isi content.js saat ini ---------- */

  function serialFallbackContentJs() {
    if (typeof konten === "undefined" || !konten) {
      throw new Error("Tidak bisa membaca content.js asli maupun variabel konten.");
    }
    var salinan = {};
    Object.keys(konten).forEach(function (k) {
      salinan[k] = konten[k];
    });
    return (
      "/* content.js — dibuat ulang dari halaman alat bantu */\n\nconst konten = " +
      JSON.stringify(salinan, null, 2) +
      ";\n"
    );
  }

  function ambilSumberHttp() {
    if (typeof window.fetch !== "function" || window.location.protocol === "file:") {
      return Promise.resolve(serialFallbackContentJs());
    }
    return fetch("content.js?t=" + Date.now(), { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      })
      .catch(function () {
        return serialFallbackContentJs();
      });
  }

  /* ---------- sinkron variabel konten di memori ---------- */

  function perbaruiKontenMemori(teksBaru) {
    try {
      var obj = validasiJs(teksBaru);
      if (typeof konten !== "undefined" && konten && obj) {
        if (obj.game) konten.game = obj.game;
        if (obj.dekorasi) konten.dekorasi = obj.dekorasi;
      }
    } catch (err) {
      /* abaikan */
    }
  }

  function notifikasiTersimpan(bagian) {
    if ((bagian === "game" || bagian === "__MULTI__") && typeof window.__TAMBAH_ON_SAVED === "function") {
      window.__TAMBAH_ON_SAVED();
    }
    if ((bagian === "__MULTI__" || bagian === "dekorasi") && typeof window.__EDIT_ON_SAVED === "function") {
      window.__EDIT_ON_SAVED();
    }
  }

  /* ---------- simpan langsung ke file content.js ---------- */

  async function pastikanHandle() {
    if (fileHandle) {
      var perm = await fileHandle.queryPermission({ mode: "readwrite" });
      if (perm !== "granted") {
        perm = await fileHandle.requestPermission({ mode: "readwrite" });
      }
      if (perm !== "granted") {
        throw new Error("Izin menulis file ditolak oleh browser.");
      }
      return fileHandle;
    }

    var dipilih = await window.showOpenFilePicker({
      multiple: false,
      types: [
        {
          description: "File data portofolio (content.js)",
          accept: { "text/javascript": [".js"] },
        },
      ],
    });
    if (!dipilih || !dipilih[0]) throw new Error("Batal memilih file.");
    var handle = dipilih[0];
    var perm2 = await handle.queryPermission({ mode: "readwrite" });
    if (perm2 !== "granted") {
      perm2 = await handle.requestPermission({ mode: "readwrite" });
    }
    if (perm2 !== "granted") {
      throw new Error("Browser tidak memberi izin tulis ke file itu.");
    }
    fileHandle = handle;
    return fileHandle;
  }

  function terapkanPatch(teksAsli, bagian, kodeAtauPeta) {
    if (bagian === "__MULTI__" && kodeAtauPeta && typeof kodeAtauPeta === "object") {
      var hasil = teksAsli;
      Object.keys(kodeAtauPeta).forEach(function (k) {
        if (typeof kodeAtauPeta[k] === "string") {
          hasil = patchContentJs(hasil, k, kodeAtauPeta[k]);
        }
      });
      return hasil;
    }
    return patchContentJs(teksAsli, bagian, kodeAtauPeta);
  }

  async function simpanLangsung(bagian, getKode, setStatus) {
    try {
      setStatus("Memilih & membaca content.js…");
      var handle = await pastikanHandle();
      var file = await handle.getFile();
      var teksAsli = await file.text();

      if (cariObjekKonten(teksAsli) < 0) {
        fileHandle = null;
        throw new Error(
          "File yang dipilih (" +
            file.name +
            ") bukan content.js yang benar. Pilih file content.js di folder proyek."
        );
      }

      var kodeBaru = getKode();
      var teksBaru = terapkanPatch(teksAsli, bagian, kodeBaru);

      var writable = await handle.createWritable();
      await writable.write(teksBaru);
      await writable.close();

      perbaruiKontenMemori(teksBaru);
      notifikasiTersimpan(bagian);
      setStatus(
        "Tersimpan langsung ke " +
          file.name +
          " ✓ Refresh index.html untuk melihat hasil, lalu git push jika mau update GitHub/Vercel.",
        "ok"
      );
    } catch (err) {
      if (err && err.name === "AbortError") {
        setStatus("Penyimpanan dibatalkan.");
        return;
      }
      if (err && (err.name === "NotFoundError" || err.name === "NotAllowedError")) {
        fileHandle = null;
      }
      setStatus(err && err.message ? err.message : "Gagal menyimpan ke content.js.", "error");
    }
  }

  /* ---------- download content.js utuh ---------- */

  function unduhContentJs(bagian, getKode, setStatus) {
    setStatus("Menyiapkan file content.js…");
    ambilSumberHttp()
      .then(function (teksAsli) {
        var kodeBaru = getKode();
        var teksBaru = terapkanPatch(teksAsli, bagian, kodeBaru);

        var blob = new Blob([teksBaru], { type: "text/javascript;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "content.js";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(function () {
          URL.revokeObjectURL(url);
        }, 1000);

        perbaruiKontenMemori(teksBaru);
        notifikasiTersimpan(bagian);
        setStatus(
          "File content.js sudah diunduh ✓ Timpa file content.js di folder proyek (atau upload ke GitHub).",
          "ok"
        );
      })
      .catch(function (err) {
        setStatus(err && err.message ? err.message : "Gagal membuat file content.js.", "error");
      });
  }

  /* ---------- pasang ke UI (tab Karya & tab Dekorasi) ---------- */

  function pasangPanel(opts) {
    var saveBtn = document.getElementById(opts.saveBtnId);
    var dlBtn = document.getElementById(opts.dlBtnId);
    var statusEl = document.getElementById(opts.statusId);

    var baseStatusClass = statusEl
      ? String(statusEl.className || "").replace(/\bis-(ok|error)\b/g, "").trim() || "form-status"
      : "form-status";

    function setStatus(teks, kind) {
      if (!statusEl) return;
      statusEl.textContent = teks || "";
      statusEl.className = baseStatusClass + (kind ? " is-" + kind : "");
    }

    if (saveBtn) {
      if (!dukungSimpanLangsung) {
        saveBtn.hidden = true;
        if (dlBtn) {
          dlBtn.classList.remove("btn-ghost");
          dlBtn.classList.add("btn-primary");
        }
      } else {
        saveBtn.addEventListener("click", function () {
          var fn = opts.getKode();
          if (fn) simpanLangsung(opts.bagian, fn, setStatus);
        });
      }
    }

    if (dlBtn) {
      dlBtn.addEventListener("click", function () {
        var fn = opts.getKode();
        if (fn) unduhContentJs(opts.bagian, fn, setStatus);
      });
    }
  }

  pasangPanel({
    bagian: "game",
    saveBtnId: "saveFileBtn",
    dlBtnId: "downloadFileBtn",
    statusId: "karyaSaveStatus",
    getKode: function () {
      return window.__TAMBAH_KODE;
    },
  });

  pasangPanel({
    bagian: "dekorasi",
    saveBtnId: "dekoSaveBtn",
    dlBtnId: "dekoDownloadBtn",
    statusId: "dekoSaveStatus",
    getKode: function () {
      return window.__DEKO_KODE;
    },
  });

  pasangPanel({
    bagian: "__MULTI__",
    saveBtnId: "editSaveBtn",
    dlBtnId: "editDownloadBtn",
    statusId: "editSaveStatus",
    getKode: function () {
      return window.__EDIT_KODE_MAP;
    },
  });

  /* Ekspor untuk pengujian */
  window.__PATCH_CONTENT_JS = patchContentJs;
  window.__PATCH_MULTI_CONTENT_JS = function (teks, peta) {
    return terapkanPatch(teks, "__MULTI__", peta);
  };
})();
