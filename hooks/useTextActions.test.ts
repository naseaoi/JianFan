import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { resolveHighlightBracketPairs } from '../utils/highlightBracketSettings';
import { useTextActions } from './useTextActions';

describe('useTextActions', () => {
  it('does not overwrite edits made while conversion is loading', async () => {
    let resolveConversion: ((value: string | null) => void) | null = null;
    const convert = vi.fn(
      () =>
        new Promise<string | null>((resolve) => {
          resolveConversion = resolve;
        }),
    );
    const applyTextChange = vi.fn();
    const showNotification = vi.fn();
    const baseProps = {
      customPunctuation: '',
      showNotification,
      applyTextChange,
      convert,
      preload: vi.fn(),
      highlightBracketPairs: resolveHighlightBracketPairs(['round-half']),
    };
    const { result, rerender } = renderHook(({ text }) => useTextActions({ ...baseProps, text }), {
      initialProps: { text: '旧文本' },
    });

    act(() => result.current.handleConvert('cn', 'tw'));
    rerender({ text: '用户的新输入' });
    await act(async () => {
      if (resolveConversion) {
        resolveConversion('轉換後的舊文本');
      }
      await Promise.resolve();
    });

    expect(applyTextChange).not.toHaveBeenCalled();
    expect(showNotification).toHaveBeenCalledWith('文本已变化，本次转换已取消');
  });
});
