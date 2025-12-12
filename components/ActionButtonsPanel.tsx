
import React from 'react';
import ActionButton from './ActionButton';

interface ActionButtonsPanelProps {
  onConvert: (from: string, to: string) => void;
  onRemoveParentheses: () => void;
  onRemoveChinese: () => void;
  onAutoWrapLines: () => void;
  onToggleFullWidth: () => void;
  onRemoveEmptyLines: () => void;
  onApplyCustomPunctuation: () => void;
  customPunctuation: string;
  onCustomPunctuationChange: (value: string) => void;
  onRemoveEndOfLinePunctuation: () => void;
}

const ActionButtonsPanel: React.FC<ActionButtonsPanelProps> = ({
  onConvert,
  onRemoveParentheses,
  onRemoveChinese,
  onAutoWrapLines,
  onToggleFullWidth,
  onRemoveEmptyLines,
  onApplyCustomPunctuation,
  customPunctuation,
  onCustomPunctuationChange,
  onRemoveEndOfLinePunctuation,
}) => {
  return (
    <div className="flex flex-col space-y-6">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3 ml-1">常规转换</h3>
        <div className="grid grid-cols-2 gap-3">
          <ActionButton onClick={() => onConvert('cn', 'tw')} label="转为繁体" colorScheme="blue" />
          <ActionButton onClick={() => onConvert('tw', 'cn')} label="转为简体" colorScheme="blue" />
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <ActionButton onClick={onAutoWrapLines} label="自动换行" colorScheme="green" />
          <ActionButton onClick={onToggleFullWidth} label="全/半角" colorScheme="green" />
        </div>
      </div>

      <div className="pt-4 border-t border-gray-200/50 dark:border-white/10 border-dashed">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3 ml-1">文本清理</h3>
        <div className="grid grid-cols-2 gap-3">
          <ActionButton onClick={onRemoveParentheses} label="去除括号" colorScheme="red" />
          <ActionButton onClick={onRemoveChinese} label="去除中文行" colorScheme="red" />
        </div>
         <div className="grid grid-cols-2 gap-3 mt-3">
          <ActionButton onClick={onRemoveEmptyLines} label="去除空行" colorScheme="red" />
          <ActionButton onClick={onRemoveEndOfLinePunctuation} label="去除句末符号" colorScheme="red" />
        </div>
      </div>

      <div className="pt-4 border-t border-gray-200/50 dark:border-white/10 border-dashed">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3 ml-1">格式化</h3>
        <div className="flex flex-row items-center gap-2">
          <input
            type="text"
            value={customPunctuation}
            onChange={(e) => onCustomPunctuationChange(e.target.value)}
            placeholder="输入符号"
            className="flex-grow min-w-0 px-4 py-2.5 
              border border-gray-200 dark:border-white/10 
              rounded-xl bg-white/60 dark:bg-black/20 
              text-gray-900 dark:text-gray-100 
              focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500/50 focus:outline-none
              transition-all duration-200
              text-sm h-[42px] placeholder-gray-400 dark:placeholder-gray-600"
            aria-label="自定义句末符号输入框"
          />
          <ActionButton
            onClick={onApplyCustomPunctuation}
            label="添加"
            colorScheme="theme"
            className="flex-shrink-0 w-auto px-6" 
            title="为每行末尾添加指定标点 (若无)"
          />
        </div>
      </div>
    </div>
  );
};

export default ActionButtonsPanel;
