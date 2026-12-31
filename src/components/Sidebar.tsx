import React, { useState } from 'react';
import {
  Folder,
  FolderOpen,
  FileText,
  FileCode2,
  FilePlus,
  FolderPlus,
  RefreshCw,
  FolderInput,
  BookMarked,
  Trash2,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  Clock,
  Pencil,
} from 'lucide-react';
import { FileTreeNode } from '../types';

interface SidebarProps {
  visible: boolean;
  workspacePath: string | null;
  workspaceName: string;
  tree: FileTreeNode[];
  activeFilePath: string | null;
  recentFiles: string[];
  onOpenFile: (filePath: string) => void;
  onOpenFolder: () => void;
  onOpenVault: () => void;
  onRefresh: () => void;
  onCreateFile: (parentDir: string, fileName: string) => Promise<void>;
  onCreateFolder: (parentDir: string, folderName: string) => Promise<void>;
  onRenamePath: (oldPath: string, newName: string) => Promise<void>;
  onDeletePath: (targetPath: string) => Promise<void>;
  onRevealPath: (targetPath: string) => void;
}

const CODE_EXTS = new Set(['js', 'jsx', 'ts', 'tsx', 'py', 'html', 'css', 'json', 'c', 'cpp', 'h', 'java', 'cs', 'sql', 'rs', 'php', 'xml', 'yml', 'yaml']);

function isCodeFile(name: string) {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  return CODE_EXTS.has(ext);
}

export const Sidebar: React.FC<SidebarProps> = ({
  visible,
  workspacePath,
  workspaceName,
  tree,
  activeFilePath,
  recentFiles,
  onOpenFile,
  onOpenFolder,
  onOpenVault,
  onRefresh,
  onCreateFile,
  onCreateFolder,
  onRenamePath,
  onDeletePath,
  onRevealPath,
}) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [creating, setCreating] = useState<{ type: 'file' | 'folder'; parentDir: string } | null>(null);
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [showRecent, setShowRecent] = useState(true);

  if (!visible) return null;

  const toggleDir = (path: string) => {
    setExpanded((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  const handleConfirmCreate = async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || !creating) {
      setCreating(null);
      return;
    }
    if (creating.type === 'file') {
      await onCreateFile(creating.parentDir, trimmed);
    } else {
      await onCreateFolder(creating.parentDir, trimmed);
    }
    setInputValue('');
    setCreating(null);
  };

  const handleConfirmRename = async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || !renamingPath) {
      setRenamingPath(null);
      return;
    }
    await onRenamePath(renamingPath, trimmed);
    setInputValue('');
    setRenamingPath(null);
  };

  const renderNodes = (nodes: FileTreeNode[], depth = 0) => {
    return nodes.map((node) => {
      const isOpen = !!expanded[node.path];
      const isActive = activeFilePath === node.path;
      const isRenaming = renamingPath === node.path;

      return (
        <div key={node.path}>
          <div
            className={`dn-tree-item ${isActive ? 'active' : ''}`}
            style={{ paddingLeft: `${10 + depth * 14}px` }}
            onClick={() => {
              if (isRenaming) return;
              if (node.isDirectory) {
                toggleDir(node.path);
              } else {
                onOpenFile(node.path);
              }
            }}
          >
            <span className="dn-tree-chevron">
              {node.isDirectory ? (
                isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />
              ) : null}
            </span>
            <span className="dn-tree-icon">
              {node.isDirectory ? (
                isOpen ? <FolderOpen size={14} /> : <Folder size={14} />
              ) : isCodeFile(node.name) ? (
                <FileCode2 size={14} />
              ) : (
                <FileText size={14} />
              )}
            </span>

            {isRenaming ? (
              <input
                className="dn-tree-inline-input"
                autoFocus
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                onBlur={handleConfirmRename}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleConfirmRename();
                  if (e.key === 'Escape') setRenamingPath(null);
                }}
              />
            ) : (
              <span className="dn-tree-name" title={node.path}>
                {node.name}
              </span>
            )}

            {!isRenaming && (
              <div className="dn-tree-actions" onClick={(e) => e.stopPropagation()}>
                {node.isDirectory && (
                  <button
                    title="Novo arquivo aqui"
                    onClick={() => {
                      setExpanded((p) => ({ ...p, [node.path]: true }));
                      setCreating({ type: 'file', parentDir: node.path });
                      setInputValue('');
                    }}
                  >
                    <FilePlus size={12} />
                  </button>
                )}
                <button
                  title="Renomear"
                  onClick={() => {
                    setRenamingPath(node.path);
                    setInputValue(node.name);
                  }}
                >
                  <Pencil size={12} />
                </button>
                <button title="Abrir pasta do arquivo" onClick={() => onRevealPath(node.path)}>
                  <ExternalLink size={12} />
                </button>
                <button
                  title="Mover para Lixeira"
                  className="danger"
                  onClick={() => onDeletePath(node.path)}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            )}
          </div>

          {node.isDirectory && isOpen && node.children && (
            <div>{renderNodes(node.children, depth + 1)}</div>
          )}
        </div>
      );
    });
  };

  return (
    <aside className="dn-sidebar">
      <div className="dn-sidebar-header">
        <span className="dn-sidebar-title">EXPLORADOR</span>
        <div className="dn-sidebar-tools">
          <button
            title="Novo arquivo na pasta"
            disabled={!workspacePath}
            onClick={() => {
              if (!workspacePath) return;
              setCreating({ type: 'file', parentDir: workspacePath });
              setInputValue('');
            }}
          >
            <FilePlus size={14} />
          </button>
          <button
            title="Nova pasta"
            disabled={!workspacePath}
            onClick={() => {
              if (!workspacePath) return;
              setCreating({ type: 'folder', parentDir: workspacePath });
              setInputValue('');
            }}
          >
            <FolderPlus size={14} />
          </button>
          <button title="Abrir Cofre de Notas (Documentos/KiraNote++)" onClick={onOpenVault}>
            <BookMarked size={14} />
          </button>
          <button title="Abrir Pasta do PC" onClick={onOpenFolder}>
            <FolderInput size={14} />
          </button>
          <button title="Atualizar" onClick={onRefresh}>
            <RefreshCw size={13} />
          </button>
        </div>
      </div>

      <div className="dn-workspace-pill" title={workspacePath ?? 'Nenhuma pasta aberta'}>
        <FolderOpen size={13} />
        <span>{workspaceName || 'Cofre Kira Note++'}</span>
      </div>

      {creating && (
        <div className="dn-create-bar">
          <input
            autoFocus
            placeholder={creating.type === 'file' ? 'ex: anotacoes.txt ou app.js' : 'Nome da pasta...'}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onBlur={handleConfirmCreate}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleConfirmCreate();
              if (e.key === 'Escape') setCreating(null);
            }}
          />
        </div>
      )}

      <div className="dn-tree-scroll">
        {tree.length === 0 ? (
          <div className="dn-empty-tree">
            <p>Pasta vazia ou não selecionada.</p>
            <button onClick={onOpenFolder}>Abrir Pasta</button>
          </div>
        ) : (
          renderNodes(tree)
        )}
      </div>

      {recentFiles.length > 0 && (
        <div className="dn-recent-section">
          <button className="dn-recent-header" onClick={() => setShowRecent((v) => !v)}>
            <span className="dn-recent-label">
              <Clock size={12} />
              RECENTES ({recentFiles.length})
            </span>
            {showRecent ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
          {showRecent && (
            <div className="dn-recent-list">
              {recentFiles.slice(0, 8).map((fp) => {
                const name = fp.split(/[\\/]/).pop() ?? fp;
                return (
                  <button
                    key={fp}
                    className={`dn-recent-item ${activeFilePath === fp ? 'active' : ''}`}
                    title={fp}
                    onClick={() => onOpenFile(fp)}
                  >
                    <FileText size={12} />
                    <span>{name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
