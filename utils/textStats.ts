export function countLines(text: string): number {
  if (!text) return 0;
  let lineCount = 1;
  for (let index = text.indexOf('\n'); index !== -1; index = text.indexOf('\n', index + 1)) {
    lineCount += 1;
  }
  return lineCount;
}

const WHITESPACE = /\s/;

export function countCharacters(text: string): number {
  let count = 0;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    const isLowSurrogate = code >= 0xdc00 && code <= 0xdfff;
    // 先按码位判断 ASCII 和 CJK，只对少数其余字符执行正则。
    const isWhitespace =
      code < 0xa0
        ? code === 32 || (code >= 9 && code <= 13)
        : code <= 0x3000
          ? WHITESPACE.test(text[index])
          : code === 0xfeff;
    if (!isLowSurrogate && !isWhitespace) {
      count += 1;
    }
  }
  return count;
}
