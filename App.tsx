
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { FindHighlightState, Theme } from './types';
import MainTextArea from './components/MainTextArea';
import ActionButtonsPanel from './components/ActionButtonsPanel';
import NotificationToast from './components/NotificationToast';
import FooterInfo from './components/FooterInfo';
import SettingsPanel from './components/SettingsPanel';
import HistoryPanel from './components/HistoryPanel';
import AppHeader from './components/AppHeader';
import { useHistoryManager } from './hooks/useHistoryManager';
import { useOpenCCConverter } from './hooks/useOpenCCConverter';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useTextActions } from './hooks/useTextActions';
import { useNotifications } from './hooks/useNotifications';
import { countLines } from './utils/textStats';
import {
  HIGHLIGHT_BRACKET_STORAGE_KEY,
  HighlightBracketId,
  readStoredHighlightBracketIds,
  resolveHighlightBracketPairs,
  sanitizeHighlightBracketIds,
} from './utils/highlightBracketSettings';

// Helper function to determine the initial theme
const getInitialTheme = (): Theme => {
  if (typeof window === 'undefined') return 'system';
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system') {
    return savedTheme as Theme;
  }
  return 'system';
};

const STORAGE_WRITE_DEBOUNCE_MS = 400;
const MAX_STORED_TEXT_LENGTH = 200000;
const STORAGE_IDLE_TIMEOUT_MS = 1000;
const FOOTER_INFO_VISIBLE_STORAGE_KEY = 'footerInfoVisible';
const EMPTY_FIND_HIGHLIGHT_STATE: FindHighlightState = {
  matches: [],
  activeMatchIndex: -1,
  navigationVersion: 0,
};

const getInitialFooterInfoVisible = (): boolean => {
  if (typeof window === 'undefined') {
    return true;
  }
  const savedValue = localStorage.getItem(FOOTER_INFO_VISIBLE_STORAGE_KEY);
  if (savedValue === null) {
    return true;
  }
  return savedValue !== 'false';
};


const App: React.FC = () => {
  const [text, setText] = useState<string>(() => localStorage.getItem('savedText') || '');
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [isAppFullscreen, setIsAppFullscreen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isFooterInfoVisible, setIsFooterInfoVisible] = useState<boolean>(getInitialFooterInfoVisible);
  const [customPunctuation, setCustomPunctuation] = useState<string>('');
  const [highlightBracketIds, setHighlightBracketIds] = useState<HighlightBracketId[]>(readStoredHighlightBracketIds);
  const [findHighlightState, setFindHighlightState] = useState<FindHighlightState>(EMPTY_FIND_HIGHLIGHT_STATE);
  const [isPortrait, setIsPortrait] = useState<boolean>(typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : true);
  const findShortcutRef = useRef<((selectedText?: string) => void) | null>(null);
  const replaceShortcutRef = useRef<((selectedText?: string) => void) | null>(null);
  const selectedTextProviderRef = useRef<(() => string) | null>(null);

  const { notifications, showNotification, dismissNotification } = useNotifications();

  const {
    history,
    redoHistory,
    historyLimit,
    historyMaxChars,
    setHistoryLimit,
    setHistoryMaxChars,
    applyTextChange,
    recordDirectEdit,
    undo,
    redo,
    clearHistory,
  } = useHistoryManager({ text, setText, showNotification });

  const { convert, preload } = useOpenCCConverter();
  const highlightBracketPairs = useMemo(() => resolveHighlightBracketPairs(highlightBracketIds), [highlightBracketIds]);

  const {
    handleConvert,
    handlePreloadConvert,
    handleCopy,
    handleClear,
    handleRemoveParentheses,
    handleRemoveChinese,
    handleAutoWrapLines,
    handleToggleFullWidth,
    handleRemoveEmptyLines,
    handleApplyCustomPunctuation,
    handleRemoveEndOfLinePunctuation,
    handleFindReplace,
  } = useTextActions({
    text,
    customPunctuation,
    showNotification,
    applyTextChange,
    convert,
    preload,
    highlightBracketPairs,
  });

  useEffect(() => {
    let idleCallbackId: number | null = null;
    let fallbackTimeoutId: number | null = null;

    const debounceTimeoutId = window.setTimeout(() => {
      const persistText = () => {
        if (text.length > MAX_STORED_TEXT_LENGTH) {
          return;
        }
        try {
          localStorage.setItem('savedText', text);
        } catch (error) {
          console.warn('Failed to persist text to localStorage:', error);
        }
      };

      if (typeof window.requestIdleCallback === 'function') {
        idleCallbackId = window.requestIdleCallback(persistText, { timeout: STORAGE_IDLE_TIMEOUT_MS });
      } else {
        fallbackTimeoutId = window.setTimeout(persistText, 0);
      }
    }, STORAGE_WRITE_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(debounceTimeoutId);
      if (idleCallbackId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleCallbackId);
      }
      if (fallbackTimeoutId !== null) {
        window.clearTimeout(fallbackTimeoutId);
      }
    };
  }, [text]);

  useEffect(() => {
    const checkOrientation = () => setIsPortrait(window.innerHeight > window.innerWidth);
    window.addEventListener('resize', checkOrientation);
    checkOrientation();
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  const handleTextChange = (newText: string) => {
    recordDirectEdit(newText);
  };

  const handleUndo = useCallback(() => {
    undo();
  }, [undo]);

  const handleRedo = useCallback(() => {
    redo();
  }, [redo]);

  const handleRestoreHistory = (restoredText: string) => {
    applyTextChange(restoredText, true, '已恢复历史记录');
  };

  const registerFindShortcut = useCallback((handler: (selectedText?: string) => void) => {
    findShortcutRef.current = handler;
  }, []);

  const registerReplaceShortcut = useCallback((handler: (selectedText?: string) => void) => {
    replaceShortcutRef.current = handler;
  }, []);

  const registerSelectedTextProvider = useCallback((handler: (() => string) | null) => {
    selectedTextProviderRef.current = handler;
  }, []);

  useKeyboardShortcuts({
    onUndo: handleUndo,
    onRedo: handleRedo,
    onFind: () => findShortcutRef.current?.(selectedTextProviderRef.current?.() ?? ''),
    onReplace: () => replaceShortcutRef.current?.(selectedTextProviderRef.current?.() ?? ''),
    canUndo: history.length > 0,
    canRedo: redoHistory.length > 0,
  });

  // Theme management effect
  useEffect(() => {
    const applyTheme = () => {
      const isDark = 
        theme === 'dark' || 
        (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      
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

  const handleThemeChange = (newTheme: Theme) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
  };

  const handleFooterInfoVisibleChange = (visible: boolean) => {
    setIsFooterInfoVisible(visible);
    localStorage.setItem(FOOTER_INFO_VISIBLE_STORAGE_KEY, String(visible));
  };

  const handleHighlightBracketIdsChange = (nextIds: HighlightBracketId[]) => {
    const sanitizedIds = sanitizeHighlightBracketIds(nextIds);
    setHighlightBracketIds(sanitizedIds);
    try {
      localStorage.setItem(HIGHLIGHT_BRACKET_STORAGE_KEY, JSON.stringify(sanitizedIds));
    } catch (error) {
      console.warn('Failed to persist highlight bracket settings:', error);
    }
  };

  const toggleAppFullscreen = useCallback(() => {
    setIsAppFullscreen(prev => !prev);
  }, []);

  const charCount = useMemo(() => text.length, [text]);
  const lineCount = useMemo(() => countLines(text), [text]);
  const latestNotificationMessage = notifications.at(-1)?.message ?? '';
  const activeFindMatch = useMemo(() => {
    if (findHighlightState.activeMatchIndex < 0) {
      return null;
    }
    return findHighlightState.matches[findHighlightState.activeMatchIndex] ?? null;
  }, [findHighlightState]);
  const historyTotalChars = useMemo(() => history.reduce((sum, item) => sum + item.length, 0), [history]);
  const isHistoryAtLimit = useMemo(
    () => history.length >= historyLimit || historyTotalChars >= historyMaxChars,
    [history.length, historyLimit, historyMaxChars, historyTotalChars],
  );

  // Glassmorphism Base Classes for the App Container
  let appContainerClasses = `
    flex flex-col overflow-hidden 
    bg-white/80 dark:bg-black/40 
    backdrop-blur-xl 
    border border-white/50 dark:border-white/10
    transition-all duration-500 ease-in-out
  `;

  if (isAppFullscreen) {
    appContainerClasses += ' fixed inset-0 z-50 rounded-none shadow-none';
  } else {
    // Increased rounding and added a softer, colored shadow for "float" effect
    appContainerClasses += ' relative rounded-3xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)]';
    if (isPortrait) {
      appContainerClasses += ' w-full max-w-[min(92vw,540px)] h-full max-h-[92vh]';
    } else {
      appContainerClasses += ' w-full max-w-screen-xl aspect-[16/9] max-h-[90vh]'; 
    }
  }

  const isMobileOrPortraitLayout = isPortrait || (typeof window !== 'undefined' && window.innerWidth < 768);

  const mainContentLayoutClasses = isMobileOrPortraitLayout
    ? 'flex-col space-y-4'
    : 'flex-row space-x-6';

  const mainContainerScrollClass = 'overflow-hidden';

  let textAreaWidthClass: string;
  let panelWidthClass: string;

  if (isMobileOrPortraitLayout) {
    textAreaWidthClass = 'w-full h-[40vh] flex-shrink-0';
    panelWidthClass = 'w-full flex-grow min-h-0';
  } else {
    if (isAppFullscreen) {
      textAreaWidthClass = 'w-3/4';
      panelWidthClass = 'w-1/4';
    } else {
      textAreaWidthClass = 'w-3/5';
      panelWidthClass = 'w-2/5';
    }
  }
  
  // Panel now uses transparency to blend with the glass container
  const panelContainerClasses = `
    p-4 md:p-5 rounded-2xl flex flex-col order-2
    bg-white/50 dark:bg-white/5 
    border border-white/40 dark:border-white/5
    shadow-sm backdrop-blur-md
    transition-all duration-300 ease-in-out
    ${panelWidthClass}
    custom-scrollbar overflow-y-auto
  `;

  return (
    <>
      <div className={appContainerClasses}>
        <AppHeader
          canUndo={history.length > 0}
          canRedo={redoHistory.length > 0}
          isHistoryAtLimit={isHistoryAtLimit}
          isAppFullscreen={isAppFullscreen}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onOpenHistory={() => setIsHistoryOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onToggleFullscreen={toggleAppFullscreen}
        />

        <main className={`
          flex flex-grow p-4 md:p-6 min-h-0
          ${mainContentLayoutClasses}
          ${mainContainerScrollClass}
        `}>
          <div className={`
            flex flex-col min-h-0 order-1 flex-grow
            ${textAreaWidthClass}
          `}>
            <MainTextArea
              value={text}
              onChange={handleTextChange}
              onCopy={handleCopy}
              onClear={handleClear}
              placeholder="在此处输入文本..."
              charCount={charCount}
              lineCount={lineCount}
              highlightBracketPairs={highlightBracketPairs}
              activeFindMatch={activeFindMatch}
              findNavigationVersion={findHighlightState.navigationVersion}
              registerSelectedTextProvider={registerSelectedTextProvider}
            />
          </div>

          <div className={panelContainerClasses}>
            <ActionButtonsPanel
              onConvert={handleConvert}
              onPreloadConvert={handlePreloadConvert}
              onRemoveParentheses={handleRemoveParentheses}
              onRemoveChinese={handleRemoveChinese}
              onAutoWrapLines={handleAutoWrapLines}
              onToggleFullWidth={handleToggleFullWidth}
              onRemoveEmptyLines={handleRemoveEmptyLines}
              onApplyCustomPunctuation={handleApplyCustomPunctuation}
              customPunctuation={customPunctuation}
              onCustomPunctuationChange={setCustomPunctuation}
              onRemoveEndOfLinePunctuation={handleRemoveEndOfLinePunctuation}
              onFindReplace={handleFindReplace}
              onFindHighlightChange={setFindHighlightState}
              currentText={text}
              registerFindShortcut={registerFindShortcut}
              registerReplaceShortcut={registerReplaceShortcut}
            />
          </div>
        </main>
      </div>

      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        theme={theme}
        onToggleTheme={handleThemeChange}
        isFooterInfoVisible={isFooterInfoVisible}
        onFooterInfoVisibleChange={handleFooterInfoVisibleChange}
        historyLimit={historyLimit}
        onHistoryLimitChange={setHistoryLimit}
        historyMaxChars={historyMaxChars}
        onHistoryMaxCharsChange={setHistoryMaxChars}
        highlightBracketIds={highlightBracketIds}
        onHighlightBracketIdsChange={handleHighlightBracketIdsChange}
      />

      <HistoryPanel
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={history}
        onRestoreHistory={handleRestoreHistory}
        onClearHistory={clearHistory}
      />

      {!isAppFullscreen && isFooterInfoVisible && <FooterInfo />}
      
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {latestNotificationMessage}
      </div>

      <div className="fixed bottom-6 right-6 z-[60] w-full max-w-sm pointer-events-none" aria-live="off">
        <div className="relative w-full flex flex-col items-end space-y-2">
          {notifications.map((n, index) => (
            <NotificationToast
              key={n.id}
              message={n.message}
              position={notifications.length - 1 - index}
              onDismiss={() => dismissNotification(n.id)}
            />
          ))}
        </div>
      </div>
    </>
  );
};

export default App;
