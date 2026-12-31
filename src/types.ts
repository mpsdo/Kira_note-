export type ThemeId = 'kiranote-paper' | 'shinigami-dark' | 'tokyo-midnight';

export type HandDisplayMode = 'cursor' | 'cinema' | 'both' | 'off';

export type DramaLevel = 'subtle' | 'normal' | 'kira-max';

export type MusicTrackId =
  | 'kira-suspense'
  | 'lofi-rain'
  | 'synthwave-code'
  | 'piano-nocturne'
  | 'lofi-girl-live';

export type LanguageId =
  | 'plaintext'
  | 'markdown'
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'html'
  | 'css'
  | 'json'
  | 'cpp'
  | 'java'
  | 'sql'
  | 'xml'
  | 'rust'
  | 'php'
  | 'yaml';

export interface EditorTab {
  id: string;
  title: string;
  filePath: string | null;
  content: string;
  savedContent: string;
  language: LanguageId;
  cursorOffset: number;
  isDirty: boolean;
}

export interface FileTreeNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children?: FileTreeNode[];
}

export interface AppSettings {
  theme: ThemeId;
  handMode: HandDisplayMode;
  handScale: number; // 0.65 - 1.35
  handOpacity: number; // 0.35 - 1.0
  dramaLevel: DramaLevel;
  fontFamily: string; // Built-in preset ('preset:kira-game', etc.) or any Windows font name
  fontSize: number;
  wordWrap: boolean;
  showLineNumbers: boolean;
  showSidebar: boolean;
  sfxEnabled: boolean;
  sfxVolume: number; // 0 - 1
  musicEnabled: boolean;
  musicTrack: MusicTrackId;
  musicVolume: number; // 0 - 1
  autoSaveSession: boolean;
  eraserCrumbs: boolean;
}

export interface ActionEvent {
  type: 'write' | 'erase' | 'newline' | 'save' | 'strike';
  x: number;
  y: number;
  endX?: number;
  char?: string;
  deletedText?: string;
  timestamp: number;
  combo: number;
  wpm: number;
}

export interface TaskStats {
  total: number;
  done: number;
  preferredStyle: 'paren-arrow' | 'paren' | 'bracket' | 'md-bracket';
}

export interface CursorMetrics {
  line: number;
  col: number;
  totalLines: number;
  words: number;
  chars: number;
  selectionLength: number;
}

export interface SessionData {
  tabs: EditorTab[];
  activeTabId: string | null;
  workspacePath: string | null;
  recentFiles: string[];
  settings: AppSettings;
}

export interface KiraNoteAPI {
  isElectron: boolean;
  platform?: string;
  getPathForFile?: (file: File) => string;
  window: {
    minimize: () => Promise<void>;
    toggleMaximize: () => Promise<boolean>;
    isMaximized: () => Promise<boolean>;
    close: () => Promise<void>;
    onMaximizedChange: (cb: (val: boolean) => void) => () => void;
  };
  fs: {
    getVaultDir: () => Promise<{ ok: boolean; path?: string; error?: string }>;
    openFileDialog: () => Promise<{
      canceled: boolean;
      files: { path: string; name: string; content?: string; error?: string }[];
    }>;
    openFolderDialog: () => Promise<{
      canceled: boolean;
      path?: string;
      name?: string;
      tree?: FileTreeNode[];
    }>;
    readDirTree: (dirPath: string) => Promise<{
      ok: boolean;
      name?: string;
      path?: string;
      tree: FileTreeNode[];
      error?: string;
    }>;
    readFile: (filePath: string) => Promise<{
      ok: boolean;
      path?: string;
      name?: string;
      content?: string;
      error?: string;
    }>;
    saveFile: (
      filePath: string,
      content: string
    ) => Promise<{ ok: boolean; path?: string; name?: string; error?: string }>;
    saveFileAsDialog: (
      defaultName: string,
      content: string
    ) => Promise<{
      canceled: boolean;
      ok: boolean;
      path?: string;
      name?: string;
      error?: string;
    }>;
    createFile: (
      parentDir: string,
      fileName: string
    ) => Promise<{ ok: boolean; path?: string; name?: string; error?: string }>;
    createFolder: (
      parentDir: string,
      folderName: string
    ) => Promise<{ ok: boolean; path?: string; name?: string; error?: string }>;
    renamePath: (
      oldPath: string,
      newName: string
    ) => Promise<{ ok: boolean; oldPath?: string; newPath?: string; name?: string; error?: string }>;
    deletePath: (targetPath: string) => Promise<{ ok: boolean; error?: string }>;
    revealInExplorer: (targetPath: string) => Promise<{ ok: boolean }>;
  };
  fonts?: {
    listSystemFonts: () => Promise<{ ok: boolean; fonts: string[] }>;
  };
  updater?: {
    getVersion: () => Promise<{ version: string; isPackaged: boolean }>;
    check: () => Promise<{
      ok: boolean;
      currentVersion: string;
      latestVersion?: string;
      hasUpdate: boolean;
      releaseUrl?: string;
      downloadUrl?: string | null;
      error?: string;
    }>;
    downloadAndInstall: () => Promise<{
      ok: boolean;
      mode?: string;
      filePath?: string;
      error?: string;
    }>;
    onProgress: (
      cb: (data: {
        stage: 'downloading' | 'installing' | 'done' | 'error';
        percent: number;
        error?: string;
      }) => void
    ) => () => void;
  };
  session: {
    load: () => Promise<{ ok: boolean; data: SessionData | null; error?: string }>;
    save: (data: SessionData) => Promise<{ ok: boolean; error?: string }>;
  };
}

declare global {
  interface Window {
    kiraNoteAPI?: KiraNoteAPI;
  }
}
