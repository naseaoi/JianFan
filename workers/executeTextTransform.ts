import {
  applyCustomPunctuationToLines,
  autoWrapLines,
  removeChineseLines,
  removeEmptyLines,
  removeEndOfLinePunctuation,
  removeNumberPrefixes,
  removeParenthesesContent,
  toggleFullHalfWidth,
} from '../utils/textTransforms';
import type { TextTransformAction, TextTransformOptions, TextTransformWorkerResponse } from './textTransformMessages';

export type TextTransformResult = Omit<TextTransformWorkerResponse, 'requestId'>;

export function executeTextTransform(
  action: TextTransformAction,
  text: string,
  options: TextTransformOptions = {},
): TextTransformResult {
  switch (action) {
    case 'remove-parentheses':
      return { text: removeParenthesesContent(text, options.bracketPairs) };
    case 'remove-chinese-lines':
      return { text: removeChineseLines(text) };
    case 'remove-number-prefixes':
      return { text: removeNumberPrefixes(text) };
    case 'auto-wrap-lines':
      return { text: autoWrapLines(text) };
    case 'toggle-width':
      return toggleFullHalfWidth(text);
    case 'remove-empty-lines':
      return { text: removeEmptyLines(text) };
    case 'apply-custom-punctuation':
      return { text: applyCustomPunctuationToLines(text, options.punctuation ?? '') };
    case 'remove-end-punctuation':
      return { text: removeEndOfLinePunctuation(text) };
  }
}
