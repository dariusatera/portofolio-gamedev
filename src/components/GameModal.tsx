import { useEffect, useMemo, useRef, useState } from 'react';
import { GameItem, isEmptyUrl, safeUrl, videoEmbed } from '../data/portfolioData';

interface ModalSlide {
  gambar: string;
  judul: string;
  tag: string;
}

interface GameModalProps {
  game: GameItem | null;
  gameIndex: number;
  initialOpenShots: boolean;
  onClose: () => void;
}

export function GameModal({ game, gameIndex, initialOpenShots, onClose }: GameModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  const slides: ModalSlide[] = useMemo(() => {
    if (!game) return [];
    const list: ModalSlide[] = [];
    if (game.gambar) {
      list.push({
        gambar: game.gambar,
        judul: `Cover — ${game.judul}`,
        tag: game.status || 'WIP',
      });
    }
    if (Array.isArray(game.screenshots)) {
      game.screenshots.forEach((s, idx) => {
        if (s?.gambar) {
          list.push({
            gambar: s.gambar,
            judul: s.judul || `Gameplay #${idx + 1}`,
            tag: `GAMEPLAY #${idx + 1}`,
          });
        }
      });
    }
    return list;
  }, [game]);

  useEffect(() => {
    if (!game) return;
    const startIdx = initialOpenShots && game.gambar && slides.length > 1 ? 1 : 0;
    setSlideIdx(startIdx);
    setVideoPlaying(false);
    setPosterFailed(false);
  }, [game, initialOpenShots, slides.length]);

  useEffect(() => {
    if (!game) {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 20);

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        onClose();
      } else if (ev.key === 'ArrowLeft' && slides.length > 1) {
        setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length);
      } else if (ev.key === 'ArrowRight' && slides.length > 1) {
        setSlideIdx((prev) => (prev + 1) % slides.length);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [game, onClose, slides.length]);

  if (!game) return null;

  const no = `0${gameIndex + 1}`;
  const currentSlide = slides[slideIdx] || slides[0];
  const gameplayCount = slides.length > 0 && game.gambar ? slides.length - 1 : slides.length;

  const externalLinks = (game.tautan || []).filter((l) => l?.teks && !isEmptyUrl(l.url));
  const hasTrailer = Boolean(game.trailer && !isEmptyUrl(game.trailer));

  const video = videoEmbed(game.videoDemo);
  const videoPosterSrc =
    video && !posterFailed && video.poster ? video.poster : game.gambar ? safeUrl(game.gambar) : '';
  const videoOriginal = String(game.videoDemo ?? '').trim();
  const showVideoLink = /^https?:\/\//i.test(videoOriginal);
  const videoLinkLabel =
    video?.jenis === 'youtube'
      ? 'Buka di YouTube ↗'
      : video?.jenis === 'file'
        ? 'Buka file video ↗'
        : 'Buka di Google Drive ↗';

  return (
    <div
      className="gmodal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gmodalTitle"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      <div className="gmodal-box">
        <div className="gmodal-bar">
          <span>
            <b className="slash">//</b> Dossier Karya · NO.{no}
            {gameplayCount > 0 ? ` · ${gameplayCount} Gameplay` : ''}
          </span>
          <button
            ref={closeBtnRef}
            type="button"
            className="gmodal-close"
            onClick={onClose}
            aria-label="Tutup dossier game"
          >
            Tutup ✕
          </button>
        </div>

        <div className="gmodal-grid">
          <div className="gmodal-left">
            <div className="gmodal-media">
              <div className="dots" style={{ position: 'absolute', inset: 0, zIndex: 0, opacity: 0.18 }} />
              {currentSlide ? (
                <>
                  <img
                    src={safeUrl(currentSlide.gambar)}
                    alt={currentSlide.judul}
                    decoding="async"
                  />
                  <span className="p-tag hot">
                    NO.{no} / {currentSlide.tag}
                  </span>
                </>
              ) : (
                <>
                  <div className="geo">
                    <i />
                    <b>{game.judul}</b>
                  </div>
                  <span className="p-tag hot">
                    NO.{no} / {game.status || 'WIP'}
                  </span>
                </>
              )}

              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    className="gmodal-nav prev"
                    aria-label="Gambar sebelumnya"
                    onClick={() => setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    className="gmodal-nav next"
                    aria-label="Gambar berikutnya"
                    onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
                  >
                    ›
                  </button>
                </>
              )}
            </div>

            {currentSlide && (
              <div className="gmodal-cap">
                <span className="gmodal-cap-text">
                  {slideIdx + 1}/{slides.length} · {currentSlide.judul}
                </span>
                <a
                  className="gmodal-cap-link"
                  href={safeUrl(currentSlide.gambar)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Ukuran penuh ↗
                </a>
              </div>
            )}

            {slides.length > 1 && (
              <div className="gmodal-thumbs">
                {slides.map((s, si) => (
                  <button
                    key={`${s.judul}-${si}`}
                    type="button"
                    className={`gmodal-thumb ${si === slideIdx ? 'is-active' : ''}`}
                    aria-label={`Lihat ${s.judul}`}
                    onClick={() => setSlideIdx(si)}
                  >
                    <img src={safeUrl(s.gambar)} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="gmodal-body">
            <div className="game-meta">
              <span className="tag">{game.status || 'Dalam Pengerjaan'}</span>
              <span className="micro">
                {game.genre || ''}
                {game.tahun ? `${game.genre ? ' · ' : ''}${game.tahun}` : ''}
              </span>
            </div>

            <h3 className="game-title" id="gmodalTitle">
              {game.judul}
            </h3>

            <p className="gmodal-desc">{game.deskripsi}</p>

            {video && (
              <div className="gmodal-video">
                <span className="micro">// Video Demo</span>
                <div className="gmodal-video-box">
                  {videoPlaying ? (
                    video.jenis === 'file' ? (
                      <video
                        src={video.src}
                        poster={videoPosterSrc || undefined}
                        controls
                        autoPlay
                        playsInline
                        preload="metadata"
                      />
                    ) : (
                      <iframe
                        src={video.src}
                        title={`Video demo ${game.judul}`}
                        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                        allowFullScreen
                        referrerPolicy="strict-origin-when-cross-origin"
                      />
                    )
                  ) : (
                    <button
                      type="button"
                      className="gmodal-video-poster"
                      onClick={() => setVideoPlaying(true)}
                      aria-label={`Putar video demo ${game.judul}`}
                    >
                      {videoPosterSrc && (
                        <img
                          src={videoPosterSrc}
                          alt=""
                          decoding="async"
                          onError={() => setPosterFailed(true)}
                        />
                      )}
                      <span className="gmodal-video-play" aria-hidden="true">
                        ▶
                      </span>
                      <span className="gmodal-video-cap">Putar Video Demo</span>
                    </button>
                  )}
                </div>
                {showVideoLink && (
                  <a
                    className="gmodal-video-link"
                    href={safeUrl(videoOriginal)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {videoLinkLabel}
                  </a>
                )}
              </div>
            )}

            {(externalLinks.length > 0 || hasTrailer) && (
              <div className="game-links">
                {externalLinks.map((l, idx) => (
                  <a
                    key={`${l.teks}-${idx}`}
                    className="btn btn-sm"
                    href={safeUrl(l.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>{l.teks}</span>
                    <span className="arw">↗</span>
                  </a>
                ))}
                {hasTrailer && (
                  <a
                    className="btn btn-sm"
                    href={safeUrl(game.trailer)}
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
        </div>
      </div>
    </div>
  );
}
