
import React, { useRef } from 'react';

interface MainTextAreaProps {
  value: string;
  onChange: (text: string) => void;
  onCopy: () => void;
  onClear: () => void;
  placeholder?: string;
  charCount: number;
  lineCount: number;
}

interface TextSegment {
  text: string;
  isHighlighted: boolean;
}

// Regex to match content within various parentheses, including the parentheses themselves.
// This regex attempts to match balanced pairs for common parentheses.
// It matches: (), [], {}, （）, 【】, ｛｝
const PARENTHESES_REGEX = /(\([^)]*\)|\[[^\]]*\]|{[^}]*}|（[^）]*）|【[^】]*】|｛[^｝]*｝)/g;

function parseTextForHighlighting(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  if (text === null || text === undefined) { // Handle null or undefined input
    return [{ text: '', isHighlighted: false }];
  }


  let lastIndex = 0;
  let match;

  // Reset lastIndex for global regex
  PARENTHESES_REGEX.lastIndex = 0; 

  while ((match = PARENTHESES_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: text.substring(lastIndex, match.index), isHighlighted: false });
    }
    segments.push({ text: match[0], isHighlighted: true });
    lastIndex = PARENTHESES_REGEX.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.substring(lastIndex), isHighlighted: false });
  }
  
  // If the original text was empty, or only contained non-matching characters and resulted in an empty segments array initially.
  if (text.length > 0 && segments.length === 0) {
      return [{ text, isHighlighted: false }];
  }
  // If text is empty, parseTextForHighlighting will return [], which is fine for the contentEditable div to be empty for placeholder.

  return segments;
}


const MainTextArea: React.FC<MainTextAreaProps> = ({ value, onChange, onCopy, onClear, placeholder, charCount, lineCount }) => {
  const divRef = useRef<HTMLDivElement>(null);

  const handleInputChange = (event: React.FormEvent<HTMLDivElement>) => {
    // Using innerText to get plain text content, which handles newlines as \n
    // This simplifies state management as we're still dealing with a plain string.
    onChange(event.currentTarget.innerText);
  };
  
  const currentPlaceholder = placeholder || "请输入文本...";
  const segments = parseTextForHighlighting(value);

  return (
    <div className="relative flex-grow w-full flex flex-col min-h-0">
      <div
        ref={divRef}
        contentEditable={true}
        suppressContentEditableWarning={true} // Necessary for React with contentEditable
        onInput={handleInputChange}
        data-placeholder={currentPlaceholder} // For CSS ::before pseudo-element
        className="editable-div w-full p-3 pr-12 pb-12 border border-gray-300 dark:border-neutral-600 rounded-lg shadow-sm focus:ring-2 focus:ring-sky-400 focus:border-sky-400 dark:focus:ring-sky-500 dark:focus:border-sky-500 bg-gray-50 dark:bg-neutral-700 text-gray-900 dark:text-neutral-100 resize-none text-base leading-relaxed custom-scrollbar flex-grow transition-colors duration-300 ease-in-out min-h-[7rem] outline-none"
        style={{ whiteSpace: 'pre-wrap', overflowWrap: 'break-word' }} // Ensures newlines and wrapping behave like textarea
        role="textbox"
        aria-multiline="true"
        aria-label="文本输入区域"
        aria-describedby="text-stats" // Points to the char/line count for accessibility
      >
        {segments.map((segment, index) => (
          <React.Fragment key={index}>
            {segment.isHighlighted ? (
              <span className="text-red-600 dark:text-red-500">{segment.text}</span>
            ) : (
              segment.text
            )}
          </React.Fragment>
        ))}
      </div>
      <div className="absolute top-3 right-3 flex flex-col space-y-2">
        <button
          onClick={onCopy}
          className="px-2 py-1 text-xs bg-sky-100 hover:bg-sky-200 dark:bg-sky-400/70 dark:hover:bg-sky-300/70 text-sky-700 dark:text-sky-900 rounded shadow-sm active:bg-sky-300 transition-colors duration-150"
          title="复制文本"
          aria-label="复制文本"
        >
          复制
        </button>
        <button
          onClick={onClear}
          className="px-2 py-1 text-xs bg-rose-100 hover:bg-rose-200 dark:bg-rose-400/70 dark:hover:bg-rose-300/70 text-rose-700 dark:text-rose-900 rounded shadow-sm active:bg-rose-300 transition-colors duration-150"
          title="清空文本"
          aria-label="清空文本"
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
