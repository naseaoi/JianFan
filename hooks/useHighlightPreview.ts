import { useEffect, useMemo, useRef, useState } from 'react';
import { HighlightBracketPair } from '../types';
import { buildHighlightLines, buildPlainLines, HighlightSegment } from '../utils/highlightSegments';
import { createHighlightWorker } from '../workers/createHighlightWorker';

export const HIGHLIGHT_DEGRADE_TEXT_LENGTH = 120000;

const WORKER_REQUEST_DEBOUNCE_MS = 90;

interface UseHighlightPreviewParams {
  value: string;
  highlightBracketPairs: HighlightBracketPair[];
}

interface UseHighlightPreviewResult {
  highlightLines: HighlightSegment[][];
  plainPreviewText: string | null;
}

export function useHighlightPreview({
  value,
  highlightBracketPairs,
}: UseHighlightPreviewParams): UseHighlightPreviewResult {
  const workerDispatchTimeoutRef = useRef<number | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const [highlightLines, setHighlightLines] = useState<HighlightSegment[][]>(() => buildPlainLines(value));

  const processedText = useMemo(() => (value.endsWith('\n') ? `${value} ` : value), [value]);
  const isHighlightDegraded = processedText.length > HIGHLIGHT_DEGRADE_TEXT_LENGTH;
  const plainPreviewText = isHighlightDegraded ? processedText : null;

  useEffect(() => {
    const worker = createHighlightWorker();
    if (!worker) {
      return;
    }

    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<{ requestId: number; lines: HighlightSegment[][] }>) => {
      const { requestId, lines } = event.data;
      if (requestId !== requestIdRef.current) {
        return;
      }
      setHighlightLines(lines);
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
      if (workerDispatchTimeoutRef.current !== null) {
        window.clearTimeout(workerDispatchTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const requestId = ++requestIdRef.current;

    if (workerDispatchTimeoutRef.current !== null) {
      window.clearTimeout(workerDispatchTimeoutRef.current);
      workerDispatchTimeoutRef.current = null;
    }

    if (!processedText || isHighlightDegraded) {
      setHighlightLines(buildPlainLines(''));
      return;
    }

    if (workerRef.current) {
      setHighlightLines(buildPlainLines(processedText));
      workerDispatchTimeoutRef.current = window.setTimeout(() => {
        workerRef.current?.postMessage({ requestId, text: processedText, highlightBracketPairs });
      }, WORKER_REQUEST_DEBOUNCE_MS);

      return () => {
        if (workerDispatchTimeoutRef.current !== null) {
          window.clearTimeout(workerDispatchTimeoutRef.current);
        }
      };
    }

    setHighlightLines(buildHighlightLines(processedText, highlightBracketPairs));
  }, [highlightBracketPairs, isHighlightDegraded, processedText]);

  return {
    highlightLines,
    plainPreviewText,
  };
}
