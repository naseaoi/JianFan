import React from 'react';
import ActionButton from './ActionButton';
import PanelSectionHeader from './PanelSectionHeader';

interface CleanupActionsSectionProps {
  onRemoveParentheses: () => void;
  onRemoveChinese: () => void;
  onRemoveEmptyLines: () => void;
  onRemoveEndOfLinePunctuation: () => void;
  isTextEmpty: boolean;
}

const CleanupActionsSection: React.FC<CleanupActionsSectionProps> = ({
  onRemoveParentheses,
  onRemoveChinese,
  onRemoveEmptyLines,
  onRemoveEndOfLinePunctuation,
  isTextEmpty,
}) => {
  return (
    <div className="pt-2">
      <PanelSectionHeader title="文本清理" />
      <div className="grid grid-cols-2 gap-3">
        <ActionButton onClick={onRemoveParentheses} label="去除括号" colorScheme="red" disabled={isTextEmpty} />
        <ActionButton onClick={onRemoveChinese} label="去除中文行" colorScheme="red" disabled={isTextEmpty} />
      </div>
      <div className="grid grid-cols-2 gap-3 mt-3">
        <ActionButton onClick={onRemoveEmptyLines} label="去除空行" colorScheme="red" disabled={isTextEmpty} />
        <ActionButton
          onClick={onRemoveEndOfLinePunctuation}
          label="去除句末符号"
          colorScheme="red"
          disabled={isTextEmpty}
        />
      </div>
    </div>
  );
};

export default CleanupActionsSection;
