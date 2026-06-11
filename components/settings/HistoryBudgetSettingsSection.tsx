import React from 'react';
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

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider pl-1">历史预算</h3>
      <div className="p-4 rounded-2xl border border-gray-200/50 dark:border-white/10 bg-white/40 dark:bg-white/5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs text-gray-500 dark:text-gray-400">
            条目上限
            <div className="mt-1 flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-white/70 dark:bg-black/20 p-1">
              <button
                type="button"
                onClick={() => adjustHistoryLimit(-1)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-black/5 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-gray-100"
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
                className="h-8 w-full bg-transparent px-2 text-center text-sm font-semibold text-gray-900 outline-none dark:text-gray-100"
              />
              <button
                type="button"
                onClick={() => adjustHistoryLimit(1)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-black/5 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-gray-100"
                disabled={historyLimit >= MAX_HISTORY_LIMIT}
                {...getButtonLabelProps('增加条目上限')}
              >
                <PlusIcon />
              </button>
            </div>
          </label>
          <label className="text-xs text-gray-500 dark:text-gray-400">
            字符预算
            <div className="mt-1 flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-white/70 dark:bg-black/20 p-1">
              <button
                type="button"
                onClick={() => adjustHistoryMaxChars(-MIN_HISTORY_MAX_CHARS)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-black/5 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-gray-100"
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
                className="h-8 w-full bg-transparent px-2 text-center text-sm font-semibold text-gray-900 outline-none dark:text-gray-100"
              />
              <button
                type="button"
                onClick={() => adjustHistoryMaxChars(MIN_HISTORY_MAX_CHARS)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-black/5 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-gray-100"
                disabled={historyMaxChars >= MAX_HISTORY_CHARS}
                {...getButtonLabelProps('增加字符预算')}
              >
                <PlusIcon />
              </button>
            </div>
          </label>
        </div>
      </div>
    </div>
  );
};

export default HistoryBudgetSettingsSection;
