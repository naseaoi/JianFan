import React, { useRef, useEffect, useLayoutEffect, useMemo, useState, useCallback } from 'react';
import { CopyCheck, Trash2 } from 'lucide-react';
import { FindMatchRange, HighlightBracketPair } from '../types';
import { useHighlightPreview } from '../hooks/useHighlightPreview';
import { getButtonLabelProps } from '../utils/buttonA11y';

interface MainTextAreaProps {
  value: string;
  onChange: (text: string) => void;
  onCopy: () => void;
  onClear: () => void;
  placeholder?: string;
  charCount: number;
  lineCount: number;
  highlightBracketPairs: HighlightBracketPair[];
  activeFindMatch: FindMatchRange | null;
  findNavigationVersion: number;
  registerSelectedTextProvider?: (handler: (() => string) | null) => void;
}

interface LayeredHighlightSegment {
  text: string;
  bracketHighlighted: boolean;
  findHighlighted: boolean;
}

function splitSegmentByFindMatch(
  text: string,
  segmentStart: number,
  bracketHighlighted: boolean,
  activeFindMatch: FindMatchRange | null,
): LayeredHighlightSegment[] {
  const segmentEnd = segmentStart + text.length;
  if (
    !activeFindMatch ||
    activeFindMatch.end <= activeFindMatch.start ||
    activeFindMatch.end <= segmentStart ||
    activeFindMatch.start >= segmentEnd
  ) {
    return [{ text, bracketHighlighted, findHighlighted: false }];
  }

  const segments: LayeredHighlightSegment[] = [];
  const findStart = Math.max(0, activeFindMatch.start - segmentStart);
  const findEnd = Math.min(text.length, activeFindMatch.end - segmentStart);

  if (findStart > 0) {
    segments.push({ text: text.slice(0, findStart), bracketHighlighted, findHighlighted: false });
  }

  segments.push({ text: text.slice(findStart, findEnd), bracketHighlighted, findHighlighted: true });

  if (findEnd < text.length) {
    segments.push({ text: text.slice(findEnd), bracketHighlighted, findHighlighted: false });
  }

  return segments;
}

function getLayeredHighlightClassName(segment: LayeredHighlightSegment): string | undefined {
  if (segment.findHighlighted && segment.bracketHighlighted) {
    return 'text-rose-800 dark:text-rose-50 bg-amber-300/80 dark:bg-amber-400/45 ring-1 ring-rose-400/70 rounded-sm';
  }
  if (segment.findHighlighted) {
    return 'text-gray-950 dark:text-white bg-amber-300/80 dark:bg-amber-400/45 ring-1 ring-amber-500/70 rounded-sm';
  }
  if (segment.bracketHighlighted) {
    return 'text-rose-500 bg-rose-100/30 dark:bg-rose-900/30 rounded';
  }
  return undefined;
}

const MainTextArea: React.FC<MainTextAreaProps> = ({
  value,
  onChange,
  onCopy,
  onClear,
  placeholder,
  charCount,
  lineCount,
  highlightBracketPairs,
  activeFindMatch,
  findNavigationVersion,
  registerSelectedTextProvider,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const animationTimeoutRef = useRef<number | null>(null);
  const lastFindNavigationVersionRef = useRef(findNavigationVersion);
  const hoverActiveRef = useRef(false);
  const focusActiveRef = useRef(false);

  const [actionButtonsVisible, setActionButtonsVisible] = useState(false);
  const [actionButtonsAnimation, setActionButtonsAnimation] = useState<'in' | 'out' | ''>('');
  const { highlightLines, plainPreviewText } = useHighlightPreview({ value, highlightBracketPairs });

  const syncHighlightScroll = useCallback(() => {
    const textarea = textareaRef.current;
    const highlight = highlightRef.current;
    if (!textarea || !highlight) {
      return;
    }

    highlight.scrollTop = textarea.scrollTop;
    highlight.scrollLeft = textarea.scrollLeft;
  }, []);

  const scheduleHighlightScrollSync = useCallback(() => {
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(syncHighlightScroll);
      return;
    }

    window.setTimeout(syncHighlightScroll, 0);
  }, [syncHighlightScroll]);

  useEffect(() => {
    if (!registerSelectedTextProvider) {
      return;
    }

    registerSelectedTextProvider(() => {
      const textarea = textareaRef.current;
      if (!textarea || (document.activeElement !== textarea && !focusActiveRef.current)) {
        return '';
      }

      const start = Math.min(textarea.selectionStart, textarea.selectionEnd);
      const end = Math.max(textarea.selectionStart, textarea.selectionEnd);
      if (start === end) {
        return '';
      }

      return textarea.value.slice(start, end);
    });

    return () => registerSelectedTextProvider(null);
  }, [registerSelectedTextProvider]);

  const highlightNodes = useMemo(() => {
    if (!value) {
      return '';
    }

    if (plainPreviewText !== null) {
      return plainPreviewText;
    }

    const renderLines = highlightLines;

    let absoluteOffset = 0;

    return renderLines.map((segments, lineIndex) => {
      const lineStartOffset = absoluteOffset;
      const lineLength = segments.reduce((sum, segment) => sum + segment.text.length, 0);
      let segmentStartOffset = lineStartOffset;
      const lineNodes: React.ReactNode[] = [];

      segments.forEach((segment, segmentIndex) => {
        const layeredSegments = splitSegmentByFindMatch(
          segment.text,
          segmentStartOffset,
          segment.highlighted,
          activeFindMatch,
        );

        layeredSegments.forEach((layeredSegment, layeredSegmentIndex) => {
          if (!layeredSegment.text) {
            return;
          }

          lineNodes.push(
            <span
              key={`seg-${lineIndex}-${segmentIndex}-${layeredSegmentIndex}`}
              className={getLayeredHighlightClassName(layeredSegment)}
            >
              {layeredSegment.text}
            </span>,
          );
        });

        segmentStartOffset += segment.text.length;
      });

      absoluteOffset += lineLength + (lineIndex < renderLines.length - 1 ? 1 : 0);

      return (
        <React.Fragment key={`line-${lineIndex}`}>
          {lineNodes}
          {lineIndex < renderLines.length - 1 ? <br key={`br-${lineIndex}`} /> : null}
        </React.Fragment>
      );
    });
  }, [activeFindMatch, highlightLines, plainPreviewText, value]);

  const handleScroll = (event: React.UIEvent<HTMLTextAreaElement>) => {
    if (highlightRef.current) {
      highlightRef.current.scrollTop = event.currentTarget.scrollTop;
      highlightRef.current.scrollLeft = event.currentTarget.scrollLeft;
    }
  };

  const handleTextChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(event.target.value);
    scheduleHighlightScrollSync();
  };

  const showActionControls = () => {
    if (animationTimeoutRef.current) {
      clearTimeout(animationTimeoutRef.current);
      animationTimeoutRef.current = null;
    }
    setActionButtonsVisible(true);
    setActionButtonsAnimation('in');
  };

  const scheduleHideActionControls = () => {
    setActionButtonsAnimation('out');
    animationTimeoutRef.current = window.setTimeout(() => {
      if (!hoverActiveRef.current && !focusActiveRef.current) {
        setActionButtonsVisible(false);
        setActionButtonsAnimation('');
      }
      animationTimeoutRef.current = null;
    }, 300);
  };

  const handleMouseEnter = () => {
    hoverActiveRef.current = true;
    showActionControls();
  };

  const handleMouseLeave = () => {
    hoverActiveRef.current = false;
    scheduleHideActionControls();
  };

  const handleFocus = () => {
    focusActiveRef.current = true;
    showActionControls();
  };

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    const nextFocusedElement = event.relatedTarget;
    if (nextFocusedElement instanceof Node && event.currentTarget.contains(nextFocusedElement)) {
      return;
    }

    focusActiveRef.current = false;
    if (!hoverActiveRef.current) {
      scheduleHideActionControls();
    }
  };

  useEffect(() => {
    return () => {
      if (animationTimeoutRef.current) {
        clearTimeout(animationTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (findNavigationVersion === lastFindNavigationVersionRef.current) {
      return;
    }

    lastFindNavigationVersionRef.current = findNavigationVersion;

    const textarea = textareaRef.current;
    if (!textarea || !activeFindMatch) {
      return;
    }

    const previousActiveElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const selectionStart = Math.max(0, Math.min(activeFindMatch.start, textarea.value.length));
    const selectionEnd = Math.max(selectionStart, Math.min(activeFindMatch.end, textarea.value.length));

    textarea.focus({ preventScroll: true });
    textarea.setSelectionRange(selectionStart, selectionEnd);
    scheduleHighlightScrollSync();

    if (previousActiveElement && previousActiveElement !== textarea && document.contains(previousActiveElement)) {
      window.requestAnimationFrame(() => previousActiveElement.focus({ preventScroll: true }));
    }
  }, [activeFindMatch, findNavigationVersion, scheduleHighlightScrollSync]);

  useLayoutEffect(() => {
    syncHighlightScroll();
  }, [highlightLines, plainPreviewText, syncHighlightScroll, value]);

  const sharedClasses = `p-4 md:p-6 rounded-2xl text-base leading-relaxed transition-colors duration-300 ease-in-out min-h-[7rem]`;
  const sharedStyles: React.CSSProperties = {
    whiteSpace: 'pre-wrap',
    overflowWrap: 'break-word',
    fontFamily: 'inherit',
    fontSize: 'inherit',
    lineHeight: 'inherit',
    scrollbarGutter: 'stable',
    overflowAnchor: 'none',
  };

  return (
    <div
      className="relative flex-grow w-full flex flex-col min-h-0"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      <div
        className="relative w-full flex-grow min-h-0 group overflow-hidden rounded-2xl
                   bg-white/50 dark:bg-white/5
                   border border-white/60 dark:border-white/5 shadow-inner"
      >
        <div
          ref={highlightRef}
          className={`${sharedClasses} custom-scrollbar absolute inset-1 overflow-hidden
                         bg-transparent border border-transparent
                         text-gray-900 dark:text-neutral-100
                         group-focus-within:bg-white/80 dark:group-focus-within:bg-black/20
                         group-focus-within:ring-2 group-focus-within:ring-sky-500/30 group-focus-within:border-sky-500/50
                         pointer-events-none`}
          style={sharedStyles}
          aria-hidden="true"
        >
          {highlightNodes}
        </div>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleTextChange}
          onPaste={scheduleHighlightScrollSync}
          onSelect={scheduleHighlightScrollSync}
          onScroll={handleScroll}
          placeholder={placeholder || '请输入文本...'}
          className={`${sharedClasses} custom-scrollbar absolute inset-1 overflow-y-auto
                         bg-transparent text-transparent caret-sky-600 dark:caret-sky-400
                         resize-none z-10 border border-transparent outline-none`}
          style={sharedStyles}
          spellCheck="false"
          role="textbox"
          aria-multiline="true"
          aria-label="文本输入区域"
          aria-describedby="text-stats"
        />
      </div>

      {actionButtonsVisible && (
        <div
          className={`
            absolute top-3 right-3 flex flex-col space-y-2 z-20 md:top-4 md:right-4
            ${actionButtonsAnimation === 'in' ? 'animate-button-group-slide-fade-in' : ''}
            ${actionButtonsAnimation === 'out' ? 'animate-button-group-slide-fade-out' : ''}
          `}
        >
          <button
            onClick={onCopy}
            className="inline-flex h-11 w-11 items-center justify-center bg-white/80 hover:bg-white dark:bg-black/40 dark:hover:bg-black/60 backdrop-blur-md text-gray-700 dark:text-gray-200 rounded-xl shadow-sm border border-white/50 dark:border-white/10 disabled:opacity-50 transition-all duration-200 hover:scale-110 active:scale-95 hover:shadow-md"
            {...getButtonLabelProps('复制文本')}
            disabled={!value}
          >
            <CopyCheck className="w-5 h-5" aria-hidden="true" />
          </button>
          <button
            onClick={onClear}
            className="inline-flex h-11 w-11 items-center justify-center bg-white/80 hover:bg-white dark:bg-black/40 dark:hover:bg-black/60 backdrop-blur-md text-gray-700 dark:text-gray-200 rounded-xl shadow-sm border border-white/50 dark:border-white/10 disabled:opacity-50 transition-all duration-200 hover:scale-110 active:scale-95 hover:shadow-md"
            {...getButtonLabelProps('清空文本')}
            disabled={!value}
          >
            <Trash2 className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      )}

      {actionButtonsVisible && (
        <div
          id="text-stats"
          className={`
              absolute bottom-3 right-3 max-w-[calc(100%-1.5rem)] overflow-hidden text-ellipsis whitespace-nowrap px-3 py-1.5 md:bottom-4 md:right-4 md:max-w-[calc(100%-2rem)]
              bg-white/80 dark:bg-black/60 backdrop-blur-md 
              border border-white/40 dark:border-white/5 shadow-sm
              text-gray-600 dark:text-gray-300 font-medium text-xs rounded-full pointer-events-none z-20
              ${actionButtonsAnimation === 'in' ? 'animate-stats-slide-up-fade-in' : ''}
              ${actionButtonsAnimation === 'out' ? 'animate-stats-slide-down-fade-out' : ''}
            `}
        >
          字数 <span className="text-sky-600 dark:text-sky-400">{charCount}</span> · 行数{' '}
          <span className="text-sky-600 dark:text-sky-400">{lineCount}</span>
        </div>
      )}
    </div>
  );
};

export default MainTextArea;
