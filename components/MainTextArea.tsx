
import React, { useRef, useEffect, useMemo, useState } from 'react';

interface MainTextAreaProps {
  value: string;
  onChange: (text: string) => void;
  onCopy: () => void;
  onClear: () => void;
  placeholder?: string;
  charCount: number;
  lineCount: number;
}

// SVG Icons for Copy and Clear
const CopyIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg  xmlns="http://www.w3.org/2000/svg"  width="24"  height="24"  viewBox="0 0 24 24"  fill="currentColor"  className={`${className} icon icon-tabler icons-tabler-filled icon-tabler-copy-check`}><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M18.333 6a3.667 3.667 0 0 1 3.667 3.667v8.666a3.667 3.667 0 0 1 -3.667 3.667h-8.666a3.667 3.667 0 0 1 -3.667 -3.667v-8.666a3.667 3.667 0 0 1 3.667 -3.667zm-3.333 -4c1.094 0 1.828 .533 2.374 1.514a1 1 0 1 1 -1.748 .972c-.221 -.398 -.342 -.486 -.626 -.486h-10c-.548 0 -1 .452 -1 1v9.998c0 .32 .154 .618 .407 .805l.1 .065a1 1 0 1 1 -.99 1.738a3 3 0 0 1 -1.517 -2.606v-10c0 -1.652 1.348 -3 3 -3zm1.293 9.293l-3.293 3.292l-1.293 -1.292a1 1 0 0 0 -1.414 1.414l2 2a1 1 0 0 0 1.414 0l4 -4a1 1 0 0 0 -1.414 -1.414" /></svg>
);

const TrashIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg  xmlns="http://www.w3.org/2000/svg"  width="24"  height="24"  viewBox="0 0 24 24"  fill="currentColor"  className={`${className} icon icon-tabler icons-tabler-filled icon-tabler-trash-x`}><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M20 6a1 1 0 0 1 .117 1.993l-.117 .007h-.081l-.919 11a3 3 0 0 1 -2.824 2.995l-.176 .005h-8c-1.598 0 -2.904 -1.249 -2.992 -2.75l-.005 -.167l-.923 -11.083h-.08a1 1 0 0 1 -.117 -1.993l.117 -.007h16zm-9.489 5.14a1 1 0 0 0 -1.218 1.567l1.292 1.293l-1.292 1.293l-.083 .094a1 1 0 0 0 1.497 1.32l1.293 -1.292l1.293 1.292l.094 .083a1 1 0 0 0 1.32 -1.497l-1.292 -1.293l1.292 -1.293l.083 -.094a1 1 0 0 0 -1.497 -1.32l-1.293 1.292l-1.293 -1.292l-.094 -.083z" /><path d="M14 2a2 2 0 0 1 2 2a1 1 0 0 1 -1.993 .117l-.007 -.117h-4l-.007 .117a1 1 0 0 1 -1.993 -.117a2 2 0 0 1 1.85 -1.995l.15 -.005h4z" /></svg>
);


// Function to generate HTML string with highlights
function generateHighlightedHTML(text: string): string {
  if (text === null || text === undefined) {
    return '';
  }

  const escapeHTML = (str: string) =>
    str.replace(/&/g, '&amp;')
       .replace(/</g, '&lt;')
       .replace(/>/g, '&gt;')
       .replace(/"/g, '&quot;')
       .replace(/'/g, '&#039;');

  const parenPairs = [
    { open: '(', close: ')' }, { open: '[', close: ']' }, { open: '{', close: '}' },
    { open: '（', close: '）' }, { open: '【', close: '】' }, { open: '｛', close: '｝' }
  ];

  const lines = text.split('\n');
  const htmlLines = lines.map(line => {
    if (line === '') return '';

    let overrideAndHighlightAll = false;
    let openForBalanceCheck: string | null = null;
    let closeForBalanceCheck: string | null = null;

    if (line.length > 0) {
        for (const p of parenPairs) {
            if (line[0] === p.open) {
                openForBalanceCheck = p.open;
                closeForBalanceCheck = p.close;
                break;
            }
        }
    }

    if (openForBalanceCheck && closeForBalanceCheck && line.endsWith(closeForBalanceCheck)) {
        let isLineBalanced = true;
        let currentBalance = 0;
        for (const char of line) {
            if (char === openForBalanceCheck) {
                currentBalance++;
            } else if (char === closeForBalanceCheck) {
                currentBalance--;
            }
            if (currentBalance < 0 && char === closeForBalanceCheck) {
                isLineBalanced = false;
                break;
            }
        }
        if (currentBalance !== 0) {
            isLineBalanced = false;
        }

        if (!isLineBalanced) {
            overrideAndHighlightAll = true;
        }
    }

    // FIX: Removed font-medium and px-0.5 to ensure the highlighted layer 
    // has exactly the same width geometry as the transparent textarea layer.
    // Any horizontal padding or font-weight change causes misalignment.
    if (overrideAndHighlightAll) {
        return `<span class="text-rose-500 bg-rose-100/30 dark:bg-rose-900/30 rounded">${escapeHTML(line)}</span>`;
    }

    let iterLineHtml = '';
    let iterCurrentIndex = 0;
    
    while (iterCurrentIndex < line.length) {
      let firstOpenParenIndex = -1;
      let openParenChar = '';
      let closeParenChar = '';

      let searchIdx = iterCurrentIndex;
      for (; searchIdx < line.length; searchIdx++) {
        const char = line[searchIdx];
        let found = false;
        for (const pair of parenPairs) {
          if (char === pair.open) {
            firstOpenParenIndex = searchIdx;
            openParenChar = pair.open;
            closeParenChar = pair.close;
            found = true;
            break;
          }
        }
        if (found) break;
      }

      if (firstOpenParenIndex === -1) {
        iterLineHtml += escapeHTML(line.substring(iterCurrentIndex));
        break; 
      }

      if (firstOpenParenIndex > iterCurrentIndex) {
        iterLineHtml += escapeHTML(line.substring(iterCurrentIndex, firstOpenParenIndex));
      }
      
      let balance = 0;
      let endParenIndex = -1;

      for (let k = firstOpenParenIndex; k < line.length; k++) {
        if (line[k] === openParenChar) {
          balance++;
        } else if (line[k] === closeParenChar) {
          balance--;
          if (balance === 0) {
            endParenIndex = k;
            break; 
          }
        }
      }

      if (endParenIndex !== -1) {
        const parenContent = line.substring(firstOpenParenIndex, endParenIndex + 1);
        // FIX: Removed font-medium and px-0.5 here as well
        iterLineHtml += `<span class="text-rose-500 bg-rose-100/30 dark:bg-rose-900/30 rounded">${escapeHTML(parenContent)}</span>`;
        iterCurrentIndex = endParenIndex + 1;
      } else {
        iterLineHtml += escapeHTML(line.substring(firstOpenParenIndex, firstOpenParenIndex + 1));
        iterCurrentIndex = firstOpenParenIndex + 1;
      }
    }
    return iterLineHtml;
  });
  
  return htmlLines.join('\n');
}


const MainTextArea: React.FC<MainTextAreaProps> = ({ value, onChange, onCopy, onClear, placeholder, charCount, lineCount }) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const animationTimeoutRef = useRef<number | null>(null);

  const [isHovering, setIsHovering] = useState(false);
  const [actionButtonsVisible, setActionButtonsVisible] = useState(false);
  const [actionButtonsAnimation, setActionButtonsAnimation] = useState<'in' | 'out' | ''>('');

  const newHtmlToRender = useMemo(() => {
    const processedText = value.endsWith('\n') ? `${value} ` : value;
    return generateHighlightedHTML(processedText);
  }, [value]);

  const handleScroll = (event: React.UIEvent<HTMLTextAreaElement>) => {
    if (highlightRef.current) {
      highlightRef.current.scrollTop = event.currentTarget.scrollTop;
      highlightRef.current.scrollLeft = event.currentTarget.scrollLeft;
    }
  };
  
  const handleTextChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(event.target.value);
  };

  const handleMouseEnter = () => {
    if (animationTimeoutRef.current) {
      clearTimeout(animationTimeoutRef.current);
      animationTimeoutRef.current = null;
    }
    setIsHovering(true);
    setActionButtonsVisible(true);
    setActionButtonsAnimation('in');
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setActionButtonsAnimation('out');
    animationTimeoutRef.current = window.setTimeout(() => {
      if (!isHovering) {
          setActionButtonsVisible(false);
          setActionButtonsAnimation('');
      }
      animationTimeoutRef.current = null;
    }, 300);
  };
  
  useEffect(() => {
    if (isHovering && !actionButtonsVisible) {
        setActionButtonsVisible(true);
        setActionButtonsAnimation('in');
        if (animationTimeoutRef.current) {
            clearTimeout(animationTimeoutRef.current);
            animationTimeoutRef.current = null;
        }
    }
  }, [isHovering, actionButtonsVisible]);


  useEffect(() => {
    return () => {
      if (animationTimeoutRef.current) {
        clearTimeout(animationTimeoutRef.current);
      }
    };
  }, []);
  
  const sharedClasses = `w-full p-6 rounded-2xl text-base leading-relaxed custom-scrollbar overflow-y-auto flex-grow transition-colors duration-300 ease-in-out min-h-[7rem]`;
  const sharedStyles: React.CSSProperties = {
    whiteSpace: 'pre-wrap',
    overflowWrap: 'break-word',
    fontFamily: 'inherit',
    fontSize: 'inherit',
    lineHeight: 'inherit',
  };


  return (
    <div 
      className="relative flex-grow w-full flex flex-col min-h-0"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="relative w-full flex-grow min-h-0 group">
          {/* Highlight Layer (bottom) */}
          <div
              ref={highlightRef}
              className={`${sharedClasses} absolute top-0 left-0 h-full
                         bg-white/50 dark:bg-white/5
                         border border-white/60 dark:border-white/5
                         text-gray-900 dark:text-neutral-100
                         group-focus-within:bg-white/80 dark:group-focus-within:bg-black/20
                         group-focus-within:ring-2 group-focus-within:ring-sky-500/30 group-focus-within:border-sky-500/50
                         shadow-inner
                         pointer-events-none`}
              style={sharedStyles}
              dangerouslySetInnerHTML={{ __html: newHtmlToRender }}
              aria-hidden="true"
          />
          {/* Text Input Layer (top) */}
          <textarea
              ref={textareaRef}
              value={value}
              onChange={handleTextChange}
              onScroll={handleScroll}
              placeholder={placeholder || "请输入文本..."}
              className={`${sharedClasses} absolute top-0 left-0 h-full 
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
      
      {/* Floating Action Buttons */}
      {actionButtonsVisible && (
        <div className={`
            absolute top-4 right-4 flex flex-col space-y-2 z-20
            ${actionButtonsAnimation === 'in' ? 'animate-button-group-slide-fade-in' : ''}
            ${actionButtonsAnimation === 'out' ? 'animate-button-group-slide-fade-out' : ''}
          `}>
          <button
            onClick={onCopy}
            className="p-2 bg-white/80 hover:bg-white dark:bg-black/40 dark:hover:bg-black/60 backdrop-blur-md text-gray-700 dark:text-gray-200 rounded-xl shadow-sm border border-white/50 dark:border-white/10 disabled:opacity-50 transition-all duration-200 hover:scale-110 active:scale-95 hover:shadow-md"
            title="复制文本"
            aria-label="复制文本"
            disabled={!value} 
          >
            <CopyIcon className="w-5 h-5" />
          </button>
          <button
            onClick={onClear}
            className="p-2 bg-white/80 hover:bg-white dark:bg-black/40 dark:hover:bg-black/60 backdrop-blur-md text-gray-700 dark:text-gray-200 rounded-xl shadow-sm border border-white/50 dark:border-white/10 disabled:opacity-50 transition-all duration-200 hover:scale-110 active:scale-95 hover:shadow-md"
            title="清空文本"
            aria-label="清空文本"
            disabled={!value} 
          >
            <TrashIcon className="w-5 h-5" />
          </button>
        </div>
      )}
      
      {/* Stats Badge */}
      {actionButtonsVisible && (
        <div
            id="text-stats"
            className={`
              absolute bottom-4 right-4 px-3 py-1.5 
              bg-white/80 dark:bg-black/60 backdrop-blur-md 
              border border-white/40 dark:border-white/5 shadow-sm
              text-gray-600 dark:text-gray-300 font-medium text-xs rounded-full pointer-events-none z-20
              ${actionButtonsAnimation === 'in' ? 'animate-button-group-slide-fade-in' : ''}
              ${actionButtonsAnimation === 'out' ? 'animate-button-group-slide-fade-out' : ''}
            `}
            aria-live="polite"
          >
            字数 <span className="text-sky-600 dark:text-sky-400">{charCount}</span> · 行数 <span className="text-sky-600 dark:text-sky-400">{lineCount}</span>
        </div>
      )}
    </div>
  );
};

export default MainTextArea;
