import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as cn2tModule from 'opencc-js/cn2t';
import * as t2cnModule from 'opencc-js/t2cn';
import { useOpenCCConverter } from './useOpenCCConverter';

describe('useOpenCCConverter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not load converters on render', () => {
    renderHook(() => useOpenCCConverter());

    expect(cn2tModule.Converter).not.toHaveBeenCalled();
    expect(t2cnModule.Converter).not.toHaveBeenCalled();
  });

  it('preloads only the requested converter direction', async () => {
    const { result } = renderHook(() => useOpenCCConverter());

    result.current.preload('cn');

    await waitFor(() => {
      expect(cn2tModule.Converter).toHaveBeenCalled();
    });
    expect(t2cnModule.Converter).not.toHaveBeenCalled();
  });

  it('reuses the latest conversion result for the same text and direction', async () => {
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
