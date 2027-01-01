import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as cn2tModule from 'opencc-js/cn2t';
import * as t2cnModule from 'opencc-js/t2cn';
import { OPENCC_TIMEOUT_MS } from '../config/openCCConfig';
import { MAX_TEXT_LENGTH } from '../config/textLimits';
import { useOpenCCConverter } from './useOpenCCConverter';

describe('useOpenCCConverter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('preloads both converter directions on render', async () => {
    renderHook(() => useOpenCCConverter());

    await waitFor(() => {
      expect(cn2tModule.Converter).toHaveBeenCalled();
      expect(t2cnModule.Converter).toHaveBeenCalled();
    });
  });

  it('reuses the latest conversion result for the same text and direction', async () => {
    const cnConverter = vi.fn((text: string) => `TW:${text}`);
    vi.mocked(cn2tModule.Converter).mockReturnValue(cnConverter);

    const { result } = renderHook(() => useOpenCCConverter());

    const first = await result.current.convert('cn', '示例文本');
    const second = await result.current.convert('cn', '示例文本');

    expect(first).toEqual({ text: 'TW:示例文本' });
    expect(second).toEqual({ text: 'TW:示例文本' });
    expect(cnConverter).toHaveBeenCalledTimes(1);
  });

  it('keeps simplified 么 when converting to simplified', async () => {
    vi.mocked(t2cnModule.Converter).mockReturnValueOnce((text) => text.replaceAll('么', '幺').replaceAll('麼', '么'));
    const { result } = renderHook(() => useOpenCCConverter());
    expect(await result.current.convert('tw', '什么、什麼')).toEqual({ text: '什么、什么' });
  });

  it('falls back when worker construction is blocked and retries a failed load', async () => {
    vi.stubGlobal(
      'Worker',
      vi.fn(function () {
        throw new DOMException('blocked', 'SecurityError');
      }),
    );
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(cn2tModule.Converter)
      .mockImplementationOnce(() => {
        throw new Error('offline');
      })
      .mockReturnValue((text: string) => `TW:${text}`);
    try {
      const { result } = renderHook(() => useOpenCCConverter());
      await waitFor(() => expect(error).toHaveBeenCalled());
      expect(await result.current.convert('cn', '重试')).toEqual({ text: 'TW:重试' });
    } finally {
      error.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('reports oversized text and timeouts separately', async () => {
    vi.useFakeTimers();
    const worker = { postMessage: vi.fn(), terminate: vi.fn() };
    vi.stubGlobal(
      'Worker',
      vi.fn(function () {
        return worker;
      }),
    );
    try {
      const { result } = renderHook(() => useOpenCCConverter());
      const oversized = await result.current.convert('cn', 'a'.repeat(MAX_TEXT_LENGTH + 1));
      expect(oversized.error).toBe('文本超过 10,000,000 字符，无法执行转换');
      const pending = result.current.convert('cn', '示例');
      vi.advanceTimersByTime(OPENCC_TIMEOUT_MS);
      expect(await pending).toEqual({ text: '示例', error: '转换超时，操作已取消' });
      expect(worker.terminate).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });
});
