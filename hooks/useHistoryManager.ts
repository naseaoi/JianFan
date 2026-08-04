import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_HISTORY_LIMIT,
  DEFAULT_HISTORY_MAX_CHARS,
  HISTORY_DATABASE_KEY,
  HISTORY_LIMIT_STORAGE_KEY,
  HISTORY_MAX_CHARS_STORAGE_KEY,
  HISTORY_STORAGE_IDLE_TIMEOUT_MS,
  HISTORY_STORAGE_KEY,
  HISTORY_STORAGE_MODE_KEY,
  HISTORY_STORAGE_WRITE_DEBOUNCE_MS,
  MAX_HISTORY_CHARS,
  MAX_HISTORY_LIMIT,
  MIN_HISTORY_LIMIT,
  MIN_HISTORY_MAX_CHARS,
  PERSIST_REDO_HISTORY,
  REDO_HISTORY_STORAGE_KEY,
} from '../config/historyConfig';
import { pushHistoryWithBudget } from '../utils/history';
import { readPersistentValue, writePersistentValue } from '../utils/persistentStore';
import { readStorageItem, writeStorageItem } from '../utils/safeStorage';

const HISTORY_TRIM_HINT_MESSAGE = '历史记录已达上限，较早条目已自动裁剪';

const clampToRange = (value: number, min: number, max: number): number => {
  return Math.min(max, Math.max(min, value));
};

const readStoredNumber = (key: string, fallback: number, min: number, max: number): number => {
  if (typeof window === 'undefined') {
    return fallback;
  }
  const raw = readStorageItem(key);
  if (!raw) {
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) {
    return fallback;
  }
  return clampToRange(parsed, min, max);
};

const readStoredHistory = (key: string): string[] => {
  if (typeof window === 'undefined') {
    return [];
  }

  if (key === HISTORY_STORAGE_KEY && readStorageItem(HISTORY_STORAGE_MODE_KEY) === 'indexeddb') {
    return [];
  }

  const raw = readStorageItem(key);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((item) => typeof item === 'string');
  } catch {
    return [];
  }
};

const trimHistoryToBudget = (
  entries: string[],
  totalChars: number,
  maxEntries: number,
  maxTotalChars: number,
): string[] => {
  if (entries.length <= maxEntries && totalChars <= maxTotalChars) {
    return entries;
  }

  const nextEntries = [...entries];
  let currentTotalChars = totalChars;

  while (nextEntries.length > maxEntries || currentTotalChars > maxTotalChars) {
    const removed = nextEntries.shift();
    if (removed === undefined) {
      break;
    }
    currentTotalChars -= removed.length;
  }

  return nextEntries;
};

interface UseHistoryManagerParams {
  text: string;
  setText: (value: string) => void;
  showNotification: (message: string) => void;
}

export function useHistoryManager({ text, setText, showNotification }: UseHistoryManagerParams) {
  const [history, setHistory] = useState<string[]>(() => readStoredHistory(HISTORY_STORAGE_KEY));
  const [redoHistory, setRedoHistory] = useState<string[]>(() =>
    PERSIST_REDO_HISTORY ? readStoredHistory(REDO_HISTORY_STORAGE_KEY) : [],
  );
  const [historyLimit, setHistoryLimitState] = useState<number>(() =>
    readStoredNumber(HISTORY_LIMIT_STORAGE_KEY, DEFAULT_HISTORY_LIMIT, MIN_HISTORY_LIMIT, MAX_HISTORY_LIMIT),
  );
  const [historyMaxChars, setHistoryMaxCharsState] = useState<number>(() =>
    readStoredNumber(
      HISTORY_MAX_CHARS_STORAGE_KEY,
      DEFAULT_HISTORY_MAX_CHARS,
      MIN_HISTORY_MAX_CHARS,
      MAX_HISTORY_CHARS,
    ),
  );
  const historyTrimHintShownRef = useRef(false);
  const historyChangedBeforeHydrationRef = useRef(false);
  const historyClearedBeforeHydrationRef = useRef(false);
  const historyPersistenceWarningShownRef = useRef(false);
  const indexedDbAvailableRef = useRef(true);
  const [isHistoryHydrated, setIsHistoryHydrated] = useState(false);
  const initialHistoryRef = useRef(history);
  const historyRef = useRef(history);
  const historyLimitRef = useRef(historyLimit);
  const historyMaxCharsRef = useRef(historyMaxChars);
  historyRef.current = history;
  historyLimitRef.current = historyLimit;
  historyMaxCharsRef.current = historyMaxChars;
  const historyTotalChars = useMemo(() => history.reduce((sum, item) => sum + item.length, 0), [history]);
  const redoHistoryTotalChars = useMemo(() => redoHistory.reduce((sum, item) => sum + item.length, 0), [redoHistory]);

  useEffect(() => {
    let cancelled = false;

    const hydrateHistory = async () => {
      try {
        const storedHistory = await readPersistentValue<unknown>(HISTORY_DATABASE_KEY);
        if (Array.isArray(storedHistory)) {
          const validHistory = storedHistory.filter((item): item is string => typeof item === 'string');
          const totalChars = validHistory.reduce((sum, item) => sum + item.length, 0);
          const storedHistoryWithinBudget = trimHistoryToBudget(
            validHistory,
            totalChars,
            historyLimitRef.current,
            historyMaxCharsRef.current,
          );
          if (!cancelled && !historyClearedBeforeHydrationRef.current) {
            if (historyChangedBeforeHydrationRef.current) {
              const mergedHistory = [...storedHistoryWithinBudget, ...historyRef.current];
              const mergedTotalChars = mergedHistory.reduce((sum, item) => sum + item.length, 0);
              setHistory(
                trimHistoryToBudget(
                  mergedHistory,
                  mergedTotalChars,
                  historyLimitRef.current,
                  historyMaxCharsRef.current,
                ),
              );
            } else {
              setHistory(storedHistoryWithinBudget);
            }
          }
        } else if (initialHistoryRef.current.length > 0) {
          await writePersistentValue(HISTORY_DATABASE_KEY, initialHistoryRef.current);
        }
      } catch {
        indexedDbAvailableRef.current = false;
      } finally {
        if (!cancelled) {
          setIsHistoryHydrated(true);
        }
      }
    };

    void hydrateHistory();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const trimmedHistory = trimHistoryToBudget(history, historyTotalChars, historyLimit, historyMaxChars);
    if (trimmedHistory.length !== history.length) {
      historyChangedBeforeHydrationRef.current = true;
      setHistory(trimmedHistory);
    }

    const trimmedRedoHistory = trimHistoryToBudget(redoHistory, redoHistoryTotalChars, historyLimit, historyMaxChars);
    if (trimmedRedoHistory.length !== redoHistory.length) {
      historyChangedBeforeHydrationRef.current = true;
      setRedoHistory(trimmedRedoHistory);
    }
  }, [history, redoHistory, historyLimit, historyMaxChars, historyTotalChars, redoHistoryTotalChars]);

  useEffect(() => {
    if (typeof window === 'undefined' || !isHistoryHydrated) {
      return;
    }

    let idleCallbackId: number | null = null;
    let fallbackTimeoutId: number | null = null;

    const debounceTimeoutId = window.setTimeout(() => {
      const persistHistoryState = async () => {
        try {
          const historyLimitStored = writeStorageItem(HISTORY_LIMIT_STORAGE_KEY, String(historyLimit));
          const historyMaxCharsStored = writeStorageItem(HISTORY_MAX_CHARS_STORAGE_KEY, String(historyMaxChars));
          const settingsStored = historyLimitStored && historyMaxCharsStored;

          if (indexedDbAvailableRef.current) {
            try {
              await writePersistentValue(HISTORY_DATABASE_KEY, history);
              writeStorageItem(HISTORY_STORAGE_MODE_KEY, 'indexeddb');
              if (settingsStored) {
                historyPersistenceWarningShownRef.current = false;
              } else if (!historyPersistenceWarningShownRef.current) {
                historyPersistenceWarningShownRef.current = true;
                showNotification('浏览器设置无法保存，历史记录仍保留在本机数据库中');
              }
              return;
            } catch {
              indexedDbAvailableRef.current = false;
            }
          }

          if (!writeStorageItem(HISTORY_STORAGE_KEY, JSON.stringify(history))) {
            throw new Error('Failed to persist history');
          }
          writeStorageItem(HISTORY_STORAGE_MODE_KEY, 'local');
          if (PERSIST_REDO_HISTORY) {
            writeStorageItem(REDO_HISTORY_STORAGE_KEY, JSON.stringify(redoHistory));
          }
          if (!settingsStored && !historyPersistenceWarningShownRef.current) {
            historyPersistenceWarningShownRef.current = true;
            showNotification('浏览器设置无法保存，历史记录仍保留在本次会话中');
          }
        } catch (error) {
          console.warn('Failed to persist history settings:', error);
          if (!historyPersistenceWarningShownRef.current) {
            historyPersistenceWarningShownRef.current = true;
            showNotification('历史记录存储空间不足，新记录仅在本次会话保留');
          }
        }
      };

      if (typeof window.requestIdleCallback === 'function') {
        idleCallbackId = window.requestIdleCallback(() => void persistHistoryState(), {
          timeout: HISTORY_STORAGE_IDLE_TIMEOUT_MS,
        });
      } else {
        fallbackTimeoutId = window.setTimeout(() => void persistHistoryState(), 0);
      }
    }, HISTORY_STORAGE_WRITE_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(debounceTimeoutId);
      if (idleCallbackId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleCallbackId);
      }
      if (fallbackTimeoutId !== null) {
        window.clearTimeout(fallbackTimeoutId);
      }
    };
  }, [history, redoHistory, historyLimit, historyMaxChars, isHistoryHydrated, showNotification]);

  const setHistoryLimit = useCallback((nextLimit: number) => {
    setHistoryLimitState(clampToRange(nextLimit, MIN_HISTORY_LIMIT, MAX_HISTORY_LIMIT));
  }, []);

  const setHistoryMaxChars = useCallback((nextMaxChars: number) => {
    setHistoryMaxCharsState(clampToRange(nextMaxChars, MIN_HISTORY_MAX_CHARS, MAX_HISTORY_CHARS));
  }, []);

  const applyTextChange = useCallback(
    (newText: string, showNotif: boolean = true, notifMessage?: string) => {
      const currentText = text;
      if (currentText !== newText) {
        historyChangedBeforeHydrationRef.current = true;
        const willTrimHistory =
          history.length >= historyLimit || historyTotalChars + currentText.length > historyMaxChars;
        setHistory((prev) => {
          const budgetResult = pushHistoryWithBudget(prev, currentText, {
            maxEntries: historyLimit,
            maxTotalChars: historyMaxChars,
          });
          return budgetResult.history;
        });
        setText(newText);
        setRedoHistory([]);
        if (showNotif) {
          let message = notifMessage || '操作完成';
          if (willTrimHistory && !historyTrimHintShownRef.current) {
            historyTrimHintShownRef.current = true;
            message = `${message}（${HISTORY_TRIM_HINT_MESSAGE}）`;
          }
          showNotification(message);
        }
      } else if (showNotif) {
        showNotification('内容无变化');
      }
    },
    [history, historyLimit, historyMaxChars, historyTotalChars, setText, showNotification, text],
  );

  const clearHistory = useCallback(() => {
    if (history.length === 0 && redoHistory.length === 0) {
      showNotification('历史记录已为空');
      return;
    }
    setHistory([]);
    setRedoHistory([]);
    historyTrimHintShownRef.current = false;
    historyChangedBeforeHydrationRef.current = true;
    historyClearedBeforeHydrationRef.current = !isHistoryHydrated;
    showNotification('已清空历史记录');
  }, [history.length, isHistoryHydrated, redoHistory.length, showNotification]);

  const recordDirectEdit = useCallback(
    (newText: string) => {
      setText(newText);
      setRedoHistory([]);
    },
    [setText],
  );

  const undo = useCallback(() => {
    if (history.length > 0) {
      historyChangedBeforeHydrationRef.current = true;
      const previousText = history[history.length - 1];
      setRedoHistory((prev) => {
        const budgetResult = pushHistoryWithBudget(prev, text, {
          maxEntries: historyLimit,
          maxTotalChars: historyMaxChars,
        });
        return budgetResult.history;
      });
      setHistory((prev) => prev.slice(0, -1));
      setText(previousText);
      showNotification('已撤销');
      return;
    }
    showNotification('没有可撤销的操作');
  }, [history, historyLimit, historyMaxChars, setText, showNotification, text]);

  const redo = useCallback(() => {
    if (redoHistory.length > 0) {
      historyChangedBeforeHydrationRef.current = true;
      const nextText = redoHistory[redoHistory.length - 1];
      setHistory((prev) => {
        const budgetResult = pushHistoryWithBudget(prev, text, {
          maxEntries: historyLimit,
          maxTotalChars: historyMaxChars,
        });
        return budgetResult.history;
      });
      setRedoHistory((prev) => prev.slice(0, -1));
      setText(nextText);
      showNotification('已重做');
      return;
    }
    showNotification('没有可重做的操作');
  }, [historyLimit, historyMaxChars, redoHistory, setText, showNotification, text]);

  return {
    history,
    historyTotalChars,
    redoHistory,
    historyLimit,
    historyMaxChars,
    setHistoryLimit,
    setHistoryMaxChars,
    applyTextChange,
    recordDirectEdit,
    undo,
    redo,
    clearHistory,
  };
}
