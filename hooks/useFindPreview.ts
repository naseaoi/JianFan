import { useEffect, useRef, useState } from 'react';
import {
  FIND_PREVIEW_DEBOUNCE_MS,
  FIND_PREVIEW_MAX_RANGES,
  FIND_PREVIEW_MAX_PATTERN_LENGTH,
  FIND_PREVIEW_MAX_REGEX_TEXT_LENGTH,
  FIND_PREVIEW_MAX_TEXT_LENGTH,
  FIND_PREVIEW_TIMEOUT_MS,
  TEXT_SEARCH_STARTUP_TIMEOUT_MS,
} from '../config/textSearchConfig';
import { FindMatchRange } from '../types';
import { findMatchRanges, FindReplaceOptions } from '../utils/textTransforms';
import { createTextSearchWorker } from '../workers/createTextSearchWorker';
import type { FindPreviewWorkerRequest, TextSearchWorkerResponse } from '../workers/textSearchMessages';

interface FindPreviewResult {
  matchCount: number;
  matches: FindMatchRange[];
  error?: string;
  degraded: boolean;
  truncated: boolean;
  query: string;
}

interface UseFindPreviewParams {
  currentText: string;
  findText: string;
  options: FindReplaceOptions;
}

const EMPTY_RESULT: FindPreviewResult = {
  matchCount: 0,
  matches: [],
  degraded: false,
  truncated: false,
  query: '',
};

export function useFindPreview({ currentText, findText, options }: UseFindPreviewParams): FindPreviewResult {
  const requestIdRef = useRef(0);
  const [result, setResult] = useState<FindPreviewResult>(EMPTY_RESULT);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    if (!findText) {
      setResult(EMPTY_RESULT);
      return;
    }

    let worker: Worker | null = null;
    let executionTimeoutId: number | null = null;
    const debounceTimeoutId = window.setTimeout(() => {
      if (findText.length > FIND_PREVIEW_MAX_PATTERN_LENGTH) {
        setResult({
          matchCount: 0,
          matches: [],
          error: `查找内容不能超过 ${FIND_PREVIEW_MAX_PATTERN_LENGTH.toLocaleString()} 字符`,
          degraded: false,
          truncated: false,
          query: findText,
        });
        return;
      }

      const maxTextLength = options.useRegex ? FIND_PREVIEW_MAX_REGEX_TEXT_LENGTH : FIND_PREVIEW_MAX_TEXT_LENGTH;
      if (currentText.length > maxTextLength) {
        setResult({
          matchCount: 0,
          matches: [],
          degraded: true,
          truncated: false,
          query: findText,
        });
        return;
      }

      worker = createTextSearchWorker();
      if (!worker) {
        if (options.useRegex) {
          setResult({
            matchCount: 0,
            matches: [],
            error: '当前浏览器不支持安全的正则查找',
            degraded: false,
            truncated: false,
            query: findText,
          });
          return;
        }
        setResult({
          ...findMatchRanges(currentText, findText, options, FIND_PREVIEW_MAX_RANGES),
          degraded: false,
          query: findText,
        });
        return;
      }

      const request: FindPreviewWorkerRequest = {
        type: 'find-preview',
        requestId,
        text: currentText,
        findText,
        options,
        maxRanges: FIND_PREVIEW_MAX_RANGES,
      };

      const handleTimeout = (error: string) => {
        worker?.terminate();
        worker = null;
        if (requestId === requestIdRef.current) {
          setResult({
            matchCount: 0,
            matches: [],
            error,
            degraded: false,
            truncated: false,
            query: findText,
          });
        }
      };
      executionTimeoutId = window.setTimeout(
        () => handleTimeout('查找功能加载超时，请重试'),
        TEXT_SEARCH_STARTUP_TIMEOUT_MS,
      );

      worker.onmessage = (event: MessageEvent<TextSearchWorkerResponse>) => {
        const response = event.data;
        if (response.requestId !== requestId) {
          return;
        }
        if (response.type === 'search-started') {
          if (executionTimeoutId !== null) {
            window.clearTimeout(executionTimeoutId);
          }
          executionTimeoutId = window.setTimeout(
            () => handleTimeout('查找运算超时，请简化表达式'),
            FIND_PREVIEW_TIMEOUT_MS,
          );
          return;
        }
        if (response.type !== 'find-preview-result') {
          return;
        }
        if (executionTimeoutId !== null) {
          window.clearTimeout(executionTimeoutId);
        }
        worker?.terminate();
        worker = null;
        if (requestId === requestIdRef.current) {
          setResult({
            matchCount: response.matchCount,
            matches: response.matches,
            error: response.error,
            degraded: false,
            truncated: response.truncated,
            query: findText,
          });
        }
      };
      worker.onerror = () => {
        if (executionTimeoutId !== null) {
          window.clearTimeout(executionTimeoutId);
        }
        worker?.terminate();
        worker = null;
        if (requestId === requestIdRef.current) {
          setResult({
            matchCount: 0,
            matches: [],
            error: '查找功能运行失败',
            degraded: false,
            truncated: false,
            query: findText,
          });
        }
      };
      worker.postMessage(request);
    }, FIND_PREVIEW_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(debounceTimeoutId);
      if (executionTimeoutId !== null) {
        window.clearTimeout(executionTimeoutId);
      }
      worker?.terminate();
    };
  }, [currentText, findText, options]);

  return result;
}
