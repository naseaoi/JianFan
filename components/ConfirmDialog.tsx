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
      <div className="absolute inset-0 bg-black/30 dark:bg-black/70 backdrop-blur-sm" onClick={onCancel} />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        tabIndex={-1}
        className="relative w-full max-w-sm rounded-3xl border border-white/50 dark:border-white/10 bg-white/90 dark:bg-neutral-900/90 p-5 shadow-2xl backdrop-blur-xl animate-button-group-slide-fade-in"
      >
        <h2 id={titleId} className="text-base font-bold text-gray-900 dark:text-gray-100">
          {title}
        </h2>
        <p id={messageId} className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
          {message}
        </p>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            ref={initialFocusRef}
            type="button"
            onClick={onCancel}
            className="h-9 rounded-xl border border-gray-200 dark:border-white/10 bg-white/70 dark:bg-white/5 px-4 text-sm font-semibold text-gray-700 dark:text-gray-200 transition-colors hover:bg-white dark:hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-9 rounded-xl border border-rose-300/70 dark:border-rose-700/60 bg-rose-500 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
