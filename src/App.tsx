import { CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Menu, X } from 'lucide-react';
import { DynamicCursor } from './components/DynamicCursor';
import { GameModal } from './components/GameModal';
import { DecoItem, DecoMobileOverride, isEmptyUrl, PortfolioData, portfolioData, safeUrl, videoEmbed } from './data/portfolioData';

declare global {
  interface Window {
    __PORTO_RENDER?: (srcKonten?: Partial<PortfolioData>) => void;
  }
}

function readExternalKonten(): Partial<PortfolioData> | null {
  try {
    const fn = new Function('return typeof konten !== "undefined" ? konten : null;');
    const res = fn();
    return res && typeof res === 'object' ? (res as Partial<PortfolioData>) : null;
  } catch {
    return null;
  }
}

function normalizePortfolioData(raw?: Partial<PortfolioData> | null): PortfolioData {
  const base = portfolioData;
  if (!raw || typeof raw !== 'object') return base;
  const rawDeko = (raw.dekorasi || {}) as Partial<PortfolioData['dekorasi']>;
  const rawHero = (rawDeko.hero || {}) as Partial<PortfolioData['dekorasi']['hero']>;

  return {
    identitas: { ...base.identitas, ...(raw.identitas || {}) },
    pembuka: { ...base.pembuka, ...(raw.pembuka || {}) },
    statistik: Array.isArray(raw.statistik) ? raw.statistik : base.statistik,
    game: Array.isArray(raw.game) ? raw.game : base.game,
    tentang: {
      ...base.tentang,
      ...(raw.tentang || {}),
      paragraf: Array.isArray(raw.tentang?.paragraf) ? raw.tentang.paragraf : base.tentang.paragraf,
      keahlian: Array.isArray(raw.tentang?.keahlian) ? raw.tentang.keahlian : base.tentang.keahlian,
    },
    galeri: {
      ...base.galeri,
      ...(raw.galeri || {}),
      item: Array.isArray(raw.galeri?.item) ? raw.galeri.item : base.galeri.item,
    },
    dekorasi: {
      hero: {
        karakter: { ...base.dekorasi.hero.karakter, ...(rawHero.karakter || {}) },
        stiker: { ...base.dekorasi.hero.stiker, ...(rawHero.stiker || {}) },
        ghost: typeof rawHero.ghost === 'boolean' ? rawHero.ghost : base.dekorasi.hero.ghost,
      },
      game: { ...base.dekorasi.game, ...(rawDeko.game || {}) },
      tentang: { ...base.dekorasi.tentang, ...(rawDeko.tentang || {}) },
      galeri: { ...base.dekorasi.galeri, ...(rawDeko.galeri || {}) },
      kontak: Array.isArray(rawDeko.kontak) ? rawDeko.kontak : base.dekorasi.kontak,
      tambahan: Array.isArray(rawDeko.tambahan) ? rawDeko.tambahan : base.dekorasi.tambahan,
    },
    kontak: {
      ...base.kontak,
      ...(raw.kontak || {}),
      tautan: Array.isArray(raw.kontak?.tautan) ? raw.kontak.tautan : base.kontak.tautan,
    },
    footer: typeof raw.footer === 'string' ? raw.footer : base.footer,
  };
}

function formatImageClass(src?: string): string {
  if (!src) return 'is-png';
  return /\.(jpe?g)(\?|#|$)/i.test(src) ? 'is-jpg' : 'is-png';
}

function resolveDecoItem<T extends { mobile?: DecoMobileOverride }>(
  item: T | undefined,
  isMobile: boolean,
): T | undefined {
  if (!item) return undefined;
  if (isMobile && item.mobile && typeof item.mobile === 'object') {
    return { ...item, ...item.mobile };
  }
  return item;
}

function buildDecoStyle(item: DecoItem | undefined, defaultZ = 3): CSSProperties | null {
  if (!item || item.tampil === false) return null;
  if (item.jenis !== 'teks' && !item.gambar) return null;
  const x = Number(item.x ?? 50);
  const y = Number(item.y ?? 50);
  const flip = item.flip && item.jenis !== 'teks' ? 'scaleX(-1) ' : '';
  const rot = Number(item.rotasi ?? 0);
  const zIndex = typeof item.z === 'number' && !Number.isNaN(item.z) ? item.z : defaultZ;

  const vars = {
    '--deco-x': `${x}%`,
    '--deco-y': `${y}%`,
  } as CSSProperties;

  if (item.jenis === 'teks') {
    return {
      ...vars,
      left: `${x}%`,
      top: `${y}%`,
      transform: `translate(-50%, -50%) rotate(${rot}deg)`,
      fontSize: item.ukuran || item.tinggi || '22px',
      zIndex,
    };
  }

  return {
    ...vars,
    left: `${x}%`,
    top: `${y}%`,
    transform: `${flip}translate(-50%, -50%) rotate(${rot}deg)`,
    ...(item.lebar ? { width: item.lebar } : { height: item.tinggi || '120px' }),
    zIndex,
  };
}

function DecoSprite({
  item,
  className,
  alt = '',
  defaultZ = 3,
  slot,
  isMobile = false,
}: {
  item?: DecoItem;
  className?: string;
  alt?: string;
  defaultZ?: number;
  slot?: string;
  isMobile?: boolean;
}) {
  const effective = resolveDecoItem(item, isMobile);
  const style = buildDecoStyle(effective, defaultZ);
  if (!effective || !style) return null;
  const hasMobile = isMobile && item?.mobile ? '1' : undefined;

  if (effective.jenis === 'teks') {
    const colorCls =
      effective.warna === 'ink' ? 'c-ink' : effective.warna === 'paper' ? 'c-paper' : 'c-spot';
    return (
      <span
        className={`deco-badge ${colorCls}`}
        style={style}
        data-deco={slot}
        data-has-mobile={hasMobile}
      >
        {effective.teks || 'STIKER'}
      </span>
    );
  }

  return (
    <img
      className={className}
      src={safeUrl(effective.gambar)}
      alt={alt}
      decoding="async"
      style={style}
      data-deco={slot}
      data-has-mobile={hasMobile}
      onError={(ev) => {
        ev.currentTarget.style.display = 'none';
      }}
    />
  );
}

function DecoExtraLayer({
  items,
  section,
  isEditor,
  isMobile,
}: {
  items: DecoItem[];
  section: string;
  isEditor: boolean;
  isMobile: boolean;
}) {
  return (
    <div className="deco deco-sec" data-deco-sec={section} aria-hidden="true">
      {items.map((it, origIdx) => {
        if (!it || it.section !== section) return null;
        return (
          <DecoSprite
            key={`${section}-extra-${origIdx}`}
            item={it}
            className="d-extra"
            defaultZ={it.jenis === 'teks' ? 6 : 5}
            slot={isEditor ? `tambahan.${origIdx}` : undefined}
            isMobile={isMobile}
          />
        );
      })}
    </div>
  );
}

export default function App() {
  const isEditor =
    typeof window !== 'undefined' && /[?&]editor=1\b/.test(window.location.search);

  if (typeof document !== 'undefined') {
    document.documentElement.classList.add('js-ready');
    if (isEditor) {
      document.documentElement.classList.add('is-editor', 'is-print');
    } else if (
      typeof window !== 'undefined' &&
      /[?&]print=1\b/.test(window.location.search)
    ) {
      document.documentElement.classList.add('is-print');
    }
  }

  const [data, setData] = useState<PortfolioData>(() =>
    normalizePortfolioData(readExternalKonten()),
  );
  const [isMobileView, setIsMobileView] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 640px)').matches : false,
  );
  const [editorEpoch, setEditorEpoch] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [modalState, setModalState] = useState<{ idx: number; openShots: boolean } | null>(null);
  const [overflowMap, setOverflowMap] = useState<Record<number, boolean>>({});
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});
  const descRefs = useRef<Array<HTMLParagraphElement | null>>([]);
  const scrollBarRef = useRef<HTMLSpanElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 640px)');
    const sync = () => setIsMobileView(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    window.addEventListener('resize', sync, { passive: true });
    return () => {
      mq.removeEventListener('change', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);

  useLayoutEffect(() => {
    window.__PORTO_RENDER = (srcKonten?: Partial<PortfolioData>) => {
      flushSync(() => {
        if (typeof window !== 'undefined' && window.matchMedia) {
          setIsMobileView(window.matchMedia('(max-width: 640px)').matches);
        }
        setData(normalizePortfolioData(srcKonten ?? readExternalKonten()));
        setFailedImgs({});
        setEditorEpoch((n) => n + 1);
      });
    };
    return () => {
      delete window.__PORTO_RENDER;
    };
  }, []);

  const { identitas: id, pembuka: p, tentang: t, galeri: gal, kontak: k, dekorasi: deko, game: games } =
    data;

  const galItems = Array.isArray(gal?.item) ? gal.item : [];
  const tampilGaleri = galItems.length > 0;

  const navItems = [
    { teks: 'Game', url: '#game' },
    { teks: 'Tentang', url: '#tentang' },
    ...(tampilGaleri ? [{ teks: 'Galeri', url: '#galeri' }] : []),
    { teks: 'Kontak', url: '#kontak' },
  ];

  const activeSosial = (k.tautan || []).filter(
    (l) => l?.teks && !isEmptyUrl(l.url) && safeUrl(l.url) !== '#',
  );

  const markImgFailed = (key: string) => {
    setFailedImgs((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const edText = (path: string) => (isEditor ? path : undefined);

  // Detect clamped description overflow for "+ Baca selengkapnya" button visibility
  useEffect(() => {
    const checkOverflow = () => {
      const next: Record<number, boolean> = {};
      descRefs.current.forEach((el, idx) => {
        if (el) {
          next[idx] = el.scrollHeight > el.clientHeight + 3;
        }
      });
      setOverflowMap(next);
    };

    checkOverflow();
    const raf = window.requestAnimationFrame(checkOverflow);
    window.addEventListener('resize', checkOverflow, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(checkOverflow);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', checkOverflow);
    };
  }, [games, editorEpoch, isMobileView]);

  // Scroll reveal
  useEffect(() => {
    const els = Array.from(document.querySelectorAll('.reveal'));
    if (!isEditor && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-in');
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.06, rootMargin: '0px 0px -24px 0px' },
      );
      els.forEach((el) => io.observe(el));
      return () => io.disconnect();
    }
    els.forEach((el) => el.classList.add('is-in'));
  }, [isEditor, editorEpoch]);

  // Scroll progress indicator + Hero panel mouse parallax (desktop live mode only)
  useEffect(() => {
    if (isEditor) return;

    let scrollRaf = 0;
    const updateScrollProgress = () => {
      scrollRaf = 0;
      const bar = scrollBarRef.current;
      if (!bar) return;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const onScrollOrResize = () => {
      if (!scrollRaf) {
        scrollRaf = window.requestAnimationFrame(updateScrollProgress);
      }
    };

    updateScrollProgress();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let parallaxRaf = 0;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;

    const tickParallax = () => {
      curX += (targetX - curX) * 0.12;
      curY += (targetY - curY) * 0.12;
      const popEl = popRef.current;
      if (popEl) {
        popEl.style.setProperty('--px', curX.toFixed(4));
        popEl.style.setProperty('--py', curY.toFixed(4));
      }
      if (Math.abs(targetX - curX) > 0.002 || Math.abs(targetY - curY) > 0.002) {
        parallaxRaf = window.requestAnimationFrame(tickParallax);
      } else {
        parallaxRaf = 0;
      }
    };

    const startParallaxRaf = () => {
      if (!parallaxRaf) {
        parallaxRaf = window.requestAnimationFrame(tickParallax);
      }
    };

    const heroEl = heroRef.current;
    const onHeroMove = (ev: PointerEvent) => {
      if (!heroEl || ev.pointerType === 'touch') return;
      const rect = heroEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((ev.clientY - rect.top) / rect.height) * 2 - 1;
      targetX = Math.max(-1, Math.min(1, nx));
      targetY = Math.max(-1, Math.min(1, ny));
      startParallaxRaf();
    };

    const onHeroLeave = () => {
      targetX = 0;
      targetY = 0;
      startParallaxRaf();
    };

    if (finePointer && !reducedMotion && heroEl) {
      heroEl.addEventListener('pointermove', onHeroMove, { passive: true });
      heroEl.addEventListener('pointerleave', onHeroLeave, { passive: true });
    }

    return () => {
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
      if (parallaxRaf) window.cancelAnimationFrame(parallaxRaf);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      if (heroEl) {
        heroEl.removeEventListener('pointermove', onHeroMove);
        heroEl.removeEventListener('pointerleave', onHeroLeave);
      }
    };
  }, [isEditor]);

  // Close mobile drawer on Escape or resize to desktop
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 820) setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const heroGhostStyle: CSSProperties | undefined =
    deko.hero.ghost && deko.hero.karakter.gambar
      ? {
          WebkitMaskImage: `url("${safeUrl(deko.hero.karakter.gambar)}")`,
          maskImage: `url("${safeUrl(deko.hero.karakter.gambar)}")`,
        }
      : undefined;

  const heroStickerResolved = resolveDecoItem(deko.hero.stiker, isMobileView);
  const heroStickerStyle = buildDecoStyle(heroStickerResolved, 6);

  return (
    <div key={isEditor ? editorEpoch : 'live'}>
      {!isEditor && <DynamicCursor />}

      <header className="site-header">
        <div className="wrap">
          <a className="brand" href="#atas" onClick={() => setMenuOpen(false)}>
            <span className="brand-mark" data-edit-text={edText('identitas.inisial')}>
              {id.inisial || 'FF'}
            </span>
            <span className="brand-name" data-edit-text={edText('identitas.nama')}>
              {id.nama}
            </span>
          </a>

          <nav className="nav" aria-label="Navigasi utama">
            {navItems.map((n) => (
              <a key={n.url} href={n.url}>
                {n.teks}
              </a>
            ))}
          </nav>

          <div className="hdr-actions">
            {id.tombolHeader && !isEmptyUrl(id.tombolHeader.url) && (
              <a className="hdr-btn" href={safeUrl(id.tombolHeader.url)} target="_blank" rel="noopener noreferrer">
                <span data-edit-text={edText('identitas.tombolHeader.teks')}>
                  {id.tombolHeader.teks}
                </span>
              </a>
            )}
            <button
              type="button"
              className="mobile-toggle"
              aria-expanded={menuOpen}
              aria-controls="mobileDrawer"
              aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? <X size={18} strokeWidth={2.4} /> : <Menu size={18} strokeWidth={2.4} />}
              <span>{menuOpen ? 'Tutup' : 'Menu'}</span>
            </button>
          </div>
        </div>

        <div id="mobileDrawer" className={`mobile-drawer ${menuOpen ? 'is-open' : ''}`}>
          <nav className="mobile-drawer-nav" aria-label="Navigasi mobile">
            {navItems.map((n) => (
              <a
                key={n.url}
                className="mobile-nav-link"
                href={n.url}
                onClick={() => setMenuOpen(false)}
              >
                <span>{n.teks}</span>
                <span>→</span>
              </a>
            ))}
            {id.tombolHeader && !isEmptyUrl(id.tombolHeader.url) && (
              <a
                className="mobile-nav-link mobile-nav-cta"
                href={safeUrl(id.tombolHeader.url)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
              >
                <span>{id.tombolHeader.teks}</span>
                <span>↗</span>
              </a>
            )}
          </nav>
        </div>
        {!isEditor && (
          <div className="scroll-progress" aria-hidden="true">
            <span className="scroll-progress-bar" ref={scrollBarRef} />
          </div>
        )}
      </header>

      <main>
        {/* ======================= PEMBUKA ======================= */}
        <section className="hero" id="atas" ref={heroRef}>
          <div className="wrap">
            <DecoExtraLayer
              items={deko.tambahan}
              section="hero"
              isEditor={isEditor}
              isMobile={isMobileView}
            />

            <div className="hero-top">
              <span className="tag solid">
                <span data-edit-text={edText('pembuka.label')}>
                  {p.label || 'Portofolio Game'}
                </span>{' '}
                / 2026
              </span>
              <span className="micro">
                <span data-edit-text={edText('identitas.lokasi')}>{id.lokasi}</span> · NO. 001 ·{' '}
                {id.inisial || 'FF'}
              </span>
            </div>

            <div className="hero-grid">
              <div className="hero-title">
                <h1 className="mega">
                  <span data-edit-text={edText('pembuka.label')}>
                    {p.label || 'Portofolio Game'}
                  </span>
                  .<span className="thin">Indie / Solo Dev — Surabaya</span>
                </h1>
              </div>

              <div className="hero-copy">
                <p className="hero-sub" data-edit-text={edText('pembuka.subjudul')}>
                  {p.subjudul}
                </p>
                <div className="hero-actions">
                  {p.tombolUtama?.teks && !isEmptyUrl(p.tombolUtama.url) && (
                    <a className="btn btn-solid" href={safeUrl(p.tombolUtama.url)}>
                      <span data-edit-text={edText('pembuka.tombolUtama.teks')}>
                        {p.tombolUtama.teks}
                      </span>
                      <span className="arw">→</span>
                    </a>
                  )}
                  {p.tombolKedua?.teks && !isEmptyUrl(p.tombolKedua.url) && (
                    <a className="btn" href={safeUrl(p.tombolKedua.url)}>
                      <span data-edit-text={edText('pembuka.tombolKedua.teks')}>
                        {p.tombolKedua.teks}
                      </span>
                      <span className="arw">→</span>
                    </a>
                  )}
                </div>

                <div className="hero-note">
                  <span className="barcode" aria-hidden="true" />
                  <span className="micro">Build 2026 · {id.lokasi} · UNESA</span>
                </div>

                <div className="hero-fill">
                  <span className="micro" style={{ color: 'var(--steel)' }}>
                    SER. {id.inisial || 'FF'}-001 · BUILD 2026.12 · ID/SBY
                  </span>
                  <div className="dots" aria-hidden="true" />
                </div>

                <div className="hero-script">
                  <span className="script">solo dev.</span>
                  <span className="micro" style={{ color: 'var(--steel)' }}>
                    Satu orang · satu mesin · nol tim
                  </span>
                </div>
              </div>

              <div className="pop" ref={popRef}>
                <span className="pop-bg" aria-hidden="true">
                  {id.inisial || 'FF'}
                </span>
                <div className="pop-panel" aria-hidden="true">
                  <div className="tex concrete" />
                  <div className="dots" />
                  <div className="dots-s" />
                  <div className="grain" />
                  <span className="ribbon">
                    <i>vol.001</i>
                    <b>MASKOT</b>
                    <i>2026</i>
                  </span>
                  <span className="scrawl">pop out!</span>
                  <span className="edition">
                    <i>EDISI</i>
                    <b>01</b>
                  </span>
                  <span className="reg r1" />
                  <span className="reg r2" />
                </div>

                <span
                  className={`pop-ghost ${deko.hero.ghost ? '' : 'is-off'}`}
                  aria-hidden="true"
                  style={heroGhostStyle}
                />

                <span className="pop-wedge w1" aria-hidden="true" />
                <span className="pop-wedge w2" aria-hidden="true" />
                <div className="pop-floor" aria-hidden="true" />

                <DecoSprite
                  item={deko.hero.karakter}
                  className="pop-char"
                  alt="Maskot utama"
                  defaultZ={4}
                  slot={isEditor ? 'hero.karakter' : undefined}
                  isMobile={isMobileView}
                />

                {heroStickerStyle && heroStickerResolved?.gambar && (
                  <span
                    className="pop-sticker"
                    style={heroStickerStyle}
                    data-deco={isEditor ? 'hero.stiker' : undefined}
                    data-has-mobile={isMobileView && deko.hero.stiker.mobile ? '1' : undefined}
                  >
                    <img
                      src={safeUrl(heroStickerResolved.gambar)}
                      alt=""
                      decoding="async"
                      onError={(ev) => {
                        ev.currentTarget.style.display = 'none';
                      }}
                    />
                  </span>
                )}

                <span className="jp" aria-hidden="true">
                  独立ゲーム
                </span>
              </div>
            </div>
          </div>
        </section>

        <div className="strip strip-ticker" aria-label="Info portofolio">
          <div className="strip-track">
            {[0, 1].map((dup) => (
              <div key={dup} className="strip-group" aria-hidden={dup === 1}>
                <span>
                  <b className="slash">//</b> {p.label || 'Portofolio'} {id.inisial || 'FF'}
                </span>
                <span className="slash">◆</span>
                <span>Build 2026 · {id.lokasi}</span>
                <span className="slash">◆</span>
                <span>Indie / Solo Dev</span>
                <span className="slash">◆</span>
                <span>{games.length} Karya Game</span>
                <span className="slash">◆</span>
                <span>Satu orang · satu mesin · nol tim</span>
                <span className="slash">◆</span>
              </div>
            ))}
          </div>
        </div>

        {data.statistik.length > 0 && (
          <div className="strip strip-stats">
            <span className="strip-stats-head">
              <b className="slash">//</b> Statistik
            </span>
            {data.statistik.map((s, idx) => (
              <span key={`${s.label}-${idx}`} className="stat-item">
                <b className="stat-num" data-edit-text={edText(`statistik.${idx}.angka`)}>
                  {s.angka}
                </b>
                <span className="stat-sep" aria-hidden="true">
                  ·
                </span>
                <span className="stat-lbl" data-edit-text={edText(`statistik.${idx}.label`)}>
                  {s.label}
                </span>
              </span>
            ))}
          </div>
        )}

        {/* ======================= DAFTAR GAME ======================= */}
        <section className="sec" id="game">
          <div className="wrap">
            <div className="deco" aria-hidden="true">
              <DecoSprite
                item={deko.game}
                className="d-game"
                defaultZ={3}
                slot={isEditor ? 'game' : undefined}
                isMobile={isMobileView}
              />
            </div>

            <DecoExtraLayer
              items={deko.tambahan}
              section="game"
              isEditor={isEditor}
              isMobile={isMobileView}
            />

            <div className="sec-head reveal">
              <div>
                <span className="kicker micro">Karya</span>
                <h2 className="h2">
                  Game yang sudah
                  <br />
                  dan sedang dibuat
                </h2>
              </div>
              <p className="lead">
                Setiap game punya ide inti yang jelas. Bisa diselesaikan tanpa panduan.
              </p>
            </div>

            {games.length > 0 ? (
              games.map((g, i) => {
                const shots = Array.isArray(g.screenshots)
                  ? g.screenshots.filter((s) => s?.gambar)
                  : [];
                const no = `0${i + 1}`;
                const links = (g.tautan || []).filter((l) => l?.teks && !isEmptyUrl(l.url));
                const hasTrailer = Boolean(g.trailer && !isEmptyUrl(g.trailer));
                const hasVideoDemo = Boolean(videoEmbed(g.videoDemo));
                const gameImgKey = `game-${i}`;

                return (
                  <article key={`${g.judul}-${i}`} className="game reveal">
                    <div
                      className={`game-media ${!isEditor ? 'is-clickable' : ''}`}
                      data-has-shots={shots.length > 0 ? '1' : undefined}
                      role={!isEditor ? 'button' : undefined}
                      tabIndex={!isEditor ? 0 : undefined}
                      aria-label={!isEditor ? `Lihat detail ${g.judul}` : undefined}
                      onClick={
                        !isEditor
                          ? () => setModalState({ idx: i, openShots: shots.length > 0 })
                          : undefined
                      }
                      onKeyDown={
                        !isEditor
                          ? (ev) => {
                              if (ev.key === 'Enter' || ev.key === ' ') {
                                ev.preventDefault();
                                setModalState({ idx: i, openShots: shots.length > 0 });
                              }
                            }
                          : undefined
                      }
                    >
                      <div
                        className="dots"
                        style={{ position: 'absolute', inset: 0, zIndex: 0, opacity: 0.22 }}
                      />
                      {g.gambar && !failedImgs[gameImgKey] ? (
                        <img
                          className={formatImageClass(g.gambar)}
                          src={safeUrl(g.gambar)}
                          alt={`${g.judul} — ${g.genre || ''}`}
                          loading="lazy"
                          decoding="async"
                          onError={() => markImgFailed(gameImgKey)}
                        />
                      ) : g.gambar && failedImgs[gameImgKey] ? (
                        <div className="dots" style={{ position: 'absolute', inset: 0 }} />
                      ) : (
                        <>
                          <div className="dots" style={{ position: 'absolute', inset: 0 }} />
                          <div className="geo">
                            <i />
                            <b>{g.judul}</b>
                          </div>
                        </>
                      )}

                      <span className="p-tag hot">
                        NO.{no} / {g.status || 'WIP'}
                      </span>
                      {shots.length > 0 && (
                        <span className="shots-badge">Gameplay · {shots.length} foto</span>
                      )}
                      <span className="big-num">{no}</span>
                      <span className="serial">
                        SER. {id.inisial || 'FF'}-{no} · 2026
                      </span>
                    </div>

                    <div className="game-body">
                      <div className="game-meta">
                        <span className="tag" data-edit-text={edText(`game.${i}.status`)}>
                          {g.status || 'Dalam Pengerjaan'}
                        </span>
                        <span className="micro">
                          <span data-edit-text={edText(`game.${i}.genre`)}>{g.genre || ''}</span>
                          {g.tahun ? (
                            <>
                              {g.genre ? ' · ' : ''}
                              <span data-edit-text={edText(`game.${i}.tahun`)}>{g.tahun}</span>
                            </>
                          ) : null}
                        </span>
                      </div>

                      <h3 className="game-title" data-edit-text={edText(`game.${i}.judul`)}>
                        {g.judul}
                      </h3>

                      <div className="game-desc-wrap">
                        <p
                          ref={(el) => {
                            descRefs.current[i] = el;
                          }}
                          className="game-desc is-clamped"
                          data-edit-text={edText(`game.${i}.deskripsi`)}
                        >
                          {g.deskripsi}
                        </p>
                        {overflowMap[i] && (
                          <button
                            type="button"
                            className="game-more"
                            tabIndex={isEditor ? -1 : undefined}
                            aria-disabled={isEditor || undefined}
                            onClick={
                              !isEditor
                                ? () => setModalState({ idx: i, openShots: false })
                                : undefined
                            }
                          >
                            + Baca selengkapnya
                          </button>
                        )}
                      </div>

                      {(shots.length > 0 || links.length > 0 || hasTrailer || hasVideoDemo) && (
                        <div className="game-links">
                          {hasVideoDemo && (
                            <button
                              type="button"
                              className="btn btn-sm btn-solid"
                              onClick={() =>
                                !isEditor && setModalState({ idx: i, openShots: false })
                              }
                            >
                              <span>▶ Video Demo</span>
                              <span className="arw">↗</span>
                            </button>
                          )}
                          {shots.length > 0 && (
                            <button
                              type="button"
                              className="btn btn-sm btn-solid"
                              onClick={() =>
                                !isEditor && setModalState({ idx: i, openShots: true })
                              }
                            >
                              <span>Gameplay ({shots.length})</span>
                              <span className="arw">↗</span>
                            </button>
                          )}
                          {links.map((l, lIdx) => (
                            <a
                              key={`${l.teks}-${lIdx}`}
                              className="btn btn-sm"
                              href={safeUrl(l.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <span>{l.teks}</span>
                              <span className="arw">→</span>
                            </a>
                          ))}
                          {hasTrailer && (
                            <a
                              className="btn btn-sm"
                              href={safeUrl(g.trailer)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <span>Trailer</span>
                              <span className="arw">↗</span>
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="empty-note reveal">
                <p>Belum ada karya yang ditampilkan.</p>
              </div>
            )}
          </div>
        </section>

        {/* ======================= TENTANG ======================= */}
        <section className="about" id="tentang">
          <div className="wrap">
            <DecoExtraLayer
              items={deko.tambahan}
              section="tentang"
              isEditor={isEditor}
              isMobile={isMobileView}
            />

            <div className="about-panel reveal">
              <span className="p-tag">Foto Studio</span>
              <div className="tex stone" />
              <div className="dots" />
              <div className="ring" />
              {t.gambar && !failedImgs['about-photo'] ? (
                <img
                  className={`pic-img ${formatImageClass(t.gambar)}`}
                  src={safeUrl(t.gambar)}
                  alt={t.judul}
                  loading="lazy"
                  decoding="async"
                  onError={() => markImgFailed('about-photo')}
                />
              ) : !t.gambar &&
                (resolveDecoItem(deko.tentang, isMobileView)?.tampil !== false) &&
                resolveDecoItem(deko.tentang, isMobileView)?.gambar &&
                !failedImgs['about-mascot'] ? (
                <img
                  className="pic-img is-png"
                  src={safeUrl(resolveDecoItem(deko.tentang, isMobileView)?.gambar)}
                  alt="Maskot"
                  loading="lazy"
                  decoding="async"
                  style={{ objectFit: 'contain' }}
                  data-deco={isEditor ? 'tentang' : undefined}
                  onError={() => markImgFailed('about-mascot')}
                />
              ) : !t.gambar && resolveDecoItem(deko.tentang, isMobileView)?.tampil === false ? (
                <div className="geo">
                  <i />
                  <b>{id.inisial || 'FF'}</b>
                </div>
              ) : (
                <div className="dots" style={{ position: 'absolute', inset: 0 }} />
              )}
              <span className="num">{id.inisial || 'FF'}</span>
            </div>

            <div className="reveal">
              <span className="kicker micro" data-edit-text={edText('tentang.label')}>
                {t.label || 'Tentang'}
              </span>
              <h2
                className="h2"
                style={{ marginBottom: '18px' }}
                data-edit-text={edText('tentang.judul')}
              >
                {t.judul}
              </h2>
              {t.paragraf.map((para, idx) => (
                <p key={idx} data-edit-text={edText(`tentang.paragraf.${idx}`)}>
                  {para}
                </p>
              ))}
              <div className="skills">
                {t.keahlian.map((skill, idx) => (
                  <span
                    key={`${skill}-${idx}`}
                    className="skill"
                    data-edit-text={edText(`tentang.keahlian.${idx}`)}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ======================= GALERI ======================= */}
        {tampilGaleri && (
          <section className="sec" id="galeri">
            <div className="wrap">
              <div className="deco" aria-hidden="true">
                <DecoSprite
                  item={deko.galeri}
                  className="d-galeri"
                  defaultZ={3}
                  slot={isEditor ? 'galeri' : undefined}
                  isMobile={isMobileView}
                />
              </div>

              <DecoExtraLayer
                items={deko.tambahan}
                section="galeri"
                isEditor={isEditor}
                isMobile={isMobileView}
              />

              <div className="sec-head reveal">
                <div>
                  <span className="kicker micro" data-edit-text={edText('galeri.label')}>
                    {gal.label || 'Galeri'}
                  </span>
                  <h2 className="h2" data-edit-text={edText('galeri.judul')}>
                    {gal.judul}
                  </h2>
                </div>
                <p className="lead" data-edit-text={edText('galeri.keterangan')}>
                  {gal.keterangan}
                </p>
              </div>

              <div className={`sheet ${galItems.length === 1 ? 'solo' : ''}`}>
                {galItems.map((it, idx) => {
                  const src = safeUrl(it.gambar);
                  const label = it.judul + (it.dari ? ` — ${it.dari}` : '');
                  const galKey = `galeri-${idx}`;
                  return (
                    <figure key={`${it.judul}-${idx}`} className="cell reveal" style={{ margin: 0 }}>
                      <div className="dots" />
                      {src !== '#' && !failedImgs[galKey] ? (
                        <a
                          href={src}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ display: 'block', height: '100%' }}
                        >
                          <img
                            className={formatImageClass(it.gambar)}
                            src={src}
                            alt={label}
                            loading="lazy"
                            decoding="async"
                            onError={() => markImgFailed(galKey)}
                          />
                        </a>
                      ) : src !== '#' && failedImgs[galKey] ? (
                        <div className="dots" style={{ position: 'absolute', inset: 0 }} />
                      ) : (
                        <>
                          <div className="dots" style={{ position: 'absolute', inset: 0 }} />
                          <div className="geo">
                            <i />
                            <b>{it.judul || '—'}</b>
                          </div>
                        </>
                      )}
                      <figcaption className="cap">{label}</figcaption>
                    </figure>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* ======================= KONTAK ======================= */}
        <section className="sec" id="kontak">
          <div className="wrap">
            <div className="deco" aria-hidden="true">
              {deko.kontak.map((it, idx) => (
                <DecoSprite
                  key={`kontak-deco-${idx}`}
                  item={it}
                  className={idx === 0 ? 'd-kontak' : 'd-trembling'}
                  defaultZ={3}
                  slot={isEditor ? `kontak.${idx}` : undefined}
                  isMobile={isMobileView}
                />
              ))}
            </div>

            <DecoExtraLayer
              items={deko.tambahan}
              section="kontak"
              isEditor={isEditor}
              isMobile={isMobileView}
            />

            <div className="contact-panel reveal">
              <div className="contact-main">
                <span className="kicker micro" data-edit-text={edText('kontak.label')}>
                  {k.label || 'Kontak'}
                </span>
                <h2
                  className="h2"
                  style={{ marginBottom: '14px' }}
                  data-edit-text={edText('kontak.judul')}
                >
                  {k.judul}
                </h2>
                <p data-edit-text={edText('kontak.deskripsi')}>{k.deskripsi}</p>
                {k.tombol?.teks && !isEmptyUrl(k.tombol.url) && (
                  <a className="btn btn-solid" href={safeUrl(k.tombol.url)} target="_blank" rel="noopener noreferrer">
                    <span data-edit-text={edText('kontak.tombol.teks')}>{k.tombol.teks}</span>
                    <span className="arw">→</span>
                  </a>
                )}
                <div className="barcode" aria-hidden="true" />
              </div>

              <div className="contact-side">
                {activeSosial.length > 0 ? (
                  activeSosial.map((l) => (
                    <a
                      key={l.teks}
                      href={safeUrl(l.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>{l.teks}</span>
                      <span>↗</span>
                    </a>
                  ))
                ) : (
                  <div className="side-meta">
                    <span className="micro">// Channels</span>
                    <a href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(id.email)}`} target="_blank" rel="noopener noreferrer">
                      <span>Email</span>
                      <span>↗</span>
                    </a>
                    <div className="side-note micro">
                      Isi tautan sosial di content.js bagian kontak untuk menambah kanal.
                    </div>
                  </div>
                )}

                <div className="side-foot">
                  <span className="micro">Lokasi · {id.lokasi}</span>
                  <span className="micro">Respon · 1–2 hari</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap">
          <span data-edit-text={edText('footer')}>{data.footer}</span>
          <a href="#atas">Kembali ke atas ↑</a>
        </div>
      </footer>

      <GameModal
        game={modalState ? games[modalState.idx] ?? null : null}
        gameIndex={modalState ? modalState.idx : 0}
        initialOpenShots={modalState ? modalState.openShots : false}
        onClose={() => setModalState(null)}
      />
    </div>
  );
}
