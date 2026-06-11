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

  const segments: HighlightSegment[] = [];
  let iterCurrentIndex = 0;

  while (iterCurrentIndex < line.length) {
    let firstOpenParenIndex = -1;
    let openParenChar = '';
    let closeParenChar = '';

    for (let searchIdx = iterCurrentIndex; searchIdx < line.length; searchIdx++) {
      const char = line[searchIdx];
      const matchedPair = bracketPairs.find((pair) => pair.open === char);
      if (matchedPair) {
        firstOpenParenIndex = searchIdx;
        openParenChar = matchedPair.open;
        closeParenChar = matchedPair.close;
        break;
      }
    }

    if (firstOpenParenIndex === -1) {
      segments.push({ text: line.substring(iterCurrentIndex), highlighted: false });
      break;
    }

    if (firstOpenParenIndex > iterCurrentIndex) {
      segments.push({ text: line.substring(iterCurrentIndex, firstOpenParenIndex), highlighted: false });
    }

    let balance = 0;
    let endParenIndex = -1;

    for (let k = firstOpenParenIndex; k < line.length; k++) {
      if (line[k] === openParenChar) {
        balance++;
      } else if (line[k] === closeParenChar) {
        balance--;
        if (balance === 0) {
          endParenIndex = k;
          break;
        }
      }
    }

    if (endParenIndex !== -1) {
      const parenContent = line.substring(firstOpenParenIndex, endParenIndex + 1);
      segments.push({ text: parenContent, highlighted: true });
      iterCurrentIndex = endParenIndex + 1;
    } else {
      segments.push({ text: line.substring(firstOpenParenIndex, firstOpenParenIndex + 1), highlighted: false });
      iterCurrentIndex = firstOpenParenIndex + 1;
    }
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
