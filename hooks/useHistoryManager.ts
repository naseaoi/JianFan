import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_HISTORY_LIMIT,
  DEFAULT_HISTORY_MAX_CHARS,
  HISTORY_LIMIT_STORAGE_KEY,
  HISTORY_MAX_CHARS_STORAGE_KEY,
  HISTORY_STORAGE_IDLE_TIMEOUT_MS,
  HISTORY_STORAGE_KEY,
  HISTORY_STORAGE_WRITE_DEBOUNCE_MS,
  MAX_HISTORY_CHARS,
  MAX_HISTORY_LIMIT,
  MIN_HISTORY_LIMIT,
  MIN_HISTORY_MAX_CHARS,
  PERSIST_REDO_HISTORY,
  REDO_HISTORY_STORAGE_KEY,
} from '../config/historyConfig';
import { pushHistoryWithBudget } from '../utils/history';

const HISTORY_TRIM_HINT_MESSAGE = '历史记录已达上限，较早条目已自动裁剪';

const clampToRange = (value: number, min: number, max: number): number => {
  return Math.min(max, Math.max(min, value));
};

const readStoredNumber = (key: string, fallback: number, min: number, max: number): number => {
  if (typeof window === 'undefined') {
    return fallback;
  }
  const raw = localStorage.getItem(key);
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

  const raw = localStorage.getItem(key);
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
  const historyTotalChars = useMemo(() => history.reduce((sum, item) => sum + item.length, 0), [history]);
  const redoHistoryTotalChars = useMemo(() => redoHistory.reduce((sum, item) => sum + item.length, 0), [redoHistory]);

  useEffect(() => {
    const trimmedHistory = trimHistoryToBudget(history, historyTotalChars, historyLimit, historyMaxChars);
    if (trimmedHistory.length !== history.length) {
      setHistory(trimmedHistory);
    }

    const trimmedRedoHistory = trimHistoryToBudget(redoHistory, redoHistoryTotalChars, historyLimit, historyMaxChars);
    if (trimmedRedoHistory.length !== redoHistory.length) {
      setRedoHistory(trimmedRedoHistory);
    }
  }, [history, redoHistory, historyLimit, historyMaxChars, historyTotalChars, redoHistoryTotalChars]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    let idleCallbackId: number | null = null;
    let fallbackTimeoutId: number | null = null;

    const debounceTimeoutId = window.setTimeout(() => {
      const persistHistoryState = () => {
        try {
          localStorage.setItem(HISTORY_LIMIT_STORAGE_KEY, String(historyLimit));
          localStorage.setItem(HISTORY_MAX_CHARS_STORAGE_KEY, String(historyMaxChars));
          localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
          if (PERSIST_REDO_HISTORY) {
            localStorage.setItem(REDO_HISTORY_STORAGE_KEY, JSON.stringify(redoHistory));
          } else {
            localStorage.removeItem(REDO_HISTORY_STORAGE_KEY);
          }
        } catch (error) {
          console.warn('Failed to persist history settings:', error);
        }
      };

      if (typeof window.requestIdleCallback === 'function') {
        idleCallbackId = window.requestIdleCallback(persistHistoryState, { timeout: HISTORY_STORAGE_IDLE_TIMEOUT_MS });
      } else {
        fallbackTimeoutId = window.setTimeout(persistHistoryState, 0);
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
  }, [history, redoHistory, historyLimit, historyMaxChars]);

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
    showNotification('已清空历史记录');
  }, [history.length, redoHistory.length, showNotification]);

  const recordDirectEdit = useCallback(
    (newText: string) => {
      setText(newText);
      setRedoHistory([]);
    },
    [setText],
  );

  const undo = useCallback(() => {
    if (history.length > 0) {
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
