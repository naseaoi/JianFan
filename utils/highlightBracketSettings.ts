import { HighlightBracketPair } from '../types';
import { readStorageItem } from './safeStorage';

export const HIGHLIGHT_BRACKET_OPTIONS = [
  { id: 'round-half', label: '半角圆括号', open: '(', close: ')' },
  { id: 'square-half', label: '半角方括号', open: '[', close: ']' },
  { id: 'curly-half', label: '半角花括号', open: '{', close: '}' },
  { id: 'round-full', label: '全角圆括号', open: '（', close: '）' },
  { id: 'square-full', label: '全角方括号', open: '【', close: '】' },
  { id: 'curly-full', label: '全角花括号', open: '｛', close: '｝' },
] as const satisfies ReadonlyArray<HighlightBracketPair>;

export type HighlightBracketId = (typeof HIGHLIGHT_BRACKET_OPTIONS)[number]['id'];

export const HIGHLIGHT_BRACKET_STORAGE_KEY = 'highlightBracketIds';
export const DEFAULT_HIGHLIGHT_BRACKET_IDS: HighlightBracketId[] = HIGHLIGHT_BRACKET_OPTIONS.map((option) => option.id);

const HIGHLIGHT_BRACKET_ID_SET = new Set<HighlightBracketId>(DEFAULT_HIGHLIGHT_BRACKET_IDS);

export function sanitizeHighlightBracketIds(value: unknown): HighlightBracketId[] {
  if (!Array.isArray(value)) {
    return [...DEFAULT_HIGHLIGHT_BRACKET_IDS];
  }

  const sanitized = value.filter((item): item is HighlightBracketId => {
    return typeof item === 'string' && HIGHLIGHT_BRACKET_ID_SET.has(item as HighlightBracketId);
  });

  return sanitized.filter((item, index) => sanitized.indexOf(item) === index);
}

export function readStoredHighlightBracketIds(): HighlightBracketId[] {
  if (typeof window === 'undefined') {
    return [...DEFAULT_HIGHLIGHT_BRACKET_IDS];
  }

  const raw = readStorageItem(HIGHLIGHT_BRACKET_STORAGE_KEY);
  if (!raw) {
    return [...DEFAULT_HIGHLIGHT_BRACKET_IDS];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [...DEFAULT_HIGHLIGHT_BRACKET_IDS];
    }

    const sanitized = sanitizeHighlightBracketIds(parsed);
    return parsed.length > 0 && sanitized.length === 0 ? [...DEFAULT_HIGHLIGHT_BRACKET_IDS] : sanitized;
  } catch {
    return [...DEFAULT_HIGHLIGHT_BRACKET_IDS];
  }
}

export function resolveHighlightBracketPairs(selectedIds: readonly HighlightBracketId[]): HighlightBracketPair[] {
  const selectedIdSet = new Set(selectedIds);
  return HIGHLIGHT_BRACKET_OPTIONS.filter((option) => selectedIdSet.has(option.id));
}
