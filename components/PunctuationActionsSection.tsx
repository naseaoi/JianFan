import React from 'react';
import ActionButton from './ActionButton';
import PanelSectionHeader from './PanelSectionHeader';
import { TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH } from '../config/textTransformConfig';

interface PunctuationActionsSectionProps {
  customPunctuation: string;
  onCustomPunctuationChange: (value: string) => void;
  onApplyCustomPunctuation: () => void;
  onRemoveEndOfLinePunctuation: () => void;
  isTextEmpty: boolean;
}

const PunctuationActionsSection: React.FC<PunctuationActionsSectionProps> = ({
  customPunctuation,
  onCustomPunctuationChange,
  onApplyCustomPunctuation,
  onRemoveEndOfLinePunctuation,
  isTextEmpty,
}) => {
  return (
    <div className="pt-3">
      <PanelSectionHeader title="句末符号" />
      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2">
        <input
          type="text"
          value={customPunctuation}
          onChange={(e) => onCustomPunctuationChange(e.target.value)}
          maxLength={TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH}
          placeholder="输入符号"
          className="flex-grow min-w-0 px-4 py-2.5 
            border border-gray-200 dark:border-white/10 
            rounded-xl bg-white/60 dark:bg-black/20 
            text-gray-900 dark:text-gray-100 
            focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500/50 focus:outline-none
            transition-all duration-200
            text-sm h-[42px] placeholder-gray-400 dark:placeholder-gray-600"
          aria-label={`自定义句末符号输入框，最多 ${TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH} 字符`}
        />
        <ActionButton
          onClick={onApplyCustomPunctuation}
          label="添加"
          colorScheme="theme"
          fullWidth
          className="px-3"
          title="为每行末尾添加指定标点 (若无)"
          disabled={isTextEmpty || !customPunctuation.trim()}
        />
        <ActionButton
          onClick={onRemoveEndOfLinePunctuation}
          label="去除"
          title="去除句末符号"
          colorScheme="red"
          fullWidth
          className="px-3"
          disabled={isTextEmpty}
        />
      </div>
    </div>
  );
};

export default PunctuationActionsSection;
