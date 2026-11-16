import { useState } from 'react';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useHistoryManager } from './useHistoryManager';

const { readPersistentValue, writePersistentValue } = vi.hoisted(() => ({
  readPersistentValue: vi.fn(),
  writePersistentValue: vi.fn(),
}));

vi.mock('../utils/persistentStore', () => ({ readPersistentValue, writePersistentValue }));

describe('history retention', () => {
  const showNotification = vi.fn();
  const largeText = '长'.repeat(1500);

  const setup = async (initialText = largeText) => {
    const hook = renderHook(() => {
      const [text, setText] = useState(initialText);
      return { text, ...useHistoryManager({ text, setText, showNotification }) };
    });
    await act(async () => {
      await Promise.resolve();
    });
    return hook;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('historyMaxChars', '1000');
    readPersistentValue.mockReset().mockResolvedValue(undefined);
    writePersistentValue.mockReset().mockResolvedValue(undefined);
    showNotification.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('preserves oversized undo and redo snapshots through budget effects', async () => {
    const { result } = await setup();
    const changedText = `${largeText}新`;
    act(() => result.current.applyTextChange(changedText));
    expect(result.current.history).toEqual([largeText]);
    act(() => result.current.undo());
    expect(result.current.text).toBe(largeText);
    expect(result.current.redoHistory).toEqual([changedText]);
    act(() => result.current.redo());
    expect(result.current.text).toBe(changedText);
    expect(result.current.history).toEqual([largeText]);
  });

  it.each(['indexeddb', 'local'])('restores an oversized snapshot from %s', async (mode) => {
    if (mode === 'indexeddb') {
      readPersistentValue.mockResolvedValue(['old', largeText]);
    } else {
      localStorage.setItem('savedHistory', JSON.stringify(['old', largeText]));
      readPersistentValue.mockRejectedValue(new Error('Unavailable'));
    }
    const { result } = await setup('current');
    expect(result.current.history).toEqual([largeText]);
    act(() => result.current.undo());
    expect(result.current.text).toBe(largeText);
  });

  it('keeps the latest undo and redo snapshots when the budget is reduced', async () => {
    localStorage.setItem('historyMaxChars', '10000');
    const { result } = await setup();
    act(() => result.current.applyTextChange(`${largeText}二`));
    act(() => result.current.applyTextChange(`${largeText}三`));
    act(() => result.current.undo());
    act(() => result.current.setHistoryMaxChars(1000));
    expect(result.current.history).toEqual([largeText]);
    expect(result.current.redoHistory).toEqual([`${largeText}三`]);
    act(() => result.current.redo());
    expect(result.current.text).toBe(`${largeText}三`);
  });

  it('rotates old entries silently and persists the latest retained snapshot', async () => {
    localStorage.setItem('historyLimit', '1');
    const { result } = await setup('first');
    act(() => result.current.applyTextChange('second'));
    act(() => result.current.applyTextChange('third'));
    expect(result.current.history).toEqual(['second']);
    expect(showNotification.mock.calls).toEqual([['操作完成'], ['操作完成']]);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(writePersistentValue).toHaveBeenLastCalledWith('saved-history', ['second']);
  });

  it('persists and reloads an oversized snapshot without dropping it', async () => {
    const first = await setup();
    act(() => first.result.current.applyTextChange('changed'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(writePersistentValue).toHaveBeenLastCalledWith('saved-history', [largeText]);
    first.unmount();
    readPersistentValue.mockResolvedValue([largeText]);
    const second = await setup('changed');
    expect(second.result.current.history).toEqual([largeText]);
    act(() => second.result.current.undo());
    expect(second.result.current.text).toBe(largeText);
  });
});
