import React from 'react';
import { Brackets, FileMinus2, Hash, ListX } from 'lucide-react';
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
      <PanelSectionHeader step="02." title="文本清理" />
      <div className="grid grid-cols-2 gap-1.5">
        <ActionButton
          onClick={onRemoveParentheses}
          label="去除括号"
          icon={Brackets}
          colorScheme="red"
          fullWidth
          disabled={isTextEmpty}
        />
        <ActionButton
          onClick={onRemoveChinese}
          label="去除中文行"
          icon={FileMinus2}
          colorScheme="red"
          fullWidth
          disabled={isTextEmpty}
        />
        <ActionButton
          onClick={onRemoveEmptyLines}
          label="去除空行"
          icon={ListX}
          colorScheme="red"
          fullWidth
          disabled={isTextEmpty}
        />
        <ActionButton
          onClick={onRemoveNumberPrefixes}
          label="去除数字前缀"
          icon={Hash}
          colorScheme="red"
          fullWidth
          disabled={isTextEmpty}
        />
      </div>
    </div>
  );
};

export default CleanupActionsSection;
