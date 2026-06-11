import { FindMatchRange, HighlightBracketPair } from '../types';
import { HIGHLIGHT_BRACKET_OPTIONS } from './highlightBracketSettings';

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildBracketRemovalPattern(pair: HighlightBracketPair): RegExp {
  const escapedOpen = escapeRegex(pair.open);
  const escapedClose = escapeRegex(pair.close);
  return new RegExp(`${escapedOpen}[^${escapedOpen}${escapedClose}]*?${escapedClose}`, 'g');
}

export function removeParenthesesContent(
  text: string,
  bracketPairs: ReadonlyArray<HighlightBracketPair> = HIGHLIGHT_BRACKET_OPTIONS,
): string {
  const parenPatterns = bracketPairs.map(buildBracketRemovalPattern);

  if (parenPatterns.length === 0) {
    return text;
  }

  let nextText = text;
  let textChangedInIteration: boolean;

  do {
    textChangedInIteration = false;
    for (const pattern of parenPatterns) {
      const replacedText = nextText.replace(pattern, '');
      if (replacedText !== nextText) {
        nextText = replacedText;
        textChangedInIteration = true;
      }
    }
  } while (textChangedInIteration);

  return nextText;
}

export function removeChineseLines(text: string): string {
  return text
    .split('\n')
    .filter((line) => !/[\u4e00-\u9fa5]/.test(line))
    .join('\n');
}

export function autoWrapLines(text: string): string {
  return text
    .split('\n')
    .map((line) => line.replace(/([，。？！,.?!])\s*/g, '$1\n').trim())
    .join('\n')
    .replace(/\n{2,}/g, '\n');
}

function toFullWidth(char: string): string {
  const code = char.charCodeAt(0);
  if (code > 32 && code < 127) return String.fromCharCode(code + 65248);
  if (code === 32) return String.fromCharCode(12288);
  return char;
}

function toHalfWidth(char: string): string {
  const code = char.charCodeAt(0);
  if (code > 65280 && code < 65375) return String.fromCharCode(code - 65248);
  if (code === 12288) return String.fromCharCode(32);
  return char;
}

export function toggleFullHalfWidth(text: string): { text: string; mode: 'full' | 'half' } {
  const hasHalfWidthPunct = /[!,.:;?]/.test(text);
  return {
    text: Array.from(text)
      .map(hasHalfWidthPunct ? toFullWidth : toHalfWidth)
      .join(''),
    mode: hasHalfWidthPunct ? 'full' : 'half',
  };
}

export function removeEmptyLines(text: string): string {
  return text
    .split('\n')
    .filter((line) => line.trim() !== '')
    .join('\n');
}

export function applyCustomPunctuationToLines(text: string, customPunctuation: string): string {
  return text
    .split('\n')
    .map((line) => {
      const trimmedLine = line.trimEnd();
      if (trimmedLine === '') return '';
      const endsWithPunctuation = /[.,;:?!。，；：？！]$/.test(trimmedLine);
      return endsWithPunctuation ? trimmedLine : trimmedLine + customPunctuation;
    })
    .join('\n');
}

export function removeEndOfLinePunctuation(text: string): string {
  return text
    .split('\n')
    .map((line) => line.replace(/[.,;:?!。，；：？！"'`~（）()<>{}[\]、—…\s]*$/, ''))
    .join('\n');
}

export interface FindReplaceOptions {
  caseSensitive?: boolean;
  wholeWord?: boolean;
  useRegex?: boolean;
}

function buildFindRegex(findText: string, options: FindReplaceOptions): RegExp {
  const { caseSensitive = false, wholeWord = false, useRegex = false } = options;
  const source = useRegex ? findText : escapeRegex(findText);
  const wrappedSource = wholeWord ? `(?<![\\p{L}\\p{N}_])(?:${source})(?![\\p{L}\\p{N}_])` : source;
  const flags = `${caseSensitive ? 'g' : 'gi'}${wholeWord ? 'u' : ''}`;
  return new RegExp(wrappedSource, flags);
}

export function findMatchRanges(
  text: string,
  findText: string,
  options: FindReplaceOptions = {},
): { matchCount: number; matches: FindMatchRange[]; error?: string } {
  if (!findText) {
    return { matchCount: 0, matches: [] };
  }

  try {
    const regex = buildFindRegex(findText, options);
    const matches: FindMatchRange[] = [];
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      matches.push({ start, end });

      if (match[0].length === 0) {
        regex.lastIndex += 1;
      }
    }

    return { matchCount: matches.length, matches };
  } catch {
    return { matchCount: 0, matches: [], error: '无效的正则表达式' };
  }
}

export function countFindMatches(
  text: string,
  findText: string,
  options: FindReplaceOptions = {},
): { matchCount: number; error?: string } {
  const { matchCount, error } = findMatchRanges(text, findText, options);
  return { matchCount, error };
}

export function findAndReplaceAll(
  text: string,
  findText: string,
  replaceText: string,
  options: FindReplaceOptions = {},
): { text: string; matchCount: number; error?: string } {
  if (!findText) {
    return { text, matchCount: 0 };
  }

  try {
    const regex = buildFindRegex(findText, options);
    const { matchCount } = findMatchRanges(text, findText, options);
    return {
      text: text.replace(regex, replaceText),
      matchCount,
    };
  } catch {
    return {
      text,
      matchCount: 0,
      error: '无效的正则表达式',
    };
  }
}
