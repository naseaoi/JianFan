import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { NotificationTone } from '../types';
import { getButtonLabelProps } from '../utils/buttonA11y';

export interface ToastNotification {
  id: number;
  message: string;
  tone: NotificationTone;
}

export interface ToastProps {
  notification: ToastNotification | null;
  onDismiss: () => void;
}

const TOAST_DURATION_MS = 3000;

const Toast: React.FC<ToastProps> = ({ notification, onDismiss }) => {
  const [isHovered, setIsHovered] = useState(false);
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!notification) {
      setIsHovered(false);
      return;
    }

    if (isHovered) {
      return;
    }

    const timerId = window.setTimeout(() => {
      onDismissRef.current();
    }, TOAST_DURATION_MS);

    return () => window.clearTimeout(timerId);
  }, [isHovered, notification]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4"
    >
      {notification && (
        <div
          key={notification.id}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className={`pointer-events-auto flex max-w-[min(92vw,420px)] items-center gap-2 rounded-md border border-line bg-raise py-1.5 pl-3.5 pr-1.5 text-sm animate-panel-in ${
            notification.tone === 'error' ? 'text-mark' : 'text-ink'
          }`}
        >
          <span className="truncate">{notification.message}</span>
          <button
            type="button"
            onClick={onDismiss}
            className="inline-grid h-7 w-7 flex-shrink-0 place-items-center rounded-md text-soft transition-colors hover:text-ink"
            {...getButtonLabelProps('关闭通知')}
          >
            <X className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};

export default Toast;
