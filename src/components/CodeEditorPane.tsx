import React, { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { Compartment, EditorState } from '@codemirror/state';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLineGutter,
  highlightSpecialChars,
  drawSelection,
  dropCursor,
  rectangularSelection,
  crosshairCursor,
  highlightActiveLine,
} from '@codemirror/view';
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
  undo,
  redo,
} from '@codemirror/commands';
import {
  createSmartListsExtension,
  computeTaskStats,
  toggleSelectionAsChecklist,
  sortTasksPendingFirst,
  appendNewTask,
  StrikeCallbackPayload,
} from '../extensions/smartLists';
import {
  foldGutter,
  indentOnInput,
  bracketMatching,
  foldKeymap,
} from '@codemirror/language';
import {
  closeBrackets,
  autocompletion,
  closeBracketsKeymap,
  completionKeymap,
} from '@codemirror/autocomplete';
import {
  search,
  searchKeymap,
  highlightSelectionMatches,
  openSearchPanel,
  gotoLine,
} from '@codemirror/search';
import { ActionEvent, AppSettings, CursorMetrics, LanguageId } from '../types';
import { getLanguageExtension } from '../utils/languages';
import { createEditorTheme } from '../utils/themes';

export interface CodeEditorHandle {
  focus: () => void;
  openSearch: () => void;
  openGotoLine: () => void;
  triggerUndo: () => void;
  triggerRedo: () => void;
  toggleChecklist: () => void;
  sortTasks: () => void;
  addTask: () => void;
}

interface CodeEditorPaneProps {
  tabId: string;
  content: string;
  language: LanguageId;
  settings: AppSettings;
  onChange: (newContent: string, cursorOffset: number) => void;
  onAction: (event: ActionEvent, currentLineText: string, prevLines: string[]) => void;
  onMetricsChange: (metrics: CursorMetrics) => void;
}

export const CodeEditorPane = forwardRef<CodeEditorHandle, CodeEditorPaneProps>(
  ({ tabId, content, language, settings, onChange, onAction, onMetricsChange }, ref) => {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const viewRef = useRef<EditorView | null>(null);

    // Compartments for hot-reconfiguring without recreating the editor
    const langComp = useRef(new Compartment());
    const themeComp = useRef(new Compartment());
    const wrapComp = useRef(new Compartment());
    const gutterComp = useRef(new Compartment());
    const smartListComp = useRef(new Compartment());

    const smartListsEnabled = language === 'plaintext' || language === 'markdown';

    const handleTaskStrike = (payload: StrikeCallbackPayload) => {
      const view = viewRef.current;
      const lineInfo = view ? getSurroundingLines(view.state) : { currentLine: '', prevLines: [] };
      callbacksRef.current.onAction(
        {
          type: 'strike',
          x: payload.x,
          endX: payload.endX,
          y: payload.y,
          timestamp: performance.now(),
          combo: cadenceRef.current.combo,
          wpm: 45,
        },
        lineInfo.currentLine,
        lineInfo.prevLines
      );
    };

    // Keep latest callbacks in refs to avoid stale closures in CodeMirror listeners
    const callbacksRef = useRef({ onChange, onAction, onMetricsChange });
    callbacksRef.current = { onChange, onAction, onMetricsChange };

    // Typing cadence tracker (WPM + Combo)
    const cadenceRef = useRef({
      timestamps: [] as number[],
      combo: 0,
      lastTime: 0,
    });

    const computeMetrics = (state: EditorState): CursorMetrics => {
      const head = state.selection.main.head;
      const lineObj = state.doc.lineAt(head);
      const text = state.doc.toString();
      const trimmed = text.trim();
      const words = trimmed ? trimmed.split(/\s+/).length : 0;
      const sel = state.selection.main;
      return {
        line: lineObj.number,
        col: head - lineObj.from + 1,
        totalLines: state.doc.lines,
        words,
        chars: state.doc.length,
        selectionLength: Math.abs(sel.to - sel.from),
      };
    };

    const getSurroundingLines = (state: EditorState): { currentLine: string; prevLines: string[] } => {
      const head = state.selection.main.head;
      const lineObj = state.doc.lineAt(head);
      const prevLines: string[] = [];
      for (let ln = Math.max(1, lineObj.number - 3); ln < lineObj.number; ln++) {
        prevLines.push(state.doc.line(ln).text);
      }
      return { currentLine: lineObj.text, prevLines };
    };

    // Create CodeMirror view when tabId changes
    useEffect(() => {
      const host = hostRef.current;
      if (!host) return;

      const updateListener = EditorView.updateListener.of((update) => {
        if (update.selectionSet || update.docChanged) {
          callbacksRef.current.onMetricsChange(computeMetrics(update.state));
        }

        if (!update.docChanged) return;

        const newDoc = update.state.doc.toString();
        const head = update.state.selection.main.head;
        callbacksRef.current.onChange(newDoc, head);

        // Determine if user inserted or deleted text
        let inserted = '';
        let deleted = '';
        update.changes.iterChanges((fromA, toA, _fromB, _toB, insertedText) => {
          if (toA > fromA) {
            deleted += update.startState.doc.sliceString(fromA, toA);
          }
          if (insertedText.length > 0) {
            inserted += insertedText.toString();
          }
        });

        const isUserDelete =
          update.transactions.some(
            (tr) => tr.isUserEvent('delete') || tr.isUserEvent('delete.backward') || tr.isUserEvent('delete.forward') || tr.isUserEvent('delete.cut')
          ) || (deleted.length > 0 && inserted.length === 0);

        const isUserInput =
          update.transactions.some(
            (tr) => tr.isUserEvent('input') || tr.isUserEvent('input.type') || tr.isUserEvent('input.paste')
          ) || inserted.length > 0;

        if (!isUserDelete && !isUserInput) return;

        // Calculate screen coordinates of the caret right after DOM layout
        requestAnimationFrame(() => {
          const view = viewRef.current;
          if (!view) return;
          const pos = view.state.selection.main.head;
          const coords = view.coordsAtPos(pos);
          const fallbackRect = view.dom.getBoundingClientRect();
          const x = coords ? coords.left : fallbackRect.left + 140;
          const y = coords ? coords.top + (coords.bottom - coords.top) * 0.72 : fallbackRect.top + 120;

          // Update typing speed (WPM) and streak combo
          const now = performance.now();
          const cad = cadenceRef.current;
          if (now - cad.lastTime > 2000) {
            cad.combo = 0;
          }
          cad.lastTime = now;
          cad.combo += 1;
          cad.timestamps.push(now);
          cad.timestamps = cad.timestamps.filter((t) => now - t < 5000);
          // WPM = (chars in last 5s / 5 chars per word) * 12
          const wpm = Math.round((cad.timestamps.length / 5) * 12);

          const isNewline = !isUserDelete && inserted.includes('\n');
          const eventType: ActionEvent['type'] = isUserDelete
            ? 'erase'
            : isNewline
              ? 'newline'
              : 'write';

          const { currentLine, prevLines } = getSurroundingLines(view.state);

          callbacksRef.current.onAction(
            {
              type: eventType,
              x,
              y,
              char: inserted.slice(-1) || undefined,
              deletedText: deleted || undefined,
              timestamp: now,
              combo: cad.combo,
              wpm,
            },
            currentLine,
            prevLines
          );
        });
      });

      const state = EditorState.create({
        doc: content,
        extensions: [
          highlightSpecialChars(),
          history(),
          drawSelection(),
          dropCursor(),
          EditorState.allowMultipleSelections.of(true),
          indentOnInput(),
          bracketMatching(),
          closeBrackets(),
          autocompletion(),
          rectangularSelection(),
          crosshairCursor(),
          highlightActiveLine(),
          highlightSelectionMatches(),
          search({ top: true }),
          keymap.of([
            ...closeBracketsKeymap,
            ...defaultKeymap,
            ...searchKeymap,
            ...historyKeymap,
            ...foldKeymap,
            ...completionKeymap,
            indentWithTab,
          ]),
          gutterComp.current.of(
            settings.showLineNumbers
              ? [lineNumbers(), highlightActiveLineGutter(), foldGutter()]
              : []
          ),
          wrapComp.current.of(settings.wordWrap ? EditorView.lineWrapping : []),
          langComp.current.of(getLanguageExtension(language)),
          smartListComp.current.of(createSmartListsExtension(smartListsEnabled, handleTaskStrike)),
          themeComp.current.of(
            createEditorTheme(settings.theme, settings.fontFamily, settings.fontSize)
          ),
          updateListener,
        ],
      });

      const view = new EditorView({ state, parent: host });
      viewRef.current = view;
      callbacksRef.current.onMetricsChange(computeMetrics(state));
      view.focus();

      return () => {
        view.destroy();
        viewRef.current = null;
      };
      // Recreate view only when switching tabs!
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tabId]);

    // Sync external content updates (e.g., reloading from disk) without recreating editor
    useEffect(() => {
      const view = viewRef.current;
      if (!view) return;
      const current = view.state.doc.toString();
      if (current !== content) {
        view.dispatch({
          changes: { from: 0, to: current.length, insert: content },
        });
      }
    }, [content]);

    // Hot-update language & Smart Lists availability
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: [
          langComp.current.reconfigure(getLanguageExtension(language)),
          smartListComp.current.reconfigure(
            createSmartListsExtension(
              language === 'plaintext' || language === 'markdown',
              handleTaskStrike
            )
          ),
        ],
      });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [language]);

    // Hot-update theme & font
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: themeComp.current.reconfigure(
          createEditorTheme(settings.theme, settings.fontFamily, settings.fontSize)
        ),
      });
    }, [settings.theme, settings.fontFamily, settings.fontSize]);

    // Hot-update word wrap
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: wrapComp.current.reconfigure(
          settings.wordWrap ? EditorView.lineWrapping : []
        ),
      });
    }, [settings.wordWrap]);

    // Hot-update line numbers
    useEffect(() => {
      viewRef.current?.dispatch({
        effects: gutterComp.current.reconfigure(
          settings.showLineNumbers
            ? [lineNumbers(), highlightActiveLineGutter(), foldGutter()]
            : []
        ),
      });
    }, [settings.showLineNumbers]);

    useImperativeHandle(ref, () => ({
      focus: () => viewRef.current?.focus(),
      openSearch: () => {
        if (viewRef.current) {
          openSearchPanel(viewRef.current);
        }
      },
      openGotoLine: () => {
        if (viewRef.current) {
          gotoLine(viewRef.current);
        }
      },
      triggerUndo: () => {
        if (viewRef.current) undo(viewRef.current);
      },
      triggerRedo: () => {
        if (viewRef.current) redo(viewRef.current);
      },
      toggleChecklist: () => {
        if (!viewRef.current) return;
        const stats = computeTaskStats(viewRef.current.state.doc.toString());
        toggleSelectionAsChecklist(viewRef.current, stats.preferredStyle);
      },
      sortTasks: () => {
        if (viewRef.current) sortTasksPendingFirst(viewRef.current);
      },
      addTask: () => {
        if (!viewRef.current) return;
        const stats = computeTaskStats(viewRef.current.state.doc.toString());
        appendNewTask(viewRef.current, stats.preferredStyle);
      },
    }));

    return <div ref={hostRef} className="dn-cm-host" />;
  }
);

CodeEditorPane.displayName = 'CodeEditorPane';
