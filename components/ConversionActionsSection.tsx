import React from 'react';
import ActionButton from './ActionButton';
import PanelSectionHeader from './PanelSectionHeader';

interface ConversionActionsSectionProps {
  onConvert: (from: 'cn' | 'tw', to: 'cn' | 'tw') => void;
  onPreloadConvert: (from: 'cn' | 'tw') => void;
  onAutoWrapLines: () => void;
  onToggleFullWidth: () => void;
  convertingFrom: 'cn' | 'tw' | null;
  conversionProgressFrom: 'cn' | 'tw' | null;
  isTextEmpty: boolean;
}

const ConversionActionsSection: React.FC<ConversionActionsSectionProps> = ({
  onConvert,
  onPreloadConvert,
  onAutoWrapLines,
  onToggleFullWidth,
  convertingFrom,
  conversionProgressFrom,
  isTextEmpty,
}) => {
  return (
    <div>
      <PanelSectionHeader title="常规转换" />
      <div className="grid grid-cols-2 gap-3">
        <ActionButton
          onClick={() => onConvert('cn', 'tw')}
          onMouseEnter={() => onPreloadConvert('cn')}
          onFocus={() => onPreloadConvert('cn')}
          label={conversionProgressFrom === 'cn' ? '转换中' : '转为繁体'}
          colorScheme="blue"
          disabled={isTextEmpty || convertingFrom !== null}
          isBusy={conversionProgressFrom === 'cn'}
          title={conversionProgressFrom === 'cn' ? '正在转换为繁体' : undefined}
        />
        <ActionButton
          onClick={() => onConvert('tw', 'cn')}
          onMouseEnter={() => onPreloadConvert('tw')}
          onFocus={() => onPreloadConvert('tw')}
          label={conversionProgressFrom === 'tw' ? '转换中' : '转为简体'}
          colorScheme="blue"
          disabled={isTextEmpty || convertingFrom !== null}
          isBusy={conversionProgressFrom === 'tw'}
          title={conversionProgressFrom === 'tw' ? '正在转换为简体' : undefined}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 mt-3">
        <ActionButton onClick={onAutoWrapLines} label="自动换行" colorScheme="green" disabled={isTextEmpty} />
        <ActionButton onClick={onToggleFullWidth} label="全/半角" colorScheme="green" disabled={isTextEmpty} />
      </div>
    </div>
  );
};

export default ConversionActionsSection;
