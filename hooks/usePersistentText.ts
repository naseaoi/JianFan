import { useEffect, useState } from 'react';

const SAVED_TEXT_STORAGE_KEY = 'savedText';
const STORAGE_WRITE_DEBOUNCE_MS = 400;
const MAX_STORED_TEXT_LENGTH = 200000;
const STORAGE_IDLE_TIMEOUT_MS = 1000;

const readInitialText = (): string => {
  if (typeof window === 'undefined') {
    return '';
  }
  return localStorage.getItem(SAVED_TEXT_STORAGE_KEY) || '';
};

export function usePersistentText() {
  const [text, setText] = useState<string>(readInitialText);

  useEffect(() => {
    let idleCallbackId: number | null = null;
    let fallbackTimeoutId: number | null = null;

    const debounceTimeoutId = window.setTimeout(() => {
      const persistText = () => {
        if (text.length > MAX_STORED_TEXT_LENGTH) {
          return;
        }
        try {
          localStorage.setItem(SAVED_TEXT_STORAGE_KEY, text);
        } catch (error) {
          console.warn('Failed to persist text to localStorage:', error);
        }
      };

      if (typeof window.requestIdleCallback === 'function') {
        idleCallbackId = window.requestIdleCallback(persistText, { timeout: STORAGE_IDLE_TIMEOUT_MS });
      } else {
        fallbackTimeoutId = window.setTimeout(persistText, 0);
      }
    }, STORAGE_WRITE_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(debounceTimeoutId);
      if (idleCallbackId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleCallbackId);
      }
      if (fallbackTimeoutId !== null) {
        window.clearTimeout(fallbackTimeoutId);
      }
    };
  }, [text]);

  return {
    text,
    setText,
  };
}
