import React from 'react';
import { History as HistoryIcon, Maximize2, Minimize2, Redo2, SlidersHorizontal, Undo2 } from 'lucide-react';
import { getButtonLabelProps } from '../utils/buttonA11y';

interface AppHeaderProps {
  canUndo: boolean;
  canRedo: boolean;
  isHistoryAtLimit: boolean;
  isAppFullscreen: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onToggleFullscreen: () => void;
}

const iconButtonClassName =
  'inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300 transition-all duration-200 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed';

const AppHeader: React.FC<AppHeaderProps> = ({
  canUndo,
  canRedo,
  isHistoryAtLimit,
  isAppFullscreen,
  onUndo,
  onRedo,
  onOpenHistory,
  onOpenSettings,
  onToggleFullscreen,
}) => {
  const historyButtonLabel = isHistoryAtLimit ? '打开历史记录，已达上限' : '打开历史记录';
  const fullscreenButtonLabel = isAppFullscreen ? '退出容器全屏' : '进入容器全屏';

  return (
    <header className="relative flex items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-4 border-b border-gray-200/50 dark:border-white/10 flex-shrink-0">
      <h1 className="min-w-0 flex-shrink text-base font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-sky-600 to-indigo-600 dark:from-sky-400 dark:to-indigo-400 sm:text-xl">
        <span className="sm:hidden">简繁</span>
        <span className="hidden sm:inline">文本编辑工具</span>
      </h1>
      <div className="flex flex-shrink-0 items-center gap-1 sm:gap-1.5">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className={iconButtonClassName}
          {...getButtonLabelProps('撤销编辑')}
        >
          <Undo2 className="w-5 h-5" aria-hidden="true" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className={iconButtonClassName}
          {...getButtonLabelProps('重做编辑')}
        >
          <Redo2 className="w-5 h-5" aria-hidden="true" />
        </button>
        <button
          onClick={onOpenHistory}
          className={`${iconButtonClassName} ${isHistoryAtLimit ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10' : ''} relative`}
          {...getButtonLabelProps(historyButtonLabel)}
        >
          <HistoryIcon className="w-5 h-5" aria-hidden="true" />
          {isHistoryAtLimit ? (
            <span
              className="pointer-events-none absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_0_2px_rgba(255,255,255,0.7)] dark:shadow-[0_0_0_2px_rgba(0,0,0,0.25)]"
              aria-hidden="true"
            />
          ) : null}
        </button>
        <button onClick={onOpenSettings} className={iconButtonClassName} {...getButtonLabelProps('打开设置')}>
          <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
        </button>
        <button
          onClick={onToggleFullscreen}
          className={iconButtonClassName}
          {...getButtonLabelProps(fullscreenButtonLabel)}
        >
          {isAppFullscreen ? (
            <Minimize2 className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Maximize2 className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
};

export default AppHeader;
