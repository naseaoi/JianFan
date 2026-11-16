import React from 'react';
import { motion } from 'framer-motion';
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
    <div className="rounded-xl border border-slate-200/85 p-3 workbench-pod-surface dark:border-white/[0.07]">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-500" aria-hidden="true" />
          <h3 className="text-xs font-semibold tracking-tight text-slate-700 dark:text-zinc-200">括号染色矩阵</h3>
        </div>
        <span className="rounded-md border border-slate-200/80 bg-slate-100/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-slate-500 dark:border-white/[0.07] dark:bg-white/[0.05] dark:text-zinc-400">
          {highlightBracketIds.length} / {HIGHLIGHT_BRACKET_OPTIONS.length}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {HIGHLIGHT_BRACKET_OPTIONS.map((option) => {
          const isActive = selectedBracketIdSet.has(option.id);
          const widthHint = option.id.includes('full') ? '全' : '半';
          return (
            <motion.button
              whileTap={{ scale: 0.94 }}
              key={option.id}
              type="button"
              onClick={() => toggleHighlightBracket(option.id)}
              className={`group relative flex h-12 flex-col items-center justify-center rounded-xl border px-1.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 ${
                isActive
                  ? 'border-rose-300 bg-gradient-to-b from-rose-500/15 to-rose-500/5 text-rose-600 shadow-sm dark:border-rose-500/45 dark:from-rose-500/20 dark:to-rose-500/10 dark:text-rose-300'
                  : 'border-slate-200/85 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-900 dark:border-white/[0.08] dark:bg-[#0B0D14] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-zinc-200'
              }`}
              aria-pressed={isActive}
              {...getButtonLabelProps(`切换${option.label}高亮`)}
            >
              <span
                className={`mb-0.5 font-mono text-[9px] font-semibold leading-none ${
                  isActive ? 'text-rose-600 dark:text-rose-300' : 'text-slate-400 dark:text-zinc-500'
                }`}
              >
                {widthHint}
              </span>
              <span className="font-mono text-xs font-bold tracking-tight">
                {option.open}
                {option.close}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

export default BracketHighlightSettingsSection;
