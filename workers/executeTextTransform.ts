import { applyCleanup } from '../utils/cleanupRules';
import { applyCustomPunctuationToLines, autoWrapLines, toggleFullHalfWidth } from '../utils/textTransforms';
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
    case 'toggle-width':
      return toggleFullHalfWidth(text, options.widthMode);
    case 'apply-custom-punctuation':
      return { text: applyCustomPunctuationToLines(text, options.punctuation ?? '') };
    default:
      return applyCleanup(action, text, options.bracketPairs);
  }
}
