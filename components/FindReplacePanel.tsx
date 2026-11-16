import React from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, ChevronUp, Replace } from 'lucide-react';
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

const optionLabelClass = 'inline-flex items-center gap-1';

const optionChipClass = (active: boolean) => `
  h-7 px-2 rounded-md border font-mono text-[11px] font-semibold tracking-tight tabular-nums
  transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40
  ${
    active
      ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-400/60 dark:border-indigo-400/50 shadow-sm'
      : 'bg-white dark:bg-[#0B0D14] text-slate-500 dark:text-zinc-400 border-slate-200/85 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.06] hover:text-slate-800 dark:hover:text-zinc-200'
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
    ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25'
    : findPreview.degraded
      ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25'
      : canNavigateMatches
        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
        : 'bg-slate-500/10 text-slate-500 dark:text-zinc-400 border-slate-200/60 dark:border-white/[0.06]';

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
    inline-flex items-center justify-center h-7 px-2 rounded-md border text-[11px] font-medium whitespace-nowrap
    transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40
    bg-white dark:bg-[#0B0D14] text-slate-600 dark:text-zinc-300
    border-slate-200/85 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.07]
    disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white dark:disabled:hover:bg-[#0B0D14]
  `;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] font-semibold tabular-nums text-indigo-500/80 dark:text-indigo-400/80">
            04.
          </span>
          <h3 className="text-[11px] font-semibold tracking-tight text-slate-600 dark:text-zinc-300">查找 / 替换</h3>
        </div>
        <span className="font-mono text-[10px] tabular-nums text-slate-400 dark:text-zinc-500">Ctrl+F · Ctrl+H</span>
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        <input
          ref={findInputRef}
          type="text"
          value={findText}
          onChange={(e) => setFindText(e.target.value)}
          onKeyDown={handleFindInputKeyDown}
          placeholder="查找"
          className="h-9 w-full min-w-0 rounded-lg border border-slate-200/90 bg-white px-2.5 text-xs text-slate-900 placeholder-slate-400 transition-all duration-150 focus:border-indigo-500/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-white/[0.08] dark:bg-[#0B0D14] dark:text-zinc-100 dark:placeholder-zinc-600"
          aria-label="查找内容"
        />
        <input
          ref={replaceInputRef}
          type="text"
          value={replaceText}
          onChange={(e) => setReplaceText(e.target.value)}
          placeholder="替换为"
          className="h-9 w-full min-w-0 rounded-lg border border-slate-200/90 bg-white px-2.5 text-xs text-slate-900 placeholder-slate-400 transition-all duration-150 focus:border-indigo-500/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-white/[0.08] dark:bg-[#0B0D14] dark:text-zinc-100 dark:placeholder-zinc-600"
          aria-label="替换内容"
        />
        <ActionButton
          onClick={() => onFindReplace(findText, replaceText, findOptions)}
          label="替换"
          icon={Replace}
          colorScheme="theme"
          className="w-full px-2.5 sm:w-auto"
          title="替换所有匹配项"
          disabled={!currentText || !findText || !isPreviewCurrent || !!findPreview.error}
        />
      </div>

      <div className="mt-2 rounded-lg border border-slate-200/75 bg-slate-100/70 px-2 py-1.5 dark:border-white/[0.06] dark:bg-[#0B0D14]/70">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="inline-flex items-center gap-1">
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleOption('caseSensitive')}
              aria-pressed={caseSensitive}
              className={optionChipClass(caseSensitive)}
              {...getButtonLabelProps('区分大小写')}
            >
              <span className={optionLabelClass}>
                <span>Aa</span>
              </span>
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleOption('wholeWord')}
              aria-pressed={wholeWord}
              className={optionChipClass(wholeWord)}
              {...getButtonLabelProps('全词匹配')}
            >
              <span className={optionLabelClass}>
                <span>W</span>
              </span>
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleOption('useRegex')}
              aria-pressed={useRegex}
              className={optionChipClass(useRegex)}
              {...getButtonLabelProps('正则表达式')}
            >
              <span className={optionLabelClass}>
                <span>.*</span>
              </span>
            </motion.button>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => navigateMatch('previous')}
              disabled={!canNavigateMatches}
              className={navButtonClass}
              {...getButtonLabelProps('上一个命中')}
            >
              <ChevronUp className="mr-0.5 h-3 w-3" aria-hidden="true" />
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
              <ChevronDown className="mr-0.5 h-3 w-3" aria-hidden="true" />
              下一个
            </button>
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${statusClassName}`}
              aria-live="polite"
            >
              {previewStatusText}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FindReplacePanel;
