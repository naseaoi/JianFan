import React from 'react';
import { History, Monitor, Moon, SlidersHorizontal, Sun, type LucideIcon } from 'lucide-react';
import { Theme } from '../types';
import { getButtonLabelProps } from '../utils/buttonA11y';

interface AppHeaderProps {
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  onOpenSettings: () => void;
  onOpenHistory: () => void;
  /** 窄屏没有左侧页边，由页眉承载统计、撤销重做与历史入口。 */
  compactControls: React.ReactNode;
}

const THEMES: Record<Theme, { next: Theme; label: string; icon: LucideIcon }> = {
  light: { next: 'dark', label: '切换主题（当前：浅色）', icon: Sun },
  dark: { next: 'system', label: '切换主题（当前：深色）', icon: Moon },
  system: { next: 'light', label: '切换主题（当前：跟随系统）', icon: Monitor },
};

const AppHeader: React.FC<AppHeaderProps> = ({
  theme,
  onThemeChange,
  onOpenSettings,
  onOpenHistory,
  compactControls,
}) => {
  const { next, label, icon: ThemeIcon } = THEMES[theme];

  return (
    <header className="flex h-[52px] flex-shrink-0 items-center justify-between gap-3 pl-5 pr-3 md:h-[60px] md:pl-6 md:pr-5">
      <h1 className="truncate font-medium text-soft">文本编辑工具</h1>
      <div className="flex items-center gap-1">
        {compactControls ? (
          <>
            {compactControls}
            <button type="button" className="icon-button" onClick={onOpenHistory} {...getButtonLabelProps('打开历史')}>
              <History size={18} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </>
        ) : null}
        <button
          type="button"
          className="icon-button"
          onClick={() => onThemeChange(next)}
          {...getButtonLabelProps(label)}
        >
          <ThemeIcon size={18} strokeWidth={1.6} aria-hidden="true" />
        </button>
        <button type="button" className="icon-button" onClick={onOpenSettings} {...getButtonLabelProps('打开设置')}>
          <SlidersHorizontal size={18} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
};

export default AppHeader;
