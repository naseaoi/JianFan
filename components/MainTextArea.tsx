
import React, { useRef } from 'react';

interface MainTextAreaProps {
  value: string;
  onChange: (text: string) => void;
  onCopy: () => void;
  onClear: () => void;
  placeholder?: string;
}

const MainTextArea: React.FC<MainTextAreaProps> = ({ value, onChange, onCopy, onClear, placeholder }) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleInputChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(event.target.value);
  };

  // Removed adjustHeight, useEffect for value, and useEffect for resize.
  // Height is now controlled by CSS flexbox properties on the textarea and its containers.

  return (
    <div className="relative flex-grow w-full flex flex-col min-h-0"> {/* Ensure this container can shrink and grow */}
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleInputChange}
        placeholder={placeholder || "请输入文本..."}
        className="w-full p-3 pr-12 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-2 focus:ring-sky-400 focus:border-sky-400 dark:focus:ring-sky-500 dark:focus:border-sky-500 bg-gray-50 dark:bg-slate-700 text-gray-900 dark:text-gray-100 resize-none text-base leading-relaxed custom-scrollbar flex-grow transition-colors duration-300 ease-in-out min-h-[7rem]" // Added flex-grow and CSS min-height (e.g., 7rem or 112px)
        aria-label="文本输入区域"
      />
      <div className="absolute top-3 right-3 flex flex-col space-y-2">
        <button
          onClick={onCopy}
          className="px-2 py-1 text-xs bg-sky-100 hover:bg-sky-200 dark:bg-sky-700/70 dark:hover:bg-sky-600/70 text-sky-700 dark:text-sky-200 rounded shadow-sm active:bg-sky-300 transition-colors duration-150"
          title="复制文本"
          aria-label="复制文本"
        >
          复制
        </button>
        <button
          onClick={onClear}
          className="px-2 py-1 text-xs bg-rose-100 hover:bg-rose-200 dark:bg-rose-700/70 dark:hover:bg-rose-600/70 text-rose-700 dark:text-rose-200 rounded shadow-sm active:bg-rose-300 transition-colors duration-150"
          title="清空文本"
          aria-label="清空文本"
        >
          清空
        </button>
      </div>
    </div>
  );
};

export default MainTextArea;
