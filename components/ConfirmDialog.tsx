import React from 'react';
import { useDialogBehavior } from '../hooks/useDialogBehavior';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel = '取消',
  onConfirm,
  onCancel,
}) => {
  const titleId = React.useId();
  const messageId = React.useId();
  const { dialogRef, initialFocusRef } = useDialogBehavior({ isOpen, onClose: onCancel });

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/35 dark:bg-black/70 backdrop-blur-sm animate-backdrop-fade-in"
        onClick={onCancel}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        tabIndex={-1}
        className="relative w-full max-w-sm rounded-[22px] border border-slate-200/85 dark:border-white/10 bg-white/95 dark:bg-[#181a22]/95 p-5 workbench-shell-shadow backdrop-blur-2xl animate-modal-spring-in focus:outline-none"
      >
        <h2 id={titleId} className="text-base font-semibold text-slate-900 dark:text-zinc-100">
          {title}
        </h2>
        <p id={messageId} className="mt-2 text-sm leading-6 text-slate-600 dark:text-zinc-300">
          {message}
        </p>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            ref={initialFocusRef}
            type="button"
            onClick={onCancel}
            className="h-9 rounded-xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-white/[0.06] px-4 text-sm font-medium text-slate-700 dark:text-zinc-200 transition-all duration-150 ease-spring hover:bg-slate-50 dark:hover:bg-white/10 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-9 rounded-xl border border-rose-500/80 dark:border-rose-500/50 bg-rose-600 px-4 text-sm font-medium text-white shadow-sm shadow-rose-500/20 transition-all duration-150 ease-spring hover:bg-rose-500 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
