import React from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { CursorMetrics, EditorTab, LanguageId } from '../types';
import { LANGUAGE_OPTIONS } from '../utils/languages';
import { BUILTIN_FONTS } from '../utils/fonts';

interface StatusBarProps {
  activeTab: EditorTab | null;
  metrics: CursorMetrics;
  fontFamily: string;
  systemFonts: string[];
  fontSize: number;
  liveWpm: number;
  onChangeLanguage: (lang: LanguageId) => void;
  onChangeFontFamily: (fontId: string) => void;
  onChangeFontSize: (size: number) => void;
  onGotoLine: () => void;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  activeTab,
  metrics,
  fontFamily,
  systemFonts,
  fontSize,
  liveWpm,
  onChangeLanguage,
  onChangeFontFamily,
  onChangeFontSize,
  onGotoLine,
}) => {
  return (
    <footer className="dn-statusbar">
      <div className="dn-status-left">
        <span className="dn-status-path" title={activeTab?.filePath ?? 'Rascunho não salvo em disco'}>
          {activeTab?.filePath ?? 'Rascunho local (Ctrl+S para salvar em arquivo)'}
        </span>
      </div>

      <div className="dn-status-right">
        {liveWpm > 0 && (
          <span className="dn-status-item wpm">{liveWpm} WPM</span>
        )}
        <button className="dn-status-btn" onClick={onGotoLine} title="Ir para Linha (Ctrl+G)">
          Ln {metrics.line}, Col {metrics.col}
          {metrics.selectionLength > 0 ? ` (${metrics.selectionLength} sel)` : ''}
        </button>
        <span className="dn-status-item">
          {metrics.words} palavras · {metrics.chars} chars
        </span>
        <span className="dn-status-item">UTF-8</span>

        <select
          className="dn-font-select"
          value={fontFamily}
          onChange={(e) => onChangeFontFamily(e.target.value)}
          title="Escolher fonte (Estilo do Jogo ou qualquer fonte instalada no sistema)"
        >
          <optgroup label="Fontes Kira Note++">
            {BUILTIN_FONTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </optgroup>
          <optgroup label={`Fontes do Sistema (${systemFonts.length})`}>
            {systemFonts.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </optgroup>
        </select>

        <div className="dn-status-zoom">
          <button
            title="Diminuir fonte"
            onClick={() => onChangeFontSize(Math.max(11, fontSize - 1))}
          >
            <ZoomOut size={12} />
          </button>
          <span>{fontSize}px</span>
          <button
            title="Aumentar fonte"
            onClick={() => onChangeFontSize(Math.min(30, fontSize + 1))}
          >
            <ZoomIn size={12} />
          </button>
        </div>

        <select
          className="dn-lang-select"
          value={activeTab?.language ?? 'plaintext'}
          onChange={(e) => onChangeLanguage(e.target.value as LanguageId)}
          title="Linguagem de realce de sintaxe"
        >
          {LANGUAGE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    </footer>
  );
};
