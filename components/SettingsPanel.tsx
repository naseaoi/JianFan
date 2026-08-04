import React from 'react';
import { X } from 'lucide-react';
import { Theme } from '../types';
import { HighlightBracketId } from '../utils/highlightBracketSettings';
import { useDialogBehavior } from '../hooks/useDialogBehavior';
import { getButtonLabelProps } from '../utils/buttonA11y';
import BracketHighlightSettingsSection from './settings/BracketHighlightSettingsSection';
import DisplaySettingsSection from './settings/DisplaySettingsSection';
import HistoryBudgetSettingsSection from './settings/HistoryBudgetSettingsSection';
import ThemeSettingsSection from './settings/ThemeSettingsSection';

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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/20 dark:bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="设置"
        tabIndex={-1}
        className="relative w-full max-w-xl max-h-[calc(100dvh-2rem)]
        bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl
        rounded-3xl shadow-2xl
        border border-white/50 dark:border-white/10
        flex flex-col
        animate-button-group-slide-fade-in
        overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-200/50 dark:border-white/10 bg-white/30 dark:bg-white/5 flex-shrink-0">
          <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100 tracking-tight">设置</h2>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-700 dark:text-gray-500 dark:hover:text-gray-200 transition-colors rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
            {...getButtonLabelProps('关闭设置')}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 overflow-y-auto p-4 md:p-6 space-y-6 custom-scrollbar">
          <ThemeSettingsSection theme={theme} onToggleTheme={onToggleTheme} />
          <DisplaySettingsSection
            isFooterInfoVisible={isFooterInfoVisible}
            onFooterInfoVisibleChange={onFooterInfoVisibleChange}
          />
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
      </div>
    </div>
  );
};

export default SettingsPanel;
