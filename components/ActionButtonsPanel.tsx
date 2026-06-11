
import React from 'react';
import ActionButton from './ActionButton';
import { countFindMatches, FindReplaceOptions } from '../utils/textTransforms';

interface ActionButtonsPanelProps {
  onConvert: (from: 'cn' | 'tw', to: 'cn' | 'tw') => void;
  onPreloadConvert: (from: 'cn' | 'tw') => void;
  onRemoveParentheses: () => void;
  onRemoveChinese: () => void;
  onAutoWrapLines: () => void;
  onToggleFullWidth: () => void;
  onRemoveEmptyLines: () => void;
  onApplyCustomPunctuation: () => void;
  customPunctuation: string;
  onCustomPunctuationChange: (value: string) => void;
  onRemoveEndOfLinePunctuation: () => void;
  onFindReplace: (find: string, replace: string, options: FindReplaceOptions) => void;
  currentText: string;
  registerFindShortcut: (handler: (selectedText?: string) => void) => void;
  registerReplaceShortcut: (handler: (selectedText?: string) => void) => void;
}

const SectionHeader: React.FC<{ title: string }> = ({ title }) => (
    <div className="flex items-center mb-3">
        <div className="w-1 h-3 bg-sky-500 rounded-full mr-2"></div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">{title}</h3>
    </div>
);

const optionLabelClass = 'inline-flex items-center gap-1.5';
const FIND_PREVIEW_DEBOUNCE_MS = 150;
const FIND_PREVIEW_MAX_TEXT_LENGTH = 300000;

const ActionButtonsPanel: React.FC<ActionButtonsPanelProps> = ({
  onConvert,
  onPreloadConvert,
  onRemoveParentheses,
  onRemoveChinese,
  onAutoWrapLines,
  onToggleFullWidth,
  onRemoveEmptyLines,
  onApplyCustomPunctuation,
  customPunctuation,
  onCustomPunctuationChange,
  onRemoveEndOfLinePunctuation,
  onFindReplace,
  currentText,
  registerFindShortcut,
  registerReplaceShortcut,
}) => {
  const [findText, setFindText] = React.useState('');
  const [debouncedFindText, setDebouncedFindText] = React.useState('');
  const [replaceText, setReplaceText] = React.useState('');
  const [caseSensitive, setCaseSensitive] = React.useState(false);
  const [wholeWord, setWholeWord] = React.useState(false);
  const [useRegex, setUseRegex] = React.useState(false);
  const findInputRef = React.useRef<HTMLInputElement>(null);
  const replaceInputRef = React.useRef<HTMLInputElement>(null);

  const applySelectedTextToFind = React.useCallback((selectedText?: string) => {
    if (selectedText !== undefined && selectedText.length > 0) {
      setFindText(selectedText);
      setDebouncedFindText(selectedText);
    }
  }, []);

  const findOptions = React.useMemo<FindReplaceOptions>(() => ({
    caseSensitive,
    wholeWord,
    useRegex,
  }), [caseSensitive, wholeWord, useRegex]);

  React.useEffect(() => {
    if (!findText) {
      setDebouncedFindText('');
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setDebouncedFindText(findText);
    }, FIND_PREVIEW_DEBOUNCE_MS);

    return () => window.clearTimeout(timeoutId);
  }, [findText]);

  const findPreview = React.useMemo(() => {
    if (!debouncedFindText) {
      return { matchCount: 0 as number, error: undefined as string | undefined, degraded: false };
    }
    if (currentText.length > FIND_PREVIEW_MAX_TEXT_LENGTH) {
      return { matchCount: 0, error: undefined as string | undefined, degraded: true };
    }
    return { ...countFindMatches(currentText, debouncedFindText, findOptions), degraded: false };
  }, [currentText, debouncedFindText, findOptions]);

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

  const toggleOption = React.useCallback((key: 'caseSensitive' | 'wholeWord' | 'useRegex') => {
    const targetInput = document.activeElement === replaceInputRef.current ? replaceInputRef.current : findInputRef.current;
    if (key === 'caseSensitive') {
      setCaseSensitive(prev => !prev);
    } else if (key === 'wholeWord') {
      setWholeWord(prev => !prev);
    } else {
      setUseRegex(prev => !prev);
    }
    window.requestAnimationFrame(() => targetInput?.focus());
  }, []);

  const optionChipClass = (active: boolean) => `
    h-8 px-3 rounded-lg border text-xs font-semibold tracking-wide
    transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-sky-500/40
    ${active
      ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-300/70 dark:border-sky-700/70 shadow-sm'
      : 'bg-white/60 dark:bg-black/20 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-white/10 hover:bg-white/90 dark:hover:bg-black/40'
    }
  `;

  return (
    <div className="flex flex-col space-y-6">
      <div>
        <SectionHeader title="常规转换" />
        <div className="grid grid-cols-2 gap-3">
          <ActionButton
            onClick={() => onConvert('cn', 'tw')}
            onMouseEnter={() => onPreloadConvert('cn')}
            onFocus={() => onPreloadConvert('cn')}
            label="转为繁体"
            colorScheme="blue"
          />
          <ActionButton
            onClick={() => onConvert('tw', 'cn')}
            onMouseEnter={() => onPreloadConvert('tw')}
            onFocus={() => onPreloadConvert('tw')}
            label="转为简体"
            colorScheme="blue"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <ActionButton onClick={onAutoWrapLines} label="自动换行" colorScheme="green" />
          <ActionButton onClick={onToggleFullWidth} label="全/半角" colorScheme="green" />
        </div>
      </div>

      <div className="pt-2">
        <SectionHeader title="文本清理" />
        <div className="grid grid-cols-2 gap-3">
          <ActionButton onClick={onRemoveParentheses} label="去除括号" colorScheme="red" />
          <ActionButton onClick={onRemoveChinese} label="去除中文行" colorScheme="red" />
        </div>
         <div className="grid grid-cols-2 gap-3 mt-3">
          <ActionButton onClick={onRemoveEmptyLines} label="去除空行" colorScheme="red" />
          <ActionButton onClick={onRemoveEndOfLinePunctuation} label="去除句末符号" colorScheme="red" />
        </div>
      </div>

      <div className="pt-2">
        <SectionHeader title="句末符号" />
        <div className="flex flex-row items-center gap-2">
          <input
            type="text"
            value={customPunctuation}
            onChange={(e) => onCustomPunctuationChange(e.target.value)}
            placeholder="输入符号"
            className="flex-grow min-w-0 px-4 py-2.5 
              border border-gray-200 dark:border-white/10 
              rounded-xl bg-white/60 dark:bg-black/20 
              text-gray-900 dark:text-gray-100 
              focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500/50 focus:outline-none
              transition-all duration-200
              text-sm h-[42px] placeholder-gray-400 dark:placeholder-gray-600"
            aria-label="自定义句末符号输入框"
          />
          <ActionButton
            onClick={onApplyCustomPunctuation}
            label="添加"
            colorScheme="theme"
            className="flex-shrink-0 w-auto px-6" 
            title="为每行末尾添加指定标点 (若无)"
          />
        </div>
      </div>

      <div className="pt-2">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center">
            <div className="w-1 h-3 bg-sky-500 rounded-full mr-2"></div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">查找 / 替换</h3>
          </div>
          <span className="text-[11px] text-gray-400 dark:text-gray-500">Ctrl+F / Ctrl+H</span>
        </div>
        <div className="flex flex-row gap-2">
          <input
            ref={findInputRef}
            type="text"
            value={findText}
            onChange={(e) => setFindText(e.target.value)}
            placeholder="查找"
            className="w-1/3 min-w-0 px-3 py-2.5 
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
            className="w-1/3 min-w-0 px-3 py-2.5 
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
            className="flex-1 w-auto px-2"
            title="替换所有匹配项"
            disabled={!findText || !!findPreview.error}
          />
        </div>
        <div className="mt-2 rounded-xl border border-gray-200/80 dark:border-white/10 bg-gray-50/70 dark:bg-black/20 px-2 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onMouseDown={e => e.preventDefault()}
                onClick={() => toggleOption('caseSensitive')}
                aria-pressed={caseSensitive}
                className={optionChipClass(caseSensitive)}
                title="区分大小写"
              >
                <span className={optionLabelClass}>
                  <span className="text-[10px] opacity-75">A</span>
                  <span>Aa</span>
                </span>
              </button>
              <button
                type="button"
                onMouseDown={e => e.preventDefault()}
                onClick={() => toggleOption('wholeWord')}
                aria-pressed={wholeWord}
                className={optionChipClass(wholeWord)}
                title="全词匹配"
              >
                <span className={optionLabelClass}>
                  <span className="text-[10px] opacity-75">T</span>
                  <span>W</span>
                </span>
              </button>
              <button
                type="button"
                onMouseDown={e => e.preventDefault()}
                onClick={() => toggleOption('useRegex')}
                aria-pressed={useRegex}
                className={optionChipClass(useRegex)}
                title="正则表达式"
              >
                <span className={optionLabelClass}>
                  <span className="text-[10px] opacity-75">R</span>
                  <span>.*</span>
                </span>
              </button>
            </div>
            <span className={`rounded-md px-2 py-1 text-xs font-medium ${findPreview.error ? 'bg-rose-500/10 text-rose-500' : findPreview.degraded ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400' : findText ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-gray-500/10 text-gray-500 dark:text-gray-400'}`}>
              {findPreview.error ? findPreview.error : findPreview.degraded ? '文本较大，预览已降级' : `命中 ${findPreview.matchCount} 处`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ActionButtonsPanel;
