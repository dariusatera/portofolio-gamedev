import { useEffect, useRef, useState } from 'react';

type CursorMode = 'default' | 'pointer' | 'media' | 'text';

interface Ripple {
  id: number;
  x: number;
  y: number;
  dark: boolean;
}

const DARK_SURFACE_SELECTOR =
  '.site-header, .strip, .about, .contact-side, .site-footer, .gmodal-bar, .gmodal-left, .mobile-drawer';

const POINTER_SELECTOR =
  'a, button, [role="button"], .btn, .hdr-btn, .skill, .contact-side a, .gmodal-thumb, .mobile-toggle';

const MAGNETIC_SELECTOR = '.btn, .hdr-btn, .gmodal-close, .mobile-toggle';

const MEDIA_SELECTOR = '.game-media, .about-panel, .pop, .cell, .gmodal-media';

const TEXT_SELECTOR = 'h1, h2, h3, p, .mega, .game-desc, .gmodal-desc';

export function DynamicCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState<CursorMode>('default');
  const [mediaLabel, setMediaLabel] = useState('INSPECT');
  const [darkSurface, setDarkSurface] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const pipRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const echoRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);

  const pointerPos = useRef({ x: -120, y: -120 });
  const framePos = useRef({ x: -120, y: -120 });
  const echoPos = useRef({ x: -120, y: -120 });
  const stretchState = useRef({ angle: 0, sx: 1, sy: 1 });
  const magneticElRef = useRef<HTMLElement | null>(null);
  const rippleIdRef = useRef(0);
  const modeRef = useRef<CursorMode>('default');
  const pressedRef = useRef(false);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    pressedRef.current = pressed;
  }, [pressed]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const evaluate = () => {
      const ok = pointerQuery.matches && !motionQuery.matches;
      if (!ok) {
        setEnabled(false);
        setVisible(false);
        document.documentElement.classList.remove('has-dynamic-cursor');
      }
      return ok;
    };

    evaluate();

    const resetMagnetic = () => {
      if (magneticElRef.current) {
        magneticElRef.current.style.transform = '';
        magneticElRef.current = null;
      }
    };

    const detectContext = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return;

      const isDark = Boolean(target.closest(DARK_SURFACE_SELECTOR));
      setDarkSurface(isDark);

      const explicitCursor = target.closest('[data-cursor]') as HTMLElement | null;
      if (explicitCursor) {
        const type = explicitCursor.dataset.cursor as CursorMode | undefined;
        if (type === 'media' || type === 'pointer' || type === 'text' || type === 'default') {
          setMode(type);
          if (explicitCursor.dataset.cursorLabel) {
            setMediaLabel(explicitCursor.dataset.cursorLabel);
          }
          return;
        }
      }

      const pointerHit = target.closest(POINTER_SELECTOR);
      const mediaHit = target.closest(MEDIA_SELECTOR);

      // Media frame takes precedence for clickable game-media cards unless hovering a nested button
      if (mediaHit && (!pointerHit || pointerHit === mediaHit)) {
        setMode('media');
        if (mediaHit.classList.contains('game-media')) {
          setMediaLabel(mediaHit.hasAttribute('data-has-shots') ? 'GAMEPLAY ↗' : 'DOSSIER ↗');
        } else if (mediaHit.classList.contains('pop')) {
          setMediaLabel('MASKOT 01');
        } else if (mediaHit.classList.contains('about-panel')) {
          setMediaLabel('PROFIL');
        } else {
          setMediaLabel('ZOOM ↗');
        }
        return;
      }

      if (pointerHit) {
        setMode('pointer');
        return;
      }

      if (target.closest(TEXT_SELECTOR)) {
        setMode('text');
        return;
      }

      setMode('default');
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse') {
        setEnabled(false);
        setVisible(false);
        document.documentElement.classList.remove('has-dynamic-cursor');
        resetMagnetic();
        return;
      }

      if (!evaluate()) return;

      if (!document.documentElement.classList.contains('has-dynamic-cursor')) {
        document.documentElement.classList.add('has-dynamic-cursor');
        framePos.current = { x: ev.clientX, y: ev.clientY };
        echoPos.current = { x: ev.clientX, y: ev.clientY };
      }

      setEnabled(true);
      setVisible(true);
      pointerPos.current = { x: ev.clientX, y: ev.clientY };

      detectContext(ev.target);

      // Subtle magnetic pull on interactive buttons (desktop only)
      const targetEl = ev.target instanceof Element ? (ev.target.closest(MAGNETIC_SELECTOR) as HTMLElement | null) : null;
      if (targetEl !== magneticElRef.current) {
        resetMagnetic();
        magneticElRef.current = targetEl;
      }
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = Math.max(-6, Math.min(6, (ev.clientX - cx) * 0.14));
        const dy = Math.max(-5, Math.min(5, (ev.clientY - cy) * 0.16));
        targetEl.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
      }
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse' || !evaluate()) return;
      setPressed(true);
      const id = ++rippleIdRef.current;
      const targetDark =
        ev.target instanceof Element ? Boolean(ev.target.closest(DARK_SURFACE_SELECTOR)) : false;
      setRipples((prev) => [...prev.slice(-3), { id, x: ev.clientX, y: ev.clientY, dark: targetDark }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 480);
    };

    const onPointerUp = () => setPressed(false);

    const onTouchStart = () => {
      setEnabled(false);
      setVisible(false);
      document.documentElement.classList.remove('has-dynamic-cursor');
      resetMagnetic();
    };

    const onMouseLeave = () => {
      setVisible(false);
      resetMagnetic();
    };

    let rafId = 0;
    const renderLoop = () => {
      const px = pointerPos.current.x;
      const py = pointerPos.current.y;

      const fx = framePos.current.x;
      const fy = framePos.current.y;
      const vx = px - fx;
      const vy = py - fy;

      const nextFx = fx + vx * 0.18;
      const nextFy = fy + vy * 0.18;
      framePos.current = { x: nextFx, y: nextFy };

      const ex = echoPos.current.x;
      const ey = echoPos.current.y;
      const nextEx = ex + (px - ex) * 0.095;
      const nextEy = ey + (py - ey) * 0.095;
      echoPos.current = { x: nextEx, y: nextEy };

      const speed = Math.hypot(vx, vy);
      const targetAngle = speed > 2.2 ? (Math.atan2(vy, vx) * 180) / Math.PI : stretchState.current.angle;
      const squeeze = modeRef.current === 'default' || modeRef.current === 'pointer' ? Math.min(0.28, speed * 0.008) : 0;
      const sx = 1 + squeeze;
      const sy = 1 - squeeze * 0.45;
      stretchState.current = { angle: targetAngle, sx, sy };

      if (pipRef.current) {
        pipRef.current.style.transform = `translate3d(${px}px, ${py}px, 0)${pressedRef.current ? ' scale(0.75)' : ''}`;
      }
      if (frameRef.current) {
        const rotCss =
          modeRef.current === 'pointer'
            ? `rotate(45deg) scale(${pressedRef.current ? 0.86 : 1})`
            : speed > 2.5 && modeRef.current === 'default'
              ? `rotate(${targetAngle.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`
              : `scale(${pressedRef.current ? 0.88 : 1})`;
        frameRef.current.style.transform = `translate3d(${nextFx}px, ${nextFy}px, 0) translate(-50%, -50%) ${rotCss}`;
      }
      if (echoRef.current) {
        echoRef.current.style.transform = `translate3d(${nextEx}px, ${nextEy}px, 0) translate(-50%, -50%)`;
        echoRef.current.style.opacity = speed > 6 && modeRef.current !== 'text' ? String(Math.min(0.45, speed * 0.015)) : '0';
      }
      if (labelRef.current) {
        labelRef.current.style.transform = `translate3d(${nextFx}px, ${nextFy + 40}px, 0) translate(-50%, 0)`;
      }

      rafId = window.requestAnimationFrame(renderLoop);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    pointerQuery.addEventListener('change', evaluate);
    motionQuery.addEventListener('change', evaluate);
    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('mouseleave', onMouseLeave);
      pointerQuery.removeEventListener('change', evaluate);
      motionQuery.removeEventListener('change', evaluate);
      document.documentElement.classList.remove('has-dynamic-cursor');
      resetMagnetic();
    };
  }, []);

  if (!enabled) return null;

  const polarityCls = darkSurface ? 'is-dark-surface' : '';
  const visibleCls = visible ? 'is-visible' : '';
  const pressedCls = pressed ? 'is-pressed' : '';

  return (
    <div className={`dyn-cursor-layer ${visibleCls} ${polarityCls}`} aria-hidden="true">
      {/* Trailing kinetic echo */}
      <div ref={echoRef} className="dyn-cursor-echo" />

      {/* Outer spring registration reticle */}
      <div
        ref={frameRef}
        className={`dyn-cursor-frame mode-${mode} ${pressedCls}`}
      >
        <span className="brk tl" />
        <span className="brk tr" />
        <span className="brk bl" />
        <span className="brk br" />
      </div>

      {/* Zero-lag inner precision pip */}
      <div ref={pipRef} className={`dyn-cursor-pip mode-${mode} ${pressedCls}`} />

      {/* Context label when inspecting media */}
      <div ref={labelRef} className={`dyn-cursor-label ${mode === 'media' ? 'is-shown' : ''}`}>
        {mediaLabel}
      </div>

      {/* Click shockwaves */}
      {ripples.map((r) => (
        <span
          key={r.id}
          className={`dyn-cursor-ripple ${r.dark ? 'is-dark' : ''}`}
          style={{ left: `${r.x}px`, top: `${r.y}px` }}
        />
      ))}
    </div>
  );
}
