export interface HistoryBudgetOptions {
  maxEntries: number;
  maxTotalChars: number;
}

export interface HistoryBudgetResult {
  history: string[];
  trimmedByEntries: number;
  trimmedByChars: number;
}

export function trimHistoryToBudget(entries: string[], options: HistoryBudgetOptions): HistoryBudgetResult {
  const normalizedMaxEntries = Math.max(1, options.maxEntries);
  const normalizedMaxTotalChars = Math.max(1, options.maxTotalChars);

  let totalChars = entries.reduce((sum, item) => sum + item.length, 0);
  let startIndex = 0;
  let trimmedByEntries = 0;
  let trimmedByChars = 0;

  // Keep the newest complete snapshot, even when it alone exceeds the character budget.
  while (
    entries.length - startIndex > 1 &&
    (entries.length - startIndex > normalizedMaxEntries || totalChars > normalizedMaxTotalChars)
  ) {
    const exceededEntryLimit = entries.length - startIndex > normalizedMaxEntries;
    totalChars -= entries[startIndex].length;
    startIndex += 1;
    if (exceededEntryLimit) {
      trimmedByEntries += 1;
    } else {
      trimmedByChars += 1;
    }
  }

  return {
    history: startIndex === 0 ? entries : entries.slice(startIndex),
    trimmedByEntries,
    trimmedByChars,
  };
}

export function pushHistoryWithBudget(
  previousHistory: string[],
  snapshot: string,
  options: HistoryBudgetOptions,
): HistoryBudgetResult {
  const entries =
    previousHistory[previousHistory.length - 1] === snapshot ? previousHistory : [...previousHistory, snapshot];
  return trimHistoryToBudget(entries, options);
}
