export type OpenCCDirection = 'cn2tw' | 'tw2cn';

export interface OpenCCPreloadRequest {
  type: 'preload';
  direction: OpenCCDirection;
}

export interface OpenCCConvertRequest {
  type: 'convert';
  requestId: number;
  direction: OpenCCDirection;
  text: string;
}

export type OpenCCWorkerRequest = OpenCCPreloadRequest | OpenCCConvertRequest;

export interface OpenCCWorkerResponse {
  type: 'convert-result';
  requestId: number;
  result: string | null;
}
