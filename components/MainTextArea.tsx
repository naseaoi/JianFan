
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

    if (overrideAndHighlightAll) {
        return `<span class="text-red-600 dark:text-red-500">${escapeHTML(line)}</span>`;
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
        iterLineHtml += `<span class="text-red-600 dark:text-red-500">${escapeHTML(parenContent)}</span>`;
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
  const contentEditableRef = useRef<HTMLDivElement>(null);
  const isComposingRef = useRef<boolean>(false);
  const animationTimeoutRef = useRef<number | null>(null);

  // States for button animation
  const [isHovering, setIsHovering] = useState(false); // Kept to track actual hover state
  const [actionButtonsVisible, setActionButtonsVisible] = useState(false);
  const [actionButtonsAnimation, setActionButtonsAnimation] = useState<'in' | 'out' | ''>('');


  const newHtmlToRender = useMemo(() => generateHighlightedHTML(value), [value]);

  useEffect(() => {
    if (contentEditableRef.current && newHtmlToRender !== contentEditableRef.current.innerHTML) {
      const selection = window.getSelection();
      let savedSel: { start: number, end: number, direction: 'forward' | 'backward' | 'none' } | null = null;

      if (selection && selection.rangeCount > 0 && contentEditableRef.current.contains(selection.anchorNode)) {
        if (document.activeElement === contentEditableRef.current) {
            const range = selection.getRangeAt(0);
            
            const preSelectionRange = document.createRange();
            preSelectionRange.selectNodeContents(contentEditableRef.current);
            preSelectionRange.setEnd(range.startContainer, range.startOffset);
            const start = preSelectionRange.toString().length;

            preSelectionRange.selectNodeContents(contentEditableRef.current);
            preSelectionRange.setEnd(range.endContainer, range.endOffset);
            const end = preSelectionRange.toString().length;
            
            let direction: 'forward' | 'backward' | 'none' = 'none';
            if (selection.anchorNode) { 
              const position = selection.anchorNode.compareDocumentPosition(selection.focusNode as Node);
              if (position === Node.DOCUMENT_POSITION_FOLLOWING || (position === 0 && selection.anchorOffset < selection.focusOffset)) {
                direction = 'forward';
              } else if (position === Node.DOCUMENT_POSITION_PRECEDING || (position === 0 && selection.anchorOffset > selection.focusOffset)) {
                direction = 'backward';
              }
            }
            savedSel = { start, end, direction };
        }
      }

      contentEditableRef.current.innerHTML = newHtmlToRender;

      if (savedSel && contentEditableRef.current && document.activeElement === contentEditableRef.current) {
        try {
            const newRange = document.createRange();
            let charIndex = 0;
            let startNode: Node | null = null;
            let startOffsetVal = 0;
            let endNode: Node | null = null;
            let endOffsetVal = 0;
            let foundStart = false;
            let foundEnd = false;

            function findNodeOffsetRecursive(node: Node) {
                if (foundStart && foundEnd) return;

                if (node.nodeType === Node.TEXT_NODE) {
                    const textLength = node.textContent?.length || 0;
                    if (!foundStart && charIndex + textLength >= (savedSel as NonNullable<typeof savedSel>).start) {
                        startNode = node;
                        startOffsetVal = (savedSel as NonNullable<typeof savedSel>).start - charIndex;
                        foundStart = true;
                    }
                    if (!foundEnd && charIndex + textLength >= (savedSel as NonNullable<typeof savedSel>).end) {
                        endNode = node;
                        endOffsetVal = (savedSel as NonNullable<typeof savedSel>).end - charIndex;
                        foundEnd = true;
                    }
                    charIndex += textLength;
                } else {
                    for (let i = 0; i < node.childNodes.length; i++) {
                        findNodeOffsetRecursive(node.childNodes[i]);
                        if (foundStart && foundEnd) break; 
                    }
                }
            }
            
            findNodeOffsetRecursive(contentEditableRef.current);

            if (startNode) {
                newRange.setStart(startNode, startOffsetVal);
            }
            if (endNode) {
                 newRange.setEnd(endNode, endOffsetVal);
            } else if (startNode) { 
                newRange.setEnd(startNode, startOffsetVal); 
            }
            
            if (startNode && selection) { 
                selection.removeAllRanges();
                selection.addRange(newRange);
                if (savedSel.direction === 'backward' && selection.extend && endNode && startNode) {
                    selection.extend(startNode, startOffsetVal); 
                }
            }
        } catch (e) {
            console.error("Error restoring selection:", e);
        }
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newHtmlToRender]); 

  const handleInputChange = (event: React.FormEvent<HTMLDivElement>) => {
    if (isComposingRef.current) {
      return; 
    }
    const plainText = event.currentTarget.innerText;
    onChange(plainText);
  };

  const handleCompositionStart = () => {
    isComposingRef.current = true;
  };

  const handleCompositionEnd = (event: React.CompositionEvent<HTMLDivElement>) => {
    isComposingRef.current = false;
    const plainText = event.currentTarget.innerText;
    onChange(plainText);
  };
  
  const currentPlaceholder = placeholder || "请输入文本...";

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
      // Only hide if mouse is still not hovering (to prevent flicker if mouse re-enters quickly)
      if (!isHovering) {
          setActionButtonsVisible(false);
          setActionButtonsAnimation('');
      }
      animationTimeoutRef.current = null;
    }, 300); // Animation duration
  };
  
  useEffect(() => {
    // This effect ensures that if isHovering becomes true (e.g. rapid re-entry)
    // while a hide timeout is pending, we re-trigger the 'in' animation.
    if (isHovering && !actionButtonsVisible) {
        setActionButtonsVisible(true);
        setActionButtonsAnimation('in');
        if (animationTimeoutRef.current) {
            clearTimeout(animationTimeoutRef.current);
            animationTimeoutRef.current = null;
        }
    }
  }, [isHovering, actionButtonsVisible]);


  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (animationTimeoutRef.current) {
        clearTimeout(animationTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div 
      className="relative flex-grow w-full flex flex-col min-h-0"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div
        ref={contentEditableRef}
        contentEditable={true}
        suppressContentEditableWarning={true} 
        onInput={handleInputChange}
        onCompositionStart={handleCompositionStart}
        onCompositionEnd={handleCompositionEnd}
        data-placeholder={currentPlaceholder}
        className="editable-div w-full p-3 pr-12 pb-12 border border-gray-300 dark:border-neutral-600 rounded-lg shadow-sm focus:ring-2 focus:ring-sky-400 focus:border-sky-400 dark:focus:ring-sky-500 dark:focus:border-sky-500 bg-gray-50 dark:bg-neutral-700 text-gray-900 dark:text-neutral-100 resize-none text-base leading-relaxed custom-scrollbar overflow-y-auto flex-grow transition-colors duration-300 ease-in-out min-h-[7rem] outline-none"
        style={{ whiteSpace: 'pre-wrap', overflowWrap: 'break-word' }}
        role="textbox"
        aria-multiline="true"
        aria-label="文本输入区域"
        aria-describedby="text-stats"
      />
      {actionButtonsVisible && (
        <div className={`
            absolute top-3 right-3 flex flex-col space-y-1.5
            ${actionButtonsAnimation === 'in' ? 'animate-button-group-slide-fade-in' : ''}
            ${actionButtonsAnimation === 'out' ? 'animate-button-group-slide-fade-out' : ''}
          `}>
          <button
            onClick={onCopy}
            className="p-1.5 bg-gray-200 hover:bg-gray-300 dark:bg-neutral-600 dark:hover:bg-neutral-500 text-gray-700 dark:text-neutral-200 rounded shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            title="复制文本"
            aria-label="复制文本"
            disabled={!value} 
          >
            <CopyIcon className="w-4 h-4" />
          </button>
          <button
            onClick={onClear}
            className="p-1.5 bg-gray-200 hover:bg-gray-300 dark:bg-neutral-600 dark:hover:bg-neutral-500 text-gray-700 dark:text-neutral-200 rounded shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            title="清空文本"
            aria-label="清空文本"
            disabled={!value} 
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
      )}
      <div
        id="text-stats"
        className="absolute bottom-3 right-3 px-2 py-1 bg-gray-200/50 dark:bg-neutral-700/60 text-gray-600 dark:text-neutral-300 text-xs rounded-md pointer-events-none"
        aria-live="polite"
      >
        字数: {charCount} | 行数: {lineCount}
      </div>
    </div>
  );
};

export default MainTextArea;