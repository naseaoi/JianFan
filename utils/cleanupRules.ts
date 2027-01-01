import { CLEANUP_ACTIONS, type CleanupAction } from '../config/textActions';
import type { HighlightBracketPair, TextRange } from '../types';
import { HIGHLIGHT_BRACKET_OPTIONS } from './highlightBracketSettings';
import { isClosingDelimiter, isSentencePunctuation, TEXT_LINE_BREAK } from './textPunctuation';

export interface CleanupMatch {
  count: number;
  ranges: TextRange[];
}

function bracketRanges(text: string, pairs: readonly HighlightBracketPair[]): TextRange[] {
  if (!pairs.length) return [];
  const ends = new Int32Array(text.length);
  const opens = new Map<string, number[]>();
  const closes = new Map<string, number[]>();
  for (const { open, close } of pairs) {
    const stack: number[] = [];
    opens.set(open, stack);
    closes.set(close, stack);
  }
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const stack = opens.get(char);
    if (stack) stack.push(i);
    else {
      const start = closes.get(char)?.pop();
      if (start !== undefined) ends[start] = i + 1;
    }
  }
  const ranges: TextRange[] = [];
  for (let start = 0; start < ends.length; start++) {
    if (!ends[start]) continue;
    const last = ranges.at(-1);
    if (last && start < last.end) last.end = Math.max(last.end, ends[start]);
    else ranges.push({ start, end: ends[start] });
  }
  return ranges;
}

function deletedLines(text: string, remove: (line: string) => boolean): CleanupMatch {
  const ranges: TextRange[] = [];
  let count = 0;
  let blockStart = -1;
  let start = 0;
  for (const line of text.split('\n')) {
    if (remove(line)) {
      if (blockStart < 0) blockStart = start;
      count++;
    } else if (blockStart >= 0) {
      ranges.push({ start: blockStart, end: start });
      blockStart = -1;
    }
    start += line.length + 1;
  }
  // A trailing block consumes the separator before it, just like filter().join('\n').
  if (blockStart >= 0) ranges.push({ start: Math.max(0, blockStart - 1), end: text.length });
  return { count, ranges };
}

// 收尾的引号、括号要与前文配对，只越过不删除：`（好。）。` → `（好）`。
function endPunctuationMatch(text: string): CleanupMatch {
  const ranges: TextRange[] = [];
  let count = 0;
  let lineStart = 0;
  for (const separator of text.matchAll(new RegExp(TEXT_LINE_BREAK.source + '|$', 'gu'))) {
    const lineRanges: TextRange[] = [];
    let index = separator.index;
    while (index > lineStart) {
      const end = index;
      let hasPunctuation = false;
      while (index > lineStart) {
        const isPunctuation = isSentencePunctuation(text[index - 1]);
        if (!isPunctuation && !/\s/u.test(text[index - 1])) break;
        hasPunctuation ||= isPunctuation;
        index--;
      }
      if (hasPunctuation) lineRanges.unshift({ start: index, end });
      if (index === lineStart || !isClosingDelimiter(text[index - 1])) break;
      index--;
    }
    if (lineRanges.length) count++;
    ranges.push(...lineRanges);
    lineStart = separator.index + separator[0].length;
  }
  return { count, ranges };
}

const NUMBER_PREFIX =
  /^[\t \u3000]*(?:[0-9０-９]+(?:[.．](?![0-9０-９])|[、)）])|\([0-9０-９]+\)|（[0-9０-９]+）)[\t \u3000]*/gm;

export function findCleanupMatches(
  action: CleanupAction,
  text: string,
  bracketPairs: readonly HighlightBracketPair[] = HIGHLIGHT_BRACKET_OPTIONS,
): CleanupMatch {
  if (!text) return { count: 0, ranges: [] };
  let ranges: TextRange[];
  switch (action) {
    case 'remove-chinese-lines':
      return deletedLines(text, (line) => /\p{Script=Han}/u.test(line));
    case 'remove-empty-lines':
      return deletedLines(text, (line) => !line.trim());
    case 'remove-parentheses':
      ranges = bracketRanges(text, bracketPairs);
      break;
    case 'remove-number-prefixes':
      ranges = Array.from(text.matchAll(NUMBER_PREFIX), (match) => ({
        start: match.index,
        end: match.index + match[0].length,
      }));
      break;
    case 'remove-end-punctuation':
      return endPunctuationMatch(text);
  }
  return { count: ranges.length, ranges };
}

export function applyCleanup(action: CleanupAction, text: string, bracketPairs?: readonly HighlightBracketPair[]) {
  if (action === 'remove-end-punctuation') text = text.split(TEXT_LINE_BREAK).join('\n');
  const { count, ranges } = findCleanupMatches(action, text, bracketPairs);
  const parts: string[] = [];
  let offset = 0;
  for (const { start, end } of ranges) {
    parts.push(text.slice(offset, start));
    offset = end;
  }
  parts.push(text.slice(offset));
  return { text: parts.join(''), count };
}

export function analyzeCleanup(text: string, bracketPairs: readonly HighlightBracketPair[]) {
  const cleanup = {} as Record<CleanupAction, CleanupMatch>;
  for (const action of CLEANUP_ACTIONS) cleanup[action] = findCleanupMatches(action, text, bracketPairs);
  return cleanup;
}
