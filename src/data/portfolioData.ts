import { BAGAS_COVER, BAGAS_SCREENSHOT_1 } from './mediaBagas';
import { GODOT_COVER, SABRR_COVER, STICKER_EXTRA_1 } from './mediaOtherGames';

export interface LinkItem {
  teks: string;
  url: string;
}

export interface ScreenshotItem {
  judul: string;
  gambar: string;
}

export interface GameItem {
  judul: string;
  genre: string;
  status: string;
  tahun: string;
  deskripsi: string;
  gambar: string;
  trailer?: string;
  /** Link video demo per game: Google Drive, YouTube, atau file mp4/webm. Kosong/tidak diisi = tidak tampil. */
  videoDemo?: string;
  tautan?: LinkItem[];
  screenshots?: ScreenshotItem[];
}

export interface DecoMobileOverride {
  x?: number;
  y?: number;
  tinggi?: string;
  lebar?: string;
  ukuran?: string;
  rotasi?: number;
  flip?: boolean;
  z?: number;
  tampil?: boolean;
}

export interface DecoItem {
  gambar?: string;
  x: number;
  y: number;
  tinggi?: string;
  lebar?: string;
  rotasi?: number;
  flip?: boolean;
  z?: number;
  tampil?: boolean;
  jenis?: 'gambar' | 'teks';
  section?: string;
  teks?: string;
  warna?: 'spot' | 'ink' | 'paper';
  ukuran?: string;
  mobile?: DecoMobileOverride;
}

export interface PortfolioData {
  identitas: {
    nama: string;
    inisial: string;
    tagline: string;
    deskripsi: string;
    lokasi: string;
    email: string;
    tombolHeader: LinkItem;
  };
  pembuka: {
    label: string;
    judul: string;
    subjudul: string;
    gambar: string;
    tombolUtama: LinkItem;
    tombolKedua: LinkItem;
  };
  statistik: Array<{
    angka: string;
    label: string;
  }>;
  game: GameItem[];
  tentang: {
    label: string;
    judul: string;
    gambar: string;
    paragraf: string[];
    keahlian: string[];
  };
  galeri: {
    label: string;
    judul: string;
    keterangan: string;
    item: Array<{
      judul: string;
      dari?: string;
      gambar: string;
    }>;
  };
  dekorasi: {
    hero: {
      karakter: DecoItem;
      stiker: DecoItem;
      ghost: boolean;
    };
    game: DecoItem;
    tentang: {
      gambar: string;
      tampil?: boolean;
      mobile?: DecoMobileOverride;
    };
    galeri: DecoItem;
    kontak: DecoItem[];
    tambahan: DecoItem[];
  };
  kontak: {
    label: string;
    judul: string;
    deskripsi: string;
    tombol: LinkItem;
    tautan: LinkItem[];
  };
  footer: string;
}

export const portfolioData: PortfolioData = {
  identitas: {
    nama: 'Firmas Ferdiasnya',
    inisial: 'FF',
    tagline: 'Game independen yang saya bangun sendiri, satu pixel demi satu pixel.',
    deskripsi:
      'Seorang individu, bukan studio: mahasiswa Teknik Informatika Universitas Negeri Surabaya (UNESA) yang mengerjakan game dari desain, kode, sampai audio sendiri.',
    lokasi: 'Gresik, Indonesia',
    email: 'firmasferdiansya986@gmail.com',
    tombolHeader: {
      teks: 'Hubungi Saya',
      url: 'https://mail.google.com/mail/?view=cm&fs=1&to=firmasferdiansya986@gmail.com&su=Halo%20Firmas%2C%20dari%20portofolio%20game%20kamu&body=Halo%20Firmas%2C%0A%0ANama%20saya%20%5Bisi%20nama%20kamu%5D.%20Saya%20melihat%20portofolio%20game%20kamu%20dan%20ingin%20%5Bkerja%20sama%20%2F%20bertanya%20%2F%20memberi%20feedback%5D.%0A%0ADetail%3A%0A%0ATerima%20kasih.%0A%0ASalam%2C%0A%5Bisi%20nama%20kamu%5D',
    },
  },
  pembuka: {
    label: 'Portofolio Game',
    judul: 'Game yang saya bangun dari nol.',
    subjudul:
      'Dari desain, kode, sampai soundtrack — semua dikerjakan sendiri. Ini kumpulan karya yang sudah rilis, sedang dikerjakan, dan yang masih berupa ide.',
    gambar: 'assets/hero.jpg',
    tombolUtama: {
      teks: 'Lihat Semua Game',
      url: '#game',
    },
    tombolKedua: {
      teks: 'Unduh Press Kit',
      url: '#kontak',
    },
  },
  statistik: [
    { angka: '0', label: 'Game dirilis' },
    { angka: '0', label: 'Total pemain' },
    { angka: '1', label: 'Tahun berkarya' },
    { angka: '0', label: 'Penghargaan indie' },
  ],
  game: [
    {
      judul: 'BagasNgapain',
      genre: 'lari lari',
      status: 'Prototipe',
      tahun: '1945',
      deskripsi: 'ga mau kasih deskripsi',
      gambar: BAGAS_COVER,
      videoDemo: '',
      trailer: 'https://youtu.be/ljJNuAb55kE?si=-Kx8oJ6oJ6S119nF',
      tautan: [
        {
          teks: 'sama aja kayak link yt :',
          url: 'https://youtu.be/ljJNuAb55kE?si=-Kx8oJ6oJ6S119nF',
        },
      ],
      screenshots: [
        {
          judul: 'download',
          gambar: BAGAS_SCREENSHOT_1,
        },
      ],
    },
    {
      judul: 'SABRR.. NANTI JUGA NYERANG',
      genre: 'Turn Base',
      status: 'Prototipe',
      tahun: '2024',
      deskripsi:
        'SABRR.. NANTI JUGA NYERANG adalah sebuah proyek eksperimental sekaligu sebagai project akademis ujian akhir saya, game bergenre Turn-Based Strategy RPG yang dibangun menggunakan bahasa pemrograman Python dan library Pygame. Game ini berfokus pada manajemen sumber daya party, strategi pemilihan aksi, dan ketahanan (survival) di dalam penjelajahan sebuah dungeon yang berbahaya.',
      gambar: SABRR_COVER,
      videoDemo: '',
      tautan: [
        {
          teks: 'Github >>',
          url: 'https://github.com/dariusatera/Turn-Base-pygame',
        },
      ],
    },
    {
      judul: 'Godot-2D-Animation-TechDemo',
      genre: 'Top Down',
      status: 'Konsep',
      tahun: '2024',
      deskripsi:
        'Ini adalah proyek eksperimental seru-seruan untuk menguji integrasi pipeline Pixel Art (Aseprite) ke Godot Engine 4 Di game ini, kamu bakal mengendalikan seorang Witch yang tiba-tiba spawn di tengah map misterius. Gak lama kemudian, clone Witch musuh bakal bermunculan secara acak dan langsung mengejar kamu! Tugasmu? Bantai mereka semua pakai tembakan Fireball sebanyak-banyaknya! 💥 Jangan khawatir, Witch kamu immortal alias kebal dan nggak bisa mati kok, jadi game ini murni jadi arena sandbox yang asik buat seru-seruan, eksperimen mekanik combat, dan mengasah logika game development!',
      gambar: GODOT_COVER,
      videoDemo: '',
    },
  ],
  tentang: {
    label: 'Tentang',
    judul: 'Siapa yang membuat ini',
    gambar: 'assets/foto-firmas.webp',
    paragraf: [
      'Halo, saya Firmas Ferdiasnya — seorang individu, bukan studio. Semua game di halaman ini saya kerjakan sendiri: mulai dari ide, desain level, pemrograman gameplay, UI, sampai audio.',
      'Saat ini saya menempuh studi Teknik Informatika di Universitas Negeri Surabaya (UNESA). Membuat game adalah cara saya menerapkan hal-hal yang saya pelajari di kelas ke dalam proyek nyata yang bisa dimainkan orang lain.',
      'Fokus saya sederhana — game pendek dengan ide yang jelas, yang tidak meminta pemain menghabiskan 40 jam untuk memahami ceritanya. Saya terbuka untuk masukan, kolaborasi, dan proyek sampingan.',
    ],
    keahlian: [
      'Unity & C#',
      'Godot',
      'Level Design',
      'Game Feel',
      'Sound Design',
      'Pixel Art',
    ],
  },
  galeri: {
    label: 'Galeri',
    judul: 'Potongan dari dalam game',
    keterangan: 'Klik gambar untuk melihat ukuran penuh.',
    item: [],
  },
  dekorasi: {
    hero: {
      karakter: {
        gambar: 'assets/jane/3-peace.webp',
        x: 50,
        y: 52,
        tinggi: '94%',
        rotasi: 0,
        tampil: true,
      },
      stiker: {
        gambar: 'assets/jane/4-mouse.webp',
        x: 89.8,
        y: 86.7,
        lebar: '22%',
        rotasi: 7,
        tampil: true,
      },
      ghost: true,
    },
    game: {
      gambar: 'assets/jane/2-sleepy.webp',
      x: 94.4,
      y: 96.3,
      tinggi: '195px',
      rotasi: -8,
      tampil: true,
    },
    tentang: {
      gambar: 'assets/jane/6-trembling.webp',
      tampil: true,
    },
    galeri: {
      gambar: 'assets/jane/1-crying.webp',
      x: -10.1,
      y: 143.6,
      tinggi: '172px',
      rotasi: -4,
      z: 1,
      flip: true,
      tampil: true,
    },
    kontak: [
      {
        gambar: 'assets/jane/5-question.webp',
        x: 95.8,
        y: -0.2,
        tinggi: '132px',
        rotasi: 6,
        tampil: true,
      },
      {
        gambar: 'assets/jane/6-trembling.webp',
        x: 97.9,
        y: 95,
        tinggi: '92px',
        rotasi: -5,
        tampil: true,
      },
    ],
    tambahan: [
      {
        jenis: 'gambar',
        section: 'game',
        gambar: STICKER_EXTRA_1,
        x: 97,
        y: 5.3,
        tinggi: '177px',
        rotasi: 0,
        z: 7,
        tampil: true,
      },
      {
        jenis: 'gambar',
        section: 'game',
        gambar: 'assets/jane/1-crying.webp',
        x: 77.6,
        y: 66.4,
        tinggi: '150px',
        rotasi: 0,
        z: 5,
        tampil: true,
        flip: true,
      },
    ],
  },
  kontak: {
    label: 'Kontak',
    judul: 'Ada ide kolaborasi?',
    deskripsi:
      'Terbuka untuk kerja sama desain level, kontrak pemrograman gameplay jangka pendek, atau sekadar ngobrol soal game. Balasan biasanya dalam 1–2 hari.',
    tombol: {
      teks: 'Kirim Email',
      url: 'https://mail.google.com/mail/?view=cm&fs=1&to=firmasferdiansya986@gmail.com&su=Halo%20Firmas%2C%20dari%20portofolio%20game%20kamu&body=Halo%20Firmas%2C%0A%0ANama%20saya%20%5Bisi%20nama%20kamu%5D.%20Saya%20melihat%20portofolio%20game%20kamu%20dan%20ingin%20%5Bkerja%20sama%20%2F%20bertanya%20%2F%20memberi%20feedback%5D.%0A%0ADetail%3A%0A%0ATerima%20kasih.%0A%0ASalam%2C%0A%5Bisi%20nama%20kamu%5D',
    },
    tautan: [
      { teks: 'itch.io', url: '#' },
      {
        teks: 'Instagram',
        url: 'https://www.instagram.com/darius.yusyus?knvt=MTQ2NmlnaWphMzY4eA==',
      },
      { teks: 'Github', url: 'https://github.com/dariusatera' },
      { teks: 'Bluesky', url: '#' },
    ],
  },
  footer: '© 2026 Firmas Ferdiasnya. Dibuat sendiri dengan sedikit kopi.',
};

export function safeUrl(u?: string | null): string {
  const v = String(u ?? '').trim();
  if (!v) return '#';
  if (/^data:image\//i.test(v)) return v;
  if (/^(https?:|mailto:|tel:)/i.test(v)) return v;
  if (v.startsWith('#') || v.startsWith('/') || v.startsWith('.')) return v;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return '#';
  return v;
}

export function isEmptyUrl(u?: string | null): boolean {
  const v = String(u ?? '').trim();
  return !v || v === '#' || v === 'javascript:void(0)';
}

export type VideoKind = 'drive' | 'youtube' | 'file';

export interface VideoEmbed {
  jenis: VideoKind;
  /** URL siap pakai untuk <iframe>/<video>. */
  src: string;
  /** Thumbnail video bila tersedia (Drive/YouTube), untuk poster klik-putar. */
  poster?: string;
  id?: string;
}

/** Ambil ID file dari link Google Drive apa pun bentuknya, atau dari ID mentah. */
export function driveFileId(input?: string | null): string | null {
  const v = String(input ?? '').trim();
  if (!v || v === '#') return null;
  const fileMatch = v.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/i);
  if (fileMatch) return fileMatch[1];
  const queryMatch = v.match(/drive\.google\.com\/(?:open|uc)\?[^#]*\bid=([A-Za-z0-9_-]+)/i);
  if (queryMatch) return queryMatch[1];
  if (/^[A-Za-z0-9_-]{20,}$/.test(v)) return v;
  return null;
}

/** Ubah link video (Drive/YouTube/file mp4-webm) menjadi embed player. Input tak dikenal -> null. */
export function videoEmbed(input?: string | null): VideoEmbed | null {
  const v = String(input ?? '').trim();
  if (!v || v === '#') return null;

  const driveId = driveFileId(v);
  if (driveId) {
    return {
      jenis: 'drive',
      id: driveId,
      src: `https://drive.google.com/file/d/${driveId}/preview`,
      poster: `https://drive.google.com/thumbnail?id=${driveId}&sz=w1200`,
    };
  }

  const ytMatch = v.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i
  );
  if (ytMatch) {
    const id = ytMatch[1];
    return {
      jenis: 'youtube',
      id,
      src: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
      poster: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    };
  }

  if (/^https?:\/\/[^\s]+\.(mp4|webm)(?:[?#].*)?$/i.test(v)) {
    return { jenis: 'file', src: v };
  }

  return null;
}
