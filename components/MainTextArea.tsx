import React, { useRef, useEffect, useLayoutEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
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
    return 'text-rose-900 dark:text-rose-50 bg-amber-300/85 dark:bg-amber-400/45 ring-1 ring-rose-400/75 rounded-[3px]';
  }
  if (segment.findHighlighted) {
    return 'text-slate-950 dark:text-white bg-amber-300/85 dark:bg-amber-400/45 ring-1 ring-amber-500/70 rounded-[3px]';
  }
  if (segment.bracketHighlighted) {
    return 'text-rose-500 bg-rose-500/10 dark:bg-rose-500/20 rounded-[3px]';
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
  const lastFindNavigationVersionRef = useRef(findNavigationVersion);
  const focusActiveRef = useRef(false);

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

  const handleFocus = () => {
    focusActiveRef.current = true;
  };

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    const nextFocusedElement = event.relatedTarget;
    if (nextFocusedElement instanceof Node && event.currentTarget.contains(nextFocusedElement)) {
      return;
    }

    focusActiveRef.current = false;
  };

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

  const sharedClasses =
    'px-5 py-5 md:px-8 md:py-7 lg:px-10 2xl:px-16 text-[15px] md:text-base leading-[1.75] min-h-[7rem]';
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
      className="relative flex-grow w-full flex flex-col min-h-0 bg-white dark:bg-[#090A0F] linear-grid-bg"
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      <div className="relative w-full flex-grow min-h-0 group overflow-hidden">
        <div
          ref={highlightRef}
          className={`${sharedClasses} custom-scrollbar absolute inset-0 overflow-hidden
                         bg-transparent border border-transparent
                         text-slate-900 dark:text-zinc-100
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
          className={`${sharedClasses} custom-scrollbar absolute inset-0 overflow-y-auto
                         bg-transparent text-transparent caret-indigo-600 dark:caret-indigo-400
                         placeholder:text-slate-400/80 dark:placeholder:text-zinc-600
                         resize-none z-10 border border-transparent outline-none`}
          style={sharedStyles}
          spellCheck="false"
          role="textbox"
          aria-multiline="true"
          aria-label="文本输入区域"
          aria-describedby="text-stats"
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-indigo-500/0 via-indigo-500/70 to-sky-400/0 opacity-0 transition-opacity duration-300 group-focus-within:opacity-100"
          aria-hidden="true"
        />
      </div>

      <div className="flex h-9 flex-shrink-0 items-center justify-between gap-3 border-t border-slate-200/85 bg-white/90 px-4 backdrop-blur-md dark:border-white/[0.07] dark:bg-[#0B0D14]/95 sm:px-5">
        <div
          id="text-stats"
          className="min-w-0 truncate font-mono text-xs font-medium tabular-nums text-slate-500 dark:text-zinc-400"
        >
          字数 <span className="font-semibold text-indigo-600 dark:text-indigo-400">{charCount}</span> · 行数{' '}
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">{lineCount}</span>
        </div>

        <div className="flex flex-shrink-0 items-center gap-1">
          <motion.button
            type="button"
            whileHover={value ? { y: -0.5 } : undefined}
            whileTap={value ? { scale: 0.95 } : undefined}
            onClick={onCopy}
            className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-600 dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-indigo-300 dark:disabled:hover:text-zinc-300"
            {...getButtonLabelProps('复制文本')}
            disabled={!value}
          >
            <CopyCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>复制</span>
          </motion.button>
          <div className="h-3.5 w-px bg-slate-200/90 dark:bg-white/[0.07]" aria-hidden="true" />
          <motion.button
            type="button"
            whileHover={value ? { y: -0.5 } : undefined}
            whileTap={value ? { scale: 0.95 } : undefined}
            onClick={onClear}
            className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-rose-500/10 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-600 dark:text-zinc-300 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 dark:disabled:hover:text-zinc-300"
            {...getButtonLabelProps('清空文本')}
            disabled={!value}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>清空</span>
          </motion.button>
        </div>
      </div>
    </div>
  );
};

export default MainTextArea;
