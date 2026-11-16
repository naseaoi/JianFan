import React from 'react';
import { motion } from 'framer-motion';
import { Eraser, Languages, Search, type LucideIcon } from 'lucide-react';
import CleanupActionsSection from './CleanupActionsSection';
import ConversionActionsSection from './ConversionActionsSection';
import FindReplacePanel from './FindReplacePanel';
import PunctuationActionsSection from './PunctuationActionsSection';
import { FindHighlightState } from '../types';
import { FindReplaceOptions } from '../utils/textTransforms';

interface ActionButtonsPanelProps {
  onConvert: (from: 'cn' | 'tw', to: 'cn' | 'tw') => void;
  onPreloadConvert: (from: 'cn' | 'tw') => void;
  onRemoveParentheses: () => void;
  onRemoveChinese: () => void;
  onRemoveNumberPrefixes: () => void;
  onAutoWrapLines: () => void;
  onToggleFullWidth: () => void;
  onRemoveEmptyLines: () => void;
  onApplyCustomPunctuation: () => void;
  customPunctuation: string;
  onCustomPunctuationChange: (value: string) => void;
  onRemoveEndOfLinePunctuation: () => void;
  onFindReplace: (find: string, replace: string, options: FindReplaceOptions) => void;
  onFindHighlightChange: (state: FindHighlightState) => void;
  currentText: string;
  registerFindShortcut: (handler: (selectedText?: string) => void) => void;
  registerReplaceShortcut: (handler: (selectedText?: string) => void) => void;
  convertingFrom: 'cn' | 'tw' | null;
  conversionProgressFrom: 'cn' | 'tw' | null;
}

type MobileActionTab = 'convert' | 'cleanup' | 'find';

const mobileTabs: Array<{
  id: MobileActionTab;
  label: string;
  icon: LucideIcon;
}> = [
  { id: 'convert', label: '转换', icon: Languages },
  { id: 'cleanup', label: '清理', icon: Eraser },
  { id: 'find', label: '查找', icon: Search },
];

const ActionButtonsPanel: React.FC<ActionButtonsPanelProps> = ({
  onConvert,
  onPreloadConvert,
  onRemoveParentheses,
  onRemoveChinese,
  onRemoveNumberPrefixes,
  onAutoWrapLines,
  onToggleFullWidth,
  onRemoveEmptyLines,
  onApplyCustomPunctuation,
  customPunctuation,
  onCustomPunctuationChange,
  onRemoveEndOfLinePunctuation,
  onFindReplace,
  onFindHighlightChange,
  currentText,
  registerFindShortcut,
  registerReplaceShortcut,
  convertingFrom,
  conversionProgressFrom,
}) => {
  const [activeMobileTab, setActiveMobileTab] = React.useState<MobileActionTab>('convert');
  const isTextEmpty = !currentText.trim();
  const pendingShortcutRef = React.useRef<{
    handler: (selectedText?: string) => void;
    selectedText?: string;
  } | null>(null);

  React.useLayoutEffect(() => {
    if (activeMobileTab !== 'find' || !pendingShortcutRef.current) {
      return;
    }

    const pendingShortcut = pendingShortcutRef.current;
    pendingShortcutRef.current = null;
    pendingShortcut.handler(pendingShortcut.selectedText);
  }, [activeMobileTab]);

  const registerMobileFindShortcut = React.useCallback(
    (handler: (selectedText?: string) => void) => {
      registerFindShortcut((selectedText?: string) => {
        if (activeMobileTab === 'find') {
          handler(selectedText);
          return;
        }
        pendingShortcutRef.current = { handler, selectedText };
        setActiveMobileTab('find');
      });
    },
    [activeMobileTab, registerFindShortcut],
  );

  const registerMobileReplaceShortcut = React.useCallback(
    (handler: (selectedText?: string) => void) => {
      registerReplaceShortcut((selectedText?: string) => {
        if (activeMobileTab === 'find') {
          handler(selectedText);
          return;
        }
        pendingShortcutRef.current = { handler, selectedText };
        setActiveMobileTab('find');
      });
    },
    [activeMobileTab, registerReplaceShortcut],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        className="mb-3 grid h-9 flex-shrink-0 grid-cols-3 gap-1 rounded-xl border border-slate-200/85 bg-slate-200/60 p-1 dark:border-white/[0.07] dark:bg-[#141824] md:hidden"
        role="tablist"
        aria-label="文本操作"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeMobileTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`action-panel-${tab.id}`}
              onClick={() => setActiveMobileTab(tab.id)}
              className={`relative inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
                isActive
                  ? 'text-indigo-700 dark:text-indigo-300'
                  : 'text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              {isActive ? (
                <motion.span
                  layoutId="mobile-action-tab-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-white/[0.1]"
                  aria-hidden="true"
                />
              ) : null}
              <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar md:flex md:flex-col md:justify-between md:gap-2.5 md:overflow-visible">
        <div
          id="action-panel-convert"
          role="tabpanel"
          className={`${activeMobileTab === 'convert' ? 'block' : 'hidden md:block'} rounded-xl border border-slate-200/80 p-2.5 workbench-pod-surface dark:border-white/[0.07]`}
        >
          <ConversionActionsSection
            onConvert={onConvert}
            onPreloadConvert={onPreloadConvert}
            onAutoWrapLines={onAutoWrapLines}
            onToggleFullWidth={onToggleFullWidth}
            convertingFrom={convertingFrom}
            conversionProgressFrom={conversionProgressFrom}
            isTextEmpty={isTextEmpty}
          />
        </div>

        <div
          id="action-panel-cleanup"
          role="tabpanel"
          className={`${activeMobileTab === 'cleanup' ? 'block' : 'hidden md:block'} space-y-2.5`}
        >
          <div className="rounded-xl border border-slate-200/80 p-2.5 workbench-pod-surface dark:border-white/[0.07]">
            <CleanupActionsSection
              onRemoveParentheses={onRemoveParentheses}
              onRemoveChinese={onRemoveChinese}
              onRemoveNumberPrefixes={onRemoveNumberPrefixes}
              onRemoveEmptyLines={onRemoveEmptyLines}
              isTextEmpty={isTextEmpty}
            />
          </div>
          <div className="rounded-xl border border-slate-200/80 p-2.5 workbench-pod-surface dark:border-white/[0.07]">
            <PunctuationActionsSection
              customPunctuation={customPunctuation}
              onCustomPunctuationChange={onCustomPunctuationChange}
              onApplyCustomPunctuation={onApplyCustomPunctuation}
              onRemoveEndOfLinePunctuation={onRemoveEndOfLinePunctuation}
              isTextEmpty={isTextEmpty}
            />
          </div>
        </div>

        <div
          id="action-panel-find"
          role="tabpanel"
          className={`${activeMobileTab === 'find' ? 'block' : 'hidden md:block'} rounded-xl border border-slate-200/80 p-2.5 workbench-pod-surface dark:border-white/[0.07]`}
        >
          <FindReplacePanel
            currentText={currentText}
            onFindReplace={onFindReplace}
            onFindHighlightChange={onFindHighlightChange}
            registerFindShortcut={registerMobileFindShortcut}
            registerReplaceShortcut={registerMobileReplaceShortcut}
          />
        </div>
      </div>
    </div>
  );
};

export default ActionButtonsPanel;
