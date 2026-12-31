import React from 'react';
import { Plus, X } from 'lucide-react';
import { EditorTab } from '../types';
import { LANGUAGE_OPTIONS } from '../utils/languages';

interface TabBarProps {
  tabs: EditorTab[];
  activeTabId: string | null;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
}

export const TabBar: React.FC<TabBarProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onNewTab,
}) => {
  return (
    <div className="dn-tabbar">
      <div className="dn-tabbar-scroll">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          const badge =
            LANGUAGE_OPTIONS.find((l) => l.id === tab.language)?.badge ?? 'TXT';
          return (
            <div
              key={tab.id}
              className={`dn-tab ${isActive ? 'active' : ''}`}
              title={tab.filePath || tab.title}
              onClick={() => onSelectTab(tab.id)}
              onMouseDown={(e) => {
                if (e.button === 1) {
                  e.preventDefault();
                  onCloseTab(tab.id);
                }
              }}
            >
              <span className={`dn-tab-badge lang-${tab.language}`}>{badge}</span>
              <span className="dn-tab-title">{tab.title}</span>
              {tab.isDirty && <span className="dn-tab-dirty" title="Alterações não salvas" />}
              <button
                className="dn-tab-close"
                title="Fechar aba (Ctrl+W)"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.id);
                }}
              >
                <X size={12} />
              </button>
            </div>
          );
        })}
        <button className="dn-tab-new" onClick={onNewTab} title="Nova aba (Ctrl+N)">
          <Plus size={14} />
        </button>
      </div>
    </div>
  );
};
