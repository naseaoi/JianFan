import type { HighlightBracketPair } from '../types';
import { analyzeCleanup } from '../utils/cleanupRules';

interface AnalysisRequest {
  requestId: number;
  text: string;
  bracketPairs: HighlightBracketPair[];
}

self.onmessage = ({ data }: MessageEvent<AnalysisRequest>) => {
  const { requestId, text, bracketPairs } = data;
  self.postMessage({ requestId, cleanup: analyzeCleanup(text, bracketPairs) });
};
