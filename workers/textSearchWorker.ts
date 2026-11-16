import { findAndReplaceAll, findMatchRanges } from '../utils/textTransforms';
import type { TextSearchWorkerRequest, TextSearchWorkerResponse } from './textSearchMessages';

function postResponse(response: TextSearchWorkerResponse) {
  self.postMessage(response);
}

self.onmessage = (event: MessageEvent<TextSearchWorkerRequest>) => {
  const request = event.data;
  if (!request || !Number.isSafeInteger(request.requestId)) {
    return;
  }

  if (request.type === 'find-preview') {
    if (
      typeof request.text !== 'string' ||
      typeof request.findText !== 'string' ||
      !Number.isSafeInteger(request.maxRanges) ||
      request.maxRanges < 0
    ) {
      return;
    }
    postResponse({ type: 'search-started', requestId: request.requestId });
    const result = findMatchRanges(request.text, request.findText, request.options, request.maxRanges);
    postResponse({
      type: 'find-preview-result',
      requestId: request.requestId,
      ...result,
    });
    return;
  }

  if (request.type === 'replace') {
    if (
      typeof request.text !== 'string' ||
      typeof request.findText !== 'string' ||
      typeof request.replaceText !== 'string' ||
      !Number.isSafeInteger(request.maxOutputLength) ||
      request.maxOutputLength < 1
    ) {
      return;
    }
    postResponse({ type: 'search-started', requestId: request.requestId });
    const result = findAndReplaceAll(
      request.text,
      request.findText,
      request.replaceText,
      request.options,
      request.maxOutputLength,
    );
    postResponse({
      type: 'replace-result',
      requestId: request.requestId,
      ...result,
    });
  }
};
