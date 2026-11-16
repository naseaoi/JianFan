import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, RotateCcw, Trash2, X } from 'lucide-react';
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
    <div className="fixed inset-0 z-[100] flex justify-end">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.18 }}
        className="absolute inset-0 bg-slate-950/30 backdrop-blur-[2px] dark:bg-black/65"
        onClick={onClose}
      />

      <motion.div
        ref={dialogRef}
        initial={{ x: 32, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        role="dialog"
        aria-modal="true"
        aria-label="历史记录"
        tabIndex={-1}
        className="relative flex h-full max-h-dvh w-full max-w-xl flex-col overflow-hidden border-l border-slate-200/90 bg-white/95 backdrop-blur-2xl workbench-shell-shadow focus:outline-none dark:border-white/[0.08] dark:bg-[#0E111A]/95"
      >
        <div className="flex h-14 flex-shrink-0 items-center justify-between border-b border-slate-200/85 bg-slate-50/70 px-5 dark:border-white/[0.07] dark:bg-[#121520]/80">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:border-indigo-400/20 dark:bg-indigo-400/15 dark:text-indigo-300"
              aria-hidden="true"
            >
              <Clock className="h-3.5 w-3.5" />
            </div>
            <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-zinc-100">历史记录</h2>
            <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-zinc-500">· {history.length}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsClearConfirmOpen(true)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200/80 bg-rose-500/10 px-2.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-500/15 hover:text-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 dark:border-rose-500/25 dark:bg-rose-500/12 dark:text-rose-300 dark:hover:bg-rose-500/20"
              {...getButtonLabelProps('清空历史记录')}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>清空</span>
            </button>
            <button
              ref={initialFocusRef}
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 dark:text-zinc-500 dark:hover:bg-white/[0.08] dark:hover:text-zinc-200"
              {...getButtonLabelProps('关闭历史记录')}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5 custom-scrollbar">
          {reversedHistory.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-200/90 bg-slate-50/50 py-12 dark:border-white/[0.07] dark:bg-white/[0.02]">
              <Clock className="mb-2 h-6 w-6 text-slate-300 dark:text-zinc-600" aria-hidden="true" />
              <span className="text-xs font-medium text-slate-400 dark:text-zinc-500">暂无历史记录</span>
            </div>
          ) : (
            <div className="relative space-y-3 before:pointer-events-none before:absolute before:bottom-3 before:left-3 before:top-3 before:w-px before:bg-slate-200/80 dark:before:bg-white/[0.07]">
              {reversedHistory.map((item, index) => {
                const isViewing = viewingIndex === index;
                return (
                  <div
                    key={index}
                    className="group relative ml-6 rounded-xl border border-slate-200/85 p-3.5 transition-all duration-150 workbench-pod-surface hover:border-indigo-300 dark:border-white/[0.07] dark:hover:border-indigo-500/40"
                  >
                    <span
                      className="pointer-events-none absolute -left-[1.625rem] top-4 h-2 w-2 rounded-full border-2 border-indigo-500 bg-white dark:border-indigo-400 dark:bg-[#0E111A]"
                      aria-hidden="true"
                    />
                    <div className="mb-2 flex items-center justify-between">
                      <div className="inline-flex items-center gap-2 font-mono text-[11px] font-medium tabular-nums text-slate-500 dark:text-zinc-400">
                        <span className="rounded-md border border-slate-200/80 bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-200">
                          #{history.length - index}
                        </span>
                        <span>·</span>
                        <span>{item.length} 字</span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setViewingIndex(isViewing ? null : index)}
                          className="text-xs font-medium text-slate-500 transition-colors hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                        >
                          {isViewing ? '收起' : '查看'}
                        </button>
                        <div className="h-3 w-px bg-slate-200 dark:bg-white/10" aria-hidden="true" />
                        <button
                          type="button"
                          onClick={() => {
                            onRestoreHistory(item);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          <span>恢复</span>
                        </button>
                      </div>
                    </div>

                    <div
                      className={`rounded-lg border border-slate-200/60 bg-slate-50/70 px-3 py-2 text-xs leading-relaxed text-slate-700 break-all dark:border-white/[0.05] dark:bg-[#090B10]/70 dark:text-zinc-300 ${
                        isViewing ? 'whitespace-pre-wrap' : 'line-clamp-2'
                      }`}
                    >
                      {(isViewing ? item : createHistorySummary(item)) || (
                        <span className="italic text-slate-400 dark:text-zinc-500">空文本</span>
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
      </motion.div>
    </div>
  );
};

export default HistoryPanel;
