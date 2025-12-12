
import React, { useEffect, useState, useRef, useCallback } from 'react';

interface NotificationToastProps {
  message: string;
  onDismiss: () => void;
  position: number;
}

const SuccessIcon: React.FC = () => (
    <div className="inline-flex items-center justify-center flex-shrink-0 w-8 h-8 text-green-600 bg-green-100/50 rounded-full dark:bg-green-800/30 dark:text-green-300 ring-1 ring-green-500/20">
        <svg className="w-4 h-4" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 .5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 10 .5Zm3.707 8.207-4 4a1 1 0 0 1-1.414 0l-2-2a1 1 0 0 1 1.414-1.414L9 10.586l3.293-3.293a1 1 0 0 1 1.414 1.414Z"/>
        </svg>
        <span className="sr-only">Check icon</span>
    </div>
);

const CloseButton: React.FC<{ onClick: (event: React.MouseEvent) => void }> = ({ onClick }) => (
    <button type="button" onClick={onClick} className="ms-auto -mx-1.5 -my-1.5 text-gray-400 hover:text-gray-900 rounded-lg p-1.5 hover:bg-black/5 inline-flex items-center justify-center h-8 w-8 dark:text-gray-500 dark:hover:text-white dark:hover:bg-white/10 transition-colors" aria-label="Close">
        <span className="sr-only">Close</span>
        <svg className="w-3 h-3" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 14 14">
            <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6"/>
        </svg>
    </button>
);

const NOTIFICATION_LIFETIME = 1500; 
const ANIMATION_DURATION = 300; 

const NotificationToast: React.FC<NotificationToastProps> = ({ message, onDismiss, position }) => {
  const [isEntering, setIsEntering] = useState(true);
  const [isExiting, setIsExiting] = useState(false);
  const dismissTimerRef = useRef<number | undefined>(undefined);

  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  const handleDismiss = useCallback(() => {
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = undefined;
    }
    
    setIsExiting(isCurrentlyExiting => {
      if (isCurrentlyExiting) {
        return true;
      }
      setTimeout(() => {
        onDismissRef.current(); 
      }, ANIMATION_DURATION);
      return true; 
    });
  }, []); 

  useEffect(() => {
    const enterTimeout = setTimeout(() => {
      setIsEntering(false);
    }, 10);

    dismissTimerRef.current = window.setTimeout(() => handleDismiss(), NOTIFICATION_LIFETIME + ANIMATION_DURATION);

    return () => {
      clearTimeout(enterTimeout);
      if (dismissTimerRef.current) {
        clearTimeout(dismissTimerRef.current);
      }
    };
  }, [handleDismiss]);

  // Use translateY to stack, but handle dismiss animation separately
  const yOffset = position * 4.5; // rem spacing
  
  const transformStyle = isEntering 
    ? `translate3d(100%, -${yOffset}rem, 0)` 
    : isExiting 
        ? `translate3d(100%, -${yOffset}rem, 0)` 
        : `translate3d(0, -${yOffset}rem, 0)`;

  const opacity = isExiting ? 0 : 1;

  return (
    <div
      className="absolute bottom-0 right-0 pointer-events-auto w-auto max-w-full"
      style={{
        transform: transformStyle,
        opacity: opacity,
        transition: `transform ${ANIMATION_DURATION}ms cubic-bezier(0.16, 1, 0.3, 1), opacity ${ANIMATION_DURATION}ms ease-in-out`,
      }}
      role="alert"
    >
      <div className="flex items-center p-4 
        bg-white/80 dark:bg-black/60 
        backdrop-blur-xl 
        rounded-2xl shadow-lg hover:shadow-xl
        border border-white/40 dark:border-white/10
        transition-all duration-300">
          <SuccessIcon />
          <div className="ms-3 me-3 text-sm font-medium text-gray-800 dark:text-gray-200">
            {message}
          </div>
          <CloseButton onClick={handleDismiss} />
      </div>
    </div>
  );
};

export default NotificationToast;
