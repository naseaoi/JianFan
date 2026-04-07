import { describe, expect, it } from 'vitest';
import { resolveHighlightBracketPairs } from './highlightBracketSettings';
import { buildHighlightSegments } from './highlightSegments';

describe('buildHighlightSegments', () => {
  it('只高亮已启用的括号类型', () => {
    const selectedPairs = resolveHighlightBracketPairs(['round-half']);

    expect(buildHighlightSegments('Alpha [beta] (gamma)', selectedPairs)).toEqual([
      { text: 'Alpha [beta] ', highlighted: false },
      { text: '(gamma)', highlighted: true },
    ]);
  });

  it('在未启用任何括号时不做高亮', () => {
    expect(buildHighlightSegments('Alpha [beta] (gamma)', [])).toEqual([
      { text: 'Alpha [beta] (gamma)', highlighted: false },
    ]);
  });
});
