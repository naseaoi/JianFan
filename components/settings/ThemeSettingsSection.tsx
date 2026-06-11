import React from 'react';
import { Theme } from '../../types';
import { MoonIcon, SunIcon, SystemIcon } from './SettingsIcons';

interface ThemeSettingsSectionProps {
  theme: Theme;
  onToggleTheme: (theme: Theme) => void;
}

const themeOptions: Array<{ id: Theme; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'light', label: '浅色', icon: SunIcon },
  { id: 'dark', label: '深色', icon: MoonIcon },
  { id: 'system', label: '跟随系统', icon: SystemIcon },
];

const ThemeSettingsSection: React.FC<ThemeSettingsSectionProps> = ({ theme, onToggleTheme }) => {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider pl-1">主题切换</h3>
      <div className="grid grid-cols-3 gap-3 p-1 bg-gray-100/50 dark:bg-white/5 rounded-2xl border border-gray-200/50 dark:border-white/5">
        {themeOptions.map((item) => {
          const isActive = theme === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onToggleTheme(item.id)}
              aria-pressed={isActive}
              className={`
                flex flex-col items-center justify-center py-3 rounded-xl transition-all duration-200
                ${
                  isActive
                    ? 'bg-white dark:bg-white/10 text-sky-600 dark:text-sky-300 shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                    : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-gray-200'
                }
              `}
            >
              <Icon className="w-5 h-5 mb-1.5" />
              <span className="text-xs font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ThemeSettingsSection;
