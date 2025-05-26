
import React from 'react';
import ActionButton from './ActionButton';

interface ActionButtonsPanelProps {
  onConvert: (from: string, to: string) => void;
  onRemoveParentheses: () => void;
  onRemoveChinese: () => void;
  onInsertUppercaseNumbers: () => void;
  onToggleFullWidth: () => void;
  onUndo: () => void;
  canUndo: boolean;
  charCount: number; // Added for character count
}

const ActionButtonsPanel: React.FC<ActionButtonsPanelProps> = ({
  onConvert,
  onRemoveParentheses,
  onRemoveChinese,
  onInsertUppercaseNumbers,
  onToggleFullWidth,
  onUndo,
  canUndo,
  charCount, // Destructure new prop
}) => {
  return (
    <div className="flex flex-col space-y-3.5 h-full"> {/* Added h-full to allow mt-auto for char count if needed, or simply rely on natural flow */}
      <div> {/* Wrapper for button groups to allow char count to be outside the main button spacing */}
        <div className="grid grid-cols-2 gap-3">
          <ActionButton onClick={() => onConvert('cn', 'tw')} label="转为繁体" colorScheme="blue" />
          <ActionButton onClick={() => onConvert('tw', 'cn')} label="转为简体" colorScheme="blue" />
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3"> {/* Explicit margin for consistency */}
          <ActionButton onClick={onRemoveParentheses} label="去除括号" colorScheme="red" />
          <ActionButton onClick={onRemoveChinese} label="去除中文" colorScheme="red" />
        </div>
        <div className="grid grid-cols-2 gap-3 mt-3"> {/* Explicit margin for consistency */}
          <ActionButton onClick={onInsertUppercaseNumbers} label="大写数字" colorScheme="green" />
          <ActionButton onClick={onToggleFullWidth} label="全/半角" colorScheme="green" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3"> {/* Explicit margin for consistency */}
          <ActionButton onClick={onUndo} label="撤销编辑" colorScheme="gray" disabled={!canUndo} fullWidth className="sm:col-span-2"/>
        </div>
      </div>
      
      {/* Character Count Display */}
      <div className="mt-auto pt-3 text-right text-sm text-slate-500 dark:text-slate-400">
        字数: {charCount}
      </div>
    </div>
  );
};

export default ActionButtonsPanel;
