
import React from 'react';
import ActionButton from './ActionButton';

interface ActionButtonsPanelProps {
  onConvert: (from: string, to: string) => void;
  onRemoveParentheses: () => void;
  onRemoveChinese: () => void;
  onAutoWrapLines: () => void; // Changed from onInsertUppercaseNumbers
  onToggleFullWidth: () => void;
  onUndo: () => void;
  canUndo: boolean;
  onRemoveEmptyLines: () => void;
  onApplyCustomPunctuation: () => void;
  customPunctuation: string;
  onCustomPunctuationChange: (value: string) => void;
  onRemoveEndOfLinePunctuation: () => void; // Added new prop
}

const ActionButtonsPanel: React.FC<ActionButtonsPanelProps> = ({
  onConvert,
  onRemoveParentheses,
  onRemoveChinese,
  onAutoWrapLines, // Changed from onInsertUppercaseNumbers
  onToggleFullWidth,
  onUndo,
  canUndo,
  onRemoveEmptyLines,
  onApplyCustomPunctuation,
  customPunctuation,
  onCustomPunctuationChange,
  onRemoveEndOfLinePunctuation, // Added new prop
}) => {
  return (
    <div className="flex flex-col space-y-3.5 h-full">
      <div>
        <h3 className="text-sm font-semibold text-gray-500 dark:text-neutral-400 mb-2">常规转换</h3>
        <div className="grid grid-cols-2 gap-3">
          <ActionButton onClick={() => onConvert('cn', 'tw')} label="转为繁体" colorScheme="blue" />
          <ActionButton onClick={() => onConvert('tw', 'cn')} label="转为简体" colorScheme="blue" />
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <ActionButton onClick={onAutoWrapLines} label="自动换行" colorScheme="green" /> {/* Changed label and onClick */}
          <ActionButton onClick={onToggleFullWidth} label="全/半角" colorScheme="green" />
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-neutral-700 border-dashed">
        <h3 className="text-sm font-semibold text-gray-500 dark:text-neutral-400 mb-2">文本清理</h3>
        <div className="grid grid-cols-2 gap-3">
          <ActionButton onClick={onRemoveParentheses} label="去除括号" colorScheme="red" />
          <ActionButton onClick={onRemoveChinese} label="去除中文行" colorScheme="red" />
        </div>
         <div className="grid grid-cols-2 gap-3 mt-3"> {/* Changed to grid-cols-2 */}
          <ActionButton onClick={onRemoveEmptyLines} label="去除空行" colorScheme="red" />
          <ActionButton onClick={onRemoveEndOfLinePunctuation} label="去除句末符号" colorScheme="red" /> {/* New button */}
        </div>
      </div>
      
      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-neutral-700 border-dashed">
        <h3 className="text-sm font-semibold text-gray-500 dark:text-neutral-400 mb-2">格式化</h3>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={customPunctuation}
            onChange={(e) => onCustomPunctuationChange(e.target.value)}
            placeholder="输入符号"
            className="flex-grow p-2.5 border border-gray-300 dark:border-neutral-600 rounded-md bg-gray-50 dark:bg-neutral-700 text-gray-900 dark:text-neutral-100 focus:ring-2 focus:ring-sky-400 focus:border-sky-400 dark:focus:ring-sky-500 dark:focus:border-sky-500 text-sm h-[42px]"
            aria-label="自定义句末符号输入框"
          />
          <ActionButton 
            onClick={onApplyCustomPunctuation} 
            label="句末标点" 
            colorScheme="theme" 
            className="flex-shrink-0 min-w-0"
            title="为每行末尾添加指定标点 (若无)"
          />
        </div>
      </div>

      <div className="mt-auto pt-6 border-t border-gray-200 dark:border-neutral-700 border-dashed">
         <ActionButton onClick={onUndo} label="撤销编辑" colorScheme="gray" disabled={!canUndo} fullWidth />
      </div>
    </div>
  );
};

export default ActionButtonsPanel;
