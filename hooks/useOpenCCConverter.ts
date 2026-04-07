import { useCallback, useEffect, useRef } from 'react';

type Direction = 'cn2tw' | 'tw2cn';

const IDLE_PRELOAD_TIMEOUT_MS = 1200;

export function useOpenCCConverter() {
  const converterRef = useRef<{
    cn2tw?: (text: string) => string;
    tw2cn?: (text: string) => string;
  }>({});

  const loaderRef = useRef<{
    cn2tw: Promise<boolean> | null;
    tw2cn: Promise<boolean> | null;
  }>({ cn2tw: null, tw2cn: null });
  const lastResultRef = useRef<{ direction: Direction; text: string; result: string } | null>(null);

  const ensureLoaded = useCallback(async (direction: Direction): Promise<boolean> => {
    if (converterRef.current[direction]) {
      return true;
    }

    if (!loaderRef.current[direction]) {
      loaderRef.current[direction] = (direction === 'cn2tw' ? import('opencc-js/cn2t') : import('opencc-js/t2cn'))
        .then(module => {
          if (typeof module.Converter !== 'function') {
            return false;
          }

          converterRef.current[direction] = module.Converter(
            direction === 'cn2tw' ? { from: 'cn', to: 'tw' } : { from: 'tw', to: 'cn' },
          );
          return true;
        })
        .catch(error => {
          console.error('Error initializing OpenCC:', error);
          return false;
        });
    }

    return loaderRef.current[direction] ?? false;
  }, []);

  useEffect(() => {
    const warmUpConverters = () => {
      void ensureLoaded('cn2tw');
      void ensureLoaded('tw2cn');
    };

    // 页面空闲时预热两套转换器，减少首次点击时的动态加载等待。
    if (typeof window.requestIdleCallback === 'function') {
      const idleCallbackId = window.requestIdleCallback(warmUpConverters, { timeout: IDLE_PRELOAD_TIMEOUT_MS });
      return () => window.cancelIdleCallback?.(idleCallbackId);
    }

    const timeoutId = window.setTimeout(warmUpConverters, 0);
    return () => window.clearTimeout(timeoutId);
  }, [ensureLoaded]);

  const convert = useCallback(async (from: 'cn' | 'tw', text: string): Promise<string | null> => {
    const direction: Direction = from === 'cn' ? 'cn2tw' : 'tw2cn';

    if (lastResultRef.current?.direction === direction && lastResultRef.current.text === text) {
      return lastResultRef.current.result;
    }

    const loaded = await ensureLoaded(direction);
    const converter = converterRef.current[direction];
    if (!loaded || !converter) {
      return null;
    }

    const result = converter(text);
    lastResultRef.current = { direction, text, result };
    return result;
  }, [ensureLoaded]);

  const preload = useCallback((from: 'cn' | 'tw') => {
    const direction: Direction = from === 'cn' ? 'cn2tw' : 'tw2cn';
    void ensureLoaded(direction);
  }, [ensureLoaded]);

  return {
    convert,
    preload,
  };
}
