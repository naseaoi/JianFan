import { HighlightBracketPair } from '../types';
import { buildHighlightSegments } from '../utils/highlightSegments';

interface HighlightWorkerRequest {
  requestId: number;
  text: string;
  highlightBracketPairs: HighlightBracketPair[];
}

const CHUNK_SIZE = 200;
let latestRequestId = 0;

const pause = () => new Promise<void>(resolve => {
  setTimeout(resolve, 0);
});

// Worker 中也接收括号配置，避免主线程在大文本下重复计算高亮。
const processHighlight = async (
  requestId: number,
  text: string,
  highlightBracketPairs: HighlightBracketPair[],
) => {
  const sourceLines = text.split('\n');
  const result: ReturnType<typeof buildHighlightSegments>[] = [];

  for (let index = 0; index < sourceLines.length; index += CHUNK_SIZE) {
    if (requestId !== latestRequestId) {
      return;
    }
    
    const chunk = sourceLines.slice(index, index + CHUNK_SIZE);
    for (const line of chunk) {
      result.push(buildHighlightSegments(line, highlightBracketPairs));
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
  const { requestId, text, highlightBracketPairs } = event.data;
  latestRequestId = requestId;
  void processHighlight(requestId, text, highlightBracketPairs);
};
