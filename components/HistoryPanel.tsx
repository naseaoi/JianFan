import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import ConfirmDialog from './ConfirmDialog';
import { useDialogBehavior } from '../hooks/useDialogBehavior';
import { getButtonLabelProps } from '../utils/buttonA11y';

interface HistoryPanelProps {
  isOpen: boolean;
  onClose: () => void;
  history: string[];
  onRestoreHistory: (text: string) => void;
  onClearHistory: () => void;
}

const HISTORY_SUMMARY_LENGTH = 240;

function createHistorySummary(text: string): string {
  if (text.length <= HISTORY_SUMMARY_LENGTH) {
    return text;
  }
  return `${text.slice(0, HISTORY_SUMMARY_LENGTH)}...`;
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({ isOpen, onClose, history, onRestoreHistory, onClearHistory }) => {
  const [viewingIndex, setViewingIndex] = useState<number | null>(null);
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const { dialogRef, initialFocusRef } = useDialogBehavior({
    isOpen,
    onClose,
    isKeyboardHandlingEnabled: !isClearConfirmOpen,
  });

  const reversedHistory = useMemo(() => [...history].reverse(), [history]);

  useEffect(() => {
    if (!isOpen) {
      setIsClearConfirmOpen(false);
    }
  }, [isOpen]);

  const handleClearHistory = () => {
    setViewingIndex(null);
    setIsClearConfirmOpen(false);
    onClearHistory();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/20 dark:bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="历史记录"
        tabIndex={-1}
        className="relative w-full max-w-4xl bg-white/80 dark:bg-neutral-900/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 dark:border-white/10 flex flex-col h-[80vh] max-h-[820px] animate-button-group-slide-fade-in overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-200/50 dark:border-white/10 bg-white/30 dark:bg-white/5 flex-shrink-0">
          <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100 tracking-tight">历史记录</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsClearConfirmOpen(true)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-700 hover:text-rose-800 bg-rose-500/10 hover:bg-rose-500/15 dark:text-rose-300 dark:hover:text-rose-200 dark:bg-rose-500/10 dark:hover:bg-rose-500/15 transition-colors"
              {...getButtonLabelProps('清空历史记录')}
            >
              清空
            </button>
            <button
              ref={initialFocusRef}
              onClick={onClose}
              className="p-1 text-gray-400 hover:text-gray-700 dark:text-gray-500 dark:hover:text-gray-200 transition-colors rounded-lg hover:bg-black/5 dark:hover:bg-white/5"
              {...getButtonLabelProps('关闭历史记录')}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 p-4 md:p-6 overflow-y-auto custom-scrollbar">
          {reversedHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-8 bg-gray-50/30 dark:bg-white/5 rounded-2xl border border-dashed border-gray-200 dark:border-white/10">
              <span className="text-gray-400 text-sm">暂无历史记录</span>
            </div>
          ) : (
            <div className="space-y-3">
              {reversedHistory.map((item, index) => {
                const isViewing = viewingIndex === index;
                return (
                  <div
                    key={index}
                    className="group relative p-3.5 rounded-2xl bg-white/40 dark:bg-white/5 border border-gray-100 dark:border-white/5 hover:border-sky-200 dark:hover:border-sky-700/50 hover:shadow-md transition-all duration-200"
                  >
                    <div className="flex justify-between items-center mb-2">
                      <div className="inline-flex items-center gap-1.5 text-[10px] font-medium text-gray-500 dark:text-gray-400">
                        <span className="rounded bg-gray-100 px-2 py-0.5 dark:bg-white/10">
                          #{history.length - index}
                        </span>
                        <span>{item.length} 字</span>
                      </div>

                      <div className="flex items-center space-x-3">
                        <button
                          onClick={() => setViewingIndex(isViewing ? null : index)}
                          className="text-xs font-semibold text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
                        >
                          {isViewing ? '收起' : '查看'}
                        </button>
                        <div className="w-px h-3 bg-gray-200 dark:bg-white/10"></div>
                        <button
                          onClick={() => {
                            onRestoreHistory(item);
                            onClose();
                          }}
                          className="text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300 transition-colors"
                        >
                          恢复
                        </button>
                      </div>
                    </div>

                    <div
                      className={`text-sm text-gray-700 dark:text-gray-300 break-all leading-relaxed transition-all duration-300 ${isViewing ? 'whitespace-pre-wrap' : 'line-clamp-2'}`}
                    >
                      {(isViewing ? item : createHistorySummary(item)) || (
                        <span className="text-gray-400 italic">空文本</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <ConfirmDialog
          isOpen={isClearConfirmOpen}
          title="清空历史记录"
          message="将清空所有历史记录，此操作不可撤销。"
          confirmLabel="清空"
          onConfirm={handleClearHistory}
          onCancel={() => setIsClearConfirmOpen(false)}
        />
      </div>
    </div>
  );
};

export default HistoryPanel;
