import { Extension } from '@codemirror/state';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { cpp } from '@codemirror/lang-cpp';
import { java } from '@codemirror/lang-java';
import { sql } from '@codemirror/lang-sql';
import { xml } from '@codemirror/lang-xml';
import { rust } from '@codemirror/lang-rust';
import { php } from '@codemirror/lang-php';
import { yaml } from '@codemirror/lang-yaml';
import { LanguageId } from '../types';

export interface LanguageOption {
  id: LanguageId;
  label: string;
  extensions: string[];
  badge: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { id: 'plaintext', label: 'Texto Puro', extensions: ['txt', 'log', 'ini', 'cfg', 'env'], badge: 'TXT' },
  { id: 'markdown', label: 'Markdown', extensions: ['md', 'markdown'], badge: 'MD' },
  { id: 'javascript', label: 'JavaScript', extensions: ['js', 'jsx', 'mjs', 'cjs'], badge: 'JS' },
  { id: 'typescript', label: 'TypeScript', extensions: ['ts', 'tsx', 'mts', 'cts'], badge: 'TS' },
  { id: 'python', label: 'Python', extensions: ['py', 'pyw'], badge: 'PY' },
  { id: 'html', label: 'HTML', extensions: ['html', 'htm'], badge: 'HTML' },
  { id: 'css', label: 'CSS', extensions: ['css', 'scss'], badge: 'CSS' },
  { id: 'json', label: 'JSON', extensions: ['json', 'jsonc'], badge: 'JSON' },
  { id: 'cpp', label: 'C / C++', extensions: ['c', 'cpp', 'cc', 'cxx', 'h', 'hpp'], badge: 'C++' },
  { id: 'java', label: 'Java / C#', extensions: ['java', 'cs'], badge: 'JAVA' },
  { id: 'sql', label: 'SQL', extensions: ['sql'], badge: 'SQL' },
  { id: 'xml', label: 'XML / SVG', extensions: ['xml', 'svg', 'xaml', 'csproj'], badge: 'XML' },
  { id: 'rust', label: 'Rust', extensions: ['rs'], badge: 'RS' },
  { id: 'php', label: 'PHP', extensions: ['php'], badge: 'PHP' },
  { id: 'yaml', label: 'YAML', extensions: ['yml', 'yaml'], badge: 'YML' },
];

export function detectLanguageFromFilename(filename: string): LanguageId {
  const parts = filename.toLowerCase().split('.');
  if (parts.length < 2) return 'plaintext';
  const ext = parts[parts.length - 1];
  for (const lang of LANGUAGE_OPTIONS) {
    if (lang.extensions.includes(ext)) {
      return lang.id;
    }
  }
  return 'plaintext';
}

export function getLanguageExtension(lang: LanguageId): Extension {
  switch (lang) {
    case 'javascript':
      return javascript({ jsx: true });
    case 'typescript':
      return javascript({ jsx: true, typescript: true });
    case 'python':
      return python();
    case 'html':
      return html();
    case 'css':
      return css();
    case 'json':
      return json();
    case 'markdown':
      return markdown();
    case 'cpp':
      return cpp();
    case 'java':
      return java();
    case 'sql':
      return sql();
    case 'xml':
      return xml();
    case 'rust':
      return rust();
    case 'php':
      return php();
    case 'yaml':
      return yaml();
    case 'plaintext':
    default:
      return [];
  }
}

export function getLanguageLabel(lang: LanguageId): string {
  return LANGUAGE_OPTIONS.find((l) => l.id === lang)?.label ?? 'Texto Puro';
}
