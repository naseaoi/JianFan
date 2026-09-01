import { describe, expect, it } from 'vitest';
import {
  applyCustomPunctuationToLines,
  autoWrapLines,
  countFindMatches,
  findMatchRanges,
  findAndReplaceAll,
  removeChineseLines,
  removeEmptyLines,
  removeEndOfLinePunctuation,
  removeParenthesesContent,
  toggleFullHalfWidth,
} from './textTransforms';
import { resolveHighlightBracketPairs } from './highlightBracketSettings';

describe('textTransforms', () => {
  it('removes nested parentheses content', () => {
    const input = 'A(1(2)3)B【x】C';
    expect(removeParenthesesContent(input)).toBe('ABC');
  });

  it('removes deeply nested parentheses in one scan', () => {
    const depth = 20000;
    const input = `before${'('.repeat(depth)}content${')'.repeat(depth)}after`;

    expect(removeParenthesesContent(input)).toBe('beforeafter');
  });

  it('removes only selected bracket types', () => {
    const input = 'A(1)B【x】C';
    const selectedPairs = resolveHighlightBracketPairs(['round-half']);
    expect(removeParenthesesContent(input, selectedPairs)).toBe('AB【x】C');
  });

  it('removes chinese lines only', () => {
    const input = 'hello\n这是中文\n扩展汉字㐀\n数字〇\nworld';
    expect(removeChineseLines(input)).toBe('hello\nworld');
  });

  it('auto wraps by punctuation', () => {
    const input = '你好，世界。hello,world!';
    expect(autoWrapLines(input)).toBe('你好，\n世界。\nhello,\nworld!');
  });

  it('toggles full/half width by current punctuation', () => {
    const toFull = toggleFullHalfWidth('a,b');
    expect(toFull.mode).toBe('full');
    expect(toFull.text).toBe('ａ，ｂ');

    const lettersToFull = toggleFullHalfWidth('ABC 123');
    expect(lettersToFull.mode).toBe('full');
    expect(lettersToFull.text).toBe('ＡＢＣ　１２３');

    const toHalf = toggleFullHalfWidth('，。');
    expect(toHalf.mode).toBe('half');
    expect(toHalf.text).toBe(',.');
  });

  it('removes empty lines', () => {
    expect(removeEmptyLines('a\n\n  \n b')).toBe('a\n b');
  });

  it('applies custom punctuation if missing', () => {
    const input = '第一行\n第二行。\n';
    expect(applyCustomPunctuationToLines(input, '。')).toBe('第一行。\n第二行。\n');
  });

  it('removes end of line punctuation', () => {
    expect(removeEndOfLinePunctuation('abc...\n测试？！')).toBe('abc\n测试');
  });

  it('finds and replaces all matches', () => {
    const result = findAndReplaceAll('a+b a+b', 'a+b', 'x');
    expect(result.matchCount).toBe(2);
    expect(result.text).toBe('x x');
  });

  it('treats replacement tokens literally outside regex mode', () => {
    const result = findAndReplaceAll('a a', 'a', '$&');

    expect(result.text).toBe('$& $&');
    expect(result.matchCount).toBe(2);
  });

  it('finds and replaces quotation marks as literal text', () => {
    const result = findAndReplaceAll('before "quoted" after', '"', 'x');

    expect(result.text).toBe('before xquotedx after');
    expect(result.matchCount).toBe(2);
    expect(findMatchRanges('before "quoted" after', '"').matches).toEqual([
      { start: 7, end: 8 },
      { start: 14, end: 15 },
    ]);
  });

  it('rejects replacement output above the configured limit', () => {
    const result = findAndReplaceAll('aaaa', 'a', 'xx', {}, 5);

    expect(result.error).toBe('替换结果过大，操作已取消');
    expect(result.text).toBe('aaaa');
  });

  it('supports case-sensitive find and replace', () => {
    const result = findAndReplaceAll('Test test TEST', 'test', 'x', { caseSensitive: true });
    expect(result.matchCount).toBe(1);
    expect(result.text).toBe('Test x TEST');
  });

  it('supports whole-word find and replace', () => {
    const result = findAndReplaceAll('cat category cat', 'cat', 'dog', { wholeWord: true });
    expect(result.matchCount).toBe(2);
    expect(result.text).toBe('dog category dog');
  });

  it('supports unicode whole-word find and replace', () => {
    const result = findAndReplaceAll('中文 中文词 英文 word', '中文', '命中', { wholeWord: true });
    expect(result.matchCount).toBe(1);
    expect(result.text).toBe('命中 中文词 英文 word');
  });

  it('supports regex find and replace', () => {
    const result = findAndReplaceAll('abc-123 xyz-9', '[a-z]+-\\d+', 'hit', { useRegex: true });
    expect(result.matchCount).toBe(2);
    expect(result.text).toBe('hit hit');
  });

  it('rejects regex prefix and suffix replacement templates', () => {
    expect(findAndReplaceAll('abc', 'b', '$`', { useRegex: true }).error).toContain('不支持');
    expect(findAndReplaceAll('abc', 'b', "$'", { useRegex: true }).error).toContain('不支持');
  });

  it('returns error for invalid regex patterns', () => {
    const result = findAndReplaceAll('abc', '([a-z', 'x', { useRegex: true });
    expect(result.error).toBe('无效的正则表达式');
    expect(result.matchCount).toBe(0);
    expect(result.text).toBe('abc');
  });

  it('counts matches with options', () => {
    const result = countFindMatches('Foo foo food', 'foo', { caseSensitive: false, wholeWord: true });
    expect(result.matchCount).toBe(2);
  });

  it('returns find match ranges', () => {
    const result = findMatchRanges('alpha beta alpha', 'alpha');

    expect(result.matches).toEqual([
      { start: 0, end: 5 },
      { start: 11, end: 16 },
    ]);
  });

  it('returns regex find match ranges', () => {
    const result = findMatchRanges('a1 b22 c333', '[a-z]\\d+', { useRegex: true });

    expect(result.matches).toEqual([
      { start: 0, end: 2 },
      { start: 3, end: 6 },
      { start: 7, end: 11 },
    ]);
  });

  it('caps stored match ranges while retaining the total count', () => {
    const result = findMatchRanges('aaaa', 'a', {}, 2);

    expect(result.matchCount).toBe(4);
    expect(result.matches).toHaveLength(2);
    expect(result.truncated).toBe(true);
  });

  it('advances zero-length unicode matches by code point', () => {
    const result = findMatchRanges('😀', '(?:)', { useRegex: true, wholeWord: true });

    expect(result.matchCount).toBe(2);
    expect(result.matches).toEqual([
      { start: 0, end: 0 },
      { start: 2, end: 2 },
    ]);
  });
});
