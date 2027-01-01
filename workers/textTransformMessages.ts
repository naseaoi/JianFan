import type { HighlightBracketPair } from '../types';

export type TextTransformAction =
  | 'remove-parentheses'
  | 'remove-chinese-lines'
  | 'remove-number-prefixes'
  | 'auto-wrap-lines'
  | 'to-full-width'
  | 'to-half-width'
  | 'remove-empty-lines'
  | 'apply-custom-punctuation'
  | 'remove-end-punctuation';

export interface TextTransformOptions {
  bracketPairs?: readonly HighlightBracketPair[];
  punctuation?: string;
}

export interface TextTransformWorkerRequest {
  requestId: number;
  action: TextTransformAction;
  text: string;
  options: TextTransformOptions;
}

export interface TextTransformWorkerResponse {
  requestId: number;
  text: string;
  count?: number;
  error?: string;
}
