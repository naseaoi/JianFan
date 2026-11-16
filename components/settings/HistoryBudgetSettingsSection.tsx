import React from 'react';
import { motion } from 'framer-motion';
import {
  MAX_HISTORY_CHARS,
  MAX_HISTORY_LIMIT,
  MIN_HISTORY_LIMIT,
  MIN_HISTORY_MAX_CHARS,
} from '../../config/historyConfig';
import { getButtonLabelProps } from '../../utils/buttonA11y';
import { MinusIcon, PlusIcon } from './SettingsIcons';

interface HistoryBudgetSettingsSectionProps {
  historyLimit: number;
  onHistoryLimitChange: (limit: number) => void;
  historyMaxChars: number;
  onHistoryMaxCharsChange: (maxChars: number) => void;
}

const clampNumber = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const HistoryBudgetSettingsSection: React.FC<HistoryBudgetSettingsSectionProps> = ({
  historyLimit,
  onHistoryLimitChange,
  historyMaxChars,
  onHistoryMaxCharsChange,
}) => {
  const handleHistoryLimitInput = (value: string) => {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed)) {
      return;
    }
    onHistoryLimitChange(clampNumber(parsed, MIN_HISTORY_LIMIT, MAX_HISTORY_LIMIT));
  };

  const handleHistoryMaxCharsInput = (value: string) => {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed)) {
      return;
    }
    onHistoryMaxCharsChange(clampNumber(parsed, MIN_HISTORY_MAX_CHARS, MAX_HISTORY_CHARS));
  };

  const adjustHistoryLimit = (delta: number) => {
    onHistoryLimitChange(clampNumber(historyLimit + delta, MIN_HISTORY_LIMIT, MAX_HISTORY_LIMIT));
  };

  const adjustHistoryMaxChars = (delta: number) => {
    onHistoryMaxCharsChange(clampNumber(historyMaxChars + delta, MIN_HISTORY_MAX_CHARS, MAX_HISTORY_CHARS));
  };

  const limitPercent = Math.round(
    ((historyLimit - MIN_HISTORY_LIMIT) / Math.max(1, MAX_HISTORY_LIMIT - MIN_HISTORY_LIMIT)) * 100,
  );
  const charsPercent = Math.round(
    ((historyMaxChars - MIN_HISTORY_MAX_CHARS) / Math.max(1, MAX_HISTORY_CHARS - MIN_HISTORY_MAX_CHARS)) * 100,
  );

  return (
    <div className="rounded-xl border border-slate-200/85 p-3 workbench-pod-surface dark:border-white/[0.07]">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-indigo-500" aria-hidden="true" />
          <h3 className="text-xs font-semibold tracking-tight text-slate-700 dark:text-zinc-200">历史记录保留</h3>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-2.5 dark:border-white/[0.07] dark:bg-[#0B0D14]">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">条目上限</span>
            <span className="font-mono text-[10px] tabular-nums text-slate-400 dark:text-zinc-500">条</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => adjustHistoryLimit(-1)}
              className="inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/[0.08] dark:bg-[#141824] dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
              disabled={historyLimit <= MIN_HISTORY_LIMIT}
              {...getButtonLabelProps('减少条目上限')}
            >
              <MinusIcon />
            </button>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={historyLimit}
              onChange={(e) => handleHistoryLimitInput(e.target.value)}
              className="h-7 w-full min-w-0 bg-transparent px-1 text-center font-mono text-xs font-semibold tabular-nums text-slate-900 outline-none dark:text-zinc-100"
            />
            <button
              type="button"
              onClick={() => adjustHistoryLimit(1)}
              className="inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/[0.08] dark:bg-[#141824] dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
              disabled={historyLimit >= MAX_HISTORY_LIMIT}
              {...getButtonLabelProps('增加条目上限')}
            >
              <PlusIcon />
            </button>
          </div>

          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06]">
            <motion.div
              initial={false}
              animate={{ width: `${Math.max(6, limitPercent)}%` }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="h-full rounded-full bg-indigo-500 dark:bg-indigo-400"
            />
          </div>
        </label>

        <label className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-2.5 dark:border-white/[0.07] dark:bg-[#0B0D14]">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">字符预算</span>
            <span className="font-mono text-[10px] tabular-nums text-slate-400 dark:text-zinc-500">字</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => adjustHistoryMaxChars(-MIN_HISTORY_MAX_CHARS)}
              className="inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/[0.08] dark:bg-[#141824] dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
              disabled={historyMaxChars <= MIN_HISTORY_MAX_CHARS}
              {...getButtonLabelProps('减少字符预算')}
            >
              <MinusIcon />
            </button>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={historyMaxChars}
              onChange={(e) => handleHistoryMaxCharsInput(e.target.value)}
              className="h-7 w-full min-w-0 bg-transparent px-1 text-center font-mono text-xs font-semibold tabular-nums text-slate-900 outline-none dark:text-zinc-100"
            />
            <button
              type="button"
              onClick={() => adjustHistoryMaxChars(MIN_HISTORY_MAX_CHARS)}
              className="inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/[0.08] dark:bg-[#141824] dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
              disabled={historyMaxChars >= MAX_HISTORY_CHARS}
              {...getButtonLabelProps('增加字符预算')}
            >
              <PlusIcon />
            </button>
          </div>

          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06]">
            <motion.div
              initial={false}
              animate={{ width: `${Math.max(6, charsPercent)}%` }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="h-full rounded-full bg-sky-500 dark:bg-sky-400"
            />
          </div>
        </label>
      </div>
    </div>
  );
};

export default HistoryBudgetSettingsSection;
