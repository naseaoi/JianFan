import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { resolveHighlightBracketPairs } from '../utils/highlightBracketSettings';
import { CONVERSION_PROGRESS_DELAY_MS, useTextActions } from './useTextActions';

describe('useTextActions', () => {
  it('delays visible conversion progress while disabling actions immediately', async () => {
    vi.useFakeTimers();
    let resolveConversion: ((value: string | null) => void) | null = null;
    const convert = vi.fn(
      () =>
        new Promise<string | null>((resolve) => {
          resolveConversion = resolve;
        }),
    );
    const applyTextChange = vi.fn();
    const { result } = renderHook(() =>
      useTextActions({
        text: '汉语',
        customPunctuation: '',
        showNotification: vi.fn(),
        applyTextChange,
        convert,
        preload: vi.fn(),
        highlightBracketPairs: resolveHighlightBracketPairs(['round-half']),
      }),
    );

    act(() => result.current.handleConvert('cn', 'tw'));
    expect(result.current.convertingFrom).toBe('cn');
    expect(result.current.conversionProgressFrom).toBeNull();

    act(() => vi.advanceTimersByTime(CONVERSION_PROGRESS_DELAY_MS - 1));
    expect(result.current.conversionProgressFrom).toBeNull();

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.conversionProgressFrom).toBe('cn');

    await act(async () => {
      if (resolveConversion) {
        resolveConversion('漢語');
      }
      await Promise.resolve();
    });

    expect(result.current.convertingFrom).toBeNull();
    expect(result.current.conversionProgressFrom).toBeNull();
    expect(applyTextChange).toHaveBeenCalledWith('漢語', true, '已转为繁体');
    vi.useRealTimers();
  });

  it('does not expose progress when conversion finishes before the delay', async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() =>
      useTextActions({
        text: '汉语',
        customPunctuation: '',
        showNotification: vi.fn(),
        applyTextChange: vi.fn(),
        convert: vi.fn().mockResolvedValue('漢語'),
        preload: vi.fn(),
        highlightBracketPairs: resolveHighlightBracketPairs(['round-half']),
      }),
    );

    await act(async () => {
      result.current.handleConvert('cn', 'tw');
      await Promise.resolve();
    });

    expect(result.current.convertingFrom).toBeNull();
    expect(result.current.conversionProgressFrom).toBeNull();
    act(() => vi.advanceTimersByTime(CONVERSION_PROGRESS_DELAY_MS));
    expect(result.current.conversionProgressFrom).toBeNull();
    vi.useRealTimers();
  });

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
    expect(result.current.convertingFrom).toBeNull();
    expect(result.current.conversionProgressFrom).toBeNull();
  });
});
