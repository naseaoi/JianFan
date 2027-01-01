import React from 'react';
import { X } from 'lucide-react';
import { useDialogBehavior } from '../hooks/useDialogBehavior';
import { getButtonLabelProps } from '../utils/buttonA11y';

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  describedBy?: string;
  isKeyboardHandlingEnabled?: boolean;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  closeLabel?: string;
}

const Dialog: React.FC<DialogProps> = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  describedBy,
  isKeyboardHandlingEnabled = true,
  initialFocusRef,
  closeLabel = '关闭',
}) => {
  const titleId = React.useId();
  const { dialogRef } = useDialogBehavior({
    isOpen,
    onClose,
    isKeyboardHandlingEnabled,
    initialFocusRef,
  });

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={describedBy}
        tabIndex={-1}
        className="relative flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-lg border-t border-line bg-sheet text-ink animate-panel-in focus:outline-none sm:max-h-[calc(100dvh-2rem)] sm:max-w-[440px] sm:rounded-lg sm:border"
      >
        <div className="flex flex-shrink-0 items-center justify-between gap-2 border-b border-line px-5 py-3">
          <h2 id={titleId} className="text-[15px] font-medium text-ink">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="icon-button" {...getButtonLabelProps(closeLabel)}>
            <X className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>

        <div className="scroll-thin flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-4">{children}</div>

        {footer && <div className="flex-shrink-0 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
};

export default Dialog;
