import React, { useEffect, useState } from 'react';
import { X, GripHorizontal } from 'lucide-react';
import { ActionEvent } from '../types';
import { AnimeHandArt } from './AnimeHandArt';

interface CinemaStageProps {
  visible: boolean;
  currentLineText: string;
  previousLines: string[];
  latestEvent: ActionEvent | null;
  liveWpm: number;
  onClose: () => void;
}

/**
 * Classic Kira Note++ theatrical close-up notebook stage!
 * Displays the angled parchment page with dramatic anime spotlight,
 * handwritten real-time mirror of what you're typing/erasing, and the
 * zoomed-in anime hand writing or scrubbing with the borrachinha.
 */
export const CinemaStage: React.FC<CinemaStageProps> = ({
  visible,
  currentLineText,
  previousLines,
  latestEvent,
  liveWpm,
  onClose,
}) => {
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [pulse, setPulse] = useState(0);
  const [scrubPhase, setScrubPhase] = useState(0);
  const [isActive, setIsActive] = useState(false);

  // Draggable position
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragOrigin, setDragOrigin] = useState({ mx: 0, my: 0, px: 0, py: 0 });

  useEffect(() => {
    if (!latestEvent || latestEvent.type === 'save') return;
    setIsActive(true);
    if (latestEvent.type === 'erase') {
      setTool('eraser');
      setScrubPhase((p) => p + 1.8);
    } else {
      setTool('pen');
      setPulse(1);
    }
    const t = window.setTimeout(() => setPulse(0), 120);
    const idle = window.setTimeout(() => setIsActive(false), 1200);
    return () => {
      clearTimeout(t);
      clearTimeout(idle);
    };
  }, [latestEvent]);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      setPos({
        x: dragOrigin.px + (e.clientX - dragOrigin.mx),
        y: dragOrigin.py + (e.clientY - dragOrigin.my),
      });
    };
    const onUp = () => setDragging(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [dragging, dragOrigin]);

  if (!visible) return null;

  const trimmedCurrent = currentLineText.slice(-24);
  const paddedPrev = [
    ...Array(Math.max(0, 3 - previousLines.slice(-3).length)).fill(''),
    ...previousLines.slice(-3),
  ];
  const handOffsetX = Math.min(265, 34 + trimmedCurrent.length * 9.2);
  const shakeX = isActive && liveWpm > 45 ? Math.sin(scrubPhase * 9 + pulse * 6) * 2.5 : 0;
  const shakeY = isActive && liveWpm > 45 ? Math.cos(scrubPhase * 7 + pulse * 5) * 1.8 : 0;

  return (
    <div
      className="dn-cinema-stage"
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
      }}
    >
      <div
        className="dn-cinema-header"
        onMouseDown={(e) => {
          setDragging(true);
          setDragOrigin({ mx: e.clientX, my: e.clientY, px: pos.x, py: pos.y });
        }}
      >
        <div className="dn-cinema-title">
          <GripHorizontal size={14} />
          <span>PALCO KIRA NOTE++</span>
        </div>
        <button className="dn-cinema-close" onClick={onClose} title="Fechar Palco Cinema">
          <X size={14} />
        </button>
      </div>

      <div
        className={`dn-cinema-viewport ${liveWpm > 55 && isActive ? 'intense' : ''}`}
        style={{
          transform: `translate(${shakeX.toFixed(1)}px, ${shakeY.toFixed(1)}px)`,
        }}
      >
        {/* Angled Parchment Notebook Page */}
        <div className="dn-cinema-paper">
          <div className="dn-cinema-lines">
            {paddedPrev.map((line, i) => (
              <div key={i} className="dn-cinema-line faded">
                {line.slice(-26) || '\u00A0'}
              </div>
            ))}
            <div className="dn-cinema-line current">
              <span>{trimmedCurrent || '\u00A0'}</span>
              <span className="dn-cinema-caret" />
            </div>
          </div>

          {/* Zoomed-in Anime Hand writing/erasing on the stage */}
          <div
            className="dn-cinema-hand"
            style={{
              left: `${handOffsetX}px`,
              top: '138px',
              transform: `scale(0.68) rotate(${tool === 'eraser' ? Math.sin(scrubPhase) * 9 : -pulse * 4}deg)`,
            }}
          >
            <div style={{ transform: 'translate(-40px, -40px)' }}>
              <AnimeHandArt
                tool={tool}
                isActive={isActive}
                isDarkTheme={false}
                strokeImpulse={pulse}
                scrubPhase={scrubPhase}
                dramaIntensity={Math.min(1, liveWpm / 80)}
              />
            </div>
          </div>
        </div>

        {/* Dramatic anime dark vignette */}
        <div className="dn-cinema-vignette" />
        <div className="dn-cinema-badge">
          {tool === 'eraser' ? 'APAGANDO COM BORRACHINHA' : isActive ? 'ESCREVENDO...' : 'AGUARDANDO...'}
        </div>
      </div>
    </div>
  );
};
