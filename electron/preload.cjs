const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('kiraNoteAPI', {
  isElectron: true,
  platform: process.platform,
  getPathForFile: (file) => {
    try {
      return webUtils.getPathForFile(file);
    } catch {
      return '';
    }
  },
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggleMaximize'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    close: () => ipcRenderer.invoke('window:close'),
    onMaximizedChange: (cb) => {
      const listener = (_e, val) => cb(val);
      ipcRenderer.on('window:maximized', listener);
      return () => ipcRenderer.removeListener('window:maximized', listener);
    },
  },
  fs: {
    getVaultDir: () => ipcRenderer.invoke('fs:getVaultDir'),
    openFileDialog: () => ipcRenderer.invoke('fs:openFileDialog'),
    openFolderDialog: () => ipcRenderer.invoke('fs:openFolderDialog'),
    readDirTree: (dirPath) => ipcRenderer.invoke('fs:readDirTree', dirPath),
    readFile: (filePath) => ipcRenderer.invoke('fs:readFile', filePath),
    saveFile: (filePath, content) => ipcRenderer.invoke('fs:saveFile', filePath, content),
    saveFileAsDialog: (defaultName, content) => ipcRenderer.invoke('fs:saveFileAsDialog', defaultName, content),
    createFile: (parentDir, fileName) => ipcRenderer.invoke('fs:createFile', parentDir, fileName),
    createFolder: (parentDir, folderName) => ipcRenderer.invoke('fs:createFolder', parentDir, folderName),
    renamePath: (oldPath, newName) => ipcRenderer.invoke('fs:renamePath', oldPath, newName),
    deletePath: (targetPath) => ipcRenderer.invoke('fs:deletePath', targetPath),
    revealInExplorer: (targetPath) => ipcRenderer.invoke('fs:revealInExplorer', targetPath),
  },
  fonts: {
    listSystemFonts: () => ipcRenderer.invoke('fonts:listSystemFonts'),
  },
  updater: {
    getVersion: () => ipcRenderer.invoke('updater:getVersion'),
    check: () => ipcRenderer.invoke('updater:check'),
    downloadAndInstall: () => ipcRenderer.invoke('updater:downloadAndInstall'),
    onProgress: (cb) => {
      const listener = (_e, data) => cb(data);
      ipcRenderer.on('updater:progress', listener);
      return () => ipcRenderer.removeListener('updater:progress', listener);
    },
  },
  session: {
    load: () => ipcRenderer.invoke('session:load'),
    save: (data) => ipcRenderer.invoke('session:save', data),
  },
});
