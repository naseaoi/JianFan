import React from 'react';
import { getButtonLabelProps } from '../../utils/buttonA11y';
import { HIGHLIGHT_BRACKET_OPTIONS, HighlightBracketId } from '../../utils/highlightBracketSettings';

interface BracketHighlightSettingsSectionProps {
  highlightBracketIds: HighlightBracketId[];
  onHighlightBracketIdsChange: (ids: HighlightBracketId[]) => void;
}

const BracketHighlightSettingsSection: React.FC<BracketHighlightSettingsSectionProps> = ({
  highlightBracketIds,
  onHighlightBracketIdsChange,
}) => {
  const selectedBracketIdSet = new Set(highlightBracketIds);

  const toggleHighlightBracket = (bracketId: HighlightBracketId) => {
    const nextSelectedIdSet = new Set(highlightBracketIds);
    if (nextSelectedIdSet.has(bracketId)) {
      nextSelectedIdSet.delete(bracketId);
    } else {
      nextSelectedIdSet.add(bracketId);
    }
    onHighlightBracketIdsChange(
      HIGHLIGHT_BRACKET_OPTIONS.map((option) => option.id).filter((optionId) => nextSelectedIdSet.has(optionId)),
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 pl-1">
        <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">括号高亮</h3>
        <span className="text-xs font-medium text-gray-400 dark:text-gray-500">
          已选 {highlightBracketIds.length} / {HIGHLIGHT_BRACKET_OPTIONS.length}
        </span>
      </div>
      <div className="p-4 rounded-2xl border border-gray-200/50 dark:border-white/10 bg-white/40 dark:bg-white/5 space-y-4">
        <p className="text-xs leading-5 text-gray-500 dark:text-gray-400">
          仅对选中的括号类型做红色高亮，关闭后不会影响“去除括号”等文本处理功能。
        </p>
        <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
          {HIGHLIGHT_BRACKET_OPTIONS.map((option) => {
            const isActive = selectedBracketIdSet.has(option.id);
            const widthHint = option.id.includes('full') ? '全' : '半';
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => toggleHighlightBracket(option.id)}
                className={`relative flex h-11 items-center justify-center rounded-xl border px-2 py-1.5 text-center transition-all duration-200 ${
                  isActive
                    ? 'border-rose-300/80 bg-rose-500/10 text-rose-700 dark:border-rose-700/70 dark:bg-rose-500/10 dark:text-rose-300'
                    : 'border-gray-200 bg-white/70 text-gray-600 hover:bg-white hover:text-gray-900 dark:border-white/10 dark:bg-black/20 dark:text-gray-300 dark:hover:bg-black/30 dark:hover:text-gray-100'
                }`}
                aria-pressed={isActive}
                {...getButtonLabelProps(`切换${option.label}高亮`)}
              >
                <span
                  className={`absolute left-1.5 top-1.5 rounded px-1 py-0 text-[9px] font-semibold leading-none ${
                    isActive
                      ? 'bg-rose-500/15 text-rose-600 dark:bg-rose-400/15 dark:text-rose-300'
                      : 'bg-gray-500/10 text-gray-400 dark:bg-white/10 dark:text-gray-500'
                  }`}
                >
                  {widthHint}
                </span>
                <div className="text-base font-semibold tracking-wide">
                  {option.open}
                  {option.close}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default BracketHighlightSettingsSection;
