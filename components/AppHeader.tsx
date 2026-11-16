import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { History as HistoryIcon, Maximize2, Minimize2, Redo2, SlidersHorizontal, Terminal, Undo2 } from 'lucide-react';
import { Theme } from '../types';
import { getButtonLabelProps } from '../utils/buttonA11y';
import { MoonIcon, SunIcon, SystemIcon } from './settings/SettingsIcons';

interface AppHeaderProps {
  canUndo: boolean;
  canRedo: boolean;
  isAppFullscreen: boolean;
  theme?: Theme;
  onToggleTheme?: (theme: Theme) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onToggleFullscreen: () => void;
}

const toolbarIconBtnClass =
  'inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-200/70 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent';

const nextThemeMap: Record<Theme, Theme> = {
  light: 'dark',
  dark: 'system',
  system: 'light',
};

const themeLabelMap: Record<Theme, string> = {
  light: '切换主题（当前：浅色）',
  dark: '切换主题（当前：深色）',
  system: '切换主题（当前：跟随系统）',
};

const AppHeader: React.FC<AppHeaderProps> = ({
  canUndo,
  canRedo,
  isAppFullscreen,
  theme = 'system',
  onToggleTheme,
  onUndo,
  onRedo,
  onOpenHistory,
  onOpenSettings,
  onToggleFullscreen,
}) => {
  const fullscreenButtonLabel = isAppFullscreen ? '退出容器全屏' : '进入容器全屏';
  const themeButtonLabel = themeLabelMap[theme];

  const handleCycleTheme = () => {
    onToggleTheme?.(nextThemeMap[theme]);
  };

  const ThemeSvgIcon = theme === 'light' ? SunIcon : theme === 'dark' ? MoonIcon : SystemIcon;

  return (
    <header className="relative flex h-12 flex-shrink-0 items-center justify-between gap-4 border-b border-slate-200/85 bg-white/90 px-4 backdrop-blur-md dark:border-white/[0.07] dark:bg-[#0B0D14]/95 sm:px-5">
      <div className="flex min-w-0 items-center gap-2.5">
        <div
          className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg border border-indigo-500/25 bg-gradient-to-b from-indigo-500/15 to-sky-500/10 text-indigo-600 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.5)] dark:border-indigo-400/25 dark:from-indigo-400/20 dark:to-sky-400/10 dark:text-indigo-300 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]"
          aria-hidden="true"
        >
          <Terminal className="h-3.5 w-3.5" />
        </div>
        <h1 className="min-w-0 flex-shrink truncate text-sm font-semibold tracking-tight text-slate-900 dark:text-zinc-100 sm:text-[15px]">
          <span className="sm:hidden">简繁</span>
          <span className="hidden sm:inline">文本编辑工具</span>
        </h1>
      </div>

      <div className="flex flex-shrink-0 items-center gap-2">
        <div className="flex items-center rounded-xl border border-slate-200/85 bg-slate-100/70 p-0.5 dark:border-white/[0.07] dark:bg-[#12151E]">
          <motion.button
            whileTap={canUndo ? { scale: 0.92 } : undefined}
            onClick={onUndo}
            disabled={!canUndo}
            className={toolbarIconBtnClass}
            {...getButtonLabelProps('撤销编辑')}
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </motion.button>
          <div className="mx-0.5 h-4 w-px bg-slate-200/90 dark:bg-white/[0.07]" aria-hidden="true" />
          <motion.button
            whileTap={canRedo ? { scale: 0.92 } : undefined}
            onClick={onRedo}
            disabled={!canRedo}
            className={toolbarIconBtnClass}
            {...getButtonLabelProps('重做编辑')}
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </motion.button>
        </div>

        <div className="flex items-center rounded-xl border border-slate-200/85 bg-slate-100/70 p-0.5 dark:border-white/[0.07] dark:bg-[#12151E]">
          {onToggleTheme ? (
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={handleCycleTheme}
              className={toolbarIconBtnClass}
              {...getButtonLabelProps(themeButtonLabel)}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ rotate: -65, scale: 0.5, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 65, scale: 0.5, opacity: 0 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  className="inline-flex items-center justify-center"
                >
                  <ThemeSvgIcon className="h-4 w-4" />
                </motion.span>
              </AnimatePresence>
            </motion.button>
          ) : null}

          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={onOpenHistory}
            className={toolbarIconBtnClass}
            {...getButtonLabelProps('打开历史记录')}
          >
            <HistoryIcon className="h-4 w-4" aria-hidden="true" />
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={onOpenSettings}
            className={toolbarIconBtnClass}
            {...getButtonLabelProps('打开设置')}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          </motion.button>

          <div className="mx-0.5 h-4 w-px bg-slate-200/90 dark:bg-white/[0.07]" aria-hidden="true" />

          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={onToggleFullscreen}
            className={toolbarIconBtnClass}
            {...getButtonLabelProps(fullscreenButtonLabel)}
          >
            {isAppFullscreen ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
          </motion.button>
        </div>
      </div>
    </header>
  );
};

export default AppHeader;
