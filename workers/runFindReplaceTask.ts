import {
  REPLACE_MAX_OUTPUT_LENGTH,
  REPLACE_MAX_PATTERN_LENGTH,
  REPLACE_MAX_REGEX_TEXT_LENGTH,
  REPLACE_MAX_REPLACEMENT_LENGTH,
  REPLACE_MAX_TEXT_LENGTH,
  REPLACE_TIMEOUT_MS,
  TEXT_SEARCH_STARTUP_TIMEOUT_MS,
} from '../config/textSearchConfig';
import { findAndReplaceAll, type FindReplaceOptions } from '../utils/textTransforms';
import { createTextSearchWorker } from './createTextSearchWorker';
import type { ReplaceWorkerRequest, TextSearchWorkerResponse } from './textSearchMessages';

export interface FindReplaceTaskResult {
  text: string;
  matchCount: number;
  error?: string;
}

function validateTask(text: string, findText: string, replaceText: string, options: FindReplaceOptions): string | null {
  if (text.length > REPLACE_MAX_TEXT_LENGTH) {
    return `文本超过 ${REPLACE_MAX_TEXT_LENGTH.toLocaleString()} 字符，无法执行替换`;
  }
  if (options.useRegex && text.length > REPLACE_MAX_REGEX_TEXT_LENGTH) {
    return `正则替换最多处理 ${REPLACE_MAX_REGEX_TEXT_LENGTH.toLocaleString()} 字符`;
  }
  if (findText.length > REPLACE_MAX_PATTERN_LENGTH) {
    return `查找内容不能超过 ${REPLACE_MAX_PATTERN_LENGTH.toLocaleString()} 字符`;
  }
  if (replaceText.length > REPLACE_MAX_REPLACEMENT_LENGTH) {
    return `替换内容不能超过 ${REPLACE_MAX_REPLACEMENT_LENGTH.toLocaleString()} 字符`;
  }
  return null;
}

export function runFindReplaceTask(
  text: string,
  findText: string,
  replaceText: string,
  options: FindReplaceOptions,
): Promise<FindReplaceTaskResult> {
  const validationError = validateTask(text, findText, replaceText, options);
  if (validationError) {
    return Promise.resolve({ text, matchCount: 0, error: validationError });
  }

  const worker = createTextSearchWorker();
  if (!worker) {
    if (options.useRegex) {
      return Promise.resolve({ text, matchCount: 0, error: '当前浏览器不支持安全的正则替换' });
    }
    return Promise.resolve(findAndReplaceAll(text, findText, replaceText, options, REPLACE_MAX_OUTPUT_LENGTH));
  }

  return new Promise((resolve) => {
    const request: ReplaceWorkerRequest = {
      type: 'replace',
      requestId: 1,
      text,
      findText,
      replaceText,
      options,
      maxOutputLength: REPLACE_MAX_OUTPUT_LENGTH,
    };
    const handleTimeout = (error: string) => {
      worker.terminate();
      resolve({ text, matchCount: 0, error });
    };
    let timeoutId = window.setTimeout(() => handleTimeout('替换功能加载超时，请重试'), TEXT_SEARCH_STARTUP_TIMEOUT_MS);

    worker.onmessage = (event: MessageEvent<TextSearchWorkerResponse>) => {
      const response = event.data;
      if (response.requestId !== request.requestId) {
        return;
      }
      if (response.type === 'search-started') {
        window.clearTimeout(timeoutId);
        timeoutId = window.setTimeout(() => handleTimeout('替换运算超时，操作已取消'), REPLACE_TIMEOUT_MS);
        return;
      }
      if (response.type !== 'replace-result') {
        return;
      }
      window.clearTimeout(timeoutId);
      worker.terminate();
      resolve({ text: response.text, matchCount: response.matchCount, error: response.error });
    };
    worker.onerror = () => {
      window.clearTimeout(timeoutId);
      worker.terminate();
      resolve({ text, matchCount: 0, error: '替换功能运行失败' });
    };
    worker.postMessage(request);
  });
}
