const { app, BrowserWindow, ipcMain, dialog, shell, session } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const https = require('https');
const { execFile, spawn } = require('child_process');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const GITHUB_REPO = 'mpsdo/Kira_note-';

const isDev = !app.isPackaged && process.env.NODE_ENV !== 'production' && !fs.existsSync(path.join(__dirname, '..', 'dist', 'index.html'));

let mainWindow = null;

function getSessionPath() {
  return path.join(app.getPath('userData'), 'session.json');
}

function getDefaultVaultDir() {
  let baseDocs;
  try {
    baseDocs = app.getPath('documents');
  } catch {
    baseDocs = path.join(os.homedir(), 'Documents');
  }
  if (!baseDocs || !fs.existsSync(baseDocs)) {
    const fallbackDocs = path.join(os.homedir(), 'Documents');
    baseDocs = fs.existsSync(fallbackDocs) ? fallbackDocs : os.homedir();
  }
  const vault = path.join(baseDocs, 'KiraNote++');
  if (!fs.existsSync(vault)) {
    fs.mkdirSync(vault, { recursive: true });
    const welcomePath = path.join(vault, 'Bem-vindo.md');
    const sampleCodePath = path.join(vault, 'exemplo_codigo.js');
    fs.writeFileSync(
      welcomePath,
      `# Kira Note++ — Caderno & Editor de Código\n\nDigite qualquer coisa aqui para testar a animação de escrita estilo anime!\n\n## Dicas Rápidas\n- **Escrever:** A mão com caneta acompanha exatamente o seu cursor em tempo real.\n- **Apagar (Backspace / Delete):** A mão troca para a **borrachinha animada** e esfrega o papel soltando farelos de borracha!\n- **Velocidade (Combo Kira):** Digite rápido para aumentar a tensão, linhas de velocidade de mangá e a trilha sonora dinâmica.\n- **Código completo:** Abra ou crie arquivos \`.js\`, \`.ts\`, \`.py\`, \`.html\`, \`.css\`, \`.json\`, \`.sql\`, \`.cpp\`, \`.java\`, \`.rs\` e mais — com realce de sintaxe, dobra de código, localizar/substituir (\`Ctrl+F\`), abas múltiplas e salvamento real no disco (\`Ctrl+S\`).\n- **Personalização:** Clique no botão de configurações ou na barra superior para trocar o tema (Caderno Pautado / Shinigami Dark / Noite de Tóquio), som, música de suspense e modo Cinema.\n\nExperimente apagar esta linha com Backspace para ver a borrachinha em ação!\n`,
      'utf-8'
    );
    fs.writeFileSync(
      sampleCodePath,
      `// Kira Note++ suporta mais de 15 linguagens de programação!\n// Experimente editar, dobrar blocos ou apertar Ctrl+F.\n\nfunction registrarNoCaderno(nome, causa = "Código perfeitamente indentado") {\n  const timestamp = new Date().toLocaleTimeString("pt-BR");\n  console.log(\`[\${timestamp}] Registrado: \${nome} — \${causa}\`);\n  return { nome, causa, selado: true };\n}\n\nconst alvos = ["BugDeProducao", "MemoryLeak", "NullPointerException"];\nconst resultados = alvos.map((bug) => registrarNoCaderno(bug, "Resolvido com sucesso"));\n\nconsole.table(resultados);\n`,
      'utf-8'
    );
  }
  return vault;
}

const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '__pycache__', '.vscode', 'target', 'bin', 'obj']);

function readDirRecursive(dirPath, depth = 0, maxDepth = 4) {
  if (depth > maxDepth) return [];
  let entries;
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return [];
  }

  const folders = [];
  const files = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.') && entry.name !== '.env' && entry.name !== '.gitignore') {
      continue;
    }
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      folders.push({
        name: entry.name,
        path: fullPath,
        isDirectory: true,
        children: depth < maxDepth ? readDirRecursive(fullPath, depth + 1, maxDepth) : [],
      });
    } else if (entry.isFile()) {
      files.push({
        name: entry.name,
        path: fullPath,
        isDirectory: false,
      });
    }
  }

  folders.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  files.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  return [...folders, ...files];
}

function createWindow() {
  const iconPath = path.join(__dirname, '..', 'assets', 'icon.png');
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 860,
    minWidth: 920,
    minHeight: 600,
    frame: false,
    backgroundColor: '#121011',
    title: 'Kira Note++',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window:maximized', true);
  });
  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window:maximized', false);
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else if (isDev) {
    mainWindow.loadURL('http://127.0.0.1:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  // Ensure YouTube live radio embeds (Lofi Girl) receive a valid Referer when running from file://
  session.defaultSession.webRequest.onBeforeSendHeaders(
    { urls: ['https://*.youtube.com/*', 'https://*.youtube-nocookie.com/*', 'https://*.googlevideo.com/*'] },
    (details, callback) => {
      const headers = { ...details.requestHeaders };
      if (!headers.Referer || headers.Referer.startsWith('file://')) {
        headers.Referer = 'https://www.youtube.com/';
      }
      callback({ requestHeaders: headers });
    }
  );

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Window controls
ipcMain.handle('window:minimize', () => mainWindow?.minimize());
ipcMain.handle('window:toggleMaximize', () => {
  if (!mainWindow) return false;
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
    return false;
  } else {
    mainWindow.maximize();
    return true;
  }
});
ipcMain.handle('window:isMaximized', () => mainWindow?.isMaximized() ?? false);
ipcMain.handle('window:close', () => mainWindow?.close());

// Vault & Session
ipcMain.handle('fs:getVaultDir', () => {
  try {
    return { ok: true, path: getDefaultVaultDir() };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('session:load', () => {
  try {
    const p = getSessionPath();
    if (!fs.existsSync(p)) return { ok: true, data: null };
    const raw = fs.readFileSync(p, 'utf-8');
    return { ok: true, data: JSON.parse(raw) };
  } catch (err) {
    return { ok: false, error: String(err), data: null };
  }
});

ipcMain.handle('session:save', (_event, data) => {
  try {
    const p = getSessionPath();
    fs.writeFileSync(p, JSON.stringify(data, null, 2), 'utf-8');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

// File dialogs & IO
ipcMain.handle('fs:openFileDialog', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Abrir Arquivo no Kira Note++',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Todos os Arquivos', extensions: ['*'] },
      { name: 'Notas & Texto', extensions: ['txt', 'md', 'log', 'ini', 'cfg'] },
      { name: 'Código Fonte', extensions: ['js', 'jsx', 'ts', 'tsx', 'py', 'html', 'css', 'json', 'c', 'cpp', 'h', 'hpp', 'cs', 'java', 'sql', 'xml', 'rs', 'php', 'yml', 'yaml'] },
    ],
  });

  if (result.canceled || !result.filePaths.length) {
    return { canceled: true, files: [] };
  }

  const files = [];
  for (const filePath of result.filePaths) {
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      files.push({ path: filePath, name: path.basename(filePath), content });
    } catch (err) {
      files.push({ path: filePath, name: path.basename(filePath), error: String(err) });
    }
  }
  return { canceled: false, files };
});

ipcMain.handle('fs:openFolderDialog', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Abrir Pasta de Trabalho',
    properties: ['openDirectory'],
  });
  if (result.canceled || !result.filePaths.length) {
    return { canceled: true };
  }
  const dirPath = result.filePaths[0];
  return {
    canceled: false,
    path: dirPath,
    name: path.basename(dirPath),
    tree: readDirRecursive(dirPath),
  };
});

ipcMain.handle('fs:readDirTree', (_event, dirPath) => {
  try {
    if (!fs.existsSync(dirPath)) return { ok: false, error: 'Pasta não encontrada', tree: [] };
    return { ok: true, name: path.basename(dirPath), path: dirPath, tree: readDirRecursive(dirPath) };
  } catch (err) {
    return { ok: false, error: String(err), tree: [] };
  }
});

ipcMain.handle('fs:readFile', (_event, filePath) => {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    return { ok: true, path: filePath, name: path.basename(filePath), content };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('fs:saveFile', (_event, filePath, content) => {
  try {
    fs.writeFileSync(filePath, content, 'utf-8');
    return { ok: true, path: filePath, name: path.basename(filePath) };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('fs:saveFileAsDialog', async (_event, defaultName, content) => {
  const vault = getDefaultVaultDir();
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Salvar Arquivo — Kira Note++',
    defaultPath: path.join(vault, defaultName || 'nota.txt'),
    filters: [
      { name: 'Arquivo de Texto (*.txt)', extensions: ['txt'] },
      { name: 'Todos os Arquivos (*.*)', extensions: ['*'] },
      { name: 'Markdown (*.md)', extensions: ['md'] },
      { name: 'JavaScript (*.js)', extensions: ['js'] },
      { name: 'TypeScript (*.ts)', extensions: ['ts'] },
      { name: 'Python (*.py)', extensions: ['py'] },
      { name: 'HTML (*.html)', extensions: ['html'] },
      { name: 'CSS (*.css)', extensions: ['css'] },
      { name: 'JSON (*.json)', extensions: ['json'] },
      { name: 'C/C++ (*.cpp)', extensions: ['cpp', 'c', 'h'] },
      { name: 'SQL (*.sql)', extensions: ['sql'] },
    ],
  });

  if (result.canceled || !result.filePath) {
    return { canceled: true, ok: false };
  }

  try {
    fs.writeFileSync(result.filePath, content, 'utf-8');
    return {
      canceled: false,
      ok: true,
      path: result.filePath,
      name: path.basename(result.filePath),
    };
  } catch (err) {
    return { canceled: false, ok: false, error: String(err) };
  }
});

ipcMain.handle('fs:createFile', (_event, parentDir, fileName) => {
  try {
    const fullPath = path.join(parentDir, fileName);
    if (fs.existsSync(fullPath)) {
      return { ok: false, error: 'Já existe um arquivo com esse nome.' };
    }
    fs.writeFileSync(fullPath, '', 'utf-8');
    return { ok: true, path: fullPath, name: fileName };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('fs:createFolder', (_event, parentDir, folderName) => {
  try {
    const fullPath = path.join(parentDir, folderName);
    if (fs.existsSync(fullPath)) {
      return { ok: false, error: 'Já existe uma pasta com esse nome.' };
    }
    fs.mkdirSync(fullPath, { recursive: true });
    return { ok: true, path: fullPath, name: folderName };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('fs:renamePath', (_event, oldPath, newName) => {
  try {
    const newPath = path.join(path.dirname(oldPath), newName);
    if (fs.existsSync(newPath)) {
      return { ok: false, error: 'Já existe um item com esse nome.' };
    }
    fs.renameSync(oldPath, newPath);
    return { ok: true, oldPath, newPath, name: newName };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('fs:deletePath', async (_event, targetPath) => {
  try {
    await shell.trashItem(targetPath);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
});

ipcMain.handle('fs:revealInExplorer', (_event, targetPath) => {
  shell.showItemInFolder(targetPath);
  return { ok: true };
});

// Cross-platform system font enumeration (Windows, Linux via fc-list, macOS)
let cachedSystemFonts = null;
ipcMain.handle('fonts:listSystemFonts', async () => {
  if (cachedSystemFonts) {
    return { ok: true, fonts: cachedSystemFonts };
  }

  if (process.platform === 'win32') {
    return new Promise((resolve) => {
      const psScript = `Add-Type -AssemblyName System.Drawing; (New-Object System.Drawing.Text.InstalledFontCollection).Families | ForEach-Object { $_.Name } | Sort-Object -Unique`;
      execFile(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-Command', psScript],
        { timeout: 6000, windowsHide: true },
        (err, stdout) => {
          if (err || !stdout) {
            resolve({ ok: false, fonts: [] });
            return;
          }
          const fonts = stdout
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter((s) => s.length > 0 && !s.startsWith('@'));
          cachedSystemFonts = fonts;
          resolve({ ok: true, fonts });
        }
      );
    });
  }

  if (process.platform === 'linux') {
    return new Promise((resolve) => {
      execFile(
        'fc-list',
        [':', 'family'],
        { timeout: 5000, maxBuffer: 4 * 1024 * 1024 },
        (err, stdout) => {
          if (err || !stdout) {
            resolve({ ok: false, fonts: [] });
            return;
          }
          const set = new Set();
          for (const line of stdout.split(/\r?\n/)) {
            for (const part of line.split(',')) {
              const name = part.trim();
              if (name && !name.startsWith('.')) {
                set.add(name);
              }
            }
          }
          const fonts = Array.from(set).sort((a, b) =>
            a.localeCompare(b, undefined, { sensitivity: 'base' })
          );
          cachedSystemFonts = fonts;
          resolve({ ok: true, fonts });
        }
      );
    });
  }

  if (process.platform === 'darwin') {
    return new Promise((resolve) => {
      execFile(
        'fc-list',
        [':', 'family'],
        { timeout: 5000, maxBuffer: 4 * 1024 * 1024 },
        (err, stdout) => {
          if (err || !stdout) {
            resolve({ ok: false, fonts: [] });
            return;
          }
          const set = new Set();
          for (const line of stdout.split(/\r?\n/)) {
            for (const part of line.split(',')) {
              const name = part.trim();
              if (name && !name.startsWith('.')) set.add(name);
            }
          }
          const fonts = Array.from(set).sort((a, b) =>
            a.localeCompare(b, undefined, { sensitivity: 'base' })
          );
          cachedSystemFonts = fonts;
          resolve({ ok: true, fonts });
        }
      );
    });
  }

  return { ok: true, fonts: [] };
});

// ==================== BUILT-IN AUTO-UPDATER (GitHub Releases, zero API rate limits) ====================

function parseSemver(ver) {
  const clean = String(ver || '0.0.0').replace(/^v/i, '').split('-')[0];
  return clean.split('.').map((n) => parseInt(n, 10) || 0);
}

function isNewerVersion(latest, current) {
  const a = parseSemver(latest);
  const b = parseSemver(current);
  for (let i = 0; i < 3; i++) {
    const va = a[i] || 0;
    const vb = b[i] || 0;
    if (va > vb) return true;
    if (va < vb) return false;
  }
  return false;
}

function fetchLatestReleaseTag() {
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: 'github.com',
        path: `/${GITHUB_REPO}/releases/latest`,
        method: 'HEAD',
        headers: { 'User-Agent': 'KiraNotePlusPlus-Updater' },
        timeout: 10000,
      },
      (res) => {
        const loc = res.headers.location || '';
        const m = /\/releases\/tag\/(v?[\d.]+)/i.exec(loc);
        if (m) {
          resolve(m[1].replace(/^v/i, ''));
        } else {
          reject(new Error('Nenhuma release encontrada no GitHub ainda.'));
        }
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('Tempo limite esgotado ao verificar atualizações.'));
    });
    req.end();
  });
}

function downloadFileWithProgress(url, destPath, onProgress, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 8) {
      reject(new Error('Muitos redirecionamentos durante o download.'));
      return;
    }
    const req = https.get(
      url,
      {
        headers: { 'User-Agent': 'KiraNotePlusPlus-Updater' },
        timeout: 30000,
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          downloadFileWithProgress(res.headers.location, destPath, onProgress, redirects + 1)
            .then(resolve)
            .catch(reject);
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`Falha ao baixar atualização (HTTP ${res.statusCode}).`));
          return;
        }

        const total = parseInt(res.headers['content-length'] || '0', 10);
        let received = 0;
        let lastPct = -1;

        const out = fs.createWriteStream(destPath);
        res.on('data', (chunk) => {
          received += chunk.length;
          if (total > 0) {
            const pct = Math.min(100, Math.round((received / total) * 100));
            if (pct !== lastPct) {
              lastPct = pct;
              onProgress(pct, received, total);
            }
          }
        });

        res.pipe(out);
        out.on('finish', () => {
          out.close(() => resolve(destPath));
        });
        out.on('error', (err) => {
          fs.unlink(destPath, () => {});
          reject(err);
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('Tempo limite esgotado durante o download.'));
    });
  });
}

ipcMain.handle('updater:getVersion', () => {
  return { version: app.getVersion(), isPackaged: app.isPackaged };
});

ipcMain.handle('updater:check', async () => {
  const currentVersion = app.getVersion();
  try {
    const latestVersion = await fetchLatestReleaseTag();
    const hasUpdate = isNewerVersion(latestVersion, currentVersion);
    const assetName =
      process.platform === 'win32'
        ? 'KiraNote-Setup.exe'
        : process.platform === 'linux'
          ? 'KiraNote-Linux.AppImage'
          : null;
    return {
      ok: true,
      currentVersion,
      latestVersion,
      hasUpdate,
      releaseUrl: `https://github.com/${GITHUB_REPO}/releases/tag/v${latestVersion}`,
      downloadUrl: assetName
        ? `https://github.com/${GITHUB_REPO}/releases/latest/download/${assetName}`
        : null,
    };
  } catch (err) {
    return {
      ok: false,
      currentVersion,
      hasUpdate: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
});

ipcMain.handle('updater:downloadAndInstall', async () => {
  const sendProgress = (payload) => {
    mainWindow?.webContents.send('updater:progress', payload);
  };

  try {
    const latestVersion = await fetchLatestReleaseTag();

    if (process.platform === 'win32') {
      const url = `https://github.com/${GITHUB_REPO}/releases/latest/download/KiraNote-Setup.exe`;
      const installerPath = path.join(os.tmpdir(), `KiraNote-Setup-v${latestVersion}.exe`);

      sendProgress({ stage: 'downloading', percent: 0 });
      await downloadFileWithProgress(url, installerPath, (percent) => {
        sendProgress({ stage: 'downloading', percent });
      });

      sendProgress({ stage: 'installing', percent: 100 });

      if (app.isPackaged) {
        // Silent in-place update + automatic relaunch of the updated Kira Note++!
        const exePath = process.execPath;
        const psScript = `Start-Sleep -Milliseconds 700; Start-Process -FilePath '${installerPath.replace(/'/g, "''")}' -ArgumentList '/S' -Wait; Start-Sleep -Milliseconds 400; if (Test-Path '${exePath.replace(/'/g, "''")}') { Start-Process -FilePath '${exePath.replace(/'/g, "''")}' }`;
        const child = spawn(
          'powershell.exe',
          ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', psScript],
          { detached: true, stdio: 'ignore' }
        );
        child.unref();
        setTimeout(() => app.quit(), 350);
      } else {
        // Dev mode: launch the installer normally so user can run it
        const child = spawn(installerPath, [], { detached: true, stdio: 'ignore' });
        child.unref();
      }
      return { ok: true, mode: app.isPackaged ? 'silent-relaunch' : 'installer-opened' };
    }

    if (process.platform === 'linux') {
      const currentAppImage = process.env.APPIMAGE;
      if (currentAppImage) {
        const url = `https://github.com/${GITHUB_REPO}/releases/latest/download/KiraNote-Linux.AppImage`;
        const tempPath = `${currentAppImage}.update`;
        sendProgress({ stage: 'downloading', percent: 0 });
        await downloadFileWithProgress(url, tempPath, (percent) => {
          sendProgress({ stage: 'downloading', percent });
        });
        sendProgress({ stage: 'installing', percent: 100 });
        fs.chmodSync(tempPath, 0o755);
        fs.renameSync(tempPath, currentAppImage);
        app.relaunch({ execPath: currentAppImage });
        setTimeout(() => app.exit(0), 300);
        return { ok: true, mode: 'appimage-relaunch' };
      } else {
        // Installed via .deb or source -> download .deb into Downloads & open release
        const url = `https://github.com/${GITHUB_REPO}/releases/latest/download/KiraNote-Linux.deb`;
        const dest = path.join(app.getPath('downloads'), `KiraNote-Linux-v${latestVersion}.deb`);
        sendProgress({ stage: 'downloading', percent: 0 });
        await downloadFileWithProgress(url, dest, (percent) => {
          sendProgress({ stage: 'downloading', percent });
        });
        sendProgress({ stage: 'done', percent: 100 });
        shell.showItemInFolder(dest);
        return { ok: true, mode: 'downloaded-deb', filePath: dest };
      }
    }

    shell.openExternal(`https://github.com/${GITHUB_REPO}/releases/latest`);
    return { ok: true, mode: 'opened-browser' };
  } catch (err) {
    sendProgress({ stage: 'error', percent: 0, error: String(err) });
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
});
