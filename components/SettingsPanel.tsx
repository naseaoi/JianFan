
import React, { useEffect, useState } from 'react';
import { Theme } from '../types';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  theme: Theme;
  onToggleTheme: (theme: Theme) => void;
  historyLimit: number;
  onHistoryLimitChange: (limit: number) => void;
  history: string[];
  onRestoreHistory: (text: string) => void;
}

const SunIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
  </svg>
);

const MoonIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
  </svg>
);

const SystemIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25" />
  </svg>
);

const SettingsPanel: React.FC<SettingsPanelProps> = ({
  isOpen,
  onClose,
  theme,
  onToggleTheme,
  historyLimit,
  onHistoryLimitChange,
  history,
  onRestoreHistory,
}) => {
  const [localLimit, setLocalLimit] = useState<string>(historyLimit.toString());

  useEffect(() => {
    setLocalLimit(historyLimit.toString());
  }, [historyLimit]);

  const handleLimitChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLocalLimit(val);
    const num = parseInt(val, 10);
    if (!isNaN(num)) {
       let safeNum = Math.max(1, Math.min(10, num));
       onHistoryLimitChange(safeNum);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/20 dark:bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Content - Glassmorphism matched to App.tsx */}
      <div className="relative w-full max-w-md 
        bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl 
        rounded-3xl shadow-2xl 
        border border-white/50 dark:border-white/10 
        flex flex-col max-h-[85vh] 
        animate-button-group-slide-fade-in 
        overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-200/50 dark:border-white/10 bg-white/30 dark:bg-white/5">
          <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100 tracking-tight">设置</h2>
          <button 
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-700 dark:text-gray-500 dark:hover:text-gray-200 transition-colors rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
          
          {/* Theme Section */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider pl-1">
              主题切换
            </h3>
            <div className="grid grid-cols-3 gap-3 p-1 bg-gray-100/50 dark:bg-white/5 rounded-2xl border border-gray-200/50 dark:border-white/5">
              {[
                { id: 'light', label: '浅色', icon: SunIcon },
                { id: 'dark', label: '深色', icon: MoonIcon },
                { id: 'system', label: '跟随系统', icon: SystemIcon },
              ].map((item) => {
                const isActive = theme === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onToggleTheme(item.id as Theme)}
                    className={`
                      flex flex-col items-center justify-center py-3 rounded-xl transition-all duration-200
                      ${isActive 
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

          {/* History Limit Section */}
          <div className="space-y-3">
             <div className="flex items-center justify-between pl-1">
                <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  历史记录设置
                </h3>
             </div>
             
             <div className="flex items-center justify-between p-4 bg-gray-50/50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-white/5">
                <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">保存条数上限</span>
                <div className="flex items-center space-x-2">
                  <input 
                    type="number" 
                    min="1" 
                    max="10" 
                    value={localLimit}
                    onChange={handleLimitChange}
                    className="w-16 px-2 py-1.5 text-center text-sm font-semibold 
                      border border-gray-200 dark:border-white/10 rounded-lg 
                      bg-white dark:bg-black/30 text-gray-900 dark:text-white 
                      focus:outline-none focus:ring-2 focus:ring-sky-500/50 transition-all"
                  />
                  <span className="text-xs text-gray-400 font-medium">(Max 10)</span>
                </div>
             </div>
          </div>

          {/* History List Section */}
          <div className="space-y-3">
             <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider pl-1">
               历史记录列表
             </h3>
             {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 bg-gray-50/30 dark:bg-white/5 rounded-2xl border border-dashed border-gray-200 dark:border-white/10">
                  <span className="text-gray-400 text-sm">暂无历史记录</span>
                </div>
             ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                  {[...history].reverse().map((item, index) => (
                    <div key={index} className="group relative p-3.5 rounded-2xl bg-white/40 dark:bg-white/5 border border-gray-100 dark:border-white/5 hover:border-sky-200 dark:hover:border-sky-700/50 hover:shadow-md transition-all duration-200">
                      <div className="flex justify-between items-start mb-1.5">
                         <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400">
                           #{history.length - index}
                         </span>
                         <button 
                           onClick={() => { onRestoreHistory(item); onClose(); }}
                           className="text-xs font-semibold text-sky-600 dark:text-sky-400 opacity-0 group-hover:opacity-100 transition-opacity hover:underline"
                         >
                           恢复此版
                         </button>
                      </div>
                      <div className="text-sm text-gray-700 dark:text-gray-300 line-clamp-2 font-mono break-all leading-relaxed">
                        {item || <span className="text-gray-400 italic">空文本</span>}
                      </div>
                    </div>
                  ))}
                </div>
             )}
          </div>

        </div>

        {/* Footer */}
        <div className="p-5 border-t border-gray-200/50 dark:border-white/10 bg-white/30 dark:bg-white/5 flex justify-end">
          <button
            onClick={onClose}
            className="px-8 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold rounded-xl transition-all shadow-lg shadow-sky-500/20 active:scale-95"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;
