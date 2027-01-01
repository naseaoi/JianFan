import { useEffect, useMemo, useRef, useState } from 'react';
import { ANALYSIS_DEBOUNCE_MS, ANALYSIS_MAX_LENGTH, ANALYSIS_SYNC_LIMIT } from '../config/textAnalysisConfig';
import type { HighlightBracketPair } from '../types';
import { analyzeCleanup } from '../utils/cleanupRules';

export type TextAnalysis = { text: string; cleanup: ReturnType<typeof analyzeCleanup> };

interface AnalysisParams {
  text: string;
  bracketPairs: readonly HighlightBracketPair[];
}

export function useTextAnalysis({ text, bracketPairs }: AnalysisParams): TextAnalysis | null {
  // Callers can construct an equivalent array on every render.
  const pairsKey = JSON.stringify(bracketPairs);
  const pairs = useMemo<HighlightBracketPair[]>(() => JSON.parse(pairsKey), [pairsKey]);
  const sync = useMemo(
    () => (text.length <= ANALYSIS_SYNC_LIMIT ? { text, cleanup: analyzeCleanup(text, pairs) } : null),
    [text, pairs],
  );
  const [previous, setPrevious] = useState(sync);
  const worker = useRef<Worker | null>(null);
  const sequence = useRef(0);
  const enabled = text.length <= ANALYSIS_MAX_LENGTH && typeof Worker !== 'undefined';

  useEffect(() => () => worker.current?.terminate(), []);
  useEffect(() => {
    const requestId = ++sequence.current;
    if (sync || !enabled) {
      setPrevious(sync);
      return;
    }
    const timer = window.setTimeout(() => {
      try {
        const current = (worker.current ??= new Worker(new URL('../workers/textAnalysisWorker.ts', import.meta.url), {
          type: 'module',
        }));
        current.onmessage = ({ data }: MessageEvent<{ requestId: number; cleanup: TextAnalysis['cleanup'] }>) => {
          if (data.requestId === sequence.current) setPrevious({ text, cleanup: data.cleanup });
        };
        current.onerror = () => {
          current.terminate();
          worker.current = null;
          if (requestId === sequence.current) setPrevious(null);
        };
        current.postMessage({ requestId, text, bracketPairs: pairs });
      } catch {
        setPrevious(null);
      }
    }, ANALYSIS_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, pairs, sync, text]);

  return sync ?? (enabled ? previous : null);
}
