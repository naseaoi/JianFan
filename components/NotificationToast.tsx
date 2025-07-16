

import React, { useEffect, useState, useRef, useCallback } from 'react';

interface NotificationToastProps {
  message: string;
  onDismiss: () => void;
  position: number; // 0 for bottom, 1 for middle, 2 for top
}

const SuccessIcon: React.FC = () => (
    <div className="inline-flex items-center justify-center flex-shrink-0 w-8 h-8 text-green-500 bg-green-100 rounded-lg dark:bg-green-800 dark:text-green-200">
        <svg className="w-5 h-5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 .5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 10 .5Zm3.707 8.207-4 4a1 1 0 0 1-1.414 0l-2-2a1 1 0 0 1 1.414-1.414L9 10.586l3.293-3.293a1 1 0 0 1 1.414 1.414Z"/>
        </svg>
        <span className="sr-only">Check icon</span>
    </div>
);

const CloseButton: React.FC<{ onClick: (event: React.MouseEvent) => void }> = ({ onClick }) => (
    <button type="button" onClick={onClick} className="ms-auto -mx-1.5 -my-1.5 text-gray-400 hover:text-gray-900 rounded-lg focus:ring-2 focus:ring-gray-300 p-1.5 hover:bg-gray-100 inline-flex items-center justify-center h-8 w-8 dark:text-gray-500 dark:hover:text-white dark:hover:bg-neutral-700" aria-label="Close">
        <span className="sr-only">Close</span>
        <svg className="w-3 h-3" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 14 14">
            <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6"/>
        </svg>
    </button>
);

const NOTIFICATION_LIFETIME = 1000; // 1 second
const ANIMATION_DURATION = 300; // 0.3 seconds

const NotificationToast: React.FC<NotificationToastProps> = ({ message, onDismiss, position }) => {
  const [isEntering, setIsEntering] = useState(true);
  const [isExiting, setIsExiting] = useState(false);
  const dismissTimerRef = useRef<number>();

  // Use a ref to hold the latest onDismiss callback. This prevents its change
  // from causing hooks that depend on it to re-run.
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  // This useCallback has an empty dependency array, making it a stable function
  // that won't be recreated on re-renders. This is key to the fix.
  const handleDismiss = useCallback((_event?: React.MouseEvent) => {
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = undefined;
    }
    
    // We use the functional update form of setState to avoid needing `isExiting`
    // as a dependency, which would make this callback unstable.
    setIsExiting(isCurrentlyExiting => {
      // If the exit animation is already running, do nothing.
      if (isCurrentlyExiting) {
        return true;
      }
      
      // If not, start the exit process.
      setTimeout(() => {
        onDismissRef.current(); // Call the latest dismiss function from the ref.
      }, ANIMATION_DURATION);
      
      return true; // Set state to exiting.
    });
  }, []); // Empty array `[]` ensures this function is created only once.

  // This effect sets the timer. Because `handleDismiss` is stable, this effect
  // will only run ONCE when the component is first mounted. It will not re-run
  // when other notifications are added, thus not resetting the timer.
  useEffect(() => {
    const enterTimeout = setTimeout(() => {
      setIsEntering(false);
    }, 10);

    dismissTimerRef.current = window.setTimeout(handleDismiss, NOTIFICATION_LIFETIME + ANIMATION_DURATION);

    return () => {
      clearTimeout(enterTimeout);
      if (dismissTimerRef.current) {
        clearTimeout(dismissTimerRef.current);
      }
    };
  }, [handleDismiss]);

  // --- Animation Styles ---
  // Vertical position (for stacking)
  const yTransform = `translateY(calc(-${position * 100}% - ${position * 0.5}rem))`;
  // Horizontal position (for slide-in)
  const xTransform = isEntering ? 'translateX(100%)' : 'translateX(0)';
  // Opacity (for slide-in and fade-out)
  const opacity = isExiting ? 0 : 1;

  const combinedTransform = `${yTransform} ${xTransform}`;

  return (
    <div
      className="absolute bottom-0 right-0 pointer-events-auto"
      style={{
        transform: combinedTransform,
        opacity: opacity,
        transition: `transform ${ANIMATION_DURATION}ms ease-in-out, opacity ${ANIMATION_DURATION}ms ease-in-out`,
        // Do not animate on first render
        ...(isEntering && { transition: 'none' }) 
      }}
      role="alert"
    >
      <div className="flex items-center p-4 bg-white dark:bg-neutral-850 rounded-lg shadow-lg border border-gray-200/50 dark:border-neutral-700/50">
          <SuccessIcon />
          <div className="ms-3 me-3 text-sm font-normal text-gray-800 dark:text-neutral-200 whitespace-nowrap">
            {message}
          </div>
          <CloseButton onClick={handleDismiss} />
      </div>
    </div>
  );
};

export default NotificationToast;