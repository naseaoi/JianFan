import { useCallback, useEffect, useState } from 'react';
import { Theme } from '../types';
import { readStorageItem, writeStorageItem } from '../utils/safeStorage';

const THEME_STORAGE_KEY = 'theme';

const readInitialTheme = (): Theme => {
  if (typeof window === 'undefined') {
    return 'system';
  }
  const savedTheme = readStorageItem(THEME_STORAGE_KEY);
  if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system') {
    return savedTheme;
  }
  return 'system';
};

export function useThemePreference() {
  const [theme, setTheme] = useState<Theme>(readInitialTheme);

  useEffect(() => {
    const applyTheme = () => {
      const isDark =
        theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

      document.documentElement.classList.toggle('dark', isDark);
    };

    applyTheme();

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') {
        applyTheme();
      }
    };

    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme]);

  const setThemePreference = useCallback((newTheme: Theme) => {
    setTheme(newTheme);
    writeStorageItem(THEME_STORAGE_KEY, newTheme);
  }, []);

  return {
    theme,
    setThemePreference,
  };
}
