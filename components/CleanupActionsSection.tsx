import React from 'react';
import ActionButton from './ActionButton';
import PanelSectionHeader from './PanelSectionHeader';

interface CleanupActionsSectionProps {
  onRemoveParentheses: () => void;
  onRemoveChinese: () => void;
  onRemoveNumberPrefixes: () => void;
  onRemoveEmptyLines: () => void;
  isTextEmpty: boolean;
}

const CleanupActionsSection: React.FC<CleanupActionsSectionProps> = ({
  onRemoveParentheses,
  onRemoveChinese,
  onRemoveNumberPrefixes,
  onRemoveEmptyLines,
  isTextEmpty,
}) => {
  return (
    <div>
      <PanelSectionHeader title="文本清理" />
      <div className="grid grid-cols-2 gap-2">
        <ActionButton onClick={onRemoveParentheses} label="去除括号" colorScheme="red" disabled={isTextEmpty} />
        <ActionButton onClick={onRemoveChinese} label="去除中文行" colorScheme="red" disabled={isTextEmpty} />
        <ActionButton onClick={onRemoveEmptyLines} label="去除空行" colorScheme="red" disabled={isTextEmpty} />
        <ActionButton onClick={onRemoveNumberPrefixes} label="去除数字前缀" colorScheme="red" disabled={isTextEmpty} />
      </div>
    </div>
  );
};

export default CleanupActionsSection;
