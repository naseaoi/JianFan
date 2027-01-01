import { applyCleanup } from './cleanupRules';
import { describe, expect, it } from 'vitest';
import {
  applyCustomPunctuationToLines,
  autoWrapLines,
  findMatchRanges,
  findAndReplaceAll,
  toggleFullHalfWidth,
} from './textTransforms';
import { resolveHighlightBracketPairs } from './highlightBracketSettings';

describe('textTransforms', () => {
  it('removes nested parentheses content', () => {
    const input = 'A(1(2)3)B【x】C';
    expect(applyCleanup('remove-parentheses', input).text).toBe('ABC');
  });

  it('removes deeply nested parentheses in one scan', () => {
    const depth = 20000;
    const input = `before${'('.repeat(depth)}content${')'.repeat(depth)}after`;

    expect(applyCleanup('remove-parentheses', input).text).toBe('beforeafter');
  });

  it('removes only selected bracket types', () => {
    const input = 'A(1)B【x】C';
    const selectedPairs = resolveHighlightBracketPairs(['round-half']);
    expect(applyCleanup('remove-parentheses', input, selectedPairs).text).toBe('AB【x】C');
  });

  it('removes chinese lines only', () => {
    const input = 'hello\n这是中文\n扩展汉字㐀\n数字〇\nworld';
    expect(applyCleanup('remove-chinese-lines', input).text).toBe('hello\nworld');
  });

  it('auto wraps by punctuation', () => {
    const input = '你好，世界。hello,world!';
    expect(autoWrapLines(input)).toBe('你好，\n世界。\nhello,\nworld!');
  });

  it('wraps after half-width and full-width semicolons without adding blank lines', () => {
    const input = 'First; second；third;\nFourth;  ';
    const expected = 'First;\nsecond；\nthird;\nFourth;';
    expect(autoWrapLines(input)).toBe(expected);
    expect(autoWrapLines(expected)).toBe(expected);
  });

  it.each(Array.from(',.;:!?，。；：！？、．｡､﹐﹑﹒﹔﹕﹖﹗︐︑︒︓︔︕︖…‥—–―~～〜〰‼⁇⁈⁉‽،؛؟۔'))(
    'uses consistent wrap, append and removal rules for %s',
    (mark) => {
      const staysInline = /^[、:—–―~〜〰]$/u.test(mark.normalize('NFKC'));
      expect(autoWrapLines(`甲${mark}乙`)).toBe(staysInline ? `甲${mark}乙` : `甲${mark}\n乙`);
      expect(applyCustomPunctuationToLines(`甲${mark}`, '。')).toBe(`甲${mark}`);
      expect(applyCleanup('remove-end-punctuation', `甲${mark}`).text).toBe('甲');
    },
  );

  it.each([
    ['“好！”、“坏！”然后走。', '“好！”、“坏！”\n然后走。'],
    ['他说:"好!"她说:"不好!"', '他说:"好!"\n她说:"不好!"'],
    ['He said, "good" and left.', 'He said,\n"good" and left.'],
    ["I don't know, 'maybe.' Ok.", "I don't know,\n'maybe.'\nOk."],
    ['好。" 然后，走。', '好。"\n然后，\n走。'],
    ['共3～5天，2020—2024年。', '共3～5天，\n2020—2024年。'],
    ['见https://a.com/b?x=1。谢谢，再见。', '见https://a.com/b?x=1。\n谢谢，\n再见。'],
    ['《什么？》、《为什么？》', '《什么？》、《为什么？》'],
    ['甲！ ”､】 乙、！丙', '甲！ ”､】 乙、！\n丙'],
    ['Really?! Next... Done‼', 'Really?!\nNext...\nDone‼'],
    ['等等……然后——继续。', '等等……\n然后——继续。'],
    ['他说：“好！”然后走了。', '他说：“好！”\n然后走了。'],
    ['时间： 下午三点，地点：会议室。', '时间： 下午三点，\n地点：会议室。'],
    ['他——就是那个人——来了。', '他——就是那个人——来了。'],
    ['好的～ 谢谢～ 我先想想—— 再说。', '好的～\n谢谢～\n我先想想——\n再说。'],
    ['「结束？！」（下一句。）', '「结束？！」\n（下一句。）'],
    ['“Done!” Next.', '“Done!”\nNext.'],
    ['＂Done！＂ Next.', '＂Done！＂\nNext.'],
    ['“Done! ” Next.', '“Done! ”\nNext.'],
    ['Price 1,234.56; time 12:30; v1.2.3.', 'Price 1,234.56;\ntime 12:30;\nv1.2.3.'],
    ['１．２３，４５６；１２：３０。', '１．２３，４５６；\n１２：３０。'],
    ['1. First sentence. Next.', '1. First sentence.\nNext.'],
    ['Dr. Smith lives in the U.S.A. today; OK.', 'Dr. Smith lives in the U.S.A. today;\nOK.'],
    ['Visit https://example.com/a?q=1,2; next.', 'Visit https://example.com/a?q=1,2;\nnext.'],
    ['Mail first.last+tag@example.com; next.', 'Mail first.last+tag@example.com;\nnext.'],
    ['well-known / A_B / 30% / 张·三', 'well-known / A_B / 30% / 张·三'],
    ['A;\r\nB；\rC。\u2028D!\u2029E?', 'A;\nB；\nC。\nD!\nE?'],
  ])('wraps text without separating punctuation groups or protected content: %s', (input, expected) => {
    expect(autoWrapLines(input)).toBe(expected);
    expect(autoWrapLines(expected)).toBe(expected);
  });

  it.each(['“完成！”', '「完成……」', '(Done.)', '【（结束？！）】', '"Done!"', '“Done! ”', 'Done‼'])(
    'recognizes existing punctuation before closing delimiters: %s',
    (input) => expect(applyCustomPunctuationToLines(input, '。')).toBe(input),
  );

  it('appends outside unpunctuated delimiters and leaves units and word symbols meaningful', () => {
    expect(applyCustomPunctuationToLines('“完成”\n(Done)\n30%\nA_B\nname@example.com', '。')).toBe(
      '“完成”。\n(Done)。\n30%。\nA_B。\nname@example.com。',
    );
  });

  it('trims custom suffix whitespace and recognizes multi-character suffixes inside quotes', () => {
    const once = applyCustomPunctuationToLines('First\n“Second※※”', ' ※※ ');
    expect(once).toBe('First※※\n“Second※※”');
    expect(applyCustomPunctuationToLines(once, ' ※※ ')).toBe(once);
    expect(applyCustomPunctuationToLines(' text  ', '  ')).toBe(' text  ');
  });

  it('handles all supported line endings when applying and removing punctuation', () => {
    expect(applyCustomPunctuationToLines('A\rB!\r\nC\u2028D。\u2029E', '。')).toBe('A。\nB!\nC。\nD。\nE。');
    expect(applyCleanup('remove-end-punctuation', 'A。\rB!\r\nC；\u2028D。\u2029E…').text).toBe('A\nB\nC\nD\nE');
  });

  it('handles long dotted content without repeatedly searching for a missing email suffix', () => {
    const text = 'abc.'.repeat(50000);
    expect(autoWrapLines(text)).toBe(text);
  });

  it('removes indented list numbers with common half-width and full-width markers', () => {
    const input = ' 1. First\n\t20、Second\n3) Third\n４．Fourth\n　（５） Fifth\n(6) Sixth\n７）Seventh\n8.第八项';
    expect(applyCleanup('remove-number-prefixes', input).text).toBe(
      'First\nSecond\nThird\nFourth\nFifth\nSixth\nSeventh\n第八项',
    );
  });

  it('preserves line breaks, decimals, versions and numbers in content', () => {
    const input =
      '\r\n 1. Full 3D with 2 choices\r\n\r\n3.14 is pi\n１．２ version\n2026 plans\n  Unnumbered 2. text\n42';
    const expected =
      '\r\nFull 3D with 2 choices\r\n\r\n3.14 is pi\n１．２ version\n2026 plans\n  Unnumbered 2. text\n42';
    expect(applyCleanup('remove-number-prefixes', input).text).toBe(expected);
    expect(applyCleanup('remove-number-prefixes', expected).text).toBe(expected);
    expect(applyCleanup('remove-number-prefixes', '').text).toBe('');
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
    expect(applyCleanup('remove-empty-lines', 'a\n\n  \n b').text).toBe('a\n b');
  });

  it('applies custom punctuation if missing', () => {
    const input = '第一行\n第二行。\n';
    expect(applyCustomPunctuationToLines(input, '。')).toBe('第一行。\n第二行。\n');
  });

  it('keeps existing enumeration commas and does not append them again', () => {
    const input = '第一行、  \n第二行\n第三行;\n\n  ';
    const expected = '第一行、\n第二行、\n第三行;\n\n';
    expect(applyCustomPunctuationToLines(input, '、')).toBe(expected);
    expect(applyCustomPunctuationToLines(expected, '、')).toBe(expected);
    expect(applyCustomPunctuationToLines('第一行、', '。')).toBe('第一行、');
  });

  it('does not duplicate an existing custom suffix', () => {
    expect(applyCustomPunctuationToLines('First※\nSecond', '※')).toBe('First※\nSecond※');
  });

  it('removes end of line punctuation', () => {
    expect(applyCleanup('remove-end-punctuation', 'abc...\n测试？！').text).toBe('abc\n测试');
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
    const result = findMatchRanges('Foo foo food', 'foo', { caseSensitive: false, wholeWord: true });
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
