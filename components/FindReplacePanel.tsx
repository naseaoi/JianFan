import React from 'react';
import ActionButton from './ActionButton';
import { useFindPreview } from '../hooks/useFindPreview';
import { FindHighlightState } from '../types';
import { getButtonLabelProps } from '../utils/buttonA11y';
import { FindReplaceOptions } from '../utils/textTransforms';

interface FindReplacePanelProps {
  currentText: string;
  onFindReplace: (find: string, replace: string, options: FindReplaceOptions) => void;
  onFindHighlightChange: (state: FindHighlightState) => void;
  registerFindShortcut: (handler: (selectedText?: string) => void) => void;
  registerReplaceShortcut: (handler: (selectedText?: string) => void) => void;
}

const optionLabelClass = 'inline-flex items-center gap-1.5';

const optionChipClass = (active: boolean) => `
  h-8 px-3 rounded-lg border text-xs font-semibold tracking-wide
  transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-sky-500/40
  ${
    active
      ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-300/70 dark:border-sky-700/70 shadow-sm'
      : 'bg-white/60 dark:bg-black/20 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-white/10 hover:bg-white/90 dark:hover:bg-black/40'
  }
`;

const FindReplacePanel: React.FC<FindReplacePanelProps> = ({
  currentText,
  onFindReplace,
  onFindHighlightChange,
  registerFindShortcut,
  registerReplaceShortcut,
}) => {
  const [findText, setFindText] = React.useState('');
  const [replaceText, setReplaceText] = React.useState('');
  const [caseSensitive, setCaseSensitive] = React.useState(false);
  const [wholeWord, setWholeWord] = React.useState(false);
  const [useRegex, setUseRegex] = React.useState(false);
  const [activeMatchIndex, setActiveMatchIndex] = React.useState(-1);
  const [navigationVersion, setNavigationVersion] = React.useState(0);
  const findInputRef = React.useRef<HTMLInputElement>(null);
  const replaceInputRef = React.useRef<HTMLInputElement>(null);

  const applySelectedTextToFind = React.useCallback((selectedText?: string) => {
    if (selectedText !== undefined && selectedText.length > 0) {
      setFindText(selectedText);
    }
  }, []);

  const findOptions = React.useMemo<FindReplaceOptions>(
    () => ({
      caseSensitive,
      wholeWord,
      useRegex,
    }),
    [caseSensitive, wholeWord, useRegex],
  );

  const findPreview = useFindPreview({ currentText, findText, options: findOptions });
  const isPreviewCurrent = findText === findPreview.query;
  const canNavigateMatches =
    isPreviewCurrent && !findPreview.error && !findPreview.degraded && findPreview.matches.length > 0;
  const visibleActiveMatchIndex = canNavigateMatches
    ? Math.max(0, Math.min(activeMatchIndex, findPreview.matches.length - 1))
    : -1;
  const activeMatchPosition = visibleActiveMatchIndex >= 0 ? visibleActiveMatchIndex + 1 : 0;

  const previewStatusText = React.useMemo(() => {
    if (!isPreviewCurrent) {
      return '正在查找...';
    }
    if (findPreview.error) {
      return findPreview.error;
    }
    if (findPreview.degraded) {
      return '文本较大，预览已降级';
    }
    if (!findText) {
      return '命中 0 处';
    }
    if (!canNavigateMatches) {
      return '无命中';
    }
    const rangeHint = findPreview.truncated ? `（仅导航前 ${findPreview.matches.length} 处）` : '';
    return `第 ${activeMatchPosition} / ${findPreview.matchCount} 处${rangeHint}`;
  }, [
    activeMatchPosition,
    canNavigateMatches,
    findPreview.degraded,
    findPreview.error,
    findPreview.matchCount,
    findPreview.matches.length,
    findPreview.truncated,
    findText,
    isPreviewCurrent,
  ]);

  const statusClassName = findPreview.error
    ? 'bg-rose-500/10 text-rose-500'
    : findPreview.degraded
      ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
      : canNavigateMatches
        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
        : 'bg-gray-500/10 text-gray-500 dark:text-gray-400';

  React.useEffect(() => {
    registerFindShortcut((selectedText?: string) => {
      applySelectedTextToFind(selectedText);
      findInputRef.current?.focus();
      findInputRef.current?.select();
    });
  }, [applySelectedTextToFind, registerFindShortcut]);

  React.useEffect(() => {
    registerReplaceShortcut((selectedText?: string) => {
      applySelectedTextToFind(selectedText);
      replaceInputRef.current?.focus();
      replaceInputRef.current?.select();
    });
  }, [applySelectedTextToFind, registerReplaceShortcut]);

  React.useEffect(() => {
    if (!canNavigateMatches) {
      setActiveMatchIndex(-1);
      return;
    }

    setActiveMatchIndex((prev) => (prev < 0 ? 0 : Math.min(prev, findPreview.matches.length - 1)));
  }, [canNavigateMatches, findPreview.matches.length]);

  React.useEffect(() => {
    if (canNavigateMatches) {
      setActiveMatchIndex(0);
    }
  }, [canNavigateMatches, caseSensitive, findPreview.query, useRegex, wholeWord]);

  React.useEffect(() => {
    onFindHighlightChange({
      matches: canNavigateMatches ? findPreview.matches : [],
      activeMatchIndex: visibleActiveMatchIndex,
      navigationVersion,
    });
  }, [canNavigateMatches, findPreview.matches, navigationVersion, onFindHighlightChange, visibleActiveMatchIndex]);

  React.useEffect(() => {
    return () => onFindHighlightChange({ matches: [], activeMatchIndex: -1, navigationVersion: 0 });
  }, [onFindHighlightChange]);

  const toggleOption = React.useCallback((key: 'caseSensitive' | 'wholeWord' | 'useRegex') => {
    const targetInput =
      document.activeElement === replaceInputRef.current ? replaceInputRef.current : findInputRef.current;
    if (key === 'caseSensitive') {
      setCaseSensitive((prev) => !prev);
    } else if (key === 'wholeWord') {
      setWholeWord((prev) => !prev);
    } else {
      setUseRegex((prev) => !prev);
    }
    window.requestAnimationFrame(() => targetInput?.focus());
  }, []);

  const navigateMatch = React.useCallback(
    (direction: 'previous' | 'next') => {
      if (!canNavigateMatches) {
        return;
      }

      setActiveMatchIndex((prev) => {
        const matchCount = findPreview.matches.length;
        if (prev < 0) {
          return direction === 'next' ? 0 : matchCount - 1;
        }
        const offset = direction === 'next' ? 1 : -1;
        return (prev + offset + matchCount) % matchCount;
      });
      setNavigationVersion((prev) => prev + 1);
    },
    [canNavigateMatches, findPreview.matches.length],
  );

  const handleFindInputKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== 'Enter' || event.nativeEvent.isComposing) {
        return;
      }

      event.preventDefault();
      navigateMatch(event.shiftKey ? 'previous' : 'next');
    },
    [navigateMatch],
  );

  const navButtonClass = `
    h-8 px-3 rounded-lg border text-xs font-semibold
    transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-sky-500/40
    bg-white/70 dark:bg-black/20 text-gray-600 dark:text-gray-300
    border-gray-200 dark:border-white/10 hover:bg-white dark:hover:bg-black/40
    disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-white/70 dark:disabled:hover:bg-black/20
  `;

  return (
    <div className="pt-2">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center">
          <div className="w-1 h-3 bg-sky-500 rounded-full mr-2"></div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">查找 / 替换</h3>
        </div>
        <span className="text-[11px] text-gray-400 dark:text-gray-500">Ctrl+F / Ctrl+H</span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        <input
          ref={findInputRef}
          type="text"
          value={findText}
          onChange={(e) => setFindText(e.target.value)}
          onKeyDown={handleFindInputKeyDown}
          placeholder="查找"
          className="w-full min-w-0 px-3 py-2.5 
            border border-gray-200 dark:border-white/10 
            rounded-xl bg-white/60 dark:bg-black/20 
            text-gray-900 dark:text-gray-100 
            focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500/50 focus:outline-none
            transition-all duration-200
            text-sm placeholder-gray-400 dark:placeholder-gray-600"
          aria-label="查找内容"
        />
        <input
          ref={replaceInputRef}
          type="text"
          value={replaceText}
          onChange={(e) => setReplaceText(e.target.value)}
          placeholder="替换为"
          className="w-full min-w-0 px-3 py-2.5 
            border border-gray-200 dark:border-white/10 
            rounded-xl bg-white/60 dark:bg-black/20 
            text-gray-900 dark:text-gray-100 
            focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500/50 focus:outline-none
            transition-all duration-200
            text-sm placeholder-gray-400 dark:placeholder-gray-600"
          aria-label="替换内容"
        />
        <ActionButton
          onClick={() => onFindReplace(findText, replaceText, findOptions)}
          label="替换"
          colorScheme="theme"
          className="w-full px-2 sm:w-auto"
          title="替换所有匹配项"
          disabled={!currentText || !findText || !isPreviewCurrent || !!findPreview.error}
        />
      </div>
      <div className="mt-2 rounded-xl border border-gray-200/80 dark:border-white/10 bg-gray-50/70 dark:bg-black/20 px-2 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleOption('caseSensitive')}
              aria-pressed={caseSensitive}
              className={optionChipClass(caseSensitive)}
              {...getButtonLabelProps('区分大小写')}
            >
              <span className={optionLabelClass}>
                <span className="text-[10px] opacity-75">A</span>
                <span>Aa</span>
              </span>
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleOption('wholeWord')}
              aria-pressed={wholeWord}
              className={optionChipClass(wholeWord)}
              {...getButtonLabelProps('全词匹配')}
            >
              <span className={optionLabelClass}>
                <span className="text-[10px] opacity-75">T</span>
                <span>W</span>
              </span>
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleOption('useRegex')}
              aria-pressed={useRegex}
              className={optionChipClass(useRegex)}
              {...getButtonLabelProps('正则表达式')}
            >
              <span className={optionLabelClass}>
                <span className="text-[10px] opacity-75">R</span>
                <span>.*</span>
              </span>
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => navigateMatch('previous')}
              disabled={!canNavigateMatches}
              className={navButtonClass}
              {...getButtonLabelProps('上一个命中')}
            >
              上一个
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => navigateMatch('next')}
              disabled={!canNavigateMatches}
              className={navButtonClass}
              {...getButtonLabelProps('下一个命中')}
            >
              下一个
            </button>
            <span className={`rounded-md px-2 py-1 text-xs font-medium ${statusClassName}`} aria-live="polite">
              {previewStatusText}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FindReplacePanel;
