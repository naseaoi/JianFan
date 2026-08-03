import { HighlightBracketPair } from '../types';
import { HIGHLIGHT_BRACKET_OPTIONS } from './highlightBracketSettings';

export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

function shouldHighlightWholeLine(line: string, bracketPairs: ReadonlyArray<HighlightBracketPair>): boolean {
  if (!line) return false;

  let openForBalanceCheck: string | null = null;
  let closeForBalanceCheck: string | null = null;

  for (const pair of bracketPairs) {
    if (line[0] === pair.open) {
      openForBalanceCheck = pair.open;
      closeForBalanceCheck = pair.close;
      break;
    }
  }

  if (!openForBalanceCheck || !closeForBalanceCheck || !line.endsWith(closeForBalanceCheck)) {
    return false;
  }

  let currentBalance = 0;
  for (const char of line) {
    if (char === openForBalanceCheck) {
      currentBalance++;
    } else if (char === closeForBalanceCheck) {
      currentBalance--;
      if (currentBalance < 0) {
        return true;
      }
    }
  }

  return currentBalance !== 0;
}

export function buildHighlightSegments(
  line: string,
  bracketPairs: ReadonlyArray<HighlightBracketPair> = HIGHLIGHT_BRACKET_OPTIONS,
): HighlightSegment[] {
  if (!line) return [];

  if (shouldHighlightWholeLine(line, bracketPairs)) {
    return [{ text: line, highlighted: true }];
  }

  const highlightDeltas = new Int32Array(line.length + 1);
  for (const pair of bracketPairs) {
    const openIndexes: number[] = [];
    for (let index = 0; index < line.length; index += 1) {
      const char = line[index];
      if (char === pair.open) {
        openIndexes.push(index);
      } else if (char === pair.close && openIndexes.length > 0) {
        const openIndex = openIndexes.pop();
        if (openIndex !== undefined) {
          highlightDeltas[openIndex] += 1;
          highlightDeltas[index + 1] -= 1;
        }
      }
    }
  }

  const segments: HighlightSegment[] = [];
  let highlightDepth = 0;
  let segmentStart = 0;
  let segmentHighlighted = false;

  for (let index = 0; index < line.length; index += 1) {
    highlightDepth += highlightDeltas[index];
    const highlighted = highlightDepth > 0;
    if (highlighted !== segmentHighlighted) {
      if (segmentStart < index) {
        segments.push({ text: line.slice(segmentStart, index), highlighted: segmentHighlighted });
      }
      segmentStart = index;
      segmentHighlighted = highlighted;
    }
  }

  if (segmentStart < line.length) {
    segments.push({ text: line.slice(segmentStart), highlighted: segmentHighlighted });
  }

  return segments;
}

export function buildHighlightLines(
  text: string,
  bracketPairs: ReadonlyArray<HighlightBracketPair> = HIGHLIGHT_BRACKET_OPTIONS,
): HighlightSegment[][] {
  const lines = text.split('\n');
  return lines.map((line) => buildHighlightSegments(line, bracketPairs));
}

export function buildPlainLines(text: string): HighlightSegment[][] {
  return text.split('\n').map((line) => [{ text: line, highlighted: false }]);
}
