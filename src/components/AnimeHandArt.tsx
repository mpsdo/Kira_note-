import React from 'react';

interface AnimeHandArtProps {
  tool: 'pen' | 'eraser';
  isActive: boolean;
  isDarkTheme: boolean;
  strokeImpulse: number; // 0..1
  scrubPhase: number; // radians for eraser scrubbing
  dramaIntensity: number; // 0..1
}

/**
 * High-precision cel-shaded anime hand for Kira Note++.
 * IMPORTANT: The exact contact point (pen nib OR eraser rubbing corner)
 * is anchored at SVG coordinate (0, 0) using viewBox="-40 -40 380 300".
 * The container aligns (0, 0) directly over the editor's active caret!
 */
export const AnimeHandArt: React.FC<AnimeHandArtProps> = ({
  tool,
  isActive,
  isDarkTheme,
  strokeImpulse,
  scrubPhase,
  dramaIntensity,
}) => {
  const skinBase = '#ece8ef';
  const skinShadow = '#c5c7d6';
  const skinDeepShadow = '#989db2';
  const lineColor = '#12131a';
  const sleeveDark = '#181a22';
  const sleeveShadow = '#0c0d12';
  const cuffWhite = '#f4f6fb';
  const cuffShadow = '#cfd5e3';

  const penFlex = tool === 'pen' ? strokeImpulse * 2.2 : 0;
  const eraserTilt = tool === 'eraser' && isActive ? Math.sin(scrubPhase) * 6.5 : 0;
  const glowColor = isDarkTheme ? 'rgba(230, 57, 70, 0.55)' : 'rgba(139, 0, 0, 0.28)';

  return (
    <svg
      width="340"
      height="268"
      viewBox="-40 -40 340 268"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        overflow: 'visible',
        filter:
          dramaIntensity > 0.35 && isActive
            ? `drop-shadow(0 8px 18px rgba(0,0,0,0.42)) drop-shadow(0 0 ${Math.round(dramaIntensity * 14)}px ${glowColor})`
            : 'drop-shadow(0 10px 16px rgba(0,0,0,0.34))',
      }}
    >
      <defs>
        <linearGradient id="dn-pen-body" x1="0" y1="0" x2="180" y2="-60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1f232e" />
          <stop offset="45%" stopColor="#353b4a" />
          <stop offset="55%" stopColor="#12141c" />
          <stop offset="100%" stopColor="#262b38" />
        </linearGradient>
        <linearGradient id="dn-pen-metal" x1="0" y1="0" x2="36" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e8edf7" />
          <stop offset="50%" stopColor="#8f98ab" />
          <stop offset="100%" stopColor="#f8fafc" />
        </linearGradient>
        <linearGradient id="dn-eraser-sleeve" x1="12" y1="-10" x2="78" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e40af" />
          <stop offset="55%" stopColor="#1d4ed8" />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>
        <linearGradient id="dn-eraser-rubber" x1="0" y1="0" x2="34" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="70%" stopColor="#f1efe9" />
          <stop offset="100%" stopColor="#d8d3c8" />
        </linearGradient>
        <linearGradient id="dn-sleeve-grad" x1="175" y1="80" x2="310" y2="210" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={sleeveDark} />
          <stop offset="100%" stopColor={sleeveShadow} />
        </linearGradient>
      </defs>

      {tool === 'pen' ? (
        /* ==================== ANIME HAND WITH MECHANICAL PEN ==================== */
        <g transform={`translate(0, 0) rotate(${-penFlex * 0.9})`}>
          {/* Contact ink glow right at (0,0) when actively writing */}
          {isActive && (
            <circle
              cx="0"
              cy="0"
              r={3.5 + strokeImpulse * 4}
              fill={isDarkTheme ? 'rgba(230, 57, 70, 0.55)' : 'rgba(20, 15, 15, 0.25)'}
            />
          )}

          {/* Back tucked fingers (ring & pinky) */}
          <g>
            {/* Pinky */}
            <path
              d="M72 86 C60 95, 58 112, 74 118 C92 125, 124 126, 152 122 L156 96 Z"
              fill={skinDeepShadow}
              stroke={lineColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Ring finger */}
            <path
              d="M62 66 C48 76, 48 94, 66 102 C88 112, 126 112, 158 104 L160 76 Z"
              fill={skinShadow}
              stroke={lineColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </g>

          {/* Middle finger supporting beneath the pen */}
          <path
            d="M44 40 C30 46, 26 62, 42 72 C62 84, 108 88, 154 84 L164 52 C122 50, 74 42, 44 40 Z"
            fill={skinBase}
            stroke={lineColor}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M36 58 C56 72, 102 78, 152 74 L154 84 C108 88, 62 84, 42 72 C33 66, 33 61, 36 58 Z"
            fill={skinShadow}
          />

          {/* Sleek Mechanical Pen (Kira Note++ style) — Nib EXACTLY at (0,0) */}
          <g transform={`translate(0, ${penFlex * 0.4})`}>
            {/* Fine lead/ink nib tip */}
            <polygon points="0,0 11,-3 8,5" fill="#0d0e13" />
            {/* Metallic silver cone */}
            <polygon
              points="7,-1.8 32,-12 26,6 5,2.8"
              fill="url(#dn-pen-metal)"
              stroke={lineColor}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Pen collar ring */}
            <path d="M29,-11 L35,-13.5 L29,5.5 L24,6.5 Z" fill="#cbd5e1" stroke={lineColor} strokeWidth="1.8" />
            {/* Main dark glossy barrel extending diagonally up-right */}
            <path
              d="M32,-12 L182,-74 C187,-76 193,-72 195,-67 C197,-62 194,-56 189,-54 L28,6 Z"
              fill="url(#dn-pen-body)"
              stroke={lineColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Specular anime highlight streak along pen */}
            <path
              d="M42,-12 L176,-68"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {/* Silver pocket clip */}
            <path
              d="M126,-52 L178,-74 L182,-68 L136,-49 C133,-47 128,-48 126,-52 Z"
              fill="#d8e0ef"
              stroke={lineColor}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Crimson metallic accent band */}
            <path d="M168,-69 L174,-71.5 L181,-52 L175,-49.5 Z" fill="#c1121f" stroke={lineColor} strokeWidth="1.4" />
            {/* Clicker top */}
            <path
              d="M191,-69 L203,-74 C206,-75 209,-73 210,-70 C211,-67 209,-64 206,-63 L194,-58 Z"
              fill="#b8c2d4"
              stroke={lineColor}
              strokeWidth="2"
            />
          </g>

          {/* Back of hand + Wrist */}
          <path
            d="M94 20 C122 10, 162 22, 198 48 L234 78 L186 146 L142 126 C112 112, 86 84, 82 52 Z"
            fill={skinBase}
            stroke={lineColor}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Cel-shading shadow plane across lower back of hand */}
          <path
            d="M108 66 C134 74, 168 88, 194 114 L186 146 L142 126 C120 114, 102 96, 94 74 Z"
            fill={skinShadow}
          />
          {/* Knuckle tendons (manga detail lines) */}
          <path d="M126 36 C144 42, 162 50, 178 62" stroke={skinDeepShadow} strokeWidth="2" strokeLinecap="round" />
          <path d="M118 52 C136 58, 154 68, 170 80" stroke={skinDeepShadow} strokeWidth="1.8" strokeLinecap="round" />

          {/* Index finger curving firmly over the pen barrel */}
          <path
            d="M36 6 C46 -8, 68 -14, 94 -6 C116 1, 134 14, 148 28 L128 48 C112 34, 94 22, 74 16 C58 12, 46 16, 38 22 C31 27, 29 14, 36 6 Z"
            fill={skinBase}
            stroke={lineColor}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Index finger shadow & knuckle crease */}
          <path
            d="M42 14 C54 10, 72 10, 92 17 C108 23, 120 32, 132 42 L126 48 C112 34, 94 22, 74 16 C58 12, 48 16, 40 21 Z"
            fill={skinShadow}
          />
          <path d="M74 -6 C71 1, 70 7, 72 12" stroke={lineColor} strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
          {/* Fingernail */}
          <path d="M36 8 C41 4, 47 5, 48 10 C44 13, 39 13, 36 8 Z" fill="#ffffff" stroke={lineColor} strokeWidth="1.2" opacity="0.85" />

          {/* Thumb pressing left/front of pen barrel */}
          <path
            d="M54 22 C66 15, 86 18, 104 34 C118 46, 128 66, 122 82 C112 88, 96 86, 84 74 C72 62, 62 50, 50 40 C44 34, 46 26, 54 22 Z"
            fill={skinBase}
            stroke={lineColor}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M54 38 C68 50, 82 64, 98 76 C108 82, 118 82, 122 76 C120 84, 106 88, 92 80 C76 70, 62 54, 49 40 Z"
            fill={skinShadow}
          />
          <path d="M52 24 C58 21, 64 23, 66 28 C61 32, 55 32, 51 28 Z" fill="#ffffff" stroke={lineColor} strokeWidth="1.2" opacity="0.8" />

          {/* White Dress Shirt Cuff */}
          <path
            d="M210 62 L248 92 L202 164 L166 134 Z"
            fill={cuffWhite}
            stroke={lineColor}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M188 118 L224 148 L202 164 L166 134 Z" fill={cuffShadow} />
          {/* Cuff button */}
          <circle cx="212" cy="128" r="3.4" fill="#d4dae6" stroke={lineColor} strokeWidth="1.5" />

          {/* Dark Suit Jacket Sleeve (Light Yagami style) */}
          <path
            d="M232 76 L310 136 L264 224 L188 158 Z"
            fill="url(#dn-sleeve-grad)"
            stroke={lineColor}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Sharp anime sleeve fold highlights */}
          <path d="M244 96 L296 138" stroke="#2c3142" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M222 128 L278 176" stroke="#08090d" strokeWidth="4" strokeLinecap="round" />
        </g>
      ) : (
        /* ==================== ANIME HAND WITH ERASER ("BORRACHINHA") ==================== */
        <g transform={`translate(0, 0) rotate(${eraserTilt})`}>
          {/* Dynamic anime scrub motion-blur arcs right around (0,0) */}
          {isActive && (
            <g opacity="0.85">
              <path
                d="M-22 6 C-12 14, 12 14, 24 4"
                stroke={isDarkTheme ? '#f8fafc' : '#475569'}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray="8 6"
              />
              <path
                d="M-28 -4 C-14 4, 8 4, 18 -8"
                stroke={isDarkTheme ? '#60a5fa' : '#1d4ed8'}
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.7"
              />
              <path
                d="M-16 14 C-4 20, 14 18, 28 10"
                stroke={isDarkTheme ? '#fda4af' : '#dc2626'}
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity="0.65"
              />
            </g>
          )}

          {/* Back curled fingers */}
          <path
            d="M78 78 C66 90, 68 108, 86 114 C106 120, 134 118, 158 110 L158 84 Z"
            fill={skinDeepShadow}
            stroke={lineColor}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M66 58 C54 70, 56 88, 74 96 C96 105, 132 104, 160 94 L160 66 Z"
            fill={skinShadow}
            stroke={lineColor}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />

          {/* Classic Two-Tone School Eraser ("Borrachinha") — Rubbing corner at (0,0)! */}
          <g transform="rotate(-14)">
            {/* Soft white rubber tip touching (0,0) */}
            <path
              d="M0 0 C-2 -8, 4 -16, 12 -18 L34 -20 L38 14 L12 16 C4 16, 1 9, 0 0 Z"
              fill="url(#dn-eraser-rubber)"
              stroke={lineColor}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* Slight worn beveled bottom edge shading */}
            <path d="M2 5 L34 6 L37 14 L12 16 C5 16, 2 11, 2 5 Z" fill="#d9d4c7" />
            {/* Protective blue paper sleeve */}
            <path
              d="M32 -21 L76 -23 L80 13 L36 15 Z"
              fill="url(#dn-eraser-sleeve)"
              stroke={lineColor}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* White & crimson stripe on sleeve */}
            <path d="M40 -21 L47 -21.5 L51 14.2 L44 14.6 Z" fill="#f8fafc" opacity="0.92" />
            <path d="M48 -21.5 L52 -21.7 L56 14 L52 14.2 Z" fill="#e63946" />
            {/* Classic pink/red rear rubber end */}
            <path
              d="M76 -23 L96 -24 C101 -24, 105 -20, 106 -15 L108 4 C108 9, 105 12, 100 12 L80 13 Z"
              fill="#f472b6"
              stroke={lineColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M79 4 L106 3 L107 7 C107 10, 104 12, 100 12 L80 13 Z" fill="#db2777" opacity="0.55" />
          </g>

          {/* Back of hand + Wrist */}
          <path
            d="M84 12 C116 4, 158 18, 194 46 L230 78 L182 146 L138 122 C108 106, 82 78, 76 46 Z"
            fill={skinBase}
            stroke={lineColor}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M104 62 C132 72, 164 88, 190 114 L182 146 L138 122 C116 108, 98 88, 90 68 Z"
            fill={skinShadow}
          />
          <path d="M122 32 C142 38, 160 48, 176 60" stroke={skinDeepShadow} strokeWidth="2" strokeLinecap="round" />

          {/* Index finger pressing firmly down on top of the eraser */}
          <path
            d="M28 -18 C42 -28, 72 -28, 102 -12 C122 -2, 138 12, 148 26 L124 42 C108 26, 90 14, 68 6 C50 0, 36 2, 26 -2 C19 -5, 20 -13, 28 -18 Z"
            fill={skinBase}
            stroke={lineColor}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M32 -6 C48 -4, 68 -1, 90 9 C106 17, 118 27, 128 38 L124 42 C108 26, 90 14, 68 6 C50 0, 36 2, 26 -2 Z"
            fill={skinShadow}
          />
          <path d="M27 -15 C33 -19, 40 -17, 41 -11 C36 -8, 30 -9, 27 -15 Z" fill="#ffffff" stroke={lineColor} strokeWidth="1.2" opacity="0.85" />

          {/* Thumb gripping front side of the eraser */}
          <path
            d="M42 12 C56 4, 80 8, 100 24 C116 38, 126 58, 118 74 C108 82, 92 78, 78 66 C64 52, 54 40, 40 30 C34 25, 35 16, 42 12 Z"
            fill={skinBase}
            stroke={lineColor}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M44 28 C58 40, 74 56, 92 68 C104 75, 114 75, 118 69 C114 78, 100 81, 86 72 C70 62, 56 46, 40 30 Z"
            fill={skinShadow}
          />
          <path d="M41 15 C47 12, 54 14, 55 19 C50 23, 44 22, 40 19 Z" fill="#ffffff" stroke={lineColor} strokeWidth="1.2" opacity="0.8" />

          {/* White Dress Shirt Cuff */}
          <path
            d="M206 60 L244 90 L198 162 L162 132 Z"
            fill={cuffWhite}
            stroke={lineColor}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M184 116 L220 146 L198 162 L162 132 Z" fill={cuffShadow} />
          <circle cx="208" cy="126" r="3.4" fill="#d4dae6" stroke={lineColor} strokeWidth="1.5" />

          {/* Dark Suit Jacket Sleeve */}
          <path
            d="M228 74 L306 134 L260 222 L184 156 Z"
            fill="url(#dn-sleeve-grad)"
            stroke={lineColor}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M240 94 L292 136" stroke="#2c3142" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M218 126 L274 174" stroke="#08090d" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};
