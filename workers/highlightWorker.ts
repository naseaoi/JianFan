import { buildHighlightSegments } from '../utils/highlightSegments';

interface HighlightWorkerRequest {
  requestId: number;
  text: string;
}

const CHUNK_SIZE = 200;
let latestRequestId = 0;

const pause = () => new Promise<void>(resolve => {
  setTimeout(resolve, 0);
});

const processHighlight = async (requestId: number, text: string) => {
  const sourceLines = text.split('\n');
  const result: ReturnType<typeof buildHighlightSegments>[] = [];

  for (let index = 0; index < sourceLines.length; index += CHUNK_SIZE) {
    if (requestId !== latestRequestId) {
      return;
    }

    const chunk = sourceLines.slice(index, index + CHUNK_SIZE);
    for (const line of chunk) {
      result.push(buildHighlightSegments(line));
    }

    if (index + CHUNK_SIZE < sourceLines.length) {
      await pause();
    }
  }

  if (requestId !== latestRequestId) {
    return;
  }

  self.postMessage({ requestId, lines: result });
};

self.onmessage = (event: MessageEvent<HighlightWorkerRequest>) => {
  const { requestId, text } = event.data;
  latestRequestId = requestId;
  void processHighlight(requestId, text);
};
