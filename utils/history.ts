export interface HistoryBudgetOptions {
  maxEntries: number;
  maxTotalChars: number;
}

export interface HistoryBudgetResult {
  history: string[];
  trimmedByEntries: number;
  trimmedByChars: number;
}

export function pushHistoryWithBudget(
  previousHistory: string[],
  snapshot: string,
  options: HistoryBudgetOptions,
): HistoryBudgetResult {
  if (previousHistory[previousHistory.length - 1] === snapshot) {
    return {
      history: previousHistory,
      trimmedByEntries: 0,
      trimmedByChars: 0,
    };
  }

  const normalizedMaxEntries = Math.max(1, options.maxEntries);
  const normalizedMaxTotalChars = Math.max(1, options.maxTotalChars);

  const nextHistory = [...previousHistory, snapshot];
  let totalChars = nextHistory.reduce((sum, item) => sum + item.length, 0);
  let trimmedByEntries = 0;
  let trimmedByChars = 0;

  while (nextHistory.length > normalizedMaxEntries || totalChars > normalizedMaxTotalChars) {
    const exceededEntryLimit = nextHistory.length > normalizedMaxEntries;
    const removed = nextHistory.shift();
    if (removed === undefined) {
      break;
    }
    totalChars -= removed.length;
    if (exceededEntryLimit) {
      trimmedByEntries += 1;
    } else {
      trimmedByChars += 1;
    }
  }

  return {
    history: nextHistory,
    trimmedByEntries,
    trimmedByChars,
  };
}
