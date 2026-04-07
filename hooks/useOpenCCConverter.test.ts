import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as cn2tModule from 'opencc-js/cn2t';
import * as t2cnModule from 'opencc-js/t2cn';
import { useOpenCCConverter } from './useOpenCCConverter';

describe('useOpenCCConverter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('在空闲时预热简繁转换器', async () => {
    const originalRequestIdleCallback = window.requestIdleCallback;
    const originalCancelIdleCallback = window.cancelIdleCallback;

    window.requestIdleCallback = vi.fn(callback => {
      callback({
        didTimeout: false,
        timeRemaining: () => 50,
      } as IdleDeadline);
      return 1;
    });
    window.cancelIdleCallback = vi.fn();

    renderHook(() => useOpenCCConverter());

    await waitFor(() => {
      expect(cn2tModule.Converter).toHaveBeenCalled();
      expect(t2cnModule.Converter).toHaveBeenCalled();
    });

    window.requestIdleCallback = originalRequestIdleCallback;
    window.cancelIdleCallback = originalCancelIdleCallback;
  });

  it('对相同文本和方向复用最近一次转换结果', async () => {
    const cnConverter = vi.fn((text: string) => `TW:${text}`);
    vi.mocked(cn2tModule.Converter).mockReturnValue(cnConverter);

    const { result } = renderHook(() => useOpenCCConverter());

    const first = await result.current.convert('cn', '示例文本');
    const second = await result.current.convert('cn', '示例文本');

    expect(first).toBe('TW:示例文本');
    expect(second).toBe('TW:示例文本');
    expect(cnConverter).toHaveBeenCalledTimes(1);
  });
});
