import { afterEach, describe, expect, it, vi } from 'vitest';
import { findBlankLineStarts, findChangedSpan, MirrorText, paintHighlight } from './mirrorText';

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

  it('locates a single edit beyond the block comparison', () => {
    const text = 'a'.repeat(20_000);
    expect(findChangedSpan(text, `${text.slice(0, 9_000)}b${text.slice(9_000)}`)).toEqual({
      start: 9_000,
      previousEnd: 9_000,
      nextEnd: 9_001,
    });
  });
});

describe('MirrorText', () => {
  function setup(text: string) {
    const container = document.createElement('div');
    const mirror = new MirrorText();
    mirror.attach(container);
    mirror.sync(text);
    return { container, mirror };
  }

  it('moves attached ranges along with the text they mark', () => {
    const { container, mirror } = setup('一（二）三');
    const range = mirror.createRange({ start: 1, end: 4 });

    mirror.sync('新增一（二）三');

    expect(container.textContent).toBe('新增一（二）三');
    expect(range.toString()).toBe('（二）');
  });

  it('leaves untouched blocks in place when editing long text', () => {
    const line = `${'文'.repeat(99)}\n`;
    const { container, mirror } = setup(line.repeat(500));
    const blocks = Array.from(container.children);
    expect(blocks.length).toBeGreaterThan(5);

    mirror.sync(`${line.repeat(250)}新${line.repeat(250)}`);

    const current = Array.from(container.children);
    expect(current.length).toBe(blocks.length);
    expect(current.every((block, index) => block === blocks[index])).toBe(true);
    expect(mirror.createRange({ start: 24_999, end: 25_002 }).toString()).toBe('\n新文');
  });

  it('edits an unbroken line in place no matter how long it is', () => {
    const { container, mirror } = setup(`目标${'a'.repeat(50_000)}`);
    const [block] = container.children;
    const range = mirror.createRange({ start: 0, end: 2 });

    mirror.sync(`目标${'a'.repeat(50_001)}`);

    expect(container.children).toHaveLength(1);
    expect(container.children[0] === block).toBe(true);
    expect(range.toString()).toBe('目标');
  });

  describe('highlights across rebuilt blocks', () => {
    afterEach(() => vi.unstubAllGlobals());

    const line = `前缀目标${'文'.repeat(4091)}\n`;
    const text = line.repeat(5);

    function paint(ranges: Array<{ start: number; end: number }>) {
      const highlights = new Map<string, Set<Range>>();
      vi.stubGlobal('Highlight', class extends Set<Range> {});
      vi.stubGlobal('CSS', { highlights });
      const { container, mirror } = setup(text);
      expect(container.children).toHaveLength(5);
      paintHighlight(mirror, 'find', ranges);
      return { mirror, painted: () => Array.from(highlights.get('find')!, String) };
    }

    it('restores every highlight after a composition across blocks is cancelled', () => {
      const ranges = [0, 1, 2, 3, 4].map((index) => ({
        start: index * line.length + 2,
        end: index * line.length + 4,
      }));
      const { mirror, painted } = paint(ranges);
      const boundary = line.length - 1;

      mirror.sync(`${text.slice(0, boundary)}pin${text.slice(boundary + 1)}`);
      expect(painted()).toEqual(Array(5).fill('目标'));
      mirror.sync(text);
      expect(painted()).toEqual(Array(5).fill('目标'));
    });

    it('does not extend a highlight that spans merged blocks', () => {
      const range = { start: 10, end: line.length * 2 + 5 };
      const { mirror, painted } = paint([range]);
      const removed = line.length * 2 - 1;

      mirror.sync(text.slice(0, removed) + text.slice(removed + 1));

      expect(painted()[0] === text.slice(range.start, removed) + text.slice(removed + 1, range.end)).toBe(true);
    });
  });

  it('keeps blocks, offsets and line boundaries consistent through arbitrary edits', () => {
    let seed = 7;
    const random = (limit: number) => {
      seed = (seed * 48271) % 2147483647;
      return seed % limit;
    };
    const pieces = ['', '\n', '\n\n', '字', 'word\n', `${'长'.repeat(300)}\n`.repeat(40), '无换行'.repeat(6000)];
    const { container, mirror } = setup('');
    let text = '';
    for (let round = 0; round < 300; round += 1) {
      const start = random(text.length + 1);
      const removed = random(round % 10 === 9 ? text.length - start + 1 : Math.min(30, text.length - start + 1));
      text = text.slice(0, start) + pieces[random(pieces.length)] + text.slice(start + removed);
      if (round % 50 === 49) text = '';
      mirror.sync(text);

      const blocks = Array.from(container.children, (block) => block.textContent ?? '');
      expect(blocks.join('') === text).toBe(true);
      expect(blocks.slice(0, -1).every((block) => block.endsWith('\n'))).toBe(true);
      const from = random(text.length + 1);
      const to = from + random(Math.min(9000, text.length - from + 1));
      expect(mirror.createRange({ start: from, end: to }).toString() === text.slice(from, to)).toBe(true);
    }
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
