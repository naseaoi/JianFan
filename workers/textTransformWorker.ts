import {
  TEXT_TRANSFORM_MAX_OUTPUT_LENGTH,
  TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH,
  TEXT_TRANSFORM_MAX_TEXT_LENGTH,
} from '../config/textTransformConfig';
import { executeTextTransform } from './executeTextTransform';
import type {
  TextTransformAction,
  TextTransformWorkerRequest,
  TextTransformWorkerResponse,
} from './textTransformMessages';

const VALID_ACTIONS = new Set<TextTransformAction>([
  'remove-parentheses',
  'remove-chinese-lines',
  'remove-number-prefixes',
  'auto-wrap-lines',
  'to-full-width',
  'to-half-width',
  'remove-empty-lines',
  'apply-custom-punctuation',
  'remove-end-punctuation',
]);

function postResponse(response: TextTransformWorkerResponse) {
  self.postMessage(response);
}

self.onmessage = (event: MessageEvent<TextTransformWorkerRequest>) => {
  const request = event.data;
  if (!request || !Number.isSafeInteger(request.requestId)) {
    return;
  }

  if (
    typeof request.text !== 'string' ||
    request.text.length > TEXT_TRANSFORM_MAX_TEXT_LENGTH ||
    !VALID_ACTIONS.has(request.action) ||
    !request.options ||
    typeof request.options !== 'object'
  ) {
    postResponse({ requestId: request.requestId, text: '', error: '文本处理参数无效' });
    return;
  }

  if (
    request.action === 'apply-custom-punctuation' &&
    (typeof request.options.punctuation !== 'string' ||
      request.options.punctuation.length > TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH)
  ) {
    postResponse({ requestId: request.requestId, text: request.text, error: '句末符号过长，操作已取消' });
    return;
  }

  const result = executeTextTransform(request.action, request.text, request.options);
  if (result.text.length > TEXT_TRANSFORM_MAX_OUTPUT_LENGTH) {
    postResponse({ requestId: request.requestId, text: request.text, error: '处理结果过大，操作已取消' });
    return;
  }

  postResponse({ requestId: request.requestId, ...result });
};
