import { describe, expect, it } from 'vitest';
import { pushHistoryWithBudget } from './history';

describe('history budget', () => {
  it('limits entries by maxEntries', () => {
    const result = pushHistoryWithBudget(['a', 'b'], 'c', {
      maxEntries: 2,
      maxTotalChars: 100,
    });
    expect(result.history).toEqual(['b', 'c']);
    expect(result.trimmedByEntries).toBe(1);
    expect(result.trimmedByChars).toBe(0);
  });

  it('limits entries by maxTotalChars', () => {
    const result = pushHistoryWithBudget(['1234', '56'], '7890', {
      maxEntries: 10,
      maxTotalChars: 8,
    });
    expect(result.history).toEqual(['56', '7890']);
    expect(result.trimmedByEntries).toBe(0);
    expect(result.trimmedByChars).toBe(1);
  });

  it('skips duplicate consecutive snapshots', () => {
    const history = ['first', 'same'];
    const result = pushHistoryWithBudget(history, 'same', {
      maxEntries: 10,
      maxTotalChars: 100,
    });

    expect(result.history).toBe(history);
    expect(result.trimmedByEntries).toBe(0);
    expect(result.trimmedByChars).toBe(0);
  });
});
