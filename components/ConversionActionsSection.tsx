import React from 'react';
import ActionButton from './ActionButton';
import PanelSectionHeader from './PanelSectionHeader';

interface ConversionActionsSectionProps {
  onConvert: (from: 'cn' | 'tw', to: 'cn' | 'tw') => void;
  onPreloadConvert: (from: 'cn' | 'tw') => void;
  onAutoWrapLines: () => void;
  onToggleFullWidth: () => void;
}

const ConversionActionsSection: React.FC<ConversionActionsSectionProps> = ({
  onConvert,
  onPreloadConvert,
  onAutoWrapLines,
  onToggleFullWidth,
}) => {
  return (
    <div>
      <PanelSectionHeader title="常规转换" />
      <div className="grid grid-cols-2 gap-3">
        <ActionButton
          onClick={() => onConvert('cn', 'tw')}
          onMouseEnter={() => onPreloadConvert('cn')}
          onFocus={() => onPreloadConvert('cn')}
          label="转为繁体"
          colorScheme="blue"
        />
        <ActionButton
          onClick={() => onConvert('tw', 'cn')}
          onMouseEnter={() => onPreloadConvert('tw')}
          onFocus={() => onPreloadConvert('tw')}
          label="转为简体"
          colorScheme="blue"
        />
      </div>
      <div className="grid grid-cols-2 gap-3 mt-3">
        <ActionButton onClick={onAutoWrapLines} label="自动换行" colorScheme="green" />
        <ActionButton onClick={onToggleFullWidth} label="全/半角" colorScheme="green" />
      </div>
    </div>
  );
};

export default ConversionActionsSection;
