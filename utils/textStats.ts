export function countLines(text: string): number {
  if (!text) return 0;
  let lineCount = 1;
  for (let index = 0; index < text.length; index += 1) {
    if (text.charCodeAt(index) === 10) {
      lineCount += 1;
    }
  }
  return lineCount;
}

const WHITESPACE = /\s/;

export function countCharacters(text: string): number {
  let count = 0;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    const isLowSurrogate = code >= 0xdc00 && code <= 0xdfff;
    // CJK 正文占绝大多数，先按码位排除，避免逐字执行正则。
    const isWhitespace = code <= 0x3000 ? WHITESPACE.test(text[index]) : code === 0xfeff;
    if (!isLowSurrogate && !isWhitespace) {
      count += 1;
    }
  }
  return count;
}
