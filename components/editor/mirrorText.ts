import { TextRange } from '../../types';

export interface ChangedSpan {
  start: number;
  previousEnd: number;
  nextEnd: number;
}

const COMPARE_LENGTH = 4096;

export function findChangedSpan(previous: string, next: string): ChangedSpan | null {
  if (previous === next) {
    return null;
  }

  // 先整段比较再逐字定位，长文本中的单字改动不必逐字扫描全文。
  const sharedLength = Math.min(previous.length, next.length);
  let start = 0;
  while (
    start + COMPARE_LENGTH <= sharedLength &&
    previous.slice(start, start + COMPARE_LENGTH) === next.slice(start, start + COMPARE_LENGTH)
  ) {
    start += COMPARE_LENGTH;
  }
  while (start < sharedLength && previous.charCodeAt(start) === next.charCodeAt(start)) {
    start += 1;
  }

  let previousEnd = previous.length;
  let nextEnd = next.length;
  while (
    Math.min(previousEnd, nextEnd) - start >= COMPARE_LENGTH &&
    previous.slice(previousEnd - COMPARE_LENGTH, previousEnd) === next.slice(nextEnd - COMPARE_LENGTH, nextEnd)
  ) {
    previousEnd -= COMPARE_LENGTH;
    nextEnd -= COMPARE_LENGTH;
  }
  while (
    previousEnd > start &&
    nextEnd > start &&
    previous.charCodeAt(previousEnd - 1) === next.charCodeAt(nextEnd - 1)
  ) {
    previousEnd -= 1;
    nextEnd -= 1;
  }

  return { start, previousEnd, nextEnd };
}

const HIGHLIGHT_NAMES = ['bracket', 'find', 'find-active', 'removal'] as const;
export type HighlightName = (typeof HIGHLIGHT_NAMES)[number];

const BLOCK_LENGTH = 4096;
const BLOCK_MAX_LENGTH = BLOCK_LENGTH * 4;

interface HighlightedRange extends TextRange {
  range: Range;
}

interface MirrorBlock {
  element: HTMLElement;
  node: Text;
  start: number;
}

function createBlock(text: string, start: number): MirrorBlock {
  const element = document.createElement('div');
  const node = document.createTextNode(text);
  element.append(node);
  return { element, node, start };
}

function createBlocks(text: string, from: number, to: number): MirrorBlock[] {
  const blocks: MirrorBlock[] = [];
  let start = from;
  while (to - start > BLOCK_LENGTH) {
    const end = text.indexOf('\n', start + BLOCK_LENGTH - 1) + 1;
    if (end === 0 || end >= to) {
      break;
    }
    blocks.push(createBlock(text.slice(start, end), start));
    start = end;
  }
  blocks.push(createBlock(text.slice(start, to), start));
  return blocks;
}

/**
 * 显示层的正文，按换行拆成多个块级元素，改动时浏览器只需重排所在的块。
 * 除最后一块外，每块都以换行符结尾，拼接后与整段文本的排版一致。
 */
export class MirrorText {
  private content = '';
  private blocks = [createBlock('', 0)];

  get text(): string {
    return this.content;
  }

  attach(container: HTMLElement): void {
    container.replaceChildren(...this.blocks.map(({ element }) => element));
  }

  /** 块内改动只替换变化的片段，高亮 Range 由浏览器自动平移；块重建时手动平移，等待新分析结果时不闪烁。 */
  sync(next: string): ChangedSpan | null {
    const span = findChangedSpan(this.content, next);
    if (!span) {
      return null;
    }

    const { blocks } = this;
    const offset = next.length - this.content.length;
    const first = this.findBlockIndex(span.start);
    let last = span.previousEnd > span.start ? this.findBlockIndex(span.previousEnd - 1) : first;
    const from = blocks[first].start;
    let to = this.getBlockEnd(last) + offset;
    const isClosed = last === blocks.length - 1 || (to > from && next[to - 1] === '\n');
    // 没有换行可拆的超长行保持原块，避免每次按键都重建。
    const splitAt = to - from > BLOCK_MAX_LENGTH ? next.indexOf('\n', from + BLOCK_LENGTH - 1) : -1;
    const canSplit = splitAt !== -1 && splitAt + 1 < to;
    this.content = next;

    let following = first + 1;
    let affected: HighlightedRange[] = [];
    if (first === last && isClosed && !canSplit) {
      blocks[first].node.replaceData(
        span.start - from,
        span.previousEnd - span.start,
        next.slice(span.start, span.nextEnd),
      );
    } else {
      if (!isClosed) {
        last += 1;
        to = blocks[last].start + blocks[last].node.length + offset;
      }
      const created = createBlocks(next, from, to);
      const removed = blocks.slice(first, last + 1);
      affected = this.collectHighlightedRanges(removed);
      this.blocks = [...blocks.slice(0, first), ...created, ...blocks.slice(last + 1)];
      following = first + created.length;
      removed[0].element.before(...created.map(({ element }) => element));
      removed.forEach(({ element }) => element.remove());
    }
    for (let index = following; index < this.blocks.length; index += 1) {
      this.blocks[index].start += offset;
    }
    // 改动处之后的端点随文本平移，落在被替换片段内的端点收拢到改动处。
    for (const { range, start, end } of affected) {
      this.placeRange(range, {
        start: start < span.previousEnd ? Math.min(start, span.start) : start + offset,
        end: end <= span.previousEnd ? Math.min(end, span.start) : end + offset,
      });
    }
    return span;
  }

  createRange(position: TextRange): Range {
    return this.placeRange(new Range(), position);
  }

  private placeRange(range: Range, { start, end }: TextRange): Range {
    const first = this.blocks[this.findBlockIndex(start)];
    const last = end > start ? this.blocks[this.findBlockIndex(end - 1)] : first;
    range.setStart(first.node, Math.min(start - first.start, first.node.length));
    range.setEnd(last.node, Math.min(end - last.start, last.node.length));
    return range;
  }

  getCharacterRect(index: number): DOMRect | null {
    if (!this.content) {
      return null;
    }
    const start = Math.max(0, Math.min(index, this.content.length - 1));
    return this.createRange({ start, end: start + 1 }).getClientRects()[0] ?? null;
  }

  private collectHighlightedRanges(removed: readonly MirrorBlock[]): HighlightedRange[] {
    if (typeof Highlight === 'undefined') {
      return [];
    }
    const starts = new Map<Node, number>(this.blocks.map(({ node, start }) => [node, start]));
    const removedNodes = new Set<Node>(removed.map(({ node }) => node));
    const affected: HighlightedRange[] = [];
    for (const name of HIGHLIGHT_NAMES) {
      for (const range of CSS.highlights.get(name) ?? []) {
        if (
          range instanceof Range &&
          (removedNodes.has(range.startContainer) || removedNodes.has(range.endContainer))
        ) {
          affected.push({
            range,
            start: (starts.get(range.startContainer) ?? 0) + range.startOffset,
            end: (starts.get(range.endContainer) ?? 0) + range.endOffset,
          });
        }
      }
    }
    return affected;
  }

  private getBlockEnd(index: number): number {
    return this.blocks[index].start + this.blocks[index].node.length;
  }

  private findBlockIndex(offset: number): number {
    let low = 0;
    let high = this.blocks.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (this.blocks[middle].start <= offset) {
        low = middle;
      } else {
        high = middle - 1;
      }
    }
    return low;
  }
}

const HIGHLIGHT_PRIORITY: Record<HighlightName, number> = {
  bracket: 0,
  find: 1,
  'find-active': 2,
  removal: 3,
};

export function paintHighlight(mirror: MirrorText, name: HighlightName, ranges: readonly TextRange[]): void {
  if (typeof Highlight === 'undefined') {
    return;
  }
  if (ranges.length === 0) {
    CSS.highlights.delete(name);
    return;
  }

  const highlight = new Highlight();
  highlight.priority = HIGHLIGHT_PRIORITY[name];
  for (const range of ranges) {
    highlight.add(mirror.createRange(range));
  }
  CSS.highlights.set(name, highlight);
}

export function findBlankLineStarts(text: string, ranges: readonly TextRange[]): number[] {
  const starts: number[] = [];
  for (const { start, end } of ranges) {
    let lineStart = text[start] === '\n' && start > 0 && text[start - 1] !== '\n' ? start + 1 : start;
    while (lineStart < end) {
      starts.push(lineStart);
      const lineBreak = text.indexOf('\n', lineStart);
      if (lineBreak === -1) {
        break;
      }
      lineStart = lineBreak + 1;
    }
  }
  return starts;
}
