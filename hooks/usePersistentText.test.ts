import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePersistentText } from './usePersistentText';

const { readPersistentValue, writePersistentValue } = vi.hoisted(() => ({
  readPersistentValue: vi.fn(),
  writePersistentValue: vi.fn(),
}));

vi.mock('../utils/persistentStore', () => ({
  readPersistentValue,
  writePersistentValue,
}));

describe('usePersistentText', () => {
  beforeEach(() => {
    localStorage.clear();
    readPersistentValue.mockReset().mockResolvedValue(undefined);
    writePersistentValue.mockReset().mockResolvedValue(undefined);
  });

  it('writes text larger than the local cache limit to IndexedDB', async () => {
    vi.useFakeTimers();

    try {
      const { result } = renderHook(() => usePersistentText());
      await act(async () => {
        await Promise.resolve();
      });
      const largeText = '大'.repeat(200001);

      act(() => result.current.setText(largeText));
      await act(async () => {
        vi.advanceTimersByTime(401);
        vi.runOnlyPendingTimers();
        await Promise.resolve();
      });

      expect(writePersistentValue).toHaveBeenCalledWith('saved-text', largeText);
      expect(localStorage.getItem('savedTextStorageMode')).toBe('indexeddb');
      expect(result.current.persistenceWarning).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('marks the latest small text as pending when the page is hidden', async () => {
    const { result } = renderHook(() => usePersistentText());
    await act(async () => {
      await Promise.resolve();
    });

    act(() => result.current.setText('最后输入'));
    act(() => window.dispatchEvent(new Event('pagehide')));

    expect(localStorage.getItem('savedText')).toBe('最后输入');
    expect(localStorage.getItem('savedTextStorageMode')).toBe('local-pending');
    expect(writePersistentValue).toHaveBeenCalledWith('saved-text', '最后输入');
  });

  it('migrates pending local text without replacing it with stale IndexedDB text', async () => {
    localStorage.setItem('savedText', '最后输入');
    localStorage.setItem('savedTextStorageMode', 'local-pending');
    readPersistentValue.mockResolvedValue('旧数据库内容');

    const { result } = renderHook(() => usePersistentText());
    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.text).toBe('最后输入');
    expect(readPersistentValue).not.toHaveBeenCalled();
    expect(writePersistentValue).toHaveBeenCalledWith('saved-text', '最后输入');
    expect(localStorage.getItem('savedTextStorageMode')).toBe('local-cache');
  });
});
