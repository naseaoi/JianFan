import { afterEach, describe, expect, it, vi } from 'vitest';
import { readStorageItem, writeStorageItem } from './safeStorage';

describe('safeStorage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns fallback results when local storage access is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });

    expect(readStorageItem('key')).toBeNull();
    expect(writeStorageItem('key', 'value')).toBe(false);
  });
});
