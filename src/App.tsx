import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActionEvent,
  AppSettings,
  CursorMetrics,
  EditorTab,
  FileTreeNode,
  LanguageId,
} from './types';
import { detectLanguageFromFilename } from './utils/languages';
import { FALLBACK_SYSTEM_FONTS } from './utils/fonts';
import { soundEngine } from './audio/soundEngine';
import { TitleBar, UpdateUIState } from './components/TitleBar';
import { Sidebar } from './components/Sidebar';
import { TabBar } from './components/TabBar';
import { CodeEditorHandle, CodeEditorPane } from './components/CodeEditorPane';
import { HandAnimationOverlay } from './components/HandAnimationOverlay';
import { CinemaStage } from './components/CinemaStage';
import { StatusBar } from './components/StatusBar';
import { SettingsDrawer } from './components/SettingsDrawer';
import { SmartListBar } from './components/SmartListBar';
import { computeTaskStats } from './extensions/smartLists';
import { MUSIC_TRACKS } from './audio/soundEngine';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'kiranote-paper',
  handMode: 'cursor',
  handScale: 0.9,
  handOpacity: 0.92,
  dramaLevel: 'normal',
  fontFamily: 'preset:kira-game',
  fontSize: 18,
  wordWrap: true,
  showLineNumbers: true,
  showSidebar: true,
  sfxEnabled: true,
  sfxVolume: 0.65,
  musicEnabled: false,
  musicTrack: 'lofi-study',
  musicVolume: 0.42,
  autoSaveSession: true,
  eraserCrumbs: true,
};

const WELCOME_DRAFT = `# Kira Note++ — Seu Caderno & Editor de Código

Bem-vindo! Tudo o que você digitar aqui aciona a animação de escrita estilo anime em tempo real.
E quando você apertar **Backspace** ou **Delete**, a mão troca para a **borrachinha animada** e apaga soltando farelos de borracha!

## Recursos estilo Notepad++ inclusos:
- Múltiplas abas com restauração automática de sessão
- Salvar / Abrir / Salvar Como arquivos reais no seu PC (Ctrl+S, Ctrl+O)
- Explorador de pastas + Cofre de Notas (Documentos/KiraNote++)
- Realce de sintaxe para +15 linguagens (JS, TS, Python, HTML, CSS, JSON, C++, Java, SQL, Rust...)
- Localizar & Substituir (Ctrl+F), Ir para Linha (Ctrl+G), dobra de código e autocompletar
- 3 temas (Caderno Pautado, Shinigami Dark, Noite de Tóquio) + Palco Cinema opcional
- Efeitos sonoros de caneta/borracha e trilha de suspense dinâmica (botão de nota musical no topo!)

Teste agora: digite algo rápido ou apague esta frase com Backspace!
`;

const SAMPLE_JS_DRAFT = `// Exemplo de Código no Kira Note++
// Troque o tema para "Shinigami" no topo para o modo IDE escuro, ou programe no papel pautado!

class CadernoDeCodigo {
  constructor(dono) {
    this.dono = dono;
    this.registros = [];
  }

  anotar(titulo, detalhe) {
    const entrada = {
      id: this.registros.length + 1,
      titulo,
      detalhe,
      criadoEm: new Date().toISOString(),
    };
    this.registros.push(entrada);
    return entrada;
  }
}

const meuCaderno = new CadernoDeCodigo("KiraDev");
meuCaderno.anotar("Kira Note++", "Notepad++ com animação de escrita e borrachinha!");
console.log(meuCaderno.registros);
`;

function uid() {
  return `tab_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const api = window.kiraNoteAPI;
  const isElectron = !!api?.isElectron;

  const [tabs, setTabs] = useState<EditorTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [workspacePath, setWorkspacePath] = useState<string | null>(null);
  const [workspaceName, setWorkspaceName] = useState<string>('KiraNote++');
  const [tree, setTree] = useState<FileTreeNode[]>([]);
  const [recentFiles, setRecentFiles] = useState<string[]>([]);
  const [systemFonts, setSystemFonts] = useState<string[]>(FALLBACK_SYSTEM_FONTS);
  const [isMaximized, setIsMaximized] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [booted, setBooted] = useState(false);
  const [updateState, setUpdateState] = useState<UpdateUIState>({
    currentVersion: '1.2.0',
    latestVersion: null,
    hasUpdate: false,
    checking: false,
    stage: 'idle',
    percent: 0,
    error: null,
  });

  // Live animation & metrics state
  const [latestEvent, setLatestEvent] = useState<ActionEvent | null>(null);
  const [liveWpm, setLiveWpm] = useState(0);
  const [liveCombo, setLiveCombo] = useState(0);
  const [cinemaCurrentLine, setCinemaCurrentLine] = useState('');
  const [cinemaPrevLines, setCinemaPrevLines] = useState<string[]>([]);
  const [metrics, setMetrics] = useState<CursorMetrics>({
    line: 1,
    col: 1,
    totalLines: 1,
    words: 0,
    chars: 0,
    selectionLength: 0,
  });

  const editorStageRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<CodeEditorHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const wpmDecayTimerRef = useRef<number | null>(null);
  const untitledCounterRef = useRef(1);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? null;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Configure sound engine whenever audio settings change
  useEffect(() => {
    soundEngine.configure({
      sfxEnabled: settings.sfxEnabled,
      sfxVolume: settings.sfxVolume,
      musicEnabled: settings.musicEnabled,
      musicTrack: settings.musicTrack,
      musicVolume: settings.musicVolume,
    });
  }, [
    settings.sfxEnabled,
    settings.sfxVolume,
    settings.musicEnabled,
    settings.musicTrack,
    settings.musicVolume,
  ]);

  // Load all installed system fonts
  useEffect(() => {
    if (!api?.fonts) return;
    api.fonts
      .listSystemFonts()
      .then((res) => {
        if (res.ok && res.fonts.length > 0) {
          setSystemFonts(res.fonts);
        }
      })
      .catch(() => {});
  }, [api]);

  const checkForUpdates = useCallback(
    async (silent = false) => {
      if (!api?.updater) return;
      setUpdateState((s) => ({ ...s, checking: true, error: null }));
      const res = await api.updater.check();
      setUpdateState((s) => ({
        ...s,
        checking: false,
        currentVersion: res.currentVersion || s.currentVersion,
        latestVersion: res.latestVersion ?? s.latestVersion,
        hasUpdate: !!res.hasUpdate,
        error: res.ok ? null : (res.error ?? 'Erro ao verificar atualizações'),
      }));
      if (res.ok && res.hasUpdate) {
        showToast(`Nova versão v${res.latestVersion} disponível! Clique em "Atualizar" no topo.`);
      } else if (!silent) {
        showToast(
          res.ok
            ? `Você já está na versão mais recente (v${res.currentVersion})!`
            : `Não foi possível verificar: ${res.error ?? 'sem conexão'}`
        );
      }
    },
    [api, showToast]
  );

  const handleInstallUpdate = useCallback(async () => {
    if (!api?.updater) return;
    setUpdateState((s) => ({ ...s, stage: 'downloading', percent: 0, error: null }));
    showToast('Baixando atualização do Kira Note++...');
    const res = await api.updater.downloadAndInstall();
    if (!res.ok) {
      setUpdateState((s) => ({
        ...s,
        stage: 'error',
        error: res.error ?? 'Erro ao baixar atualização',
      }));
      showToast(`Erro na atualização: ${res.error ?? 'tente novamente'}`);
      return;
    }
    if (res.mode === 'downloaded-deb') {
      setUpdateState((s) => ({ ...s, stage: 'done', percent: 100 }));
      showToast('Pacote .deb baixado na pasta Downloads!');
    } else if (res.mode === 'installer-opened') {
      setUpdateState((s) => ({ ...s, stage: 'done', percent: 100 }));
      showToast('Instalador aberto! Conclua a atualização na janela.');
    }
  }, [api, showToast]);

  // Listen to updater download progress & auto-check 3.5s after launch
  useEffect(() => {
    if (!api?.updater) return;
    api.updater
      .getVersion()
      .then((v) => setUpdateState((s) => ({ ...s, currentVersion: v.version })))
      .catch(() => {});

    const unsub = api.updater.onProgress((p) => {
      setUpdateState((s) => ({
        ...s,
        stage: p.stage,
        percent: p.percent,
        error: p.error ?? s.error,
      }));
    });

    const timer = window.setTimeout(() => {
      checkForUpdates(true);
    }, 3500);

    return () => {
      unsub();
      clearTimeout(timer);
    };
  }, [api, checkForUpdates]);

  // Listen to Electron window maximize state
  useEffect(() => {
    if (!api) return;
    api.window.isMaximized().then(setIsMaximized).catch(() => {});
    return api.window.onMaximizedChange(setIsMaximized);
  }, [api]);

  const loadDirectoryTree = useCallback(
    async (dirPath: string) => {
      if (!api) return;
      const res = await api.fs.readDirTree(dirPath);
      if (res.ok) {
        setWorkspacePath(res.path ?? dirPath);
        setWorkspaceName(res.name ?? dirPath.split(/[\\/]/).pop() ?? 'Pasta');
        setTree(res.tree);
      }
    },
    [api]
  );

  // Boot: restore Notepad++ session & open Vault folder
  useEffect(() => {
    let cancelled = false;
    async function init() {
      let restored = false;

      if (api) {
        const sessRes = await api.session.load();
        if (!cancelled && sessRes.ok && sessRes.data) {
          const d = sessRes.data;
          if (d.settings) {
            const loadedSettings = { ...DEFAULT_SETTINGS, ...d.settings };
            if (!loadedSettings.fontFamily) loadedSettings.fontFamily = DEFAULT_SETTINGS.fontFamily;
            if (
              !loadedSettings.musicTrack ||
              !MUSIC_TRACKS.some((t) => t.id === loadedSettings.musicTrack)
            ) {
              loadedSettings.musicTrack = DEFAULT_SETTINGS.musicTrack;
            }
            setSettings(loadedSettings);
          }
          if (Array.isArray(d.recentFiles)) setRecentFiles(d.recentFiles);
          if (Array.isArray(d.tabs) && d.tabs.length > 0) {
            setTabs(d.tabs);
            setActiveTabId(d.activeTabId || d.tabs[0].id);
            restored = true;
          }
          if (d.workspacePath) {
            await loadDirectoryTree(d.workspacePath);
          } else {
            const vault = await api.fs.getVaultDir();
            if (vault.ok && vault.path) {
              await loadDirectoryTree(vault.path);
            }
          }
        } else if (!cancelled) {
          const vault = await api.fs.getVaultDir();
          if (vault.ok && vault.path) {
            await loadDirectoryTree(vault.path);
            // Open initial seeded welcome files from vault if present
            const treeRes = await api.fs.readDirTree(vault.path);
            if (treeRes.ok && treeRes.tree.length > 0) {
              const initialTabs: EditorTab[] = [];
              for (const node of treeRes.tree.slice(0, 2)) {
                if (!node.isDirectory) {
                  const fileRes = await api.fs.readFile(node.path);
                  if (fileRes.ok && typeof fileRes.content === 'string') {
                    initialTabs.push({
                      id: uid(),
                      title: node.name,
                      filePath: node.path,
                      content: fileRes.content,
                      savedContent: fileRes.content,
                      language: detectLanguageFromFilename(node.name),
                      cursorOffset: 0,
                      isDirty: false,
                    });
                  }
                }
              }
              if (initialTabs.length > 0) {
                setTabs(initialTabs);
                setActiveTabId(initialTabs[0].id);
                restored = true;
              }
            }
          }
        }
      } else {
        // Web fallback via localStorage
        try {
          const raw = localStorage.getItem('kiranote_pp_session');
          if (raw) {
            const d = JSON.parse(raw);
            if (d.settings) {
            const loadedSettings = { ...DEFAULT_SETTINGS, ...d.settings };
            if (!loadedSettings.fontFamily) loadedSettings.fontFamily = DEFAULT_SETTINGS.fontFamily;
            if (
              !loadedSettings.musicTrack ||
              !MUSIC_TRACKS.some((t) => t.id === loadedSettings.musicTrack)
            ) {
              loadedSettings.musicTrack = DEFAULT_SETTINGS.musicTrack;
            }
            setSettings(loadedSettings);
          }
            if (Array.isArray(d.tabs) && d.tabs.length > 0) {
              setTabs(d.tabs);
              setActiveTabId(d.activeTabId || d.tabs[0].id);
              restored = true;
            }
          }
        } catch {
          // ignore
        }
      }

      if (!cancelled && !restored) {
        const t1: EditorTab = {
          id: uid(),
          title: 'Bem-vindo.md',
          filePath: null,
          content: WELCOME_DRAFT,
          savedContent: WELCOME_DRAFT,
          language: 'markdown',
          cursorOffset: 0,
          isDirty: false,
        };
        const t2: EditorTab = {
          id: uid(),
          title: 'exemplo_codigo.js',
          filePath: null,
          content: SAMPLE_JS_DRAFT,
          savedContent: SAMPLE_JS_DRAFT,
          language: 'javascript',
          cursorOffset: 0,
          isDirty: false,
        };
        setTabs([t1, t2]);
        setActiveTabId(t1.id);
      }

      if (!cancelled) setBooted(true);
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [api, loadDirectoryTree]);

  // Auto-save Notepad++ session (debounced)
  useEffect(() => {
    if (!booted || !settings.autoSaveSession) return;
    const timer = window.setTimeout(() => {
      const payload = {
        tabs,
        activeTabId,
        workspacePath,
        recentFiles,
        settings,
      };
      if (api) {
        api.session.save(payload).catch(() => {});
      } else {
        try {
          localStorage.setItem('kiranote_pp_session', JSON.stringify(payload));
        } catch {
          // ignore
        }
      }
    }, 550);
    return () => clearTimeout(timer);
  }, [booted, tabs, activeTabId, workspacePath, recentFiles, settings, api]);

  const addRecentFile = useCallback((filePath: string) => {
    setRecentFiles((prev) => [filePath, ...prev.filter((p) => p !== filePath)].slice(0, 15));
  }, []);

  const createNewTab = useCallback(() => {
    const idx = untitledCounterRef.current++;
    const newTab: EditorTab = {
      id: uid(),
      title: `Nota ${idx}.txt`,
      filePath: null,
      content: '',
      savedContent: '',
      language: 'plaintext',
      cursorOffset: 0,
      isDirty: false,
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
    soundEngine.playTabFlip();
  }, []);

  const openFileFromPath = useCallback(
    async (filePath: string) => {
      // If already open, just focus its tab
      const existing = tabs.find((t) => t.filePath === filePath);
      if (existing) {
        setActiveTabId(existing.id);
        soundEngine.playTabFlip();
        return;
      }
      if (!api) return;
      const res = await api.fs.readFile(filePath);
      if (!res.ok || typeof res.content !== 'string') {
        showToast(`Erro ao abrir arquivo: ${res.error ?? 'desconhecido'}`);
        return;
      }
      const name = res.name ?? filePath.split(/[\\/]/).pop() ?? 'arquivo';
      const newTab: EditorTab = {
        id: uid(),
        title: name,
        filePath,
        content: res.content,
        savedContent: res.content,
        language: detectLanguageFromFilename(name),
        cursorOffset: 0,
        isDirty: false,
      };
      setTabs((prev) => [...prev, newTab]);
      setActiveTabId(newTab.id);
      addRecentFile(filePath);
      soundEngine.playTabFlip();
    },
    [tabs, api, addRecentFile, showToast]
  );

  const handleOpenFileDialog = useCallback(async () => {
    if (!api) {
      // Browser fallback file input
      const input = document.createElement('input');
      input.type = 'file';
      input.multiple = true;
      input.onchange = async () => {
        if (!input.files) return;
        for (const file of Array.from(input.files)) {
          const text = await file.text();
          const tab: EditorTab = {
            id: uid(),
            title: file.name,
            filePath: null,
            content: text,
            savedContent: text,
            language: detectLanguageFromFilename(file.name),
            cursorOffset: 0,
            isDirty: false,
          };
          setTabs((prev) => [...prev, tab]);
          setActiveTabId(tab.id);
        }
      };
      input.click();
      return;
    }

    const res = await api.fs.openFileDialog();
    if (res.canceled || !res.files.length) return;

    let lastId: string | null = null;
    for (const f of res.files) {
      if (f.error || typeof f.content !== 'string') continue;
      const existing = tabs.find((t) => t.filePath === f.path);
      if (existing) {
        lastId = existing.id;
        continue;
      }
      const tab: EditorTab = {
        id: uid(),
        title: f.name,
        filePath: f.path,
        content: f.content,
        savedContent: f.content,
        language: detectLanguageFromFilename(f.name),
        cursorOffset: 0,
        isDirty: false,
      };
      setTabs((prev) => [...prev, tab]);
      lastId = tab.id;
      addRecentFile(f.path);
    }
    if (lastId) {
      setActiveTabId(lastId);
      soundEngine.playTabFlip();
    }
  }, [api, tabs, addRecentFile]);

  const triggerSaveFeedback = useCallback(() => {
    soundEngine.playSaveSeal();
    setLatestEvent({
      type: 'save',
      x: 0,
      y: 0,
      timestamp: performance.now(),
      combo: liveCombo,
      wpm: liveWpm,
    });
  }, [liveCombo, liveWpm]);

  const handleSaveAs = useCallback(
    async (targetTab?: EditorTab) => {
      const tab = targetTab ?? activeTab;
      if (!tab) return false;

      if (!api) {
        // Browser download fallback
        const blob = new Blob([tab.content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = tab.title;
        a.click();
        URL.revokeObjectURL(url);
        setTabs((prev) =>
          prev.map((t) =>
            t.id === tab.id ? { ...t, savedContent: t.content, isDirty: false } : t
          )
        );
        triggerSaveFeedback();
        showToast(`Baixado: ${tab.title}`);
        return true;
      }

      const res = await api.fs.saveFileAsDialog(tab.title, tab.content);
      if (res.canceled || !res.ok || !res.path || !res.name) return false;

      setTabs((prev) =>
        prev.map((t) =>
          t.id === tab.id
            ? {
                ...t,
                filePath: res.path!,
                title: res.name!,
                language: detectLanguageFromFilename(res.name!),
                savedContent: t.content,
                isDirty: false,
              }
            : t
        )
      );
      addRecentFile(res.path);
      if (workspacePath) loadDirectoryTree(workspacePath);
      triggerSaveFeedback();
      showToast(`Selado e salvo: ${res.name}`);
      return true;
    },
    [activeTab, api, addRecentFile, workspacePath, loadDirectoryTree, triggerSaveFeedback, showToast]
  );

  const handleSave = useCallback(
    async (targetTab?: EditorTab) => {
      const tab = targetTab ?? activeTab;
      if (!tab) return false;

      if (!tab.filePath || !api) {
        return handleSaveAs(tab);
      }

      const res = await api.fs.saveFile(tab.filePath, tab.content);
      if (!res.ok) {
        showToast(`Erro ao salvar: ${res.error ?? 'desconhecido'}`);
        return false;
      }

      setTabs((prev) =>
        prev.map((t) =>
          t.id === tab.id ? { ...t, savedContent: t.content, isDirty: false } : t
        )
      );
      triggerSaveFeedback();
      showToast(`Salvo: ${tab.title}`);
      return true;
    },
    [activeTab, api, handleSaveAs, triggerSaveFeedback, showToast]
  );

  const handleSaveAll = useCallback(async () => {
    let savedCount = 0;
    for (const tab of tabs) {
      if (tab.isDirty) {
        const ok = await handleSave(tab);
        if (ok) savedCount++;
      }
    }
    if (savedCount === 0) {
      showToast('Todas as abas já estão salvas.');
    } else {
      showToast(`${savedCount} arquivo(s) selado(s) e salvo(s)!`);
    }
  }, [tabs, handleSave, showToast]);

  const handleCloseTab = useCallback(
    (id: string) => {
      const idx = tabs.findIndex((t) => t.id === id);
      if (idx === -1) return;
      const tab = tabs[idx];
      if (tab.isDirty) {
        const proceed = window.confirm(
          `"${tab.title}" possui alterações não salvas. Deseja fechar mesmo assim?`
        );
        if (!proceed) return;
      }
      const nextTabs = tabs.filter((t) => t.id !== id);
      if (nextTabs.length === 0) {
        const fresh: EditorTab = {
          id: uid(),
          title: `Nota ${untitledCounterRef.current++}.txt`,
          filePath: null,
          content: '',
          savedContent: '',
          language: 'plaintext',
          cursorOffset: 0,
          isDirty: false,
        };
        setTabs([fresh]);
        setActiveTabId(fresh.id);
      } else {
        setTabs(nextTabs);
        if (activeTabId === id) {
          const nextActive = nextTabs[Math.min(idx, nextTabs.length - 1)];
          setActiveTabId(nextActive.id);
        }
      }
    },
    [tabs, activeTabId]
  );

  // Global keyboard shortcuts (Notepad++ style)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (e.altKey) handleSaveAll();
        else if (e.shiftKey) handleSaveAs();
        else handleSave();
      } else if (ctrl && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        createNewTab();
      } else if (ctrl && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        handleOpenFileDialog();
      } else if (ctrl && e.key.toLowerCase() === 'w') {
        e.preventDefault();
        if (activeTabId) handleCloseTab(activeTabId);
      } else if (ctrl && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setSettings((s) => ({ ...s, showSidebar: !s.showSidebar }));
      } else if (ctrl && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        editorRef.current?.openGotoLine();
      } else if (e.altKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        setSettings((s) => ({ ...s, wordWrap: !s.wordWrap }));
      } else if (ctrl && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        setSettings((s) => ({ ...s, fontSize: Math.min(30, s.fontSize + 1) }));
      } else if (ctrl && e.key === '-') {
        e.preventDefault();
        setSettings((s) => ({ ...s, fontSize: Math.max(11, s.fontSize - 1) }));
      } else if (ctrl && e.key === '0') {
        e.preventDefault();
        setSettings((s) => ({ ...s, fontSize: 18 }));
      } else if (ctrl && e.key === 'Tab') {
        e.preventDefault();
        if (tabs.length < 2 || !activeTabId) return;
        const idx = tabs.findIndex((t) => t.id === activeTabId);
        const dir = e.shiftKey ? -1 : 1;
        const next = tabs[(idx + dir + tabs.length) % tabs.length];
        setActiveTabId(next.id);
        soundEngine.playTabFlip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleSave,
    handleSaveAs,
    handleSaveAll,
    createNewTab,
    handleOpenFileDialog,
    handleCloseTab,
    activeTabId,
    tabs,
  ]);

  // Handle typing / erasing actions from CodeMirror
  const handleEditorAction = useCallback(
    (event: ActionEvent, currentLine: string, prevLines: string[]) => {
      setLatestEvent(event);
      setLiveWpm(event.wpm);
      setLiveCombo(event.combo);
      setCinemaCurrentLine(currentLine);
      setCinemaPrevLines(prevLines);

      // Feed real-time intensity to dynamic music & sound effects
      soundEngine.setIntensity(Math.min(1, event.wpm / 90));
      if (event.type === 'strike') {
        soundEngine.playPenStrike();
      } else if (event.type === 'erase') {
        soundEngine.playEraserScrub();
      } else if (event.type === 'newline') {
        soundEngine.playNewline();
      } else if (event.type === 'write') {
        soundEngine.playPenScratch(event.char, event.combo);
      }

      if (wpmDecayTimerRef.current) clearTimeout(wpmDecayTimerRef.current);
      wpmDecayTimerRef.current = window.setTimeout(() => {
        setLiveWpm(0);
        setLiveCombo(0);
        soundEngine.setIntensity(0);
      }, 2800);
    },
    []
  );

  // Drag & drop local files directly into the editor
  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      const files = Array.from(e.dataTransfer.files);
      for (const f of files) {
        const resolvedPath = api?.getPathForFile ? api.getPathForFile(f) : '';
        if (resolvedPath && api) {
          await openFileFromPath(resolvedPath);
        } else {
          const text = await f.text();
          const tab: EditorTab = {
            id: uid(),
            title: f.name,
            filePath: null,
            content: text,
            savedContent: text,
            language: detectLanguageFromFilename(f.name),
            cursorOffset: 0,
            isDirty: false,
          };
          setTabs((prev) => [...prev, tab]);
          setActiveTabId(tab.id);
        }
      }
    },
    [api, openFileFromPath]
  );

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const showCinema = settings.handMode === 'cinema' || settings.handMode === 'both';
  const isTextOrMd = activeTab?.language === 'plaintext' || activeTab?.language === 'markdown';
  const taskStats =
    activeTab && isTextOrMd
      ? computeTaskStats(activeTab.content)
      : { total: 0, done: 0, preferredStyle: 'paren-arrow' as const };

  return (
    <div
      className={`dn-app theme-${settings.theme}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      <TitleBar
        settings={settings}
        isMaximized={isMaximized}
        isElectron={isElectron}
        hasDirtyTabs={tabs.some((t) => t.isDirty)}
        activeTabDirty={!!activeTab?.isDirty}
        updateState={updateState}
        onInstallUpdate={handleInstallUpdate}
        onNewTab={createNewTab}
        onOpenFile={handleOpenFileDialog}
        onSave={() => handleSave()}
        onSaveAs={() => handleSaveAs()}
        onSaveAll={handleSaveAll}
        onSearch={() => editorRef.current?.openSearch()}
        onUndo={() => editorRef.current?.triggerUndo()}
        onRedo={() => editorRef.current?.triggerRedo()}
        onToggleChecklist={() => editorRef.current?.toggleChecklist()}
        onUpdateSettings={updateSettings}
        onToggleSettingsDrawer={() => setSettingsOpen((v) => !v)}
        onWindowMinimize={() => api?.window.minimize()}
        onWindowMaximize={() => api?.window.toggleMaximize()}
        onWindowClose={() => api?.window.close()}
      />

      <div className="dn-main">
        <Sidebar
          visible={settings.showSidebar}
          workspacePath={workspacePath}
          workspaceName={workspaceName}
          tree={tree}
          activeFilePath={activeTab?.filePath ?? null}
          recentFiles={recentFiles}
          onOpenFile={openFileFromPath}
          onOpenFolder={async () => {
            if (!api) return;
            const res = await api.fs.openFolderDialog();
            if (!res.canceled && res.path) {
              setWorkspacePath(res.path);
              setWorkspaceName(res.name ?? 'Pasta');
              setTree(res.tree ?? []);
            }
          }}
          onOpenVault={async () => {
            if (!api) return;
            const v = await api.fs.getVaultDir();
            if (v.ok && v.path) {
              await loadDirectoryTree(v.path);
              showToast('Cofre Kira Note++ aberto (Documentos/KiraNote++)');
            }
          }}
          onRefresh={() => {
            if (workspacePath) loadDirectoryTree(workspacePath);
          }}
          onCreateFile={async (parentDir, fileName) => {
            if (!api) return;
            const res = await api.fs.createFile(parentDir, fileName);
            if (!res.ok) {
              showToast(res.error ?? 'Erro ao criar arquivo');
              return;
            }
            if (workspacePath) await loadDirectoryTree(workspacePath);
            if (res.path) await openFileFromPath(res.path);
            showToast(`Criado: ${fileName}`);
          }}
          onCreateFolder={async (parentDir, folderName) => {
            if (!api) return;
            const res = await api.fs.createFolder(parentDir, folderName);
            if (!res.ok) {
              showToast(res.error ?? 'Erro ao criar pasta');
              return;
            }
            if (workspacePath) await loadDirectoryTree(workspacePath);
            showToast(`Pasta criada: ${folderName}`);
          }}
          onRenamePath={async (oldPath, newName) => {
            if (!api) return;
            const res = await api.fs.renamePath(oldPath, newName);
            if (!res.ok) {
              showToast(res.error ?? 'Erro ao renomear');
              return;
            }
            setTabs((prev) =>
              prev.map((t) =>
                t.filePath === oldPath
                  ? {
                      ...t,
                      filePath: res.newPath ?? t.filePath,
                      title: newName,
                      language: detectLanguageFromFilename(newName),
                    }
                  : t
              )
            );
            if (workspacePath) await loadDirectoryTree(workspacePath);
            showToast(`Renomeado para: ${newName}`);
          }}
          onDeletePath={async (targetPath) => {
            if (!api) return;
            const name = targetPath.split(/[\\/]/).pop() ?? targetPath;
            if (!window.confirm(`Mover "${name}" para a Lixeira?`)) return;
            const res = await api.fs.deletePath(targetPath);
            if (!res.ok) {
              showToast(res.error ?? 'Erro ao mover para lixeira');
              return;
            }
            if (workspacePath) await loadDirectoryTree(workspacePath);
            showToast(`Movido para Lixeira: ${name}`);
          }}
          onRevealPath={(targetPath) => api?.fs.revealInExplorer(targetPath)}
        />

        <div className="dn-editor-column">
          <TabBar
            tabs={tabs}
            activeTabId={activeTabId}
            onSelectTab={(id) => {
              setActiveTabId(id);
              soundEngine.playTabFlip();
            }}
            onCloseTab={handleCloseTab}
            onNewTab={createNewTab}
          />

          <SmartListBar
            stats={taskStats}
            onAddTask={() => editorRef.current?.addTask()}
            onSortTasks={() => {
              editorRef.current?.sortTasks();
              showToast('Tarefas ordenadas: pendentes no topo!');
            }}
          />

          <div ref={editorStageRef} className="dn-editor-stage">
            {activeTab && (
              <CodeEditorPane
                ref={editorRef}
                tabId={activeTab.id}
                content={activeTab.content}
                language={activeTab.language}
                settings={settings}
                onChange={(newContent, cursorOffset) => {
                  setTabs((prev) =>
                    prev.map((t) =>
                      t.id === activeTab.id
                        ? {
                            ...t,
                            content: newContent,
                            cursorOffset,
                            isDirty: newContent !== t.savedContent,
                          }
                        : t
                    )
                  );
                }}
                onAction={handleEditorAction}
                onMetricsChange={setMetrics}
              />
            )}

            <HandAnimationOverlay
              containerRef={editorStageRef}
              latestEvent={latestEvent}
              settings={settings}
              liveWpm={liveWpm}
              liveCombo={liveCombo}
            />

            <CinemaStage
              visible={showCinema}
              currentLineText={cinemaCurrentLine}
              previousLines={cinemaPrevLines}
              latestEvent={latestEvent}
              liveWpm={liveWpm}
              onClose={() =>
                updateSettings({
                  handMode: settings.handMode === 'both' ? 'cursor' : 'off',
                })
              }
            />

            {toast && <div className="dn-toast">{toast}</div>}
          </div>
        </div>
      </div>

      <StatusBar
        activeTab={activeTab}
        metrics={metrics}
        fontFamily={settings.fontFamily}
        systemFonts={systemFonts}
        fontSize={settings.fontSize}
        liveWpm={liveWpm}
        onChangeLanguage={(lang: LanguageId) => {
          if (!activeTab) return;
          setTabs((prev) =>
            prev.map((t) => (t.id === activeTab.id ? { ...t, language: lang } : t))
          );
        }}
        onChangeFontFamily={(fontId) => updateSettings({ fontFamily: fontId })}
        onChangeFontSize={(size) => updateSettings({ fontSize: size })}
        onGotoLine={() => editorRef.current?.openGotoLine()}
      />

      <SettingsDrawer
        open={settingsOpen}
        settings={settings}
        systemFonts={systemFonts}
        updateState={updateState}
        onCheckUpdate={() => checkForUpdates(false)}
        onInstallUpdate={handleInstallUpdate}
        onUpdate={updateSettings}
        onReset={() => setSettings(DEFAULT_SETTINGS)}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
