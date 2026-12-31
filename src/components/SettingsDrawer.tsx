import React, { useMemo, useState } from 'react';
import { X, RotateCcw, Search, Music, RefreshCw, ArrowUpCircle } from 'lucide-react';
import { AppSettings, DramaLevel, HandDisplayMode, MusicTrackId, ThemeId } from '../types';
import { BUILTIN_FONTS, resolveFontSpec } from '../utils/fonts';
import { MUSIC_TRACKS } from '../audio/soundEngine';
import { UpdateUIState } from './TitleBar';

interface SettingsDrawerProps {
  open: boolean;
  settings: AppSettings;
  systemFonts: string[];
  updateState: UpdateUIState;
  onCheckUpdate: () => void;
  onInstallUpdate: () => void;
  onUpdate: (partial: Partial<AppSettings>) => void;
  onReset: () => void;
  onClose: () => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  settings,
  systemFonts,
  updateState,
  onCheckUpdate,
  onInstallUpdate,
  onUpdate,
  onReset,
  onClose,
}) => {
  const [fontQuery, setFontQuery] = useState('');

  const filteredWinFonts = useMemo(() => {
    const q = fontQuery.trim().toLowerCase();
    if (!q) return systemFonts;
    return systemFonts.filter((name) => name.toLowerCase().includes(q));
  }, [systemFonts, fontQuery]);

  if (!open) return null;

  const activeFontSpec = resolveFontSpec(settings.fontFamily);

  return (
    <div className="dn-drawer-backdrop" onClick={onClose}>
      <div className="dn-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="dn-drawer-header">
          <div>
            <h3>Configurações Kira Note++</h3>
            <p>Personalize fontes do sistema, músicas, mão animada e borrachinha</p>
          </div>
          <button className="dn-drawer-close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="dn-drawer-body">
          {/* Animação */}
          <section className="dn-setting-group">
            <h4>Animação de Escrita & Borrachinha</h4>

            <label className="dn-field">
              <span>Modo da Mão Animada</span>
              <div className="dn-segmented">
                {(
                  [
                    ['cursor', 'No Cursor'],
                    ['cinema', 'Cinema'],
                    ['both', 'Ambos'],
                    ['off', 'Off'],
                  ] as [HandDisplayMode, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    className={settings.handMode === val ? 'active' : ''}
                    onClick={() => onUpdate({ handMode: val })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </label>

            <label className="dn-field">
              <span>Nível de Drama (Linhas de Mangá & Combo)</span>
              <div className="dn-segmented">
                {(
                  [
                    ['subtle', 'Sutil'],
                    ['normal', 'Normal'],
                    ['kira-max', 'KIRA MAX'],
                  ] as [DramaLevel, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    className={settings.dramaLevel === val ? 'active' : ''}
                    onClick={() => onUpdate({ dramaLevel: val })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </label>

            <label className="dn-slider-field">
              <div className="dn-slider-top">
                <span>Tamanho da Mão</span>
                <strong>{Math.round(settings.handScale * 100)}%</strong>
              </div>
              <input
                type="range"
                min={0.55}
                max={1.3}
                step={0.05}
                value={settings.handScale}
                onChange={(e) => onUpdate({ handScale: parseFloat(e.target.value) })}
              />
            </label>

            <label className="dn-slider-field">
              <div className="dn-slider-top">
                <span>Opacidade da Mão</span>
                <strong>{Math.round(settings.handOpacity * 100)}%</strong>
              </div>
              <input
                type="range"
                min={0.3}
                max={1.0}
                step={0.05}
                value={settings.handOpacity}
                onChange={(e) => onUpdate({ handOpacity: parseFloat(e.target.value) })}
              />
            </label>

            <label className="dn-toggle-field">
              <span>Farelos de Borracha ao Apagar (Backspace/Del)</span>
              <input
                type="checkbox"
                checked={settings.eraserCrumbs}
                onChange={(e) => onUpdate({ eraserCrumbs: e.target.checked })}
              />
            </label>
          </section>

          {/* Fontes (Padrão do Jogo + Todas do Windows) */}
          <section className="dn-setting-group">
            <h4>Fonte do Caderno & Fontes do Sistema</h4>

            <div className="dn-field">
              <span>Fontes Especiais Kira Note++</span>
              <div className="dn-font-presets">
                {BUILTIN_FONTS.map((f) => (
                  <button
                    key={f.id}
                    className={`dn-font-preset-btn ${settings.fontFamily === f.id ? 'active' : ''}`}
                    style={{ fontFamily: f.cssFamily }}
                    onClick={() => onUpdate({ fontFamily: f.id })}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="dn-field">
              <span>Qualquer Fonte Instalada no Sistema ({systemFonts.length})</span>
              <div className="dn-font-search-box">
                <Search size={13} />
                <input
                  type="text"
                  placeholder="Buscar fonte do sistema (ex: Arial, Consolas, Ubuntu...)"
                  value={fontQuery}
                  onChange={(e) => setFontQuery(e.target.value)}
                />
              </div>
              <select
                className="dn-drawer-select"
                size={5}
                value={systemFonts.includes(settings.fontFamily) ? settings.fontFamily : ''}
                onChange={(e) => onUpdate({ fontFamily: e.target.value })}
              >
                {filteredWinFonts.map((name) => (
                  <option key={name} value={name} style={{ fontFamily: `'${name}', sans-serif` }}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div
              className="dn-font-preview"
              style={{ fontFamily: activeFontSpec.cssFamily, fontSize: `${Math.min(22, settings.fontSize)}px` }}
            >
              Prévia ({activeFontSpec.label}): Kira Note++ 123 — function salvar()
            </div>

            <label className="dn-slider-field">
              <div className="dn-slider-top">
                <span>Tamanho da Fonte</span>
                <strong>{settings.fontSize}px</strong>
              </div>
              <input
                type="range"
                min={12}
                max={30}
                step={1}
                value={settings.fontSize}
                onChange={(e) => onUpdate({ fontSize: parseInt(e.target.value, 10) })}
              />
            </label>
          </section>

          {/* Tema & Editor */}
          <section className="dn-setting-group">
            <h4>Tema & Editor</h4>

            <label className="dn-field">
              <span>Tema do Caderno / Editor</span>
              <div className="dn-segmented">
                {(
                  [
                    ['kiranote-paper', 'Caderno'],
                    ['shinigami-dark', 'Shinigami'],
                    ['tokyo-midnight', 'Tóquio'],
                  ] as [ThemeId, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    className={settings.theme === val ? 'active' : ''}
                    onClick={() => onUpdate({ theme: val })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </label>

            <label className="dn-toggle-field">
              <span>Mostrar Números de Linha & Dobra de Código</span>
              <input
                type="checkbox"
                checked={settings.showLineNumbers}
                onChange={(e) => onUpdate({ showLineNumbers: e.target.checked })}
              />
            </label>

            <label className="dn-toggle-field">
              <span>Quebra de Linha Automática (Word Wrap)</span>
              <input
                type="checkbox"
                checked={settings.wordWrap}
                onChange={(e) => onUpdate({ wordWrap: e.target.checked })}
              />
            </label>
          </section>

          {/* Áudio & 5 Músicas (4 Offline + Lofi Girl Live) */}
          <section className="dn-setting-group">
            <h4>Efeitos Sonoros, 4 Trilhas & Lofi Girl 24h</h4>

            <label className="dn-toggle-field">
              <span>Som de Caneta, Borrachinha & Selo</span>
              <input
                type="checkbox"
                checked={settings.sfxEnabled}
                onChange={(e) => onUpdate({ sfxEnabled: e.target.checked })}
              />
            </label>

            <label className="dn-slider-field">
              <div className="dn-slider-top">
                <span>Volume dos Efeitos</span>
                <strong>{Math.round(settings.sfxVolume * 100)}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) => onUpdate({ sfxVolume: parseFloat(e.target.value) })}
              />
            </label>

            <label className="dn-toggle-field">
              <span>Música de Fundo Enquanto Escreve</span>
              <input
                type="checkbox"
                checked={settings.musicEnabled}
                onChange={(e) => onUpdate({ musicEnabled: e.target.checked })}
              />
            </label>

            <div className="dn-track-list">
              {MUSIC_TRACKS.map((track) => {
                const isSelected = settings.musicTrack === track.id;
                return (
                  <button
                    key={track.id}
                    className={`dn-track-card ${isSelected ? 'active' : ''}`}
                    onClick={() =>
                      onUpdate({
                        musicTrack: track.id as MusicTrackId,
                        musicEnabled: true,
                      })
                    }
                  >
                    <div className="dn-track-top">
                      <Music size={13} />
                      <strong>{track.label}</strong>
                      {isSelected && settings.musicEnabled && (
                        <span className="dn-track-playing">TOCANDO</span>
                      )}
                    </div>
                    <span className="dn-track-desc">{track.description}</span>
                  </button>
                );
              })}
            </div>

            <label className="dn-slider-field">
              <div className="dn-slider-top">
                <span>Volume da Música</span>
                <strong>{Math.round(settings.musicVolume * 100)}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.musicVolume}
                onChange={(e) => onUpdate({ musicVolume: parseFloat(e.target.value) })}
              />
            </label>
          </section>

          {/* Atualizações */}
          <section className="dn-setting-group">
            <h4>Atualizações do Kira Note++</h4>
            <div className="dn-update-card">
              <div className="dn-update-card-row">
                <div>
                  <strong>Versão instalada: v{updateState.currentVersion}</strong>
                  <p className="dn-update-sub">
                    {updateState.checking
                      ? 'Verificando no GitHub...'
                      : updateState.hasUpdate
                        ? `Nova versão v${updateState.latestVersion} disponível!`
                        : updateState.error
                          ? updateState.error
                          : updateState.latestVersion
                            ? 'Você já está na versão mais recente!'
                            : 'Clique para verificar novas atualizações.'}
                  </p>
                </div>
              </div>
              <div className="dn-update-card-actions">
                <button
                  className="dn-reset-btn"
                  disabled={updateState.checking || updateState.stage === 'downloading'}
                  onClick={onCheckUpdate}
                >
                  <RefreshCw size={13} className={updateState.checking ? 'dn-spin' : ''} />
                  <span>{updateState.checking ? 'Verificando...' : 'Verificar Agora'}</span>
                </button>
                {updateState.hasUpdate && (
                  <button
                    className="dn-done-btn"
                    disabled={updateState.stage === 'downloading' || updateState.stage === 'installing'}
                    onClick={onInstallUpdate}
                  >
                    <ArrowUpCircle size={14} />
                    <span>
                      {updateState.stage === 'downloading'
                        ? `Baixando ${updateState.percent}%`
                        : updateState.stage === 'installing'
                          ? 'Atualizando...'
                          : `Atualizar para v${updateState.latestVersion}`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>

        <div className="dn-drawer-footer">
          <button className="dn-reset-btn" onClick={onReset}>
            <RotateCcw size={14} />
            Restaurar Padrões
          </button>
          <button className="dn-done-btn" onClick={onClose}>
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
};
