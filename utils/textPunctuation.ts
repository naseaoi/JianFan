// Compatibility normalization also covers full-width, half-width, small and vertical forms.
// Quotes, brackets, word hyphens, slashes and middle dots are not sentence boundaries.
const SENTENCE_PUNCTUATION = /^[,.;:!?。、…‥—–―~〜〰‽،؛؟۔]+$/u;
const CLOSING_DELIMITER = /^[\p{Pe}\p{Pf}"'`>»›]$/u;
export const TEXT_LINE_BREAK = /\r\n?|\n|\u2028|\u2029/u;

export function isSentencePunctuation(char: string): boolean {
  return char !== '' && SENTENCE_PUNCTUATION.test(char.normalize('NFKC'));
}

export function isClosingDelimiter(char: string): boolean {
  return CLOSING_DELIMITER.test(char.normalize('NFKC'));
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
    /(?:https?:\/\/|ftp:\/\/|www\.)[^\s<>“”"（）【】]+|\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc)\.|\b(?:[a-z]\.){2,}/gi;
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

export function wrapLineAtPunctuation(line: string): string {
  const ranges = getProtectedRanges(line);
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
    const normalized = char.normalize('NFKC');
    const previous = line[index - 1] ?? '';
    const next = line[index + 1] ?? '';
    const isNumericSeparator = /^[.,:]$/.test(normalized) && /[0-9０-９]/.test(previous) && /[0-9０-９]/.test(next);
    const isDottedWord = normalized === '.' && /[a-z]/i.test(previous) && /[a-z]/i.test(next);
    if (!isSentencePunctuation(char) || isNumericSeparator || isDottedWord) {
      index += 1;
      continue;
    }

    // Keep runs such as "?!", "……" and their closing quotes/brackets on the same line.
    let end = index + 1;
    while (end < line.length && (isSentencePunctuation(line[end]) || isClosingDelimiter(line[end]))) end += 1;
    let nextStart = end;
    while (nextStart < line.length && /\s/u.test(line[nextStart])) nextStart += 1;
    while (nextStart < line.length && isClosingDelimiter(line[nextStart])) {
      end = nextStart + 1;
      while (end < line.length && (isClosingDelimiter(line[end]) || isSentencePunctuation(line[end]))) end += 1;
      nextStart = end;
      while (nextStart < line.length && /\s/u.test(line[nextStart])) nextStart += 1;
    }
    parts.push(line.slice(start, end));
    start = nextStart;
    index = nextStart;
  }
  if (start < line.length) parts.push(line.slice(start));
  return parts.join('\n').trim();
}
