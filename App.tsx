import React, { useState, useCallback, useDeferredValue, useEffect, useRef, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import { FindHighlightState } from './types';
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
import { usePersistentText } from './hooks/usePersistentText';
import { useResponsiveLayout } from './hooks/useResponsiveLayout';
import { useThemePreference } from './hooks/useThemePreference';
import { countLines } from './utils/textStats';
import { readStorageItem, writeStorageItem } from './utils/safeStorage';
import {
  HIGHLIGHT_BRACKET_STORAGE_KEY,
  HighlightBracketId,
  readStoredHighlightBracketIds,
  resolveHighlightBracketPairs,
  sanitizeHighlightBracketIds,
} from './utils/highlightBracketSettings';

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
  const savedValue = readStorageItem(FOOTER_INFO_VISIBLE_STORAGE_KEY);
  if (savedValue === null) {
    return true;
  }
  return savedValue !== 'false';
};

const App: React.FC = () => {
  const { text, setText, persistenceWarning } = usePersistentText();
  const { theme, setThemePreference } = useThemePreference();
  const [isAppFullscreen, setIsAppFullscreen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isFooterInfoVisible, setIsFooterInfoVisible] = useState<boolean>(getInitialFooterInfoVisible);
  const [isToastStackHovered, setIsToastStackHovered] = useState<boolean>(false);
  const [customPunctuation, setCustomPunctuation] = useState<string>('');
  const [highlightBracketIds, setHighlightBracketIds] = useState<HighlightBracketId[]>(readStoredHighlightBracketIds);
  const [findHighlightState, setFindHighlightState] = useState<FindHighlightState>(EMPTY_FIND_HIGHLIGHT_STATE);
  const findShortcutRef = useRef<((selectedText?: string) => void) | null>(null);
  const replaceShortcutRef = useRef<((selectedText?: string) => void) | null>(null);
  const selectedTextProviderRef = useRef<(() => string) | null>(null);
  const {
    appContainerClasses,
    mainContentLayoutClasses,
    mainContainerScrollClass,
    textAreaWidthClass,
    panelContainerClasses,
  } = useResponsiveLayout(isAppFullscreen);

  const { notifications, showNotification, dismissNotification } = useNotifications();

  useEffect(() => {
    if (persistenceWarning) {
      showNotification(persistenceWarning);
    }
  }, [persistenceWarning, showNotification]);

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
    convertingFrom,
    conversionProgressFrom,
    handleConvert,
    handlePreloadConvert,
    handleCopy,
    handleClear,
    handleRemoveParentheses,
    handleRemoveChinese,
    handleRemoveNumberPrefixes,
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

  const handleFooterInfoVisibleChange = (visible: boolean) => {
    setIsFooterInfoVisible(visible);
    writeStorageItem(FOOTER_INFO_VISIBLE_STORAGE_KEY, String(visible));
  };

  const handleHighlightBracketIdsChange = (nextIds: HighlightBracketId[]) => {
    const sanitizedIds = sanitizeHighlightBracketIds(nextIds);
    setHighlightBracketIds(sanitizedIds);
    writeStorageItem(HIGHLIGHT_BRACKET_STORAGE_KEY, JSON.stringify(sanitizedIds));
  };

  const toggleAppFullscreen = useCallback(() => {
    setIsAppFullscreen((prev) => !prev);
  }, []);

  const charCount = useMemo(() => text.length, [text]);
  const deferredStatsText = useDeferredValue(text);
  const lineCount = useMemo(() => countLines(deferredStatsText), [deferredStatsText]);
  const latestNotificationMessage = notifications.at(-1)?.message ?? '';
  const activeFindMatch = useMemo(() => {
    if (findHighlightState.activeMatchIndex < 0) {
      return null;
    }
    return findHighlightState.matches[findHighlightState.activeMatchIndex] ?? null;
  }, [findHighlightState]);

  return (
    <>
      <div className={appContainerClasses}>
        <AppHeader
          canUndo={history.length > 0}
          canRedo={redoHistory.length > 0}
          isAppFullscreen={isAppFullscreen}
          theme={theme}
          onToggleTheme={setThemePreference}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onOpenHistory={() => setIsHistoryOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onToggleFullscreen={toggleAppFullscreen}
        />

        <main
          className={`
          flex flex-grow min-h-0
          ${mainContentLayoutClasses}
          ${mainContainerScrollClass}
        `}
        >
          <div
            className={`
            flex flex-col min-h-0 order-1 flex-grow
            ${textAreaWidthClass}
          `}
          >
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
              onRemoveNumberPrefixes={handleRemoveNumberPrefixes}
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
              convertingFrom={convertingFrom}
              conversionProgressFrom={conversionProgressFrom}
            />
          </div>
        </main>
      </div>

      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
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

      <div
        className="fixed top-3 left-1/2 z-[110] w-full max-w-[min(92vw,380px)] -translate-x-1/2 pointer-events-none px-3"
        aria-live="off"
        onMouseEnter={() => setIsToastStackHovered(true)}
        onMouseLeave={() => setIsToastStackHovered(false)}
      >
        <div className="relative flex w-full flex-col items-center">
          <AnimatePresence initial={false}>
            {notifications.map((n, index) => (
              <NotificationToast
                key={n.id}
                message={n.message}
                position={notifications.length - 1 - index}
                isStackHovered={isToastStackHovered}
                onDismiss={() => dismissNotification(n.id)}
              />
            ))}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
};

export default App;
