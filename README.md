# Portofolio Game — Firmas Ferdiansya

Website portofolio game indie karya Firmas Ferdiansya. Tampilan poster panel monokrom dengan aksen merah. Semua konten (teks, daftar game, galeri, stiker, kontak) dibaca dari satu file: `public/content.js`.

## Fitur

- Halaman satu layar gulir: Hero, daftar Game, Tentang, Galeri, dan Kontak.
- Detail game dengan modal: deskripsi lengkap, screenshot gameplay, tautan, dan trailer.
- Dekorasi stiker dan maskot yang bisa diatur posisi, ukuran, rotasi, dan lapisannya.
- Layout HP terpisah: stiker bisa diatur khusus untuk tampilan portrait HP.
- Editor visual di `/edit.html`: klik teks untuk mengubahnya, seret stiker, lalu simpan ke `content.js`.
- Alat bantu di `/tambah.html`: tambah, edit, dan hapus karya atau dekorasi tanpa menulis kode.
- Responsif, animasi scroll ringan, dan dukungan `prefers-reduced-motion`.

## Teknologi

- React 19 + TypeScript
- Vite 8
- Tailwind CSS 4
- lucide-react (ikon) dan motion (animasi)

## Menjalankan Lokal

**Prasyarat:** Node.js dan npm.

1. Instal dependensi:
   `npm install`
2. Jalankan server pengembangan:
   `npm run dev`
3. Buka `http://localhost:3000`.

Tidak perlu API key untuk menjalankan website ini. File `.env.local` hanya dipakai oleh AI Studio.

## Script

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Jalankan server pengembangan di port 3000 |
| `npm run build` | Buat build produksi ke folder `dist/` |
| `npm run preview` | Lihat hasil build secara lokal |
| `npm run lint` | Cek tipe TypeScript (`tsc --noEmit`) |
| `npm run clean` | Hapus `dist/` dan `server.js` |

## Mengubah Konten

- **Langsung di file:** edit `public/content.js`. Teks ditulis di antara tanda kutip. Gambar disimpan di `public/assets/`, lalu tulis path-nya, misalnya `"assets/screenshot-1.jpg"`.
- **Lewat editor visual:** buka `/edit.html` setelah `npm run dev`. Perubahan disimpan ke `public/content.js` atau diunduh sebagai file.
- **Tambah karya atau dekorasi:** buka `/tambah.html`.
- **Data default dan tipe:** ada di `src/data/portfolioData.ts`. Bila `content.js` kosong atau sebagian, website memakai nilai default dari file ini.

## Struktur Folder

```
public/
  content.js          Isi website (teks, game, galeri, dekorasi, kontak)
  assets/             Gambar, tekstur, dan ornamen
  edit.html, edit.js  Editor visual
  tambah.html, tambah.js  Alat tambah karya dan dekorasi
src/
  App.tsx             Halaman utama
  components/         DynamicCursor, GameModal
  data/               Data default dan tipe konten
  index.css           Gaya halaman
  main.tsx            Titik masuk React
index.html            HTML utama dan font
```

## Deploy

Proyek ini siap untuk Vercel. Konfigurasi ada di `vercel.json`:

- Build command: `npm run build`
- Output directory: `dist`

Impor repositori ini di Vercel, lalu deploy.
