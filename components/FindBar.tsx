import React from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { useFindPreview } from '../hooks/useFindPreview';
import { FindHighlightState } from '../types';
import { getButtonLabelProps } from '../utils/buttonA11y';
import { FindReplaceOptions } from '../utils/textTransforms';

export interface FindBarHandle {
  open(field: 'find' | 'replace', selectedText?: string): void;
}

export interface FindBarProps {
  ref?: React.Ref<FindBarHandle>;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  currentText: string;
  onReplaceAll: (find: string, replace: string, options: FindReplaceOptions) => void;
  onHighlightChange: (state: FindHighlightState) => void;
}

const optionButtonClass = (active: boolean) =>
  `inline-flex h-8 min-w-[26px] flex-shrink-0 items-center justify-center rounded-md px-1.5 text-[13px] transition-colors ${
    active ? 'bg-accent text-on-accent' : 'text-soft hover:bg-raise hover:text-ink'
  }`;

const FindBar: React.FC<FindBarProps> = ({
  ref,
  isOpen,
  onOpen,
  onClose,
  currentText,
  onReplaceAll,
  onHighlightChange,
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
  const pendingFocusFieldRef = React.useRef<'find' | 'replace' | null>(null);

  const focusField = React.useCallback((field: 'find' | 'replace') => {
    const input = field === 'replace' ? replaceInputRef.current : findInputRef.current;
    input?.focus();
    input?.select();
  }, []);

  React.useImperativeHandle(
    ref,
    () => ({
      open(field, selectedText) {
        const hasNewSelectedText = selectedText !== undefined && selectedText.length > 0 && selectedText !== findText;
        if (hasNewSelectedText) {
          setFindText(selectedText);
        }
        if (!isOpen || hasNewSelectedText) {
          pendingFocusFieldRef.current = field;
        }
        onOpen();
        if (isOpen && !hasNewSelectedText) {
          focusField(field);
        }
      },
    }),
    [findText, focusField, isOpen, onOpen],
  );

  React.useEffect(() => {
    if (!isOpen || !pendingFocusFieldRef.current) {
      return;
    }
    const field = pendingFocusFieldRef.current;
    pendingFocusFieldRef.current = null;
    focusField(field);
  }, [findText, focusField, isOpen]);

  const findOptions = React.useMemo<FindReplaceOptions>(
    () => ({
      caseSensitive,
      wholeWord,
      useRegex,
    }),
    [caseSensitive, wholeWord, useRegex],
  );

  const effectiveFindText = isOpen ? findText : '';
  const findPreview = useFindPreview({
    currentText,
    findText: effectiveFindText,
    options: findOptions,
  });

  const isPreviewCurrent = effectiveFindText === findPreview.query;
  const canNavigateMatches =
    isOpen && isPreviewCurrent && !findPreview.error && !findPreview.degraded && findPreview.matches.length > 0;
  const visibleActiveMatchIndex = canNavigateMatches
    ? Math.max(0, Math.min(activeMatchIndex, findPreview.matches.length - 1))
    : -1;
  const activeMatchPosition = visibleActiveMatchIndex >= 0 ? visibleActiveMatchIndex + 1 : 0;

  const previewStatusText = React.useMemo(() => {
    if (!findText) {
      return '';
    }
    if (!isPreviewCurrent) {
      return '正在查找...';
    }
    if (findPreview.error) {
      return findPreview.error;
    }
    if (findPreview.degraded) {
      return '文本较大，预览已降级';
    }
    if (!canNavigateMatches) {
      return '无命中';
    }
    return `${activeMatchPosition} / ${findPreview.matchCount}`;
  }, [
    activeMatchPosition,
    canNavigateMatches,
    findPreview.degraded,
    findPreview.error,
    findPreview.matchCount,
    findText,
    isPreviewCurrent,
  ]);

  const statusTitle = React.useMemo(() => {
    if (!findText || !isPreviewCurrent) {
      return undefined;
    }
    if (findPreview.error) {
      return findPreview.error;
    }
    if (findPreview.degraded) {
      return '文本较大，预览已降级';
    }
    if (canNavigateMatches && findPreview.truncated) {
      return `仅导航前 ${findPreview.matches.length} 处`;
    }
    return undefined;
  }, [
    canNavigateMatches,
    findPreview.degraded,
    findPreview.error,
    findPreview.matches.length,
    findPreview.truncated,
    findText,
    isPreviewCurrent,
  ]);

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
    onHighlightChange({
      matches: canNavigateMatches ? findPreview.matches : [],
      activeMatchIndex: visibleActiveMatchIndex,
      navigationVersion: canNavigateMatches ? navigationVersion : 0,
    });
  }, [canNavigateMatches, findPreview.matches, navigationVersion, onHighlightChange, visibleActiveMatchIndex]);

  React.useEffect(() => {
    return () => onHighlightChange({ matches: [], activeMatchIndex: -1, navigationVersion: 0 });
  }, [onHighlightChange]);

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

  const handleContainerKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== 'Escape' || event.nativeEvent.isComposing) {
        return;
      }

      event.preventDefault();
      onClose();
    },
    [onClose],
  );

  if (!isOpen) {
    return null;
  }

  const statusColorClass = findPreview.error ? 'text-mark' : canNavigateMatches ? 'text-soft' : 'text-dim';

  return (
    <div
      onKeyDown={handleContainerKeyDown}
      className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2 sm:px-4"
    >
      <div className="flex min-w-0 flex-[1.3_1_340px] items-center gap-1.5">
        <input
          ref={findInputRef}
          type="text"
          value={findText}
          onChange={(e) => setFindText(e.target.value)}
          onKeyDown={handleFindInputKeyDown}
          placeholder="查找"
          className="field flex-1"
          aria-label="查找内容"
        />

        <div className="flex flex-shrink-0 items-center gap-0.5">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => toggleOption('caseSensitive')}
            aria-pressed={caseSensitive}
            className={optionButtonClass(caseSensitive)}
            {...getButtonLabelProps('区分大小写')}
          >
            Aa
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => toggleOption('wholeWord')}
            aria-pressed={wholeWord}
            className={optionButtonClass(wholeWord)}
            {...getButtonLabelProps('全词匹配')}
          >
            W
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => toggleOption('useRegex')}
            aria-pressed={useRegex}
            className={optionButtonClass(useRegex)}
            {...getButtonLabelProps('正则表达式')}
          >
            .*
          </button>
        </div>

        <span
          className={`max-w-[110px] flex-shrink-0 truncate text-[13px] tabular-nums empty:hidden ${statusColorClass}`}
          title={statusTitle}
          aria-live="polite"
        >
          {previewStatusText}
        </span>

        <div className="flex flex-shrink-0 items-center">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => navigateMatch('previous')}
            disabled={!canNavigateMatches}
            className="icon-button"
            {...getButtonLabelProps('上一个命中')}
          >
            <ChevronUp className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => navigateMatch('next')}
            disabled={!canNavigateMatches}
            className="icon-button"
            {...getButtonLabelProps('下一个命中')}
          >
            <ChevronDown className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex min-w-0 flex-[1_1_280px] items-center gap-1.5">
        <input
          ref={replaceInputRef}
          type="text"
          value={replaceText}
          onChange={(e) => setReplaceText(e.target.value)}
          placeholder="替换为"
          className="field flex-1"
          aria-label="替换内容"
        />

        <button
          type="button"
          onClick={() => onReplaceAll(findText, replaceText, findOptions)}
          disabled={!currentText || !findText || !isPreviewCurrent || !!findPreview.error}
          className="text-button"
          {...getButtonLabelProps('替换所有匹配项')}
        >
          全部替换
        </button>

        <button type="button" onClick={onClose} className="icon-button" {...getButtonLabelProps('关闭查找')}>
          <X className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default FindBar;
