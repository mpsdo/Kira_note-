import React from 'react';
import {
  FilePlus2,
  FolderOpen,
  Save,
  SaveAll,
  Search,
  Undo2,
  Redo2,
  PanelLeft,
  WrapText,
  Volume2,
  VolumeX,
  Music,
  SlidersHorizontal,
  BookOpen,
  Moon,
  Sparkles,
  Minus,
  Square,
  Copy,
  X,
  Feather,
  Clapperboard,
  ListChecks,
  ArrowUpCircle,
  Loader2,
} from 'lucide-react';
import { AppSettings, HandDisplayMode, MusicTrackId, ThemeId } from '../types';
import { MUSIC_TRACKS } from '../audio/soundEngine';

export interface UpdateUIState {
  currentVersion: string;
  latestVersion: string | null;
  hasUpdate: boolean;
  checking: boolean;
  stage: 'idle' | 'downloading' | 'installing' | 'done' | 'error';
  percent: number;
  error: string | null;
}

interface TitleBarProps {
  settings: AppSettings;
  isMaximized: boolean;
  isElectron: boolean;
  hasDirtyTabs: boolean;
  activeTabDirty: boolean;
  updateState: UpdateUIState;
  onInstallUpdate: () => void;
  onNewTab: () => void;
  onOpenFile: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onSaveAll: () => void;
  onSearch: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleChecklist: () => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onToggleSettingsDrawer: () => void;
  onWindowMinimize: () => void;
  onWindowMaximize: () => void;
  onWindowClose: () => void;
}

const THEME_CYCLE: { id: ThemeId; label: string }[] = [
  { id: 'kiranote-paper', label: 'Caderno' },
  { id: 'shinigami-dark', label: 'Shinigami' },
  { id: 'tokyo-midnight', label: 'Tóquio' },
];

const HAND_MODE_CYCLE: { id: HandDisplayMode; label: string }[] = [
  { id: 'cursor', label: 'Mão no Cursor' },
  { id: 'both', label: 'Cursor + Cinema' },
  { id: 'cinema', label: 'Só Cinema' },
  { id: 'off', label: 'Animação Off' },
];

export const TitleBar: React.FC<TitleBarProps> = ({
  settings,
  isMaximized,
  isElectron,
  hasDirtyTabs,
  activeTabDirty,
  updateState,
  onInstallUpdate,
  onNewTab,
  onOpenFile,
  onSave,
  onSaveAs,
  onSaveAll,
  onSearch,
  onUndo,
  onRedo,
  onToggleChecklist,
  onUpdateSettings,
  onToggleSettingsDrawer,
  onWindowMinimize,
  onWindowMaximize,
  onWindowClose,
}) => {
  const cycleTheme = () => {
    const idx = THEME_CYCLE.findIndex((t) => t.id === settings.theme);
    const next = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length];
    onUpdateSettings({ theme: next.id });
  };

  const cycleHandMode = () => {
    const idx = HAND_MODE_CYCLE.findIndex((m) => m.id === settings.handMode);
    const next = HAND_MODE_CYCLE[(idx + 1) % HAND_MODE_CYCLE.length];
    onUpdateSettings({ handMode: next.id });
  };

  const currentThemeLabel = THEME_CYCLE.find((t) => t.id === settings.theme)?.label ?? 'Caderno';
  const currentHandLabel = HAND_MODE_CYCLE.find((m) => m.id === settings.handMode)?.label ?? 'Mão';

  return (
    <header className="dn-titlebar">
      <div className="dn-titlebar-left">
        <div className="dn-brand" title="Kira Note++ — Editor de Notas & Código">
          <Feather size={16} className="dn-brand-icon" />
          <span className="dn-brand-text">KIRA NOTE</span>
          <span className="dn-brand-plus">++</span>
        </div>

        <div className="dn-toolbar-divider" />

        <div className="dn-toolbar-group">
          <button
            className={`dn-tb-btn ${settings.showSidebar ? 'active' : ''}`}
            onClick={() => onUpdateSettings({ showSidebar: !settings.showSidebar })}
            title="Alternar Explorador de Arquivos (Ctrl+B)"
          >
            <PanelLeft size={15} />
          </button>
          <button className="dn-tb-btn" onClick={onNewTab} title="Nova Aba (Ctrl+N)">
            <FilePlus2 size={15} />
          </button>
          <button className="dn-tb-btn" onClick={onOpenFile} title="Abrir Arquivo (Ctrl+O)">
            <FolderOpen size={15} />
          </button>
          <button
            className={`dn-tb-btn ${activeTabDirty ? 'highlight-save' : ''}`}
            onClick={onSave}
            title="Salvar (Ctrl+S)"
          >
            <Save size={15} />
          </button>
          <button
            className="dn-tb-btn"
            onClick={onSaveAs}
            title="Salvar Como... (Ctrl+Shift+S)"
          >
            <span className="dn-tb-mini-label">Como</span>
          </button>
          <button
            className={`dn-tb-btn ${hasDirtyTabs ? 'highlight-save' : ''}`}
            onClick={onSaveAll}
            title="Salvar Tudo (Ctrl+Alt+S)"
          >
            <SaveAll size={15} />
          </button>
        </div>

        <div className="dn-toolbar-divider" />

        <div className="dn-toolbar-group">
          <button className="dn-tb-btn" onClick={onUndo} title="Desfazer (Ctrl+Z)">
            <Undo2 size={15} />
          </button>
          <button className="dn-tb-btn" onClick={onRedo} title="Refazer (Ctrl+Y)">
            <Redo2 size={15} />
          </button>
          <button className="dn-tb-btn" onClick={onSearch} title="Localizar e Substituir (Ctrl+F)">
            <Search size={15} />
          </button>
          <button
            className="dn-tb-btn"
            onClick={onToggleChecklist}
            title="Lista Inteligente — Transformar linha/seleção em tarefas (Ctrl+Shift+L)"
          >
            <ListChecks size={15} />
          </button>
          <button
            className={`dn-tb-btn ${settings.wordWrap ? 'active' : ''}`}
            onClick={() => onUpdateSettings({ wordWrap: !settings.wordWrap })}
            title="Quebra de Linha (Alt+Z)"
          >
            <WrapText size={15} />
          </button>
        </div>
      </div>

      {/* Draggable empty space */}
      <div className="dn-titlebar-drag" onDoubleClick={onWindowMaximize} />

      <div className="dn-titlebar-right">
        {updateState.hasUpdate && (
          <button
            className={`dn-update-btn ${updateState.stage === 'downloading' || updateState.stage === 'installing' ? 'busy' : ''}`}
            disabled={updateState.stage === 'downloading' || updateState.stage === 'installing'}
            onClick={onInstallUpdate}
            title={`Nova versão v${updateState.latestVersion} disponível! Clique para atualizar automaticamente sem precisar reinstalar manualmente.`}
          >
            {updateState.stage === 'downloading' ? (
              <>
                <Loader2 size={13} className="dn-spin" />
                <span>Baixando {updateState.percent}%</span>
              </>
            ) : updateState.stage === 'installing' ? (
              <>
                <Loader2 size={13} className="dn-spin" />
                <span>Atualizando...</span>
              </>
            ) : (
              <>
                <ArrowUpCircle size={13} />
                <span>Atualizar v{updateState.latestVersion}</span>
              </>
            )}
          </button>
        )}

        <button
          className={`dn-chip-btn ${settings.handMode !== 'off' ? 'active' : ''}`}
          onClick={cycleHandMode}
          title="Alternar modo de animação da mão & Palco Cinema"
        >
          {settings.handMode === 'cinema' || settings.handMode === 'both' ? (
            <Clapperboard size={13} />
          ) : (
            <Sparkles size={13} />
          )}
          <span>{currentHandLabel}</span>
        </button>

        <button
          className="dn-chip-btn"
          onClick={cycleTheme}
          title="Trocar tema (Caderno Pautado / Shinigami Dark / Tóquio)"
        >
          {settings.theme === 'kiranote-paper' ? <BookOpen size={13} /> : <Moon size={13} />}
          <span>{currentThemeLabel}</span>
        </button>

        <button
          className={`dn-tb-btn ${settings.sfxEnabled ? 'active' : ''}`}
          onClick={() => onUpdateSettings({ sfxEnabled: !settings.sfxEnabled })}
          title={settings.sfxEnabled ? 'Sons de Caneta/Borracha: Ligados' : 'Sons de Caneta/Borracha: Mudo'}
        >
          {settings.sfxEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
        </button>

        <div className="dn-music-pill">
          <button
            className={`dn-tb-btn ${settings.musicEnabled ? 'active-crimson' : ''}`}
            onClick={() => onUpdateSettings({ musicEnabled: !settings.musicEnabled })}
            title={
              settings.musicEnabled
                ? 'Música enquanto escreve: Tocando (clique para pausar)'
                : 'Ativar música enquanto escreve'
            }
          >
            <Music size={14} />
          </button>
          <select
            className="dn-music-select"
            value={settings.musicTrack}
            title="Escolher estilo de música enquanto escreve"
            onChange={(e) =>
              onUpdateSettings({
                musicTrack: e.target.value as MusicTrackId,
                musicEnabled: true,
              })
            }
          >
            {MUSIC_TRACKS.map((tr) => (
              <option key={tr.id} value={tr.id}>
                {tr.shortLabel}
              </option>
            ))}
          </select>
        </div>

        <button
          className="dn-tb-btn"
          onClick={onToggleSettingsDrawer}
          title="Configurações de Animação & Editor"
        >
          <SlidersHorizontal size={15} />
        </button>

        {isElectron && (
          <>
            <div className="dn-toolbar-divider" />
            <div className="dn-window-controls">
              <button className="dn-win-btn" onClick={onWindowMinimize} title="Minimizar">
                <Minus size={14} />
              </button>
              <button className="dn-win-btn" onClick={onWindowMaximize} title={isMaximized ? 'Restaurar' : 'Maximizar'}>
                {isMaximized ? <Copy size={12} /> : <Square size={12} />}
              </button>
              <button className="dn-win-btn close" onClick={onWindowClose} title="Fechar">
                <X size={14} />
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
};
