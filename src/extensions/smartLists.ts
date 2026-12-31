import { Extension, Prec, Range } from '@codemirror/state';
import {
  Decoration,
  DecorationSet,
  EditorView,
  keymap,
  ViewPlugin,
  ViewUpdate,
  WidgetType,
} from '@codemirror/view';
import { TaskStats } from '../types';

/**
 * Matches checklist lines in plain text & Markdown:
 *   ( ) -> ACADEMIA
 *   () -> ACADEMIA
 *   (x) -> ACADEMIA
 *   ( ) ACADEMIA
 *   [ ] ACADEMIA
 *   - [ ] ACADEMIA
 *   - [x] ACADEMIA
 */
const CHECKBOX_RE = /^(\s*)((?:[-*+]\s+)?)(\(\s?[xX]?\s?\)|\[\s?[xX]?\s?\])(\s*(?:->\s*)?)(.*)$/;
const ORDERED_RE = /^(\s*)(\d+)([.)]\s+)(.*)$/;
const BULLET_RE = /^(\s*)(->\s+|[-*•]\s+)(.*)$/;

export interface StrikeCallbackPayload {
  x: number;
  endX: number;
  y: number;
  checked: boolean;
}

class CheckboxWidget extends WidgetType {
  constructor(
    readonly checked: boolean,
    readonly shape: 'circle' | 'square',
    readonly from: number,
    readonly to: number,
    readonly rawToken: string,
    readonly onStrike: (payload: StrikeCallbackPayload) => void
  ) {
    super();
  }

  eq(other: CheckboxWidget) {
    return (
      other.checked === this.checked &&
      other.shape === this.shape &&
      other.from === this.from &&
      other.to === this.to
    );
  }

  toDOM(view: EditorView) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `dn-smart-cb ${this.shape} ${this.checked ? 'checked' : ''}`;
    btn.title = this.checked ? 'Desmarcar tarefa (Ctrl+Enter)' : 'Concluir e riscar tarefa (Ctrl+Enter)';
    btn.setAttribute('aria-label', this.checked ? 'Tarefa concluída' : 'Tarefa pendente');
    btn.textContent = this.checked ? '✓' : '';

    btn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleCheckboxAtPos(view, this.from, this.onStrike);
    });

    return btn;
  }

  ignoreEvent() {
    return true;
  }
}

export function toggleCheckboxAtPos(
  view: EditorView,
  pos: number,
  onStrike?: (payload: StrikeCallbackPayload) => void
): boolean {
  const line = view.state.doc.lineAt(pos);
  const m = CHECKBOX_RE.exec(line.text);
  if (!m) return false;

  const indent = m[1];
  const bullet = m[2];
  const token = m[3];
  const isParen = token.startsWith('(');
  const wasChecked = /[xX]/.test(token);
  const replacement = isParen ? (wasChecked ? '( )' : '(x)') : wasChecked ? '[ ]' : '[x]';

  const tokenStart = line.from + indent.length + bullet.length;
  const tokenEnd = tokenStart + token.length;

  view.dispatch({
    changes: { from: tokenStart, to: tokenEnd, insert: replacement },
  });

  if (!wasChecked && onStrike) {
    requestAnimationFrame(() => {
      const updatedLine = view.state.doc.line(line.number);
      const startCoords = view.coordsAtPos(updatedLine.from + indent.length);
      const endCoords = view.coordsAtPos(updatedLine.to);
      if (startCoords) {
        const y = startCoords.top + (startCoords.bottom - startCoords.top) * 0.56;
        const endX = endCoords && endCoords.left > startCoords.left + 20
          ? endCoords.left
          : startCoords.left + 160;
        onStrike({ x: startCoords.left, endX, y, checked: true });
      }
    });
  }

  return true;
}

export function computeTaskStats(text: string): TaskStats {
  const lines = text.split(/\r?\n/);
  let total = 0;
  let done = 0;
  const styleCounts = {
    'paren-arrow': 0,
    paren: 0,
    bracket: 0,
    'md-bracket': 0,
  };

  for (const line of lines) {
    const m = CHECKBOX_RE.exec(line);
    if (!m) continue;
    total++;
    const bullet = m[2];
    const token = m[3];
    const sep = m[4];
    if (/[xX]/.test(token)) done++;

    if (token.startsWith('(')) {
      if (sep.includes('->')) styleCounts['paren-arrow']++;
      else styleCounts.paren++;
    } else if (bullet.trim().length > 0) {
      styleCounts['md-bracket']++;
    } else {
      styleCounts.bracket++;
    }
  }

  let preferredStyle: TaskStats['preferredStyle'] = 'paren-arrow';
  let best = -1;
  (Object.keys(styleCounts) as TaskStats['preferredStyle'][]).forEach((k) => {
    if (styleCounts[k] > best) {
      best = styleCounts[k];
      preferredStyle = k;
    }
  });

  return { total, done, preferredStyle: best > 0 ? preferredStyle : 'paren-arrow' };
}

export function getPrefixForStyle(style: TaskStats['preferredStyle']): string {
  switch (style) {
    case 'paren-arrow':
      return '( ) -> ';
    case 'paren':
      return '( ) ';
    case 'md-bracket':
      return '- [ ] ';
    case 'bracket':
    default:
      return '[ ] ';
  }
}

/**
 * Converts selected lines (or current line) into checklist items,
 * or strips checklist prefixes if all selected lines are already checklists.
 */
export function toggleSelectionAsChecklist(
  view: EditorView,
  preferredStyle: TaskStats['preferredStyle']
): boolean {
  const sel = view.state.selection.main;
  const startLine = view.state.doc.lineAt(sel.from).number;
  const endLine = view.state.doc.lineAt(sel.to).number;
  const prefix = getPrefixForStyle(preferredStyle);

  let allChecklists = true;
  for (let ln = startLine; ln <= endLine; ln++) {
    const text = view.state.doc.line(ln).text;
    if (text.trim().length === 0) continue;
    if (!CHECKBOX_RE.test(text)) {
      allChecklists = false;
      break;
    }
  }

  const changes: { from: number; to: number; insert: string }[] = [];
  for (let ln = startLine; ln <= endLine; ln++) {
    const line = view.state.doc.line(ln);
    const m = CHECKBOX_RE.exec(line.text);
    if (allChecklists && m) {
      const stripLen = m[1].length + m[2].length + m[3].length + m[4].length;
      changes.push({ from: line.from, to: line.from + stripLen, insert: m[1] });
    } else if (!allChecklists && !m) {
      const indentMatch = /^(\s*)(.*)$/.exec(line.text);
      const indent = indentMatch ? indentMatch[1] : '';
      const rest = indentMatch ? indentMatch[2] : line.text;
      changes.push({
        from: line.from,
        to: line.to,
        insert: `${indent}${prefix}${rest}`,
      });
    }
  }

  if (changes.length > 0) {
    view.dispatch({ changes });
    view.focus();
  }
  return true;
}

/**
 * Sorts contiguous checklist blocks so pending tasks stay at the top
 * and completed (x)/[x] tasks move cleanly to the bottom of each block.
 */
export function sortTasksPendingFirst(view: EditorView): boolean {
  const doc = view.state.doc;
  const lines: string[] = [];
  for (let i = 1; i <= doc.lines; i++) {
    lines.push(doc.line(i).text);
  }

  const result = [...lines];
  let i = 0;
  let changed = false;

  while (i < result.length) {
    if (!CHECKBOX_RE.test(result[i])) {
      i++;
      continue;
    }
    const start = i;
    while (i < result.length && CHECKBOX_RE.test(result[i])) {
      i++;
    }
    const block = result.slice(start, i);
    const pending: string[] = [];
    const completed: string[] = [];
    for (const item of block) {
      const m = CHECKBOX_RE.exec(item);
      if (m && /[xX]/.test(m[3])) completed.push(item);
      else pending.push(item);
    }
    const sorted = [...pending, ...completed];
    for (let k = 0; k < sorted.length; k++) {
      if (result[start + k] !== sorted[k]) changed = true;
      result[start + k] = sorted[k];
    }
  }

  if (changed) {
    view.dispatch({
      changes: { from: 0, to: doc.length, insert: result.join('\n') },
    });
  }
  view.focus();
  return changed;
}

/** Appends a new task item at the bottom of the active checklist (or end of doc) */
export function appendNewTask(
  view: EditorView,
  preferredStyle: TaskStats['preferredStyle']
): void {
  const doc = view.state.doc;
  const prefix = getPrefixForStyle(preferredStyle);
  const lastLine = doc.line(doc.lines);
  const needsNewline = lastLine.text.trim().length > 0;
  const insertText = needsNewline ? `\n${prefix}` : prefix;
  const pos = doc.length;

  view.dispatch({
    changes: { from: pos, to: pos, insert: insertText },
    selection: { anchor: pos + insertText.length },
  });
  view.focus();
}

function buildDecorations(
  view: EditorView,
  onStrike: (payload: StrikeCallbackPayload) => void
): DecorationSet {
  const builder: Range<Decoration>[] = [];
  const cursorHead = view.state.selection.main.head;

  for (const { from, to } of view.visibleRanges) {
    let pos = from;
    while (pos <= to) {
      const line = view.state.doc.lineAt(pos);
      const text = line.text;

      // 1. Checklist interactive widget + done strike-through
      const cbMatch = CHECKBOX_RE.exec(text);
      if (cbMatch) {
        const indent = cbMatch[1];
        const bullet = cbMatch[2];
        const token = cbMatch[3];
        const sep = cbMatch[4];
        const tokenFrom = line.from + indent.length + bullet.length;
        const tokenTo = tokenFrom + token.length;
        const checked = /[xX]/.test(token);
        const shape = token.startsWith('(') ? 'circle' : 'square';

        // Keep raw text editable only if cursor is literally inside the checkbox brackets/parens
        const cursorInsideToken = cursorHead > tokenFrom && cursorHead < tokenTo;
        if (!cursorInsideToken) {
          builder.push(
            Decoration.replace({
              widget: new CheckboxWidget(checked, shape, tokenFrom, tokenTo, token, onStrike),
            }).range(tokenFrom, tokenTo)
          );
        }

        if (checked) {
          const contentStart = tokenTo + sep.length;
          if (contentStart < line.to) {
            builder.push(
              Decoration.mark({ class: 'dn-task-done' }).range(contentStart, line.to)
            );
          }
        }
      }

      // 2. Smart inline tags (!urgente, !alta, #tag, @data/pessoa)
      const tagRe = /(^|\s)(![a-zA-ZÀ-ÿ0-9_-]+|#[a-zA-ZÀ-ÿ0-9_-]+|@[a-zA-ZÀ-ÿ0-9_-]+)/g;
      let tm: RegExpExecArray | null;
      while ((tm = tagRe.exec(text)) !== null) {
        const lead = tm[1].length;
        const tagText = tm[2];
        const start = line.from + tm.index + lead;
        const end = start + tagText.length;
        const cls = tagText.startsWith('!')
          ? 'dn-tag-urgent'
          : tagText.startsWith('#')
            ? 'dn-tag-hash'
            : 'dn-tag-at';
        builder.push(Decoration.mark({ class: cls }).range(start, end));
      }

      pos = line.to + 1;
    }
  }

  builder.sort((a, b) => a.from - b.from || a.value.startSide - b.value.startSide);
  return Decoration.set(builder, true);
}

export function createSmartListsExtension(
  enabled: boolean,
  onStrike: (payload: StrikeCallbackPayload) => void
): Extension {
  if (!enabled) return [];

  const smartDecorations = ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        this.decorations = buildDecorations(view, onStrike);
      }
      update(update: ViewUpdate) {
        if (update.docChanged || update.viewportChanged || update.selectionSet) {
          this.decorations = buildDecorations(update.view, onStrike);
        }
      }
    },
    { decorations: (v) => v.decorations }
  );

  const smartKeymap = Prec.high(
    keymap.of([
      {
        key: 'Enter',
        run: (view) => {
          const sel = view.state.selection.main;
          if (!sel.empty) return false;
          const line = view.state.doc.lineAt(sel.head);

          // 1. Checklist continuation
          const cb = CHECKBOX_RE.exec(line.text);
          if (cb) {
            const [, indent, bullet, token, sep, content] = cb;
            const prefixLen = indent.length + bullet.length + token.length + sep.length;
            if (sel.head < line.from + prefixLen) return false;

            // Empty list item + Enter -> exit list cleanly
            if (content.trim().length === 0 && sel.head === line.to) {
              view.dispatch({
                changes: { from: line.from, to: line.to, insert: '' },
              });
              return true;
            }

            const uncheckedToken = token.startsWith('(') ? '( )' : '[ ]';
            const cleanSep = sep.length > 0 ? sep : ' ';
            const nextPrefix = `\n${indent}${bullet}${uncheckedToken}${cleanSep}`;
            view.dispatch({
              changes: { from: sel.head, to: sel.head, insert: nextPrefix },
              selection: { anchor: sel.head + nextPrefix.length },
              userEvent: 'input.type',
            });
            return true;
          }

          // 2. Numbered list continuation (auto-increment!)
          const ord = ORDERED_RE.exec(line.text);
          if (ord) {
            const [, indent, numStr, sep, content] = ord;
            const prefixLen = indent.length + numStr.length + sep.length;
            if (sel.head < line.from + prefixLen) return false;

            if (content.trim().length === 0 && sel.head === line.to) {
              view.dispatch({
                changes: { from: line.from, to: line.to, insert: '' },
              });
              return true;
            }

            const nextNum = parseInt(numStr, 10) + 1;
            const nextPrefix = `\n${indent}${nextNum}${sep}`;
            view.dispatch({
              changes: { from: sel.head, to: sel.head, insert: nextPrefix },
              selection: { anchor: sel.head + nextPrefix.length },
              userEvent: 'input.type',
            });
            return true;
          }

          // 3. Bullet / Arrow list continuation
          const bul = BULLET_RE.exec(line.text);
          if (bul) {
            const [, indent, marker, content] = bul;
            const prefixLen = indent.length + marker.length;
            if (sel.head < line.from + prefixLen) return false;

            if (content.trim().length === 0 && sel.head === line.to) {
              view.dispatch({
                changes: { from: line.from, to: line.to, insert: '' },
              });
              return true;
            }

            const nextPrefix = `\n${indent}${marker}`;
            view.dispatch({
              changes: { from: sel.head, to: sel.head, insert: nextPrefix },
              selection: { anchor: sel.head + nextPrefix.length },
              userEvent: 'input.type',
            });
            return true;
          }

          return false;
        },
      },
      {
        key: 'Tab',
        run: (view) => {
          const sel = view.state.selection.main;
          if (!sel.empty) return false;
          const line = view.state.doc.lineAt(sel.head);
          if (!CHECKBOX_RE.test(line.text) && !ORDERED_RE.test(line.text) && !BULLET_RE.test(line.text)) {
            return false;
          }
          view.dispatch({
            changes: { from: line.from, to: line.from, insert: '  ' },
            selection: { anchor: sel.head + 2 },
          });
          return true;
        },
      },
      {
        key: 'Shift-Tab',
        run: (view) => {
          const sel = view.state.selection.main;
          if (!sel.empty) return false;
          const line = view.state.doc.lineAt(sel.head);
          if (!CHECKBOX_RE.test(line.text) && !ORDERED_RE.test(line.text) && !BULLET_RE.test(line.text)) {
            return false;
          }
          const leading = /^ {1,2}|\t/.exec(line.text);
          if (!leading) return true;
          const removeLen = leading[0].length;
          view.dispatch({
            changes: { from: line.from, to: line.from + removeLen, insert: '' },
            selection: { anchor: Math.max(line.from, sel.head - removeLen) },
          });
          return true;
        },
      },
      {
        key: 'Mod-Enter',
        run: (view) => {
          const head = view.state.selection.main.head;
          if (toggleCheckboxAtPos(view, head, onStrike)) {
            return true;
          }
          // Not yet a checklist -> turn this line into a checklist!
          const stats = computeTaskStats(view.state.doc.toString());
          return toggleSelectionAsChecklist(view, stats.preferredStyle);
        },
      },
      {
        key: 'Mod-Shift-l',
        run: (view) => {
          const stats = computeTaskStats(view.state.doc.toString());
          return toggleSelectionAsChecklist(view, stats.preferredStyle);
        },
      },
    ])
  );

  return [smartDecorations, smartKeymap];
}
