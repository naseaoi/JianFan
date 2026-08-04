import { OPENCC_MAX_TEXT_LENGTH } from '../config/openCCConfig';
import type { OpenCCDirection, OpenCCWorkerRequest, OpenCCWorkerResponse } from './openCCMessages';

const converters: Partial<Record<OpenCCDirection, (text: string) => string>> = {};
const loaders: Partial<Record<OpenCCDirection, Promise<boolean>>> = {};

async function ensureConverter(direction: OpenCCDirection): Promise<boolean> {
  if (converters[direction]) {
    return true;
  }

  if (!loaders[direction]) {
    loaders[direction] = (direction === 'cn2tw' ? import('opencc-js/cn2t') : import('opencc-js/t2cn'))
      .then((module) => {
        if (typeof module.Converter !== 'function') {
          return false;
        }
        converters[direction] = module.Converter(
          direction === 'cn2tw' ? { from: 'cn', to: 'tw' } : { from: 'tw', to: 'cn' },
        );
        return true;
      })
      .catch(() => false);
  }

  return loaders[direction] ?? false;
}

function postResponse(response: OpenCCWorkerResponse) {
  self.postMessage(response);
}

self.onmessage = (event: MessageEvent<OpenCCWorkerRequest>) => {
  const request = event.data;
  if (!request || (request.direction !== 'cn2tw' && request.direction !== 'tw2cn')) {
    return;
  }

  if (request.type === 'preload') {
    void ensureConverter(request.direction);
    return;
  }

  if (
    request.type !== 'convert' ||
    !Number.isSafeInteger(request.requestId) ||
    typeof request.text !== 'string' ||
    request.text.length > OPENCC_MAX_TEXT_LENGTH
  ) {
    return;
  }

  const runConversion = async () => {
    const loaded = await ensureConverter(request.direction);
    const converter = converters[request.direction];
    postResponse({
      type: 'convert-result',
      requestId: request.requestId,
      result: loaded && converter ? converter(request.text) : null,
    });
  };

  void runConversion();
};
