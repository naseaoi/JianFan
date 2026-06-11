import { useEffect, useMemo, useState } from 'react';
import { countFindMatches, FindReplaceOptions } from '../utils/textTransforms';

const FIND_PREVIEW_DEBOUNCE_MS = 150;
const FIND_PREVIEW_MAX_TEXT_LENGTH = 300000;
const FIND_PREVIEW_MAX_REGEX_TEXT_LENGTH = 60000;

interface FindPreviewResult {
  matchCount: number;
  error?: string;
  degraded: boolean;
}

interface UseFindPreviewParams {
  currentText: string;
  findText: string;
  options: FindReplaceOptions;
}

export function useFindPreview({
  currentText,
  findText,
  options,
}: UseFindPreviewParams): FindPreviewResult {
  const [debouncedFindText, setDebouncedFindText] = useState('');

  useEffect(() => {
    if (!findText) {
      setDebouncedFindText('');
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setDebouncedFindText(findText);
    }, FIND_PREVIEW_DEBOUNCE_MS);

    return () => window.clearTimeout(timeoutId);
  }, [findText]);

  return useMemo(() => {
    if (!debouncedFindText) {
      return { matchCount: 0, degraded: false };
    }

    const maxTextLength = options.useRegex ? FIND_PREVIEW_MAX_REGEX_TEXT_LENGTH : FIND_PREVIEW_MAX_TEXT_LENGTH;
    if (currentText.length > maxTextLength) {
      return { matchCount: 0, degraded: true };
    }

    return { ...countFindMatches(currentText, debouncedFindText, options), degraded: false };
  }, [currentText, debouncedFindText, options]);
}
