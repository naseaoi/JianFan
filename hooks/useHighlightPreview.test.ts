import { renderHook } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { resolveHighlightBracketPairs } from '../utils/highlightBracketSettings';
import { HIGHLIGHT_DEGRADE_TEXT_LENGTH, useHighlightPreview } from './useHighlightPreview';

const originalWindowWorker = window.Worker;
const selectedPairs = resolveHighlightBracketPairs(['round-half']);

describe('useHighlightPreview', () => {
  beforeAll(() => {
    Object.defineProperty(window, 'Worker', {
      configurable: true,
      writable: true,
      value: undefined,
    });
  });

  afterAll(() => {
    if (originalWindowWorker === undefined) {
      Reflect.deleteProperty(window, 'Worker');
      return;
    }

    Object.defineProperty(window, 'Worker', {
      configurable: true,
      writable: true,
      value: originalWindowWorker,
    });
  });

  it('returns plain empty output for empty text', () => {
    const { result } = renderHook(() =>
      useHighlightPreview({
        value: '',
        highlightBracketPairs: selectedPairs,
      }),
    );

    expect(result.current.highlightLines).toEqual([[{ text: '', highlighted: false }]]);
    expect(result.current.plainPreviewText).toBeNull();
  });

  it('uses plain preview text for long content', () => {
    const longText = `${'a'.repeat(HIGHLIGHT_DEGRADE_TEXT_LENGTH + 1)} (plain)`;
    const { result } = renderHook(() =>
      useHighlightPreview({
        value: longText,
        highlightBracketPairs: selectedPairs,
      }),
    );

    expect(result.current.plainPreviewText).toBe(longText);
  });
});
