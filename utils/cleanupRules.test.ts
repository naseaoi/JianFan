import { expect, it } from 'vitest';
import { CLEANUP_ACTIONS } from '../config/textActions';
import { applyCleanup, findCleanupMatches } from './cleanupRules';
import { TEXT_LINE_BREAK } from './textPunctuation';

it.each([
  '',
  'A(1[\n2)3]B\n中文\n\n2. abc?!',
  '1) 漢\r\n\t\n（２） test。\u2028 x\u2029',
  '𠮷\n\n\n',
  'A\r!\nB',
  '\n\n',
])('deletes precisely the preview ranges for %j', (input) => {
  for (const action of CLEANUP_ACTIONS) {
    const text = action === 'remove-end-punctuation' ? input.split(TEXT_LINE_BREAK).join('\n') : input;
    const { count, ranges } = findCleanupMatches(action, text);
    let end = 0;
    let output = '';
    for (const range of ranges) {
      expect(range.start).toBeGreaterThanOrEqual(end);
      expect(range.end).toBeGreaterThan(range.start);
      expect(range.end).toBeLessThanOrEqual(text.length);
      output += text.slice(end, range.start);
      end = range.end;
    }
    expect(applyCleanup(action, input)).toEqual({ count, text: output + text.slice(end) });
  }
});

it('merges overlapping bracket pairs across lines', () => {
  expect(findCleanupMatches('remove-parentheses', 'A((b)[\n)c]X')).toEqual({
    count: 1,
    ranges: [{ start: 1, end: 10 }],
  });
});

it('counts rows independently of contiguous blocks', () => {
  expect(findCleanupMatches('remove-chinese-lines', '甲\n乙\nx\n丙\n丁')).toEqual({
    count: 4,
    ranges: [
      { start: 0, end: 4 },
      { start: 5, end: 9 },
    ],
  });
  expect(applyCleanup('remove-empty-lines', 'x\n\n')).toEqual({ text: 'x', count: 2 });
  expect(applyCleanup('remove-end-punctuation', 'x?!\r!\ny')).toEqual({ text: 'x\n\ny', count: 2 });
});

it.each([
  ['清晨很慢（犹豫）。', '清晨很慢（犹豫）'],
  ['他说：“好。”', '他说：“好”'],
  ['（好。）。', '（好）'],
  ['“Done! ” ', '“Done” '],
  ['甲（乙）', '甲（乙）'],
])('keeps closing delimiters paired when removing end punctuation: %j', (input, expected) => {
  expect(applyCleanup('remove-end-punctuation', input).text).toBe(expected);
});
