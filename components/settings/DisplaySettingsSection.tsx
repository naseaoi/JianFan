import React from 'react';
import { getButtonLabelProps } from '../../utils/buttonA11y';

interface DisplaySettingsSectionProps {
  isFooterInfoVisible: boolean;
  onFooterInfoVisibleChange: (visible: boolean) => void;
}

const DisplaySettingsSection: React.FC<DisplaySettingsSectionProps> = ({
  isFooterInfoVisible,
  onFooterInfoVisibleChange,
}) => {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider pl-1">显示选项</h3>
      <div className="p-4 rounded-2xl border border-gray-200/50 dark:border-white/10 bg-white/40 dark:bg-white/5">
        <button
          type="button"
          onClick={() => onFooterInfoVisibleChange(!isFooterInfoVisible)}
          className={`w-full flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm transition-all duration-200 ${
            isFooterInfoVisible
              ? 'border-sky-300/70 bg-sky-500/10 text-sky-700 dark:border-sky-700/70 dark:bg-sky-500/10 dark:text-sky-300'
              : 'border-gray-200 dark:border-white/10 bg-white/70 dark:bg-black/20 text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-black/30'
          }`}
          aria-pressed={isFooterInfoVisible}
          {...getButtonLabelProps('切换底部隐藏信息栏')}
        >
          <span className="font-medium">桌面底部信息栏</span>
          <span className="text-xs font-semibold">{isFooterInfoVisible ? '已开启' : '已关闭'}</span>
        </button>
      </div>
    </div>
  );
};

export default DisplaySettingsSection;
