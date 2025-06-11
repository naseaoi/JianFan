
import React, { useRef, useEffect, useMemo } from 'react';

interface MainTextAreaProps {
  value: string;
  onChange: (text: string) => void;
  onCopy: () => void;
  onClear: () => void;
  placeholder?: string;
  charCount: number;
  lineCount: number;
}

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
        // Line starts with a specific opening paren type and ends with its corresponding closing type.
        // Check if this line is NOT perfectly balanced with respect to this outer pair.
        let isLineBalanced = true;
        let currentBalance = 0;
        for (const char of line) {
            if (char === openForBalanceCheck) {
                currentBalance++;
            } else if (char === closeForBalanceCheck) {
                currentBalance--;
            }
            // Check for premature closing parenthesis related to the *specific pair* being tracked
            if (currentBalance < 0 && char === closeForBalanceCheck) {
                isLineBalanced = false;
                break;
            }
        }
        if (currentBalance !== 0) {
            isLineBalanced = false;
        }

        if (!isLineBalanced) {
            // If the line starts/ends with a matching pair but is not balanced internally
            // (e.g., "（内容1（内容2）" or "（内容2）内容3）"), override to highlight the whole line.
            overrideAndHighlightAll = true;
        }
    }

    if (overrideAndHighlightAll) {
        return `<span class="text-red-600 dark:text-red-500">${escapeHTML(line)}</span>`;
    }

    // If no override, proceed with the existing iterative logic for finding balanced pairs.
    let iterLineHtml = '';
    let iterCurrentIndex = 0;
    
    while (iterCurrentIndex < line.length) {
      let firstOpenParenIndex = -1;
      let openParenChar = '';
      let closeParenChar = '';

      // Find the earliest occurrence of any type of opening parenthesis from iterCurrentIndex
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
        // No more opening parentheses found in the rest of the line
        iterLineHtml += escapeHTML(line.substring(iterCurrentIndex));
        break; 
      }

      // Append text before this opening parenthesis
      if (firstOpenParenIndex > iterCurrentIndex) {
        iterLineHtml += escapeHTML(line.substring(iterCurrentIndex, firstOpenParenIndex));
      }
      
      let balance = 0;
      let endParenIndex = -1;

      // Scan to find the matching closing parenthesis for the one at firstOpenParenIndex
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
        // Found a balanced pair
        const parenContent = line.substring(firstOpenParenIndex, endParenIndex + 1);
        iterLineHtml += `<span class="text-red-600 dark:text-red-500">${escapeHTML(parenContent)}</span>`;
        iterCurrentIndex = endParenIndex + 1;
      } else {
        // Unbalanced opening parenthesis, treat the openParenChar as literal and continue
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

  return (
    <div className="relative flex-grow w-full flex flex-col min-h-0">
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
      <div className="absolute top-3 right-3 flex flex-col space-y-2">
        <button
          onClick={onCopy}
          className="px-2 py-1 text-xs bg-sky-100 hover:bg-sky-200 dark:bg-sky-400/70 dark:hover:bg-sky-300/70 text-sky-700 dark:text-sky-900 rounded shadow-sm active:bg-sky-300 transition-colors duration-150"
          title="复制文本"
          aria-label="复制文本"
          disabled={!value} 
        >
          复制
        </button>
        <button
          onClick={onClear}
          className="px-2 py-1 text-xs bg-rose-100 hover:bg-rose-200 dark:bg-rose-400/70 dark:hover:bg-rose-300/70 text-rose-700 dark:text-rose-900 rounded shadow-sm active:bg-rose-300 transition-colors duration-150"
          title="清空文本"
          aria-label="清空文本"
          disabled={!value} 
        >
          清空
        </button>
      </div>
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
