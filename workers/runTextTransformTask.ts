import {
  TEXT_TRANSFORM_MAX_OUTPUT_LENGTH,
  TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH,
  TEXT_TRANSFORM_MAX_TEXT_LENGTH,
  TEXT_TRANSFORM_TIMEOUT_MS,
  TEXT_TRANSFORM_WORKER_THRESHOLD,
} from '../config/textTransformConfig';
import { createTextTransformWorker } from './createTextTransformWorker';
import { executeTextTransform, type TextTransformResult } from './executeTextTransform';
import type {
  TextTransformAction,
  TextTransformOptions,
  TextTransformWorkerRequest,
  TextTransformWorkerResponse,
} from './textTransformMessages';

function validateTask(
  action: TextTransformAction,
  text: string,
  options: TextTransformOptions,
): TextTransformResult | null {
  if (text.length > TEXT_TRANSFORM_MAX_TEXT_LENGTH) {
    return { text, error: `文本超过 ${TEXT_TRANSFORM_MAX_TEXT_LENGTH.toLocaleString()} 字符，无法执行处理` };
  }
  if (
    action === 'apply-custom-punctuation' &&
    (typeof options.punctuation !== 'string' || options.punctuation.length > TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH)
  ) {
    return { text, error: `句末符号不能超过 ${TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH} 字符` };
  }
  return null;
}

export function runTextTransformTask(
  action: TextTransformAction,
  text: string,
  options: TextTransformOptions = {},
): TextTransformResult | Promise<TextTransformResult> {
  const validationError = validateTask(action, text, options);
  if (validationError) {
    return validationError;
  }

  if (text.length < TEXT_TRANSFORM_WORKER_THRESHOLD) {
    const result = executeTextTransform(action, text, options);
    return result.text.length <= TEXT_TRANSFORM_MAX_OUTPUT_LENGTH
      ? result
      : { text, error: '处理结果过大，操作已取消' };
  }

  const worker = createTextTransformWorker();
  if (!worker) {
    return { text, error: '当前浏览器不支持安全的大文本处理' };
  }

  return new Promise((resolve) => {
    const request: TextTransformWorkerRequest = {
      requestId: 1,
      action,
      text,
      options,
    };
    const timeoutId = window.setTimeout(() => {
      worker.terminate();
      resolve({ text, error: '文本处理超时，操作已取消' });
    }, TEXT_TRANSFORM_TIMEOUT_MS);

    worker.onmessage = (event: MessageEvent<TextTransformWorkerResponse>) => {
      const response = event.data;
      if (response.requestId !== request.requestId) {
        return;
      }
      window.clearTimeout(timeoutId);
      worker.terminate();
      resolve({ text: response.text, mode: response.mode, count: response.count, error: response.error });
    };
    worker.onerror = () => {
      window.clearTimeout(timeoutId);
      worker.terminate();
      resolve({ text, error: '文本处理功能运行失败' });
    };
    worker.postMessage(request);
  });
}
