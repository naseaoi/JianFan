import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { HIGHLIGHT_BRACKET_OPTIONS } from '../utils/highlightBracketSettings';
import { useTextAnalysis } from './useTextAnalysis';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('matches all five rules synchronously up to the threshold and responds to pair settings', () => {
  const text = '(x)'.padEnd(20_000);
  const { result, rerender } = renderHook(
    (enabled: boolean) => useTextAnalysis({ text, bracketPairs: enabled ? HIGHLIGHT_BRACKET_OPTIONS : [] }),
    { initialProps: true },
  );
  expect(Object.keys(result.current!.cleanup)).toHaveLength(5);
  expect(result.current?.cleanup['remove-parentheses'].count).toBe(1);
  rerender(false);
  expect(result.current?.cleanup['remove-parentheses'].count).toBe(0);
});

it('debounces worker requests, keeps previous text and ignores stale responses', () => {
  vi.useFakeTimers();
  const postMessage = vi.fn();
  class FakeWorker {
    postMessage = postMessage;
    terminate = vi.fn();
    onmessage!: (event: { data: unknown }) => void;
  }
  const worker = new FakeWorker();
  vi.stubGlobal(
    'Worker',
    vi.fn(function () {
      return worker;
    }),
  );
  const { result, rerender, unmount } = renderHook((text: string) => useTextAnalysis({ text, bracketPairs: [] }), {
    initialProps: 'abc',
  });
  const cleanup = result.current?.cleanup;
  rerender('x'.repeat(20_001));
  act(() => vi.advanceTimersByTime(119));
  expect(postMessage).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1));
  expect(result.current?.text).toBe('abc');
  const next = 'y'.repeat(1_000_000);
  rerender(next);
  act(() => worker.onmessage({ data: { requestId: postMessage.mock.calls[0][0].requestId, cleanup } }));
  expect(result.current?.text).toBe('abc');
  act(() => vi.advanceTimersByTime(120));
  act(() => worker.onmessage({ data: { requestId: postMessage.mock.calls[1][0].requestId, cleanup } }));
  expect(result.current?.text).toBe(next);
  rerender(next + 'x');
  expect(result.current).toBeNull();
  unmount();
  expect(worker.terminate).toHaveBeenCalled();
});

it('returns null without worker support for large text', () => {
  vi.stubGlobal('Worker', undefined);
  expect(renderHook(() => useTextAnalysis({ text: 'a'.repeat(20_001), bracketPairs: [] })).result.current).toBeNull();
});
