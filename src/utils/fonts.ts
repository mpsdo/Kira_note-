export interface FontPreset {
  id: string;
  label: string;
  cssFamily: string;
  lineHeightRatio: number;
  category: 'kira' | 'code';
}

export const BUILTIN_FONTS: FontPreset[] = [
  {
    id: 'preset:kira-game',
    label: 'Kira Caderno (Estilo do Jogo)',
    cssFamily: "'Architects Daughter', 'Caveat', 'Segoe Print', cursive",
    lineHeightRatio: 1.65,
    category: 'kira',
  },
  {
    id: 'preset:kira-marker',
    label: 'Kira Marker (Traço Forte)',
    cssFamily: "'Permanent Marker', 'Architects Daughter', cursive",
    lineHeightRatio: 1.72,
    category: 'kira',
  },
  {
    id: 'preset:kira-script',
    label: 'Kira Manuscrita (Caveat)',
    cssFamily: "'Caveat', 'Segoe Print', cursive",
    lineHeightRatio: 1.5,
    category: 'kira',
  },
  {
    id: 'preset:serif',
    label: 'Gótica / Serif Clássico',
    cssFamily: "'Cormorant Garamond', Georgia, serif",
    lineHeightRatio: 1.58,
    category: 'kira',
  },
  {
    id: 'preset:mono',
    label: 'Código Mono (JetBrains Mono)',
    cssFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace",
    lineHeightRatio: 1.65,
    category: 'code',
  },
];

export const FALLBACK_SYSTEM_FONTS: string[] = [
  'Arial',
  'Calibri',
  'Cambria',
  'Cascadia Code',
  'Comic Sans MS',
  'Consolas',
  'Courier New',
  'DejaVu Sans',
  'DejaVu Sans Mono',
  'Fira Code',
  'Georgia',
  'Impact',
  'Liberation Mono',
  'Liberation Sans',
  'Noto Sans',
  'Segoe Print',
  'Segoe UI',
  'Tahoma',
  'Times New Roman',
  'Ubuntu',
  'Ubuntu Mono',
  'Verdana',
];

export function resolveFontSpec(fontId: string): { cssFamily: string; lineHeightRatio: number; label: string } {
  const preset = BUILTIN_FONTS.find((f) => f.id === fontId);
  if (preset) {
    return {
      cssFamily: preset.cssFamily,
      lineHeightRatio: preset.lineHeightRatio,
      label: preset.label,
    };
  }
  // Any Windows system font name (sanitized & quoted)
  const safeName = fontId.replace(/['"\\]/g, '').trim() || 'Consolas';
  return {
    cssFamily: `'${safeName}', 'Segoe UI', sans-serif`,
    lineHeightRatio: 1.65,
    label: safeName,
  };
}
