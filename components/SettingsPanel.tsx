
import React from 'react';
import { Theme } from '../types';
import {
  MAX_HISTORY_CHARS,
  MAX_HISTORY_LIMIT,
  MIN_HISTORY_LIMIT,
  MIN_HISTORY_MAX_CHARS,
} from '../config/historyConfig';
import {
  HIGHLIGHT_BRACKET_OPTIONS,
  HighlightBracketId,
} from '../utils/highlightBracketSettings';
import { useDialogBehavior } from '../hooks/useDialogBehavior';
import { getButtonLabelProps } from '../utils/buttonA11y';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  theme: Theme;
  onToggleTheme: (theme: Theme) => void;
  isFooterInfoVisible: boolean;
  onFooterInfoVisibleChange: (visible: boolean) => void;
  historyLimit: number;
  onHistoryLimitChange: (limit: number) => void;
  historyMaxChars: number;
  onHistoryMaxCharsChange: (maxChars: number) => void;
  highlightBracketIds: HighlightBracketId[];
  onHighlightBracketIdsChange: (ids: HighlightBracketId[]) => void;
}

const SunIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
  </svg>
);

const MoonIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
  </svg>
);

const SystemIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25" />
  </svg>
);

const MinusIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
  </svg>
);

const PlusIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
  </svg>
);

const SettingsPanel: React.FC<SettingsPanelProps> = ({
  isOpen,
  onClose,
  theme,
  onToggleTheme,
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
  const clampNumber = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  const selectedBracketIdSet = new Set(highlightBracketIds);

  const handleHistoryLimitInput = (value: string) => {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed)) {
      return;
    }
    onHistoryLimitChange(Math.min(MAX_HISTORY_LIMIT, Math.max(MIN_HISTORY_LIMIT, parsed)));
  };

  const handleHistoryMaxCharsInput = (value: string) => {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed)) {
      return;
    }
    onHistoryMaxCharsChange(Math.min(MAX_HISTORY_CHARS, Math.max(MIN_HISTORY_MAX_CHARS, parsed)));
  };

  const adjustHistoryLimit = (delta: number) => {
    onHistoryLimitChange(clampNumber(historyLimit + delta, MIN_HISTORY_LIMIT, MAX_HISTORY_LIMIT));
  };

  const adjustHistoryMaxChars = (delta: number) => {
    onHistoryMaxCharsChange(clampNumber(historyMaxChars + delta, MIN_HISTORY_MAX_CHARS, MAX_HISTORY_CHARS));
  };

  const toggleHighlightBracket = (bracketId: HighlightBracketId) => {
    const nextSelectedIdSet = new Set(highlightBracketIds);
    if (nextSelectedIdSet.has(bracketId)) {
      nextSelectedIdSet.delete(bracketId);
    } else {
      nextSelectedIdSet.add(bracketId);
    }
    onHighlightBracketIdsChange(
      HIGHLIGHT_BRACKET_OPTIONS
        .map(option => option.id)
        .filter(optionId => nextSelectedIdSet.has(optionId)),
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/20 dark:bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Content - Glassmorphism matched to App.tsx */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="设置"
        tabIndex={-1}
        className="relative w-full max-w-xl
        bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl 
        rounded-3xl shadow-2xl 
        border border-white/50 dark:border-white/10 
        flex flex-col 
        animate-button-group-slide-fade-in 
        overflow-hidden"
      >
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-200/50 dark:border-white/10 bg-white/30 dark:bg-white/5 flex-shrink-0">
          <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100 tracking-tight">设置</h2>
          <button 
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-700 dark:text-gray-500 dark:hover:text-gray-200 transition-colors rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
            {...getButtonLabelProps('关闭设置')}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>

        <div className="p-4 md:p-6 space-y-6">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider pl-1">
              主题切换
            </h3>
            <div className="grid grid-cols-3 gap-3 p-1 bg-gray-100/50 dark:bg-white/5 rounded-2xl border border-gray-200/50 dark:border-white/5">
              {[
                { id: 'light', label: '浅色', icon: SunIcon },
                { id: 'dark', label: '深色', icon: MoonIcon },
                { id: 'system', label: '跟随系统', icon: SystemIcon },
              ].map((item) => {
                const isActive = theme === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onToggleTheme(item.id as Theme)}
                    className={`
                      flex flex-col items-center justify-center py-3 rounded-xl transition-all duration-200
                      ${isActive
                        ? 'bg-white dark:bg-white/10 text-sky-600 dark:text-sky-300 shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                        : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-gray-200'
                      }
                    `}
                  >
                    <Icon className="w-5 h-5 mb-1.5" />
                    <span className="text-xs font-medium">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider pl-1">
              显示选项
            </h3>
            <div className="p-4 rounded-2xl border border-gray-200/50 dark:border-white/10 bg-white/40 dark:bg-white/5">
              <button
                type="button"
                onClick={() => onFooterInfoVisibleChange(!isFooterInfoVisible)}
                className={`w-full flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm transition-all duration-200 ${isFooterInfoVisible
                  ? 'border-sky-300/70 bg-sky-500/10 text-sky-700 dark:border-sky-700/70 dark:bg-sky-500/10 dark:text-sky-300'
                  : 'border-gray-200 dark:border-white/10 bg-white/70 dark:bg-black/20 text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-black/30'
                }`}
                aria-pressed={isFooterInfoVisible}
                {...getButtonLabelProps('切换底部隐藏信息栏')}
              >
                <span className="font-medium">底部隐藏信息栏</span>
                <span className="text-xs font-semibold">{isFooterInfoVisible ? '已开启' : '已关闭'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 pl-1">
              <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                括号高亮
              </h3>
              <span className="text-xs font-medium text-gray-400 dark:text-gray-500">
                已选 {highlightBracketIds.length} / {HIGHLIGHT_BRACKET_OPTIONS.length}
              </span>
            </div>
            <div className="p-4 rounded-2xl border border-gray-200/50 dark:border-white/10 bg-white/40 dark:bg-white/5 space-y-4">
              <p className="text-xs leading-5 text-gray-500 dark:text-gray-400">
                仅对选中的括号类型做红色高亮，关闭后不会影响“去除括号”等文本处理功能。
              </p>
              <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
                {HIGHLIGHT_BRACKET_OPTIONS.map(option => {
                  const isActive = selectedBracketIdSet.has(option.id);
                  const widthHint = option.id.includes('full') ? '全' : '半';
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => toggleHighlightBracket(option.id)}
                      className={`relative flex h-11 items-center justify-center rounded-xl border px-2 py-1.5 text-center transition-all duration-200 ${isActive
                        ? 'border-rose-300/80 bg-rose-500/10 text-rose-700 dark:border-rose-700/70 dark:bg-rose-500/10 dark:text-rose-300'
                        : 'border-gray-200 bg-white/70 text-gray-600 hover:bg-white hover:text-gray-900 dark:border-white/10 dark:bg-black/20 dark:text-gray-300 dark:hover:bg-black/30 dark:hover:text-gray-100'
                      }`}
                      aria-pressed={isActive}
                      {...getButtonLabelProps(`切换${option.label}高亮`)}
                    >
                      <span className={`absolute left-1.5 top-1.5 rounded px-1 py-0 text-[9px] font-semibold leading-none ${isActive
                        ? 'bg-rose-500/15 text-rose-600 dark:bg-rose-400/15 dark:text-rose-300'
                        : 'bg-gray-500/10 text-gray-400 dark:bg-white/10 dark:text-gray-500'
                      }`}>
                        {widthHint}
                      </span>
                      <div className="text-base font-semibold tracking-wide">{option.open}{option.close}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider pl-1">
              历史预算
            </h3>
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
                      onChange={e => handleHistoryLimitInput(e.target.value)}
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
                      onChange={e => handleHistoryMaxCharsInput(e.target.value)}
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
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;
