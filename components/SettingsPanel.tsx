import React from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, SlidersHorizontal, X } from 'lucide-react';
import { HighlightBracketId } from '../utils/highlightBracketSettings';
import { useDialogBehavior } from '../hooks/useDialogBehavior';
import { getButtonLabelProps } from '../utils/buttonA11y';
import BracketHighlightSettingsSection from './settings/BracketHighlightSettingsSection';
import HistoryBudgetSettingsSection from './settings/HistoryBudgetSettingsSection';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  isFooterInfoVisible: boolean;
  onFooterInfoVisibleChange: (visible: boolean) => void;
  historyLimit: number;
  onHistoryLimitChange: (limit: number) => void;
  historyMaxChars: number;
  onHistoryMaxCharsChange: (maxChars: number) => void;
  highlightBracketIds: HighlightBracketId[];
  onHighlightBracketIdsChange: (ids: HighlightBracketId[]) => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({
  isOpen,
  onClose,
  isFooterInfoVisible,
  onFooterInfoVisibleChange,
  historyLimit,
  onHistoryLimitChange,
  historyMaxChars,
  onHistoryMaxCharsChange,
  highlightBracketIds,
  onHighlightBracketIdsChange,
}) => {
  const { dialogRef } = useDialogBehavior({ isOpen, onClose });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.16 }}
        className="absolute inset-0 bg-slate-950/35 backdrop-blur-[3px] dark:bg-black/70"
        onClick={onClose}
      />

      <motion.div
        ref={dialogRef}
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 440, damping: 32 }}
        role="dialog"
        aria-modal="true"
        aria-label="设置"
        tabIndex={-1}
        className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[440px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-2xl workbench-shell-shadow focus:outline-none dark:border-white/[0.09] dark:bg-[#0E111A]/95"
      >
        <div className="flex h-13 flex-shrink-0 items-center justify-between border-b border-slate-200/85 bg-slate-50/80 px-4 py-3 dark:border-white/[0.07] dark:bg-[#121622]/90">
          <div className="flex items-center gap-2">
            <div
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:border-indigo-400/25 dark:bg-indigo-400/15 dark:text-indigo-300"
              aria-hidden="true"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </div>
            <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-zinc-100">设置</h2>
          </div>

          <div className="flex flex-row-reverse items-center gap-1.5">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 dark:text-zinc-500 dark:hover:bg-white/[0.08] dark:hover:text-zinc-200"
              {...getButtonLabelProps('关闭设置')}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="mx-0.5 h-3.5 w-px bg-slate-200/90 dark:bg-white/[0.08]" aria-hidden="true" />

            <motion.button
              whileTap={{ scale: 0.93 }}
              type="button"
              onClick={() => onFooterInfoVisibleChange(!isFooterInfoVisible)}
              aria-pressed={isFooterInfoVisible}
              className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
                isFooterInfoVisible
                  ? 'border-indigo-300/80 bg-indigo-500/10 text-indigo-700 dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-300'
                  : 'border-slate-200/85 bg-white text-slate-500 hover:text-slate-800 dark:border-white/[0.08] dark:bg-[#171C2B] dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
              {...getButtonLabelProps('切换底部隐藏信息栏')}
            >
              {isFooterInfoVisible ? (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>底栏</span>
            </motion.button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto p-4 custom-scrollbar">
          <BracketHighlightSettingsSection
            highlightBracketIds={highlightBracketIds}
            onHighlightBracketIdsChange={onHighlightBracketIdsChange}
          />
          <HistoryBudgetSettingsSection
            historyLimit={historyLimit}
            onHistoryLimitChange={onHistoryLimitChange}
            historyMaxChars={historyMaxChars}
            onHistoryMaxCharsChange={onHistoryMaxCharsChange}
          />
        </div>
      </motion.div>
    </div>
  );
};

export default SettingsPanel;
