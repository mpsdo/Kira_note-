import React, { useEffect, useRef, useState } from 'react';
import { Radio, Tv, EyeOff, Volume2, X } from 'lucide-react';

interface LofiGirlPlayerProps {
  active: boolean;
  volume: number; // 0..1
  onStop: () => void;
}

// Official Lofi Girl 24/7 YouTube Live Radio ("lofi hip hop radio - beats to relax/study to")
const LOFI_GIRL_VIDEO_ID = 'jfKfPfyJRdk';

export const LofiGirlPlayer: React.FC<LofiGirlPlayerProps> = ({
  active,
  volume,
  onStop,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [showVideo, setShowVideo] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const sendYTCommand = (func: string, args: unknown[] = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        JSON.stringify({
          event: 'command',
          func,
          args,
        }),
        '*'
      );
    } catch {
      // ignore
    }
  };

  // Sync volume whenever slider moves or player loads
  useEffect(() => {
    if (!active || !loaded) return;
    const ytVol = Math.round(Math.max(0, Math.min(1, volume)) * 100);
    sendYTCommand('setVolume', [ytVol]);
    if (ytVol > 0) {
      sendYTCommand('unMute');
    }
  }, [active, loaded, volume]);

  // Apply initial volume shortly after iframe finishes bootstrapping YouTube API
  useEffect(() => {
    if (!active || !loaded) return;
    const ytVol = Math.round(Math.max(0, Math.min(1, volume)) * 100);
    const t1 = window.setTimeout(() => {
      sendYTCommand('setVolume', [ytVol]);
      sendYTCommand('playVideo');
    }, 900);
    const t2 = window.setTimeout(() => {
      sendYTCommand('setVolume', [ytVol]);
    }, 2400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [active, loaded, volume]);

  if (!active) return null;

  const embedUrl = `https://www.youtube.com/embed/${LOFI_GIRL_VIDEO_ID}?autoplay=1&enablejsapi=1&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3`;

  return (
    <div className={`dn-lofigirl-dock ${showVideo ? 'expanded' : ''}`}>
      <div className="dn-lofigirl-bar">
        <span className="dn-live-dot" />
        <Radio size={13} className="dn-lofigirl-icon" />
        <span className="dn-lofigirl-name">Lofi Girl · Rádio 24h</span>
        <span className="dn-lofigirl-vol">
          <Volume2 size={11} />
          {Math.round(volume * 100)}%
        </span>
        <button
          className="dn-lofigirl-btn"
          onClick={() => setShowVideo((v) => !v)}
          title={showVideo ? 'Ocultar vídeo (manter só o áudio)' : 'Mostrar mini-vídeo da Lofi Girl'}
        >
          {showVideo ? <EyeOff size={13} /> : <Tv size={13} />}
        </button>
        <button
          className="dn-lofigirl-btn"
          onClick={onStop}
          title="Desligar rádio Lofi Girl"
        >
          <X size={13} />
        </button>
      </div>

      {/* Keep iframe mounted continuously so toggling video visibility NEVER interrupts audio */}
      <div className={`dn-lofigirl-frame-wrap ${showVideo ? 'visible' : 'hidden-audio'}`}>
        <iframe
          ref={iframeRef}
          src={embedUrl}
          title="Lofi Girl — beats to relax/study to"
          allow="autoplay; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => setLoaded(true)}
        />
      </div>
    </div>
  );
};
