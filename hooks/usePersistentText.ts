import { useCallback, useEffect, useRef, useState } from 'react';
import { readPersistentValue, writePersistentValue } from '../utils/persistentStore';
import { readStorageItem, writeStorageItem } from '../utils/safeStorage';

const SAVED_TEXT_STORAGE_KEY = 'savedText';
const SAVED_TEXT_STORAGE_MODE_KEY = 'savedTextStorageMode';
const TEXT_DATABASE_KEY = 'saved-text';
const STORAGE_WRITE_DEBOUNCE_MS = 400;
const LOCAL_CACHE_MAX_TEXT_LENGTH = 200000;
const STORAGE_IDLE_TIMEOUT_MS = 1000;

interface InitialTextState {
  text: string;
  storageMode: string | null;
}

const readInitialTextState = (): InitialTextState => {
  if (typeof window === 'undefined') {
    return { text: '', storageMode: null };
  }

  const storageMode = readStorageItem(SAVED_TEXT_STORAGE_MODE_KEY);
  if (storageMode === 'indexeddb' || storageMode === 'volatile') {
    return { text: '', storageMode };
  }
  return {
    text: readStorageItem(SAVED_TEXT_STORAGE_KEY) || '',
    storageMode,
  };
};

export function usePersistentText() {
  const [initialTextState] = useState(readInitialTextState);
  const initialTextRef = useRef(initialTextState.text);
  const initialStorageModeRef = useRef(initialTextState.storageMode);
  const [text, setTextState] = useState<string>(initialTextState.text);
  const [isHydrated, setIsHydrated] = useState(false);
  const [persistenceWarning, setPersistenceWarning] = useState<string | null>(null);
  const textRef = useRef(text);
  const textChangedRef = useRef(false);
  const hydrationFailedRef = useRef(false);
  const indexedDbAvailableRef = useRef(true);
  const isHydratedRef = useRef(false);
  textRef.current = text;

  const setText = useCallback((value: string) => {
    textChangedRef.current = true;
    setTextState(value);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const hydrateText = async () => {
      try {
        if (initialStorageModeRef.current === 'local-pending') {
          await writePersistentValue(TEXT_DATABASE_KEY, initialTextRef.current);
          writeStorageItem(SAVED_TEXT_STORAGE_MODE_KEY, 'local-cache');
          return;
        }

        const storedText = await readPersistentValue<unknown>(TEXT_DATABASE_KEY);
        if (typeof storedText === 'string') {
          if (!cancelled && !textChangedRef.current) {
            setTextState(storedText);
          }
        } else if (initialTextRef.current) {
          await writePersistentValue(TEXT_DATABASE_KEY, initialTextRef.current);
        }
      } catch {
        indexedDbAvailableRef.current = false;
        const storageMode = readStorageItem(SAVED_TEXT_STORAGE_MODE_KEY);
        if (storageMode === 'indexeddb' || storageMode === 'volatile') {
          hydrationFailedRef.current = true;
          if (!cancelled) {
            setPersistenceWarning('无法读取浏览器中的已保存文本，请勿刷新并重新输入或粘贴内容');
          }
        }
      } finally {
        if (!cancelled) {
          isHydratedRef.current = true;
          setIsHydrated(true);
        }
      }
    };

    void hydrateText();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    if (hydrationFailedRef.current && !textChangedRef.current) {
      return;
    }

    let idleCallbackId: number | null = null;
    let fallbackTimeoutId: number | null = null;
    let cancelled = false;

    const persistText = async () => {
      if (indexedDbAvailableRef.current) {
        try {
          await writePersistentValue(TEXT_DATABASE_KEY, text);
          if (cancelled) {
            return;
          }

          if (text.length <= LOCAL_CACHE_MAX_TEXT_LENGTH) {
            writeStorageItem(SAVED_TEXT_STORAGE_KEY, text);
            writeStorageItem(SAVED_TEXT_STORAGE_MODE_KEY, 'local-cache');
          } else {
            writeStorageItem(SAVED_TEXT_STORAGE_MODE_KEY, 'indexeddb');
          }
          setPersistenceWarning(null);
          return;
        } catch {
          indexedDbAvailableRef.current = false;
        }
      }

      try {
        if (text.length > LOCAL_CACHE_MAX_TEXT_LENGTH) {
          writeStorageItem(SAVED_TEXT_STORAGE_MODE_KEY, 'volatile');
          setPersistenceWarning('当前文本过大，浏览器无法可靠保存，请及时复制备份');
          return;
        }
        const textStored = writeStorageItem(SAVED_TEXT_STORAGE_KEY, text);
        const modeStored = writeStorageItem(SAVED_TEXT_STORAGE_MODE_KEY, 'local-cache');
        if (!textStored || !modeStored) {
          throw new Error('Local storage is unavailable');
        }
        setPersistenceWarning(null);
      } catch {
        setPersistenceWarning('浏览器存储空间不足，当前文本尚未保存，请及时复制备份');
      }
    };

    const debounceTimeoutId = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === 'function') {
        idleCallbackId = window.requestIdleCallback(() => void persistText(), { timeout: STORAGE_IDLE_TIMEOUT_MS });
      } else {
        fallbackTimeoutId = window.setTimeout(() => void persistText(), 0);
      }
    }, STORAGE_WRITE_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(debounceTimeoutId);
      if (idleCallbackId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleCallbackId);
      }
      if (fallbackTimeoutId !== null) {
        window.clearTimeout(fallbackTimeoutId);
      }
    };
  }, [isHydrated, text]);

  useEffect(() => {
    const flushLatestText = () => {
      if (!isHydratedRef.current && !textChangedRef.current) {
        return;
      }

      const latestText = textRef.current;
      if (latestText.length <= LOCAL_CACHE_MAX_TEXT_LENGTH) {
        const textStored = writeStorageItem(SAVED_TEXT_STORAGE_KEY, latestText);
        if (textStored) {
          writeStorageItem(SAVED_TEXT_STORAGE_MODE_KEY, 'local-pending');
        }
      }

      if (indexedDbAvailableRef.current) {
        void writePersistentValue(TEXT_DATABASE_KEY, latestText)
          .then(() => {
            if (textRef.current !== latestText) {
              return;
            }
            writeStorageItem(
              SAVED_TEXT_STORAGE_MODE_KEY,
              latestText.length <= LOCAL_CACHE_MAX_TEXT_LENGTH ? 'local-cache' : 'indexeddb',
            );
          })
          .catch(() => {
            indexedDbAvailableRef.current = false;
          });
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushLatestText();
      }
    };

    window.addEventListener('pagehide', flushLatestText);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushLatestText);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return {
    text,
    setText,
    persistenceWarning,
    isHydrated,
  };
}
