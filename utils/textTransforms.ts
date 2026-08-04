import { FindMatchRange, HighlightBracketPair } from '../types';
import { HIGHLIGHT_BRACKET_OPTIONS } from './highlightBracketSettings';

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function removeParenthesesContent(
  text: string,
  bracketPairs: ReadonlyArray<HighlightBracketPair> = HIGHLIGHT_BRACKET_OPTIONS,
): string {
  if (bracketPairs.length === 0 || text.length === 0) {
    return text;
  }

  const removalDeltas = new Int32Array(text.length + 1);

  for (const pair of bracketPairs) {
    const openIndexes: number[] = [];
    for (let index = 0; index < text.length; index += 1) {
      const char = text[index];
      if (char === pair.open) {
        openIndexes.push(index);
      } else if (char === pair.close && openIndexes.length > 0) {
        const openIndex = openIndexes.pop();
        if (openIndex !== undefined) {
          removalDeltas[openIndex] += 1;
          removalDeltas[index + 1] -= 1;
        }
      }
    }
  }

  const outputParts: string[] = [];
  let removalDepth = 0;
  let visibleStart = 0;

  for (let index = 0; index < text.length; index += 1) {
    const previousDepth = removalDepth;
    removalDepth += removalDeltas[index];

    if (previousDepth === 0 && removalDepth > 0) {
      if (visibleStart < index) {
        outputParts.push(text.slice(visibleStart, index));
      }
    } else if (previousDepth > 0 && removalDepth === 0) {
      visibleStart = index;
    }
  }

  if (removalDepth === 0 && visibleStart < text.length) {
    outputParts.push(text.slice(visibleStart));
  }

  return outputParts.join('');
}

export function removeChineseLines(text: string): string {
  return text
    .split('\n')
    .filter((line) => !/\p{Script=Han}/u.test(line))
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
  if (char === '。') return '.';
  const code = char.charCodeAt(0);
  if (code > 65280 && code < 65375) return String.fromCharCode(code - 65248);
  if (code === 12288) return String.fromCharCode(32);
  return char;
}

export function toggleFullHalfWidth(text: string): { text: string; mode: 'full' | 'half' } {
  const hasHalfWidthContent = /[\u0020-\u007e]/.test(text);
  return {
    text: Array.from(text)
      .map(hasHalfWidthContent ? toFullWidth : toHalfWidth)
      .join(''),
    mode: hasHalfWidthContent ? 'full' : 'half',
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

function advanceRegexIndex(text: string, regex: RegExp): void {
  const currentIndex = regex.lastIndex;
  if (!regex.unicode || currentIndex >= text.length) {
    regex.lastIndex = currentIndex + 1;
    return;
  }

  const firstCodeUnit = text.charCodeAt(currentIndex);
  const secondCodeUnit = text.charCodeAt(currentIndex + 1);
  const isSurrogatePair =
    firstCodeUnit >= 0xd800 && firstCodeUnit <= 0xdbff && secondCodeUnit >= 0xdc00 && secondCodeUnit <= 0xdfff;
  regex.lastIndex = currentIndex + (isSurrogatePair ? 2 : 1);
}

export function findMatchRanges(
  text: string,
  findText: string,
  options: FindReplaceOptions = {},
  maxRanges: number = Number.POSITIVE_INFINITY,
): { matchCount: number; matches: FindMatchRange[]; error?: string; truncated: boolean; matchedChars: number } {
  if (!findText) {
    return { matchCount: 0, matches: [], truncated: false, matchedChars: 0 };
  }

  try {
    const regex = buildFindRegex(findText, options);
    const matches: FindMatchRange[] = [];
    let matchCount = 0;
    let matchedChars = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      matchCount += 1;
      matchedChars += match[0].length;
      if (matches.length < maxRanges) {
        matches.push({ start, end });
      }

      if (match[0].length === 0) {
        advanceRegexIndex(text, regex);
      }
    }

    return { matchCount, matches, truncated: matchCount > matches.length, matchedChars };
  } catch {
    return { matchCount: 0, matches: [], error: '无效的正则表达式', truncated: false, matchedChars: 0 };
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
  maxOutputLength: number = Number.POSITIVE_INFINITY,
): { text: string; matchCount: number; error?: string } {
  if (!findText) {
    return { text, matchCount: 0 };
  }

  try {
    const regex = buildFindRegex(findText, options);
    const requiresPreflight = options.useRegex || Number.isFinite(maxOutputLength);
    const preflightResult = requiresPreflight ? findMatchRanges(text, findText, options, 0) : null;
    if (preflightResult?.error) {
      return { text, matchCount: 0, error: preflightResult.error };
    }

    if (options.useRegex && /\$(?:`|')/.test(replaceText)) {
      return { text, matchCount: 0, error: "正则替换不支持 $` 或 $' 模板" };
    }

    if (preflightResult && Number.isFinite(maxOutputLength)) {
      const expansionReferenceCount = options.useRegex
        ? (replaceText.match(/\$(?:&|[1-9]\d?|<[^>]+>)/g) ?? []).length
        : 0;
      const estimatedOutputLength =
        text.length -
        preflightResult.matchedChars +
        preflightResult.matchCount * replaceText.length +
        preflightResult.matchedChars * expansionReferenceCount;
      if (estimatedOutputLength > maxOutputLength) {
        return { text, matchCount: 0, error: '替换结果过大，操作已取消' };
      }
    }

    if (!options.useRegex) {
      let matchCount = 0;
      const replacedText = text.replace(regex, () => {
        matchCount += 1;
        return replaceText;
      });
      return { text: replacedText, matchCount };
    }

    const matchCount = preflightResult?.matchCount ?? 0;
    const replacedText = text.replace(regex, replaceText);
    if (replacedText.length > maxOutputLength) {
      return { text, matchCount: 0, error: '替换结果过大，操作已取消' };
    }
    return {
      text: replacedText,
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
