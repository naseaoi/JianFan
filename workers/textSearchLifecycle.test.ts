import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FIND_PREVIEW_DEBOUNCE_MS,
  FIND_PREVIEW_TIMEOUT_MS,
  REPLACE_TIMEOUT_MS,
  TEXT_SEARCH_STARTUP_TIMEOUT_MS,
} from '../config/textSearchConfig';
import { useFindPreview } from '../hooks/useFindPreview';
import { createTextSearchWorker } from './createTextSearchWorker';
import { runFindReplaceTask } from './runFindReplaceTask';
import type { TextSearchWorkerResponse } from './textSearchMessages';

vi.mock('./createTextSearchWorker', () => ({ createTextSearchWorker: vi.fn() }));

const options = { caseSensitive: false, wholeWord: false, useRegex: false };
let worker: {
  onmessage: ((event: MessageEvent<TextSearchWorkerResponse>) => void) | null;
  onerror: (() => void) | null;
  postMessage: ReturnType<typeof vi.fn>;
  terminate: ReturnType<typeof vi.fn>;
};

const respond = (response: TextSearchWorkerResponse) => {
  act(() => worker.onmessage?.({ data: response } as MessageEvent<TextSearchWorkerResponse>));
};
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const preview = () => renderHook(() => useFindPreview({ currentText: '简：正文', findText: '简：', options }));

beforeEach(() => {
  vi.useFakeTimers();
  worker = { onmessage: null, onerror: null, postMessage: vi.fn(), terminate: vi.fn() };
  vi.mocked(createTextSearchWorker).mockReturnValue(worker as unknown as Worker);
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('search worker startup and execution budgets', () => {
  it('finds the first selection even when cold startup exceeds the search budget', () => {
    const { result } = preview();
    advance(FIND_PREVIEW_DEBOUNCE_MS + FIND_PREVIEW_TIMEOUT_MS + 100);
    expect(worker.terminate).not.toHaveBeenCalled();
    respond({ type: 'search-started', requestId: 1 });
    respond({
      type: 'find-preview-result',
      requestId: 1,
      matchCount: 1,
      matches: [{ start: 0, end: 2 }],
      truncated: false,
    });
    expect(result.current.matchCount).toBe(1);
    expect(result.current.error).toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('still terminates a search that exceeds its execution budget', () => {
    const { result } = preview();
    advance(FIND_PREVIEW_DEBOUNCE_MS + 2000);
    respond({ type: 'search-started', requestId: 1 });
    advance(FIND_PREVIEW_TIMEOUT_MS - 1);
    expect(worker.terminate).not.toHaveBeenCalled();
    advance(1);
    expect(result.current.error).toBe('查找运算超时，请简化表达式');
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it('reports a separate loading error if the worker never starts', () => {
    const { result } = preview();
    advance(FIND_PREVIEW_DEBOUNCE_MS + TEXT_SEARCH_STARTUP_TIMEOUT_MS);
    expect(result.current.error).toBe('查找功能加载超时，请重试');
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it('cancels the pending startup timer when the preview unmounts', () => {
    const { unmount } = preview();
    advance(FIND_PREVIEW_DEBOUNCE_MS);
    unmount();
    expect(worker.terminate).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('replaces on the first attempt after slow startup', async () => {
    const task = runFindReplaceTask('简：正文', '简：', '', options);
    advance(REPLACE_TIMEOUT_MS + 100);
    expect(worker.terminate).not.toHaveBeenCalled();
    respond({ type: 'search-started', requestId: 1 });
    respond({ type: 'replace-result', requestId: 1, text: '正文', matchCount: 1 });
    await expect(task).resolves.toEqual({ text: '正文', matchCount: 1 });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('preserves the original text when replacement computation times out', async () => {
    const task = runFindReplaceTask('简：正文', '简：', '', { ...options, useRegex: true });
    advance(3000);
    respond({ type: 'search-started', requestId: 1 });
    advance(REPLACE_TIMEOUT_MS);
    await expect(task).resolves.toEqual({ text: '简：正文', matchCount: 0, error: '替换运算超时，操作已取消' });
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it('also bounds replacement startup time', async () => {
    const task = runFindReplaceTask('简：正文', '简：', '', options);
    advance(TEXT_SEARCH_STARTUP_TIMEOUT_MS);
    await expect(task).resolves.toEqual({ text: '简：正文', matchCount: 0, error: '替换功能加载超时，请重试' });
    expect(worker.terminate).toHaveBeenCalledOnce();
  });
});
