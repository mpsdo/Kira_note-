import React, { useEffect, useRef, useState } from 'react';
import { ActionEvent, AppSettings } from '../types';
import { AnimeHandArt } from './AnimeHandArt';

interface HandAnimationOverlayProps {
  containerRef: React.RefObject<HTMLDivElement>;
  latestEvent: ActionEvent | null;
  settings: AppSettings;
  liveWpm: number;
  liveCombo: number;
}

interface Particle {
  kind: 'ink' | 'crumb' | 'dust' | 'ring';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
  color: string;
}

interface StrikeLine {
  x1: number;
  x2: number;
  y: number;
  progress: number; // 0..1 sweep
  life: number; // 1..0 fade
}

export const HandAnimationOverlay: React.FC<HandAnimationOverlayProps> = ({
  containerRef,
  latestEvent,
  settings,
  liveWpm,
  liveCombo,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const handWrapperRef = useRef<HTMLDivElement | null>(null);

  const [activeTool, setActiveTool] = useState<'pen' | 'eraser'>('pen');
  const [isHandActive, setIsHandActive] = useState(false);
  const [strokeImpulse, setStrokeImpulse] = useState(0);
  const [scrubPhase, setScrubPhase] = useState(0);
  const [saveStampTime, setSaveStampTime] = useState(0);

  const stateRef = useRef({
    targetX: 220,
    targetY: 160,
    currentX: 220,
    currentY: 160,
    hasEverPositioned: false,
    lastActionTime: 0,
    tool: 'pen' as 'pen' | 'eraser',
    eraseUntil: 0,
    strokeTimer: 0,
    strokeDir: 1,
    liftTimer: 0,
    particles: [] as Particle[],
    strikes: [] as StrikeLine[],
    activeStrike: null as { x1: number; x2: number; y: number; startTime: number; duration: number } | null,
    intensity: 0,
    shakeX: 0,
    shakeY: 0,
  });

  const isDarkTheme = settings.theme !== 'kiranote-paper';
  const showCursorHand = settings.handMode === 'cursor' || settings.handMode === 'both';

  // React to incoming editor typing / erasing / saving events
  useEffect(() => {
    if (!latestEvent) return;
    const s = stateRef.current;
    const now = performance.now();

    if (latestEvent.type === 'save') {
      setSaveStampTime(now);
      // Spawn dramatic crimson seal ink burst in bottom-right
      const container = containerRef.current;
      if (container) {
        const rect = container.getBoundingClientRect();
        const sx = rect.width - 115;
        const sy = rect.height - 90;
        for (let i = 0; i < 18; i++) {
          const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
          const spd = 1.6 + Math.random() * 3.8;
          s.particles.push({
            kind: 'ink',
            x: sx,
            y: sy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            size: 2.2 + Math.random() * 3.2,
            rotation: 0,
            vRot: 0,
            life: 1,
            maxLife: 0.75 + Math.random() * 0.4,
            color: '#c1121f',
          });
        }
      }
      return;
    }

    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const localX = Math.max(24, Math.min(rect.width - 24, latestEvent.x - rect.left));
    const localY = Math.max(24, Math.min(rect.height - 24, latestEvent.y - rect.top));

    if (!s.hasEverPositioned) {
      s.currentX = localX;
      s.currentY = localY;
      s.hasEverPositioned = true;
    }

    s.targetX = localX;
    s.targetY = localY;
    s.lastActionTime = now;
    setIsHandActive(true);

    const dramaMult =
      settings.dramaLevel === 'kira-max' ? 1.45 : settings.dramaLevel === 'normal' ? 1.0 : 0.45;
    s.intensity = Math.min(1, (latestEvent.wpm / 95) * dramaMult);

    if (latestEvent.type === 'strike') {
      s.tool = 'pen';
      setActiveTool('pen');
      const endLocalX = latestEvent.endX
        ? Math.max(localX + 40, Math.min(rect.width - 20, latestEvent.endX - rect.left))
        : Math.min(rect.width - 24, localX + 180);

      s.currentX = localX;
      s.currentY = localY;
      s.targetX = endLocalX;
      s.targetY = localY;
      s.activeStrike = {
        x1: localX,
        x2: endLocalX,
        y: localY,
        startTime: now,
        duration: 240,
      };
      s.strikes.push({
        x1: localX,
        x2: endLocalX,
        y: localY,
        progress: 0,
        life: 1,
      });

      // Spawn crimson ink sparks along the strike line
      for (let i = 0; i < 14; i++) {
        const t = i / 13;
        const px = localX + (endLocalX - localX) * t;
        s.particles.push({
          kind: 'ink',
          x: px,
          y: localY + (Math.random() - 0.5) * 4,
          vx: 1.5 + Math.random() * 2.5,
          vy: (Math.random() - 0.5) * 3.2,
          size: 1.8 + Math.random() * 2.4,
          rotation: 0,
          vRot: 0,
          life: 1,
          maxLife: 0.45 + Math.random() * 0.25,
          color: '#d92638',
        });
      }
      return;
    }

    if (latestEvent.type === 'erase') {
      s.tool = 'eraser';
      s.eraseUntil = now + 520;
      setActiveTool('eraser');

      // Spawn realistic eraser crumbs ("farelos de borracha") + smudge dust!
      if (settings.eraserCrumbs) {
        const crumbCount = Math.min(12, 5 + Math.floor(dramaMult * 3));
        for (let i = 0; i < crumbCount; i++) {
          const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.85;
          const speed = 1.2 + Math.random() * 3.4;
          s.particles.push({
            kind: 'crumb',
            x: localX + (Math.random() - 0.5) * 14,
            y: localY + (Math.random() - 0.5) * 8,
            vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 1.6,
            vy: Math.sin(angle) * speed - 0.8,
            size: 2.2 + Math.random() * 3.6,
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.35,
            life: 1,
            maxLife: 0.75 + Math.random() * 0.65,
            color: i % 4 === 0 ? '#d6d3d1' : '#fafaf9',
          });
        }
        // Soft dust puff
        for (let i = 0; i < 3; i++) {
          s.particles.push({
            kind: 'dust',
            x: localX + (Math.random() - 0.5) * 16,
            y: localY + (Math.random() - 0.5) * 8,
            vx: (Math.random() - 0.5) * 1.2,
            vy: -0.4 - Math.random() * 0.7,
            size: 10 + Math.random() * 12,
            rotation: 0,
            vRot: 0,
            life: 1,
            maxLife: 0.45 + Math.random() * 0.25,
            color: isDarkTheme ? 'rgba(226,232,240,0.16)' : 'rgba(120,113,108,0.18)',
          });
        }
      }
    } else if (latestEvent.type === 'newline') {
      s.tool = 'pen';
      setActiveTool('pen');
      s.liftTimer = 1;
      s.strokeTimer = 0.6;
    } else {
      // 'write'
      s.tool = 'pen';
      setActiveTool('pen');
      s.strokeTimer = 1;
      s.strokeDir = -s.strokeDir;

      // Ink droplets & micro-ring at pen nib
      const inkColor = isDarkTheme
        ? latestEvent.combo > 18
          ? '#ff4d5a'
          : '#e2e8f0'
        : latestEvent.combo > 25 && settings.dramaLevel === 'kira-max'
          ? '#8b0000'
          : '#171514';

      const dropCount = Math.round(2 + dramaMult * 2.5);
      for (let i = 0; i < dropCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.8 + Math.random() * (2.1 + s.intensity * 2.2);
        s.particles.push({
          kind: 'ink',
          x: localX,
          y: localY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.5,
          size: 1.4 + Math.random() * 2.2,
          rotation: 0,
          vRot: 0,
          life: 1,
          maxLife: 0.32 + Math.random() * 0.28,
          color: inkColor,
        });
      }

      if (settings.dramaLevel !== 'subtle') {
        s.particles.push({
          kind: 'ring',
          x: localX,
          y: localY,
          vx: 0,
          vy: 0,
          size: 3,
          rotation: 0,
          vRot: 0,
          life: 1,
          maxLife: 0.28,
          color: isDarkTheme ? 'rgba(230, 57, 70, 0.5)' : 'rgba(139, 0, 0, 0.26)',
        });
      }
    }
  }, [latestEvent, containerRef, isDarkTheme, settings.dramaLevel, settings.eraserCrumbs]);

  // 60fps animation & canvas particle loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiSyncCounter = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const s = stateRef.current;

      const idleMs = now - s.lastActionTime;
      const isErasingActive = s.tool === 'eraser' && now < s.eraseUntil;
      const isTypingActive = idleMs < 1400;

      // Decay timers
      s.strokeTimer = Math.max(0, s.strokeTimer - dt * 5.8);
      s.liftTimer = Math.max(0, s.liftTimer - dt * 3.8);
      if (idleMs > 600) {
        s.intensity = Math.max(0, s.intensity - dt * 0.6);
      }

      // Smooth spring tracking toward cursor (or sweeping across line during pen strike!)
      if (s.activeStrike) {
        const elapsed = now - s.activeStrike.startTime;
        const t = Math.min(1, elapsed / s.activeStrike.duration);
        const eased = 1 - Math.pow(1 - t, 3);
        s.currentX = s.activeStrike.x1 + (s.activeStrike.x2 - s.activeStrike.x1) * eased;
        s.currentY = s.activeStrike.y + Math.sin(t * Math.PI) * -3;
        if (t >= 1) {
          s.activeStrike = null;
        }
      } else {
        const followRate = Math.min(1, dt * 24);
        s.currentX += (s.targetX - s.currentX) * followRate;
        s.currentY += (s.targetY - s.currentY) * followRate;
      }

      // Compute pen writing stroke OR eraser scrubbing offset
      let animOffsetX = 0;
      let animOffsetY = 0;
      let animRotate = 0;
      let scalePop = 1;

      if (isErasingActive) {
        const phase = now * 0.044;
        animOffsetX = Math.sin(phase) * 13;
        animOffsetY = Math.cos(phase * 2) * 3.5;
        animRotate = Math.sin(phase) * 7.5;
        scalePop = 1.03;
      } else if (s.strokeTimer > 0) {
        // Calligraphic micro-stroke motion
        const p = s.strokeTimer;
        animOffsetX = Math.sin(p * Math.PI * 2) * 4.5 * s.strokeDir;
        animOffsetY = -Math.sin(p * Math.PI) * 5.5 + (1 - p) * 2;
        animRotate = Math.sin(p * Math.PI) * -4.2;
      } else if (s.liftTimer > 0) {
        animOffsetY = -Math.sin(s.liftTimer * Math.PI) * 22;
        animRotate = -Math.sin(s.liftTimer * Math.PI) * 9;
      }

      // Idle parking offset so hand gets out of the way when reading
      const parkProgress = Math.max(0, Math.min(1, (idleMs - 1500) / 900));
      const parkX = parkProgress * 44;
      const parkY = parkProgress * 34;
      const computedOpacity = showCursorHand && s.hasEverPositioned
        ? settings.handOpacity * (1 - parkProgress * 0.82)
        : 0;

      // Apply DOM transform directly at 60fps without triggering React re-renders
      if (handWrapperRef.current) {
        const finalX = s.currentX + animOffsetX + parkX;
        const finalY = s.currentY + animOffsetY + parkY;
        const finalScale = settings.handScale * scalePop;
        handWrapperRef.current.style.transform = `translate3d(${finalX.toFixed(1)}px, ${finalY.toFixed(1)}px, 0) scale(${finalScale.toFixed(3)}) rotate(${animRotate.toFixed(2)}deg)`;
        handWrapperRef.current.style.opacity = computedOpacity.toFixed(3);
      }

      // Throttle lightweight React state syncs for SVG internal details
      uiSyncCounter++;
      if (uiSyncCounter % 3 === 0) {
        setStrokeImpulse(s.strokeTimer);
        if (isErasingActive) {
          setScrubPhase(now * 0.044);
        }
        if (!isTypingActive && !isErasingActive && idleMs > 1800) {
          setIsHandActive(false);
        }
      }

      // Draw Canvas Particles & Manga Speed-Lines
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (canvas && container) {
        const dpr = window.devicePixelRatio || 1;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);

          // 1. Manga Speed Lines around viewport perimeter when typing fast!
          const dramaThreshold =
            settings.dramaLevel === 'kira-max' ? 0.14 : settings.dramaLevel === 'normal' ? 0.32 : 0.99;
          if (s.intensity > dramaThreshold && idleMs < 900) {
            const strength = Math.min(1, (s.intensity - dramaThreshold) / (1 - dramaThreshold));
            const lineCount = Math.floor(24 + strength * 42);
            const cx = w * 0.5;
            const cy = h * 0.5;
            const maxR = Math.hypot(cx, cy) * 1.05;
            const innerR = Math.min(w, h) * (0.44 - strength * 0.08);
            const seed = Math.floor(now / 55);

            ctx.save();
            for (let i = 0; i < lineCount; i++) {
              const pseudo = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
              const frac = pseudo - Math.floor(pseudo);
              const angle = (i / lineCount) * Math.PI * 2 + frac * 0.18;
              const r0 = innerR + frac * 90;
              const alpha = (0.06 + strength * 0.22) * (0.5 + frac * 0.5);
              ctx.strokeStyle = isDarkTheme
                ? `rgba(230, 57, 70, ${alpha.toFixed(3)})`
                : `rgba(25, 20, 18, ${(alpha * 0.9).toFixed(3)})`;
              ctx.lineWidth = 1 + frac * 2.2;
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
              ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
              ctx.stroke();
            }
            ctx.restore();
          }

          // 1.5 Dramatic Pen Strike-Through Slash Lines (when checking off tasks!)
          const aliveStrikes: StrikeLine[] = [];
          for (const st of s.strikes) {
            st.progress = Math.min(1, st.progress + dt * 5.2);
            if (st.progress >= 1) {
              st.life -= dt * 1.4;
            }
            if (st.life <= 0) continue;
            const curX2 = st.x1 + (st.x2 - st.x1) * st.progress;
            ctx.save();
            ctx.globalAlpha = Math.min(0.92, st.life);
            ctx.strokeStyle = '#d92638';
            ctx.lineWidth = 3.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(st.x1, st.y);
            ctx.lineTo(curX2, st.y - 1.5);
            ctx.stroke();
            ctx.restore();
            aliveStrikes.push(st);
          }
          s.strikes = aliveStrikes;

          // 2. Update & Draw Particles (Ink, Eraser Crumbs, Dust, Rings)
          const alive: Particle[] = [];
          for (const p of s.particles) {
            p.life -= dt / p.maxLife;
            if (p.life <= 0) continue;

            if (p.kind === 'crumb') {
              p.vy += 10.5 * dt; // gravity pulling rubber shavings down
              p.vx *= 0.97;
              p.x += p.vx;
              p.y += p.vy;
              p.rotation += p.vRot;

              ctx.save();
              ctx.translate(p.x, p.y);
              ctx.rotate(p.rotation);
              ctx.globalAlpha = Math.min(1, p.life * 1.4);
              ctx.fillStyle = p.color;
              ctx.strokeStyle = 'rgba(0,0,0,0.28)';
              ctx.lineWidth = 0.7;
              // Curled little eraser shaving pill shape
              ctx.beginPath();
              ctx.ellipse(0, 0, p.size * 1.25, p.size * 0.58, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            } else if (p.kind === 'dust') {
              p.x += p.vx;
              p.y += p.vy;
              p.size += dt * 16;
              ctx.save();
              ctx.globalAlpha = p.life * 0.7;
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            } else if (p.kind === 'ink') {
              p.vy += 4.2 * dt;
              p.vx *= 0.94;
              p.x += p.vx;
              p.y += p.vy;
              ctx.save();
              ctx.globalAlpha = Math.min(1, p.life * 1.3);
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.size * (0.4 + p.life * 0.6), 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            } else if (p.kind === 'ring') {
              p.size += dt * 62;
              ctx.save();
              ctx.globalAlpha = p.life * 0.85;
              ctx.strokeStyle = p.color;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
            alive.push(p);
          }
          s.particles = alive;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [containerRef, isDarkTheme, settings.dramaLevel, settings.handOpacity, settings.handScale, showCursorHand]);

  const showStamp = saveStampTime > 0 && performance.now() - saveStampTime < 1750;
  useEffect(() => {
    if (!saveStampTime) return;
    const t = window.setTimeout(() => setSaveStampTime(0), 1750);
    return () => clearTimeout(t);
  }, [saveStampTime]);

  return (
    <div className="dn-overlay-root" aria-hidden="true">
      {/* Dramatic Vignette that intensifies with typing speed */}
      <div
        className="dn-drama-vignette"
        style={{
          opacity:
            settings.dramaLevel === 'subtle'
              ? 0
              : Math.min(0.65, (liveWpm / 110) * (settings.dramaLevel === 'kira-max' ? 0.8 : 0.45)),
        }}
      />

      {/* 60fps Particle + Speed Lines Canvas */}
      <canvas ref={canvasRef} className="dn-particle-canvas" />

      {/* Direct-on-Cursor Articulated Anime Hand (origin anchored at exact tip 0,0!) */}
      {showCursorHand && (
        <div
          ref={handWrapperRef}
          className="dn-hand-anchor"
          style={{
            opacity: 0,
          }}
        >
          {/* Shift SVG so viewBox (-40,-40) puts SVG (0,0) right at anchor (0,0) */}
          <div style={{ transform: 'translate(-40px, -40px)' }}>
            <AnimeHandArt
              tool={activeTool}
              isActive={isHandActive}
              isDarkTheme={isDarkTheme}
              strokeImpulse={strokeImpulse}
              scrubPhase={scrubPhase}
              dramaIntensity={Math.min(1, liveWpm / 90)}
            />
          </div>
        </div>
      )}

      {/* Compact Live Tool & Kira Combo HUD (top-right, pointer-events: none) */}
      {settings.handMode !== 'off' && (
        <div className={`dn-combo-hud ${isHandActive ? 'active' : ''}`}>
          <span className={`dn-tool-pill ${activeTool === 'eraser' ? 'eraser' : 'pen'}`}>
            {activeTool === 'eraser' ? 'BORRACHINHA' : 'CANETA'}
          </span>
          {liveWpm > 5 && (
            <span className="dn-wpm-pill">
              <strong>{liveWpm}</strong> WPM
            </span>
          )}
          {liveCombo >= 8 && settings.dramaLevel !== 'subtle' && (
            <span className={`dn-streak-pill ${liveCombo >= 30 ? 'kira' : ''}`}>
              {liveCombo}x {liveCombo >= 30 ? 'KIRA' : 'COMBO'}
            </span>
          )}
        </div>
      )}

      {/* Crimson Japanese Hanko Save Stamp ("SALVO • 記録") */}
      {showStamp && (
        <div className="dn-save-stamp">
          <div className="dn-save-stamp-inner">
            <span className="dn-stamp-jp">記録</span>
            <span className="dn-stamp-pt">SALVO</span>
          </div>
        </div>
      )}
    </div>
  );
};
