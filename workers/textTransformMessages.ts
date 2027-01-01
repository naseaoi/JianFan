import type { HighlightBracketPair } from '../types';

export type TextTransformAction =
  | 'remove-parentheses'
  | 'remove-chinese-lines'
  | 'remove-number-prefixes'
  | 'auto-wrap-lines'
  | 'toggle-width'
  | 'remove-empty-lines'
  | 'apply-custom-punctuation'
  | 'remove-end-punctuation';

export interface TextTransformOptions {
  bracketPairs?: readonly HighlightBracketPair[];
  punctuation?: string;
  widthMode?: 'full' | 'half';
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
  mode?: 'full' | 'half';
  count?: number;
  error?: string;
}
