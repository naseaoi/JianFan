import { useCallback, useRef } from 'react';

type Direction = 'cn2tw' | 'tw2cn';

export function useOpenCCConverter() {
  const converterRef = useRef<{
    cn2tw?: (text: string) => string;
    tw2cn?: (text: string) => string;
  }>({});

  const loaderRef = useRef<{
    cn2tw: Promise<boolean> | null;
    tw2cn: Promise<boolean> | null;
  }>({ cn2tw: null, tw2cn: null });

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

  const convert = useCallback(async (from: 'cn' | 'tw', text: string): Promise<string | null> => {
    const direction: Direction = from === 'cn' ? 'cn2tw' : 'tw2cn';
    const loaded = await ensureLoaded(direction);
    const converter = converterRef.current[direction];
    if (!loaded || !converter) {
      return null;
    }
    return converter(text);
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
