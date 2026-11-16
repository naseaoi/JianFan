import React from 'react';
import { Eraser, Plus } from 'lucide-react';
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
    <div>
      <PanelSectionHeader step="03." title="句末符号" />
      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-1.5">
        <input
          type="text"
          value={customPunctuation}
          onChange={(e) => onCustomPunctuationChange(e.target.value)}
          maxLength={TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH}
          placeholder="输入符号"
          className="h-9 min-w-0 flex-grow rounded-lg border border-slate-200/90 bg-white px-3 text-xs text-slate-900 placeholder-slate-400 transition-all duration-150 focus:border-indigo-500/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-white/[0.08] dark:bg-[#0B0D14] dark:text-zinc-100 dark:placeholder-zinc-600"
          aria-label={`自定义句末符号输入框，最多 ${TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH} 字符`}
        />
        <ActionButton
          onClick={onApplyCustomPunctuation}
          label="添加"
          icon={Plus}
          colorScheme="theme"
          fullWidth
          className="px-2.5"
          title="为每行末尾添加指定标点 (若无)"
          disabled={isTextEmpty || !customPunctuation.trim()}
        />
        <ActionButton
          onClick={onRemoveEndOfLinePunctuation}
          label="去除"
          icon={Eraser}
          title="去除句末符号"
          colorScheme="red"
          fullWidth
          className="px-2.5"
          disabled={isTextEmpty}
        />
      </div>
    </div>
  );
};

export default PunctuationActionsSection;
