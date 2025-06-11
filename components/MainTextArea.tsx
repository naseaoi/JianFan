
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

const PARENTHESES_REGEX = /(\([^)]*\)|\[[^\]]*\]|{[^}]*}|（[^）]*）|【[^】]*】|｛[^｝]*｝)/g;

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

  // Process line by line to correctly handle newlines with white-space: pre-wrap
  const lines = text.split('\n');
  const htmlLines = lines.map(line => {
    if (line === '') return ''; // Preserve empty lines

    let lineHtml = '';
    let lastIndex = 0;
    let match;
    PARENTHESES_REGEX.lastIndex = 0; // Reset regex for each line

    while ((match = PARENTHESES_REGEX.exec(line)) !== null) {
      if (match.index > lastIndex) {
        lineHtml += escapeHTML(line.substring(lastIndex, match.index));
      }
      lineHtml += `<span class="text-red-600 dark:text-red-500">${escapeHTML(match[0])}</span>`;
      lastIndex = PARENTHESES_REGEX.lastIndex;
    }
    if (lastIndex < line.length) {
      lineHtml += escapeHTML(line.substring(lastIndex));
    }
    return lineHtml;
  });
  
  return htmlLines.join('\n'); // Join with \n, white-space: pre-wrap will render them
}


const MainTextArea: React.FC<MainTextAreaProps> = ({ value, onChange, onCopy, onClear, placeholder, charCount, lineCount }) => {
  const contentEditableRef = useRef<HTMLDivElement>(null);
  const isComposingRef = useRef<boolean>(false);

  // Memoize HTML generation to avoid re-computation if `value` hasn't changed relevantly.
  const newHtmlToRender = useMemo(() => generateHighlightedHTML(value), [value]);

  useEffect(() => {
    if (contentEditableRef.current && newHtmlToRender !== contentEditableRef.current.innerHTML) {
      // Preserve selection/caret
      const selection = window.getSelection();
      let savedSel: { start: number, end: number, direction: 'forward' | 'backward' | 'none' } | null = null;

      if (selection && selection.rangeCount > 0 && contentEditableRef.current.contains(selection.anchorNode)) {
        // Check if focus is indeed within the contentEditable element
        if (document.activeElement === contentEditableRef.current) {
            const range = selection.getRangeAt(0);
            
            // Calculate start and end offsets based on plain text length
            const preSelectionRange = document.createRange();
            preSelectionRange.selectNodeContents(contentEditableRef.current);
            preSelectionRange.setEnd(range.startContainer, range.startOffset);
            const start = preSelectionRange.toString().length;

            preSelectionRange.selectNodeContents(contentEditableRef.current);
            preSelectionRange.setEnd(range.endContainer, range.endOffset);
            const end = preSelectionRange.toString().length;
            
            let direction: 'forward' | 'backward' | 'none' = 'none';
            if (selection.anchorNode) { // Check if anchorNode is not null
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

      // Restore selection/caret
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
            } else if (startNode) { // If endNode wasn't found (e.g. selection was collapsed or at the very end)
                newRange.setEnd(startNode, startOffsetVal); // Collapse to start
            }
            
            if (startNode && selection) { // Only if we successfully found where to put the start of the range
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
      return; // Don't update state during IME composition
    }
    const plainText = event.currentTarget.innerText;
    onChange(plainText);
  };

  const handleCompositionStart = () => {
    isComposingRef.current = true;
  };

  const handleCompositionEnd = (event: React.CompositionEvent<HTMLDivElement>) => {
    isComposingRef.current = false;
    // Ensure state is updated with the final composed text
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
