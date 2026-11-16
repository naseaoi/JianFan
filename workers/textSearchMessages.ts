import type { FindMatchRange } from '../types';
import type { FindReplaceOptions } from '../utils/textTransforms';

export interface FindPreviewWorkerRequest {
  type: 'find-preview';
  requestId: number;
  text: string;
  findText: string;
  options: FindReplaceOptions;
  maxRanges: number;
}

export interface ReplaceWorkerRequest {
  type: 'replace';
  requestId: number;
  text: string;
  findText: string;
  replaceText: string;
  options: FindReplaceOptions;
  maxOutputLength: number;
}

export type TextSearchWorkerRequest = FindPreviewWorkerRequest | ReplaceWorkerRequest;

export interface FindPreviewWorkerResponse {
  type: 'find-preview-result';
  requestId: number;
  matchCount: number;
  matches: FindMatchRange[];
  truncated: boolean;
  error?: string;
}

export interface ReplaceWorkerResponse {
  type: 'replace-result';
  requestId: number;
  text: string;
  matchCount: number;
  error?: string;
}

export interface TextSearchStartedResponse {
  type: 'search-started';
  requestId: number;
}

export type TextSearchWorkerResponse = FindPreviewWorkerResponse | ReplaceWorkerResponse | TextSearchStartedResponse;
