import { TextRange } from '../../types';

export interface ChangedSpan {
  start: number;
  previousEnd: number;
  nextEnd: number;
}

export function findChangedSpan(previous: string, next: string): ChangedSpan | null {
  if (previous === next) {
    return null;
  }

  const sharedLength = Math.min(previous.length, next.length);
  let start = 0;
  while (start < sharedLength && previous.charCodeAt(start) === next.charCodeAt(start)) {
    start += 1;
  }

  let previousEnd = previous.length;
  let nextEnd = next.length;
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

// 只替换变化的片段：已挂在该节点上的高亮 Range 会由浏览器自动平移，等待新分析结果时不闪烁。
export function syncMirrorText(node: Text, next: string): ChangedSpan | null {
  const span = findChangedSpan(node.data, next);
  if (span) {
    node.replaceData(span.start, span.previousEnd - span.start, next.slice(span.start, span.nextEnd));
  }
  return span;
}

export function createTextRange(node: Text, { start, end }: TextRange): Range {
  const range = new Range();
  range.setStart(node, Math.min(start, node.length));
  range.setEnd(node, Math.min(end, node.length));
  return range;
}

export type HighlightName = 'bracket' | 'find' | 'find-active' | 'removal';

const HIGHLIGHT_PRIORITY: Record<HighlightName, number> = {
  bracket: 0,
  find: 1,
  'find-active': 2,
  removal: 3,
};

export function paintHighlight(node: Text, name: HighlightName, ranges: readonly TextRange[]): void {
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
    highlight.add(createTextRange(node, range));
  }
  CSS.highlights.set(name, highlight);
}

export function getCharacterRect(node: Text, index: number): DOMRect | null {
  if (node.length === 0) {
    return null;
  }
  const start = Math.max(0, Math.min(index, node.length - 1));
  return createTextRange(node, { start, end: start + 1 }).getClientRects()[0] ?? null;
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
