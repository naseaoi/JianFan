import React from 'react';
import Dialog from './Dialog';

export interface ConfirmDialogProps {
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
  const messageId = React.useId();
  const cancelButtonRef = React.useRef<HTMLButtonElement>(null);

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      describedBy={messageId}
      initialFocusRef={cancelButtonRef}
      footer={
        <div className="flex items-center justify-end gap-2">
          <button ref={cancelButtonRef} type="button" onClick={onCancel} className="text-button">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-9 flex-shrink-0 items-center justify-center whitespace-nowrap rounded-md bg-mark px-3 text-sm font-medium text-sheet transition-[filter] enabled:hover:brightness-110 disabled:opacity-40"
          >
            {confirmLabel}
          </button>
        </div>
      }
    >
      <p id={messageId} className="text-sm leading-6 text-soft">
        {message}
      </p>
    </Dialog>
  );
};

export default ConfirmDialog;
