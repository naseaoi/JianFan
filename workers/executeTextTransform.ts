import { applyCleanup } from '../utils/cleanupRules';
import { applyCustomPunctuationToLines, autoWrapLines, toFullWidth, toHalfWidth } from '../utils/textTransforms';
import type { TextTransformAction, TextTransformOptions, TextTransformWorkerResponse } from './textTransformMessages';

export type TextTransformResult = Omit<TextTransformWorkerResponse, 'requestId'>;

export function executeTextTransform(
  action: TextTransformAction,
  text: string,
  options: TextTransformOptions = {},
): TextTransformResult {
  switch (action) {
    case 'auto-wrap-lines':
      return { text: autoWrapLines(text) };
    case 'to-full-width':
      return { text: toFullWidth(text) };
    case 'to-half-width':
      return { text: toHalfWidth(text) };
    case 'apply-custom-punctuation':
      return { text: applyCustomPunctuationToLines(text, options.punctuation ?? '') };
    default:
      return applyCleanup(action, text, options.bracketPairs);
  }
}
