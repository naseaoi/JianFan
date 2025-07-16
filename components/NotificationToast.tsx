
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { NotificationState } from '../types';

interface NotificationToastProps {
  notification: NotificationState;
  onDismiss: () => void;
}

// Icon for the toast
const SuccessIcon: React.FC = () => (
    <div className="inline-flex items-center justify-center flex-shrink-0 w-8 h-8 text-green-500 bg-green-100 rounded-lg dark:bg-green-800 dark:text-green-200">
        <svg className="w-5 h-5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 .5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 10 .5Zm3.707 8.207-4 4a1 1 0 0 1-1.414 0l-2-2a1 1 0 0 1 1.414-1.414L9 10.586l3.293-3.293a1 1 0 0 1 1.414 1.414Z"/>
        </svg>
        <span className="sr-only">Check icon</span>
    </div>
);

// Manual close button
const CloseButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
    <button type="button" onClick={onClick} className="ms-auto -mx-1.5 -my-1.5 bg-white text-gray-400 hover:text-gray-900 rounded-lg focus:ring-2 focus:ring-gray-300 p-1.5 hover:bg-gray-100 inline-flex items-center justify-center h-8 w-8 dark:text-gray-500 dark:hover:text-white dark:bg-neutral-800 dark:hover:bg-neutral-700" aria-label="Close">
        <span className="sr-only">Close</span>
        <svg className="w-3 h-3" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 14 14">
            <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6"/>
        </svg>
    </button>
);


const NotificationToast: React.FC<NotificationToastProps> = ({ notification, onDismiss }) => {
  const [isShowing, setIsShowing] = useState(false);
  const dismissTimerRef = useRef<number>();

  // This handler triggers the exit animation and then calls the parent's dismiss function
  const handleDismiss = useCallback((): void => {
    if (dismissTimerRef.current) {
        clearTimeout(dismissTimerRef.current);
    }
    setIsShowing(false); // Start exit animation
    setTimeout(() => {
        onDismiss(); // Tell parent to unmount me
    }, 300); // Duration must match the transition-out duration
  }, [onDismiss]);

  useEffect(() => {
    // When the component mounts or key changes, start the enter animation
    setIsShowing(true);

    // Set a timer to automatically dismiss the toast
    dismissTimerRef.current = window.setTimeout(() => handleDismiss(), 3000);

    // Cleanup the timer if the component is unmounted or key changes
    return () => {
      if (dismissTimerRef.current) {
        clearTimeout(dismissTimerRef.current);
      }
    };
  }, [notification.key, handleDismiss]);
  
  // This check is important. The parent controls rendering via the `notification.show` prop.
  // The key from the parent ensures this component re-mounts for each new notification.
  if (!notification.show) return null;


  return (
    <div
      className={`
        fixed bottom-5 right-5 z-50 flex items-center w-auto max-w-sm p-4
        bg-white dark:bg-neutral-850 rounded-lg shadow-lg border border-gray-200/50 dark:border-neutral-700/50
        transition-all duration-300 ease-in-out
        ${isShowing ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-12'}
      `}
      role="alert"
    >
      <SuccessIcon />
      <div className="ms-3 me-3 text-sm font-normal text-gray-800 dark:text-neutral-200">
        {notification.message}
      </div>
      <CloseButton onClick={handleDismiss} />
    </div>
  );
};

export default NotificationToast;
