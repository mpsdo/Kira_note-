import React from 'react';
import { CheckCircle2, Plus, ArrowUpDown, Sparkles } from 'lucide-react';
import { TaskStats } from '../types';

interface SmartListBarProps {
  stats: TaskStats;
  onAddTask: () => void;
  onSortTasks: () => void;
}

export const SmartListBar: React.FC<SmartListBarProps> = ({
  stats,
  onAddTask,
  onSortTasks,
}) => {
  if (stats.total === 0) return null;

  const pct = Math.round((stats.done / stats.total) * 100);
  const allDone = stats.done === stats.total;

  return (
    <div className={`dn-smartlist-bar ${allDone ? 'all-done' : ''}`}>
      <div className="dn-smartlist-left">
        {allDone ? (
          <Sparkles size={14} className="dn-sl-icon done" />
        ) : (
          <CheckCircle2 size={14} className="dn-sl-icon" />
        )}
        <span className="dn-sl-label">
          <strong>{stats.done}</strong>/{stats.total} concluído{stats.done === 1 ? '' : 's'}
        </span>
        <div className="dn-sl-progress-track" title={`${pct}% concluído`}>
          <div className="dn-sl-progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <span className="dn-sl-pct">{pct}%</span>
        {allDone && <span className="dn-sl-complete-tag">TUDO CONCLUÍDO!</span>}
      </div>

      <div className="dn-smartlist-right">
        <span className="dn-sl-hint">Ctrl+Enter riscar · Alt+↑↓ mover</span>
        <button className="dn-sl-btn" onClick={onSortTasks} title="Colocar tarefas pendentes no topo e concluídas no final">
          <ArrowUpDown size={12} />
          <span>Pendentes no topo</span>
        </button>
        <button className="dn-sl-btn primary" onClick={onAddTask} title="Adicionar nova tarefa na lista">
          <Plus size={13} />
          <span>Tarefa</span>
        </button>
      </div>
    </div>
  );
};
