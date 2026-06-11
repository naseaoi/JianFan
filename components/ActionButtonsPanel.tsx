import React from 'react';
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
}

const ActionButtonsPanel: React.FC<ActionButtonsPanelProps> = ({
  onConvert,
  onPreloadConvert,
  onRemoveParentheses,
  onRemoveChinese,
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
}) => {
  return (
    <div className="flex flex-col space-y-6">
      <ConversionActionsSection
        onConvert={onConvert}
        onPreloadConvert={onPreloadConvert}
        onAutoWrapLines={onAutoWrapLines}
        onToggleFullWidth={onToggleFullWidth}
      />
      <CleanupActionsSection
        onRemoveParentheses={onRemoveParentheses}
        onRemoveChinese={onRemoveChinese}
        onRemoveEmptyLines={onRemoveEmptyLines}
        onRemoveEndOfLinePunctuation={onRemoveEndOfLinePunctuation}
      />
      <PunctuationActionsSection
        customPunctuation={customPunctuation}
        onCustomPunctuationChange={onCustomPunctuationChange}
        onApplyCustomPunctuation={onApplyCustomPunctuation}
      />
      <FindReplacePanel
        currentText={currentText}
        onFindReplace={onFindReplace}
        onFindHighlightChange={onFindHighlightChange}
        registerFindShortcut={registerFindShortcut}
        registerReplaceShortcut={registerReplaceShortcut}
      />
    </div>
  );
};

export default ActionButtonsPanel;
