import { useCallback, useEffect, useRef } from 'react';
import { OPENCC_TIMEOUT_MS } from '../config/openCCConfig';
import { MAX_TEXT_LENGTH } from '../config/textLimits';
import { createOpenCCWorker } from '../workers/createOpenCCWorker';
import type { TextTransformResult } from '../workers/executeTextTransform';
import { loadOpenCCConverter } from '../workers/loadOpenCCConverter';
import type { OpenCCDirection, OpenCCWorkerResponse } from '../workers/openCCMessages';

const UNAVAILABLE_ERROR = '转换功能不可用';
const OVERSIZED_RESULT_ERROR = '处理结果过大，操作已取消';

interface PendingConversion {
  resolve: (result: TextTransformResult) => void;
  text: string;
  timeoutId: number;
}

export function useOpenCCConverter() {
  const converterRef = useRef<{
    cn2tw?: (text: string) => string;
    tw2cn?: (text: string) => string;
  }>({});

  const loaderRef = useRef<{
    cn2tw: Promise<boolean> | null;
    tw2cn: Promise<boolean> | null;
  }>({ cn2tw: null, tw2cn: null });
  const lastResultRef = useRef<{ direction: OpenCCDirection; text: string; result: string } | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const pendingConversionsRef = useRef(new Map<number, PendingConversion>());
  const workerRequestIdRef = useRef(0);

  const terminateWorker = useCallback((error: string) => {
    workerRef.current?.terminate();
    workerRef.current = null;
    pendingConversionsRef.current.forEach(({ resolve, text, timeoutId }) => {
      window.clearTimeout(timeoutId);
      resolve({ text, error });
    });
    pendingConversionsRef.current.clear();
  }, []);

  const ensureWorker = useCallback((): Worker | null => {
    if (workerRef.current) {
      return workerRef.current;
    }

    const worker = createOpenCCWorker();
    if (!worker) {
      return null;
    }

    worker.onmessage = (event: MessageEvent<OpenCCWorkerResponse>) => {
      const response = event.data;
      if (response.type !== 'convert-result') {
        return;
      }
      const pending = pendingConversionsRef.current.get(response.requestId);
      if (!pending) {
        return;
      }
      window.clearTimeout(pending.timeoutId);
      pendingConversionsRef.current.delete(response.requestId);
      pending.resolve(
        response.result === null ? { text: pending.text, error: UNAVAILABLE_ERROR } : { text: response.result },
      );
    };
    worker.onerror = () => terminateWorker(UNAVAILABLE_ERROR);
    workerRef.current = worker;
    return worker;
  }, [terminateWorker]);

  const ensureLoaded = useCallback(async (direction: OpenCCDirection): Promise<boolean> => {
    if (converterRef.current[direction]) {
      return true;
    }

    if (!loaderRef.current[direction]) {
      loaderRef.current[direction] = loadOpenCCConverter(direction)
        .then((converter) => {
          converterRef.current[direction] = converter;
          return true;
        })
        .catch((error) => {
          console.error('Error initializing OpenCC:', error);
          loaderRef.current[direction] = null;
          return false;
        });
    }

    return loaderRef.current[direction] ?? false;
  }, []);

  const convert = useCallback(
    async (from: 'cn' | 'tw', text: string): Promise<TextTransformResult> => {
      const direction: OpenCCDirection = from === 'cn' ? 'cn2tw' : 'tw2cn';

      if (text.length > MAX_TEXT_LENGTH) {
        return { text, error: `文本超过 ${MAX_TEXT_LENGTH.toLocaleString()} 字符，无法执行转换` };
      }

      if (lastResultRef.current?.direction === direction && lastResultRef.current.text === text) {
        return { text: lastResultRef.current.result };
      }

      const worker = ensureWorker();
      if (worker) {
        const requestId = ++workerRequestIdRef.current;
        const result = await new Promise<TextTransformResult>((resolve) => {
          const timeoutId = window.setTimeout(() => {
            const pending = pendingConversionsRef.current.get(requestId);
            if (pending) {
              terminateWorker('转换超时，操作已取消');
            }
          }, OPENCC_TIMEOUT_MS);
          pendingConversionsRef.current.set(requestId, { resolve, text, timeoutId });
          worker.postMessage({ type: 'convert', requestId, direction, text });
        });
        if (result.text.length > MAX_TEXT_LENGTH) {
          return { text, error: OVERSIZED_RESULT_ERROR };
        }
        if (!result.error) {
          lastResultRef.current = { direction, text, result: result.text };
        }
        return result;
      }

      const loaded = await ensureLoaded(direction);
      const converter = converterRef.current[direction];
      if (!loaded || !converter) {
        return { text, error: UNAVAILABLE_ERROR };
      }

      const result = converter(text);
      if (result.length > MAX_TEXT_LENGTH) {
        return { text, error: OVERSIZED_RESULT_ERROR };
      }
      lastResultRef.current = { direction, text, result };
      return { text: result };
    },
    [ensureLoaded, ensureWorker, terminateWorker],
  );

  const preload = useCallback(
    (from: 'cn' | 'tw') => {
      const direction: OpenCCDirection = from === 'cn' ? 'cn2tw' : 'tw2cn';
      const worker = ensureWorker();
      if (worker) {
        worker.postMessage({ type: 'preload', direction });
        return;
      }
      void ensureLoaded(direction);
    },
    [ensureLoaded, ensureWorker],
  );

  useEffect(() => {
    preload('cn');
    preload('tw');

    return () => terminateWorker(UNAVAILABLE_ERROR);
  }, [preload, terminateWorker]);

  return {
    convert,
    preload,
  };
}
