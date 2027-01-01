import { useCallback, useLayoutEffect, useState } from 'react';
import { readStorageItem, writeStorageItem } from '../utils/safeStorage';

export type Measure = 'narrow' | 'medium' | 'wide';
export type TextSize = 'small' | 'medium' | 'large';

const MEASURE_STORAGE_KEY = 'readingMeasure';
const TEXT_SIZE_STORAGE_KEY = 'readingTextSize';

const MEASURE_CSS_VALUES: Record<Measure, string> = {
  narrow: '640px',
  medium: '800px',
  wide: '1040px',
};

const TEXT_SIZE_CSS_VALUES: Record<TextSize, string> = {
  small: '16px',
  medium: '18px',
  large: '21px',
};

function readInitialMeasure(): Measure {
  const saved = readStorageItem(MEASURE_STORAGE_KEY);
  return saved === 'narrow' || saved === 'medium' || saved === 'wide' ? saved : 'medium';
}

function readInitialTextSize(): TextSize {
  const saved = readStorageItem(TEXT_SIZE_STORAGE_KEY);
  return saved === 'small' || saved === 'medium' || saved === 'large' ? saved : 'medium';
}

export function useReadingPreferences() {
  const [measure, setMeasureState] = useState<Measure>(readInitialMeasure);
  const [textSize, setTextSizeState] = useState<TextSize>(readInitialTextSize);

  useLayoutEffect(() => {
    document.documentElement.style.setProperty('--measure', MEASURE_CSS_VALUES[measure]);
  }, [measure]);

  useLayoutEffect(() => {
    document.documentElement.style.setProperty('--text-size', TEXT_SIZE_CSS_VALUES[textSize]);
  }, [textSize]);

  const setMeasure = useCallback((nextMeasure: Measure) => {
    setMeasureState(nextMeasure);
    writeStorageItem(MEASURE_STORAGE_KEY, nextMeasure);
  }, []);

  const setTextSize = useCallback((nextTextSize: TextSize) => {
    setTextSizeState(nextTextSize);
    writeStorageItem(TEXT_SIZE_STORAGE_KEY, nextTextSize);
  }, []);

  return {
    measure,
    setMeasure,
    textSize,
    setTextSize,
  };
}
