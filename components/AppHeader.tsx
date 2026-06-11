import React from 'react';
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

const FullscreenEnterIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9.75 9.75M20.25 3.75v4.5m0-4.5h-4.5m4.5 0L14.25 9.75M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9.75 14.25m10.5 5.25v-4.5m0 4.5h-4.5m4.5 0L14.25 14.25" />
  </svg>
);

const FullscreenExitIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5M15 15l5.25 5.25" />
  </svg>
);

const SettingsIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path stroke="none" d="M0 0h24v24H0z" fill="none" /><path d="M14 6m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" /><path d="M4 6l8 0" /><path d="M16 6l4 0" /><path d="M8 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" /><path d="M4 12l2 0" /><path d="M10 12l10 0" /><path d="M17 18m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" /><path d="M4 18l11 0" /><path d="M19 18l1 0" /></svg>
);

const HistoryIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 12a9 9 0 1 0 3-6.708M3 4v4h4" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
  </svg>
);

const UndoIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M8 7V11L2 6L8 1V5H13C17.4183 5 21 8.58172 21 13C21 17.4183 17.4183 21 13 21H4V19H13C16.3137 19 19 16.3137 19 13C19 9.68629 16.3137 7 13 7H8Z" />
  </svg>
);

const RedoIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M16 7V11L22 6L16 1V5H11C6.58172 5 3 8.58172 3 13C3 17.4183 6.58172 21 11 21H20V19H11C7.68629 19 5 16.3137 5 13C5 9.68629 7.68629 7 11 7H16Z" />
  </svg>
);

const iconButtonClassName = 'inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300 transition-all duration-200 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed';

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
      <h1 className="min-w-0 truncate text-base font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-sky-600 to-indigo-600 dark:from-sky-400 dark:to-indigo-400 sm:text-xl">
        文本编辑工具
      </h1>
      <div className="flex flex-shrink-0 items-center gap-1 sm:gap-1.5">
        <button onClick={onUndo} disabled={!canUndo} className={iconButtonClassName} {...getButtonLabelProps('撤销编辑')}>
          <UndoIcon />
        </button>
        <button onClick={onRedo} disabled={!canRedo} className={iconButtonClassName} {...getButtonLabelProps('重做编辑')}>
          <RedoIcon />
        </button>
        <button
          onClick={onOpenHistory}
          className={`${iconButtonClassName} ${isHistoryAtLimit ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10' : ''} relative`}
          {...getButtonLabelProps(historyButtonLabel)}
        >
          <HistoryIcon />
          {isHistoryAtLimit ? (
            <span
              className="pointer-events-none absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_0_2px_rgba(255,255,255,0.7)] dark:shadow-[0_0_0_2px_rgba(0,0,0,0.25)]"
              aria-hidden="true"
            />
          ) : null}
        </button>
        <button onClick={onOpenSettings} className={iconButtonClassName} {...getButtonLabelProps('打开设置')}>
          <SettingsIcon />
        </button>
        <button
          onClick={onToggleFullscreen}
          className={iconButtonClassName}
          {...getButtonLabelProps(fullscreenButtonLabel)}
        >
          {isAppFullscreen ? <FullscreenExitIcon /> : <FullscreenEnterIcon />}
        </button>
      </div>
    </header>
  );
};

export default AppHeader;
