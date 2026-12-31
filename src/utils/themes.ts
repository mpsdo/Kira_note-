import { Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import { ThemeId } from '../types';
import { resolveFontSpec } from './fonts';

const paperHighlight = HighlightStyle.define([
  { tag: [t.keyword, t.modifier, t.controlKeyword], color: '#8f131b', fontWeight: '700' },
  { tag: [t.name, t.deleted, t.character, t.macroName], color: '#1b1815' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.labelName], color: '#1a3f6b', fontWeight: '600' },
  { tag: [t.color, t.constant(t.name), t.standard(t.name)], color: '#6b3e12' },
  { tag: [t.definition(t.name), t.separator], color: '#171412' },
  { tag: [t.typeName, t.className, t.number, t.changed, t.annotation, t.namespace], color: '#5c2b6e' },
  { tag: [t.operator, t.operatorKeyword, t.url, t.escape, t.regexp], color: '#7a2e2e' },
  { tag: [t.meta, t.comment], color: '#6d6253', fontStyle: 'italic' },
  { tag: t.strong, fontWeight: 'bold', color: '#14100e' },
  { tag: t.emphasis, fontStyle: 'italic' },
  { tag: t.strikethrough, textDecoration: 'line-through', color: '#8c2a2a' },
  { tag: t.link, color: '#1e4a7a', textDecoration: 'underline' },
  { tag: t.heading, fontWeight: 'bold', color: '#7a0e16' },
  { tag: [t.atom, t.bool, t.special(t.variableName)], color: '#9c2618' },
  { tag: [t.processingInstruction, t.string, t.inserted], color: '#1f5934' },
  { tag: t.invalid, color: '#c40f1d', textDecoration: 'underline wavy' },
]);

const shinigamiHighlight = HighlightStyle.define([
  { tag: [t.keyword, t.modifier, t.controlKeyword], color: '#ff5263', fontWeight: '600' },
  { tag: [t.name, t.character, t.macroName], color: '#e6e2dc' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.labelName], color: '#7cc4fa' },
  { tag: [t.propertyName], color: '#d4c9ba' },
  { tag: [t.color, t.constant(t.name), t.standard(t.name)], color: '#f5b971' },
  { tag: [t.typeName, t.className, t.annotation, t.namespace], color: '#d89cf6' },
  { tag: [t.number, t.atom, t.bool], color: '#ff9e64' },
  { tag: [t.operator, t.operatorKeyword, t.regexp], color: '#f2777a' },
  { tag: [t.meta, t.comment], color: '#6b6570', fontStyle: 'italic' },
  { tag: t.strong, fontWeight: 'bold', color: '#ffffff' },
  { tag: t.emphasis, fontStyle: 'italic' },
  { tag: t.strikethrough, textDecoration: 'line-through' },
  { tag: t.link, color: '#7cc4fa', textDecoration: 'underline' },
  { tag: t.heading, fontWeight: 'bold', color: '#ff5263' },
  { tag: [t.string, t.inserted], color: '#98e08e' },
  { tag: t.deleted, color: '#ff5263' },
  { tag: t.invalid, color: '#ff2a3c', textDecoration: 'underline wavy' },
]);

const tokyoHighlight = HighlightStyle.define([
  { tag: [t.keyword, t.modifier, t.controlKeyword], color: '#f472b6', fontWeight: '600' },
  { tag: [t.name, t.character, t.macroName], color: '#e2e8f0' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#38bdf8' },
  { tag: [t.propertyName], color: '#cbd5e1' },
  { tag: [t.typeName, t.className, t.namespace], color: '#c084fc' },
  { tag: [t.number, t.atom, t.bool], color: '#fbbf24' },
  { tag: [t.operator, t.operatorKeyword], color: '#94a3b8' },
  { tag: [t.meta, t.comment], color: '#64748b', fontStyle: 'italic' },
  { tag: t.heading, fontWeight: 'bold', color: '#f43f5e' },
  { tag: [t.string, t.inserted], color: '#4ade80' },
  { tag: t.invalid, color: '#fb7185' },
]);

export function createEditorTheme(
  themeId: ThemeId,
  fontId: string,
  fontSize: number
): Extension {
  const { cssFamily: fontFamily, lineHeightRatio } = resolveFontSpec(fontId);
  const lineHeightPx = Math.round(fontSize * lineHeightRatio);

  if (themeId === 'kiranote-paper') {
    const paperTheme = EditorView.theme(
      {
        '&': {
          color: '#1b1815',
          backgroundColor: '#f3ecd8',
          fontSize: `${fontSize}px`,
          fontFamily,
          height: '100%',
        },
        '.cm-scroller': {
          fontFamily,
          lineHeight: `${lineHeightPx}px`,
          overflow: 'auto',
          backgroundColor: '#f3ecd8',
          backgroundImage: `
            radial-gradient(ellipse at 50% 0%, rgba(255,252,240,0.45), transparent 70%),
            linear-gradient(90deg, rgba(160, 42, 42, 0.22) 0px, rgba(160, 42, 42, 0.22) 2px, transparent 2px)
          `,
          backgroundSize: '100% 100%, 100% 100%',
          backgroundPosition: '0 0, 56px 0',
          backgroundAttachment: 'local',
        },
        '.cm-content': {
          caretColor: '#8b0000',
          padding: '20px 36px 260px 26px',
          minHeight: '100%',
          backgroundImage: `repeating-linear-gradient(
            to bottom,
            transparent 0px,
            transparent ${lineHeightPx - 1}px,
            rgba(72, 62, 48, 0.20) ${lineHeightPx - 1}px,
            rgba(72, 62, 48, 0.20) ${lineHeightPx}px
          )`,
          backgroundPosition: '0 20px',
          backgroundAttachment: 'local',
        },
        '.cm-line': {
          padding: '0 4px',
          lineHeight: `${lineHeightPx}px`,
        },
        '.cm-cursor, .cm-dropCursor': {
          borderLeftColor: '#8b0000',
          borderLeftWidth: '2.5px',
        },
        '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
          backgroundColor: 'rgba(155, 28, 36, 0.20)',
        },
        '.cm-activeLine': {
          backgroundColor: 'rgba(139, 0, 0, 0.055)',
        },
        '.cm-gutters': {
          backgroundColor: '#eae0c6',
          color: '#7c705d',
          borderRight: '2px solid rgba(155, 34, 38, 0.35)',
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '12px',
          minWidth: '54px',
        },
        '.cm-activeLineGutter': {
          backgroundColor: 'rgba(139, 0, 0, 0.11)',
          color: '#7a0e16',
          fontWeight: '700',
        },
        '.cm-matchingBracket': {
          backgroundColor: 'rgba(139, 0, 0, 0.18)',
          outline: '1px solid rgba(139, 0, 0, 0.45)',
        },
        '.cm-searchMatch': {
          backgroundColor: 'rgba(217, 119, 6, 0.3)',
          outline: '1px solid rgba(180, 83, 9, 0.6)',
        },
        '.cm-searchMatch.cm-searchMatch-selected': {
          backgroundColor: 'rgba(185, 28, 28, 0.32)',
        },
        '.cm-panels': {
          backgroundColor: '#1a1718',
          color: '#ece6d8',
          borderBottom: '1px solid #352d2f',
        },
        '.cm-panels input, .cm-panels button': {
          fontFamily: "'Inter', sans-serif",
        },
      },
      { dark: false }
    );
    return [paperTheme, syntaxHighlighting(paperHighlight)];
  }

  if (themeId === 'tokyo-midnight') {
    const tokyoTheme = EditorView.theme(
      {
        '&': {
          color: '#e2e8f0',
          backgroundColor: '#0c111d',
          fontSize: `${fontSize}px`,
          fontFamily,
          height: '100%',
        },
        '.cm-scroller': {
          fontFamily,
          lineHeight: `${lineHeightPx}px`,
          overflow: 'auto',
          backgroundColor: '#0c111d',
        },
        '.cm-content': {
          caretColor: '#f43f5e',
          padding: '20px 36px 260px 18px',
          minHeight: '100%',
          backgroundImage: `repeating-linear-gradient(
            to bottom,
            transparent 0px,
            transparent ${lineHeightPx - 1}px,
            rgba(148, 163, 184, 0.08) ${lineHeightPx - 1}px,
            rgba(148, 163, 184, 0.08) ${lineHeightPx}px
          )`,
          backgroundPosition: '0 20px',
          backgroundAttachment: 'local',
        },
        '.cm-line': {
          lineHeight: `${lineHeightPx}px`,
        },
        '.cm-cursor, .cm-dropCursor': {
          borderLeftColor: '#f43f5e',
          borderLeftWidth: '2.5px',
        },
        '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
          backgroundColor: 'rgba(244, 63, 94, 0.25)',
        },
        '.cm-activeLine': {
          backgroundColor: 'rgba(56, 189, 248, 0.06)',
        },
        '.cm-gutters': {
          backgroundColor: '#090d16',
          color: '#475569',
          borderRight: '1px solid #1e293b',
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '12px',
          minWidth: '52px',
        },
        '.cm-activeLineGutter': {
          backgroundColor: '#131c2e',
          color: '#f43f5e',
          fontWeight: '600',
        },
        '.cm-matchingBracket': {
          backgroundColor: 'rgba(56, 189, 248, 0.22)',
          outline: '1px solid rgba(56, 189, 248, 0.5)',
        },
        '.cm-panels': {
          backgroundColor: '#111827',
          color: '#e2e8f0',
          borderBottom: '1px solid #1f2937',
        },
      },
      { dark: true }
    );
    return [tokyoTheme, syntaxHighlighting(tokyoHighlight)];
  }

  // Default: shinigami-dark
  const darkTheme = EditorView.theme(
    {
      '&': {
        color: '#e8e4dc',
        backgroundColor: '#111013',
        fontSize: `${fontSize}px`,
        fontFamily,
        height: '100%',
      },
      '.cm-scroller': {
        fontFamily,
        lineHeight: `${lineHeightPx}px`,
        overflow: 'auto',
        backgroundColor: '#111013',
      },
      '.cm-content': {
        caretColor: '#e63946',
        padding: '20px 36px 260px 18px',
        minHeight: '100%',
        backgroundImage: `repeating-linear-gradient(
          to bottom,
          transparent 0px,
          transparent ${lineHeightPx - 1}px,
          rgba(255, 255, 255, 0.035) ${lineHeightPx - 1}px,
          rgba(255, 255, 255, 0.035) ${lineHeightPx}px
        )`,
        backgroundPosition: '0 20px',
        backgroundAttachment: 'local',
      },
      '.cm-line': {
        lineHeight: `${lineHeightPx}px`,
      },
      '.cm-cursor, .cm-dropCursor': {
        borderLeftColor: '#e63946',
        borderLeftWidth: '2.5px',
      },
      '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
        backgroundColor: 'rgba(230, 57, 70, 0.28)',
      },
      '.cm-activeLine': {
        backgroundColor: 'rgba(230, 57, 70, 0.075)',
      },
      '.cm-gutters': {
        backgroundColor: '#0c0b0e',
        color: '#5a5561',
        borderRight: '1px solid #242028',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: '12px',
        minWidth: '52px',
      },
      '.cm-activeLineGutter': {
        backgroundColor: '#1a1518',
        color: '#e63946',
        fontWeight: '600',
      },
      '.cm-matchingBracket': {
        backgroundColor: 'rgba(230, 57, 70, 0.26)',
        outline: '1px solid rgba(230, 57, 70, 0.6)',
      },
      '.cm-searchMatch': {
        backgroundColor: 'rgba(245, 185, 113, 0.25)',
        outline: '1px solid rgba(245, 185, 113, 0.6)',
      },
      '.cm-searchMatch.cm-searchMatch-selected': {
        backgroundColor: 'rgba(230, 57, 70, 0.4)',
      },
      '.cm-panels': {
        backgroundColor: '#18151b',
        color: '#e8e4dc',
        borderBottom: '1px solid #2b2630',
      },
    },
    { dark: true }
  );

  return [darkTheme, syntaxHighlighting(shinigamiHighlight)];
}
