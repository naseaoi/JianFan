import React from 'react';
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
    <div className="flex min-h-0 flex-col">
      <div
        className="mb-4 grid h-10 flex-shrink-0 grid-cols-3 gap-1 rounded-xl border border-gray-200/80 bg-gray-100/70 p-1 dark:border-white/10 dark:bg-black/20 md:hidden"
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
              className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${
                isActive
                  ? 'bg-white text-sky-700 shadow-sm dark:bg-white/10 dark:text-sky-300'
                  : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar md:overflow-visible">
        <div
          id="action-panel-convert"
          role="tabpanel"
          className={activeMobileTab === 'convert' ? 'block' : 'hidden md:block'}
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
          className={`${activeMobileTab === 'cleanup' ? 'block' : 'hidden md:block'} md:mt-4`}
        >
          <CleanupActionsSection
            onRemoveParentheses={onRemoveParentheses}
            onRemoveChinese={onRemoveChinese}
            onRemoveNumberPrefixes={onRemoveNumberPrefixes}
            onRemoveEmptyLines={onRemoveEmptyLines}
            isTextEmpty={isTextEmpty}
          />
          <PunctuationActionsSection
            customPunctuation={customPunctuation}
            onCustomPunctuationChange={onCustomPunctuationChange}
            onApplyCustomPunctuation={onApplyCustomPunctuation}
            onRemoveEndOfLinePunctuation={onRemoveEndOfLinePunctuation}
            isTextEmpty={isTextEmpty}
          />
        </div>

        <div
          id="action-panel-find"
          role="tabpanel"
          className={`${activeMobileTab === 'find' ? 'block' : 'hidden md:block'} md:mt-4`}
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
