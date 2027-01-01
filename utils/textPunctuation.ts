// Compatibility normalization also covers full-width, half-width, small and vertical forms.
// Quotes, brackets, word hyphens, slashes and middle dots are not sentence boundaries.
const SENTENCE_PUNCTUATION = /^[,.;:!?。、…‥—–―~〜〰‽،؛؟۔]+$/u;
// 顿号、冒号引出后文，不断行；破折号、波浪号可能处于句中，后面有空白时才断行。
const NON_BREAKING_PUNCTUATION = /^[、:]$/u;
const SPACED_BREAK_PUNCTUATION = /^[—–―~〜〰]$/u;
const CLOSING_DELIMITER = /^[\p{Pe}\p{Pf}"'`>»›]$/u;
export const TEXT_LINE_BREAK = /\r\n?|\n|\u2028|\u2029/u;

const enum CharClass {
  Known = 1,
  Sentence = 2,
  Closing = 4,
}

// 规范化加正则逐字执行很慢，按 UTF-16 码元缓存分类结果。
const charClasses = new Uint8Array(0x10000);

function getCharClass(char: string): number {
  const code = char.charCodeAt(0);
  if (!charClasses[code]) {
    const normalized = char.normalize('NFKC');
    charClasses[code] =
      CharClass.Known |
      (SENTENCE_PUNCTUATION.test(normalized) ? CharClass.Sentence : 0) |
      (CLOSING_DELIMITER.test(normalized) ? CharClass.Closing : 0);
  }
  return charClasses[code];
}

/** 参数为单个 UTF-16 码元或空字符串。 */
export function isSentencePunctuation(char: string): boolean {
  return char !== '' && (getCharClass(char) & CharClass.Sentence) !== 0;
}

/** 参数为单个 UTF-16 码元或空字符串。 */
export function isClosingDelimiter(char: string): boolean {
  return char !== '' && (getCharClass(char) & CharClass.Closing) !== 0;
}

export function hasLineEndPunctuation(text: string, customPunctuation: string): boolean {
  let end = text.length;
  while (end > 0 && (isClosingDelimiter(text[end - 1]) || /\s/u.test(text[end - 1]))) {
    end -= 1;
  }
  const content = text.slice(0, end);
  return (
    isSentencePunctuation(content.at(-1) ?? '') ||
    (customPunctuation !== '' && (text.endsWith(customPunctuation) || content.endsWith(customPunctuation)))
  );
}

function getProtectedRanges(line: string): Array<{ start: number; end: number }> {
  const ranges: Array<{ start: number; end: number }> = [];
  const listPrefix = /^[\t \u3000]*[0-9０-９]+[.．、)）][\t \u3000]+/.exec(line);
  if (listPrefix) ranges.push({ start: 0, end: listPrefix[0].length });

  // Keep punctuation in links, email addresses and common English abbreviations intact.
  const tokens =
    /(?:https?:\/\/|ftp:\/\/|www\.)[^\s<>“”"（）【】，。、；：！？…]+|\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc)\.|\b(?:[a-z]\.){2,}/gi;
  for (const match of line.matchAll(tokens)) {
    let end = match.index + match[0].length;
    if (/^(?:https?:\/\/|ftp:\/\/|www\.)/i.test(match[0])) {
      // A URL followed by prose punctuation should still end the clause there.
      while (end > match.index && (isSentencePunctuation(line[end - 1]) || isClosingDelimiter(line[end - 1]))) {
        end -= 1;
      }
    }
    ranges.push({ start: match.index, end });
  }
  // Start at @ to avoid repeatedly scanning long dotted words that are not email addresses.
  for (const match of line.matchAll(/@[\w.-]+\.[a-z]{2,}\b/gi)) {
    let start = match.index;
    while (start > 0 && /[\w.%+-]/.test(line[start - 1])) start -= 1;
    if (start < match.index) ranges.push({ start, end: match.index + match[0].length });
  }
  return ranges.sort((a, b) => a.start - b.start);
}

// 直引号不分左右，按出现次序配对；撇号（don't）不参与。
function getOpeningStraightQuotes(line: string): Set<number> {
  const openings = new Set<number>();
  const openIndex = new Map<string, number>();
  for (let index = 0; index < line.length; index += 1) {
    if (!isClosingDelimiter(line[index])) continue;
    const quote = line[index].normalize('NFKC');
    if (quote !== '"' && quote !== "'" && quote !== '`') continue;
    if (quote === "'" && /[a-z0-9]/i.test(line[index - 1] ?? '') && /[a-z0-9]/i.test(line[index + 1] ?? '')) continue;
    if (openIndex.delete(quote)) continue;
    openIndex.set(quote, index);
    openings.add(index);
  }
  // 没有配对的引号无法判断方向，仍按收尾引号处理。
  for (const index of openIndex.values()) openings.delete(index);
  return openings;
}

export function wrapLineAtPunctuation(line: string): string {
  const ranges = getProtectedRanges(line);
  const openingQuotes = getOpeningStraightQuotes(line);
  const isClosingAt = (index: number) => isClosingDelimiter(line[index]) && !openingQuotes.has(index);
  const parts: string[] = [];
  let rangeIndex = 0;
  let start = 0;
  let index = 0;
  while (index < line.length) {
    while (rangeIndex < ranges.length && ranges[rangeIndex].end <= index) rangeIndex += 1;
    const range = ranges[rangeIndex];
    if (range && range.start <= index) {
      index = range.end;
      continue;
    }

    const char = line[index];
    if (!isSentencePunctuation(char)) {
      index += 1;
      continue;
    }
    const normalized = char.normalize('NFKC');
    const previous = line[index - 1] ?? '';
    const next = line[index + 1] ?? '';
    const isNumericSeparator = /^[.,]$/.test(normalized) && /[0-9０-９]/.test(previous) && /[0-9０-９]/.test(next);
    const isDottedWord = normalized === '.' && /[a-z]/i.test(previous) && /[a-z]/i.test(next);
    if (isNumericSeparator || isDottedWord) {
      index += 1;
      continue;
    }

    // Keep runs such as "?!", "……" and their closing quotes/brackets on the same line.
    let end = index + 1;
    while (end < line.length && (isSentencePunctuation(line[end]) || isClosingAt(end))) end += 1;
    let nextStart = end;
    while (nextStart < line.length && /\s/u.test(line[nextStart])) nextStart += 1;
    while (nextStart < line.length && isClosingAt(nextStart)) {
      end = nextStart + 1;
      while (end < line.length && (isClosingAt(end) || isSentencePunctuation(line[end]))) end += 1;
      nextStart = end;
      while (nextStart < line.length && /\s/u.test(line[nextStart])) nextStart += 1;
    }
    let last = end - 1;
    while (last > index && !isSentencePunctuation(line[last])) last -= 1;
    const lastMark = line[last].normalize('NFKC');
    const canBreak =
      !NON_BREAKING_PUNCTUATION.test(lastMark) &&
      (!SPACED_BREAK_PUNCTUATION.test(lastMark) || /\s/u.test(line[end] ?? ''));
    if (canBreak) {
      parts.push(line.slice(start, end));
      start = nextStart;
    }
    index = nextStart;
  }
  if (start < line.length) parts.push(line.slice(start));
  return parts.join('\n').trim();
}
