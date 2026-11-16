import { describe, expect, it } from 'vitest';
import { pushHistoryWithBudget, trimHistoryToBudget } from './history';

describe('history budget', () => {
  it('keeps the newest oversized snapshot intact without changing older input', () => {
    const history = ['old', 'recent'];
    const result = pushHistoryWithBudget(history, 'oversized snapshot', { maxEntries: 2, maxTotalChars: 5 });
    expect(result.history).toEqual(['oversized snapshot']);
    expect(history).toEqual(['old', 'recent']);
  });

  it('replaces an oversized snapshot when newer snapshots fit the budget', () => {
    const result = pushHistoryWithBudget(['oversized snapshot'], 'new', { maxEntries: 2, maxTotalChars: 5 });
    expect(result.history).toEqual(['new']);
  });

  it('keeps snapshots exactly at the character budget and supports empty snapshots', () => {
    expect(pushHistoryWithBudget(['123'], '45', { maxEntries: 2, maxTotalChars: 5 }).history).toEqual(['123', '45']);
    expect(pushHistoryWithBudget(['oversized'], '', { maxEntries: 2, maxTotalChars: 5 }).history).toEqual(['']);
    expect(trimHistoryToBudget([], { maxEntries: 2, maxTotalChars: 5 }).history).toEqual([]);
  });

  it('applies a reduced budget even when the latest snapshot is a duplicate', () => {
    expect(pushHistoryWithBudget(['old', 'new'], 'new', { maxEntries: 1, maxTotalChars: 100 }).history).toEqual([
      'new',
    ]);
  });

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
