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
});
