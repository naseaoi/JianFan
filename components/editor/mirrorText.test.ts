import { describe, expect, it } from 'vitest';
import { createTextRange, findBlankLineStarts, findChangedSpan, syncMirrorText } from './mirrorText';

describe('findChangedSpan', () => {
  it.each([
    ['abc', 'abc', null],
    ['', 'abc', { start: 0, previousEnd: 0, nextEnd: 3 }],
    ['abc', '', { start: 0, previousEnd: 3, nextEnd: 0 }],
    ['aa', 'aaa', { start: 2, previousEnd: 2, nextEnd: 3 }],
    ['前（中）后', '前后', { start: 1, previousEnd: 4, nextEnd: 1 }],
  ])('%j → %j', (previous, next, expected) => {
    expect(findChangedSpan(previous, next)).toEqual(expected);
  });
});

describe('syncMirrorText', () => {
  it('moves attached ranges along with the text they mark', () => {
    const node = document.createTextNode('一（二）三');
    document.body.append(node);
    const range = createTextRange(node, { start: 1, end: 4 });

    syncMirrorText(node, '新增一（二）三');

    expect(node.data).toBe('新增一（二）三');
    expect(range.toString()).toBe('（二）');
    node.remove();
  });
});

describe('findBlankLineStarts', () => {
  it.each([
    ['a\n\n\nb', [{ start: 2, end: 4 }], [2, 3]],
    ['a\n  \nb', [{ start: 2, end: 5 }], [2]],
    ['a\n\n', [{ start: 1, end: 3 }], [2]],
    ['\na', [{ start: 0, end: 1 }], [0]],
  ])('%j', (text, ranges, expected) => {
    expect(findBlankLineStarts(text, ranges)).toEqual(expected);
  });
});
