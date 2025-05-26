import React, { useEffect, useState } from 'react';
import { NotificationState } from '../types';

interface NotificationToastProps {
  notification: NotificationState;
  onDismiss: () => void;
}

const NotificationToast: React.FC<NotificationToastProps> = ({ notification, onDismiss }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (notification.show && notification.message) {
      setIsVisible(true);
      const timer = setTimeout(() => {
        setIsVisible(false);
        // Ensure onDismiss is called after the hide animation completes
        setTimeout(onDismiss, 300); // Matches animation duration
      }, 1200); // Duration message is visible before starting to hide
      return () => clearTimeout(timer);
    } else {
      setIsVisible(false);
    }
  }, [notification, onDismiss]);

  if (!notification.message) return null;

  return (
    <div
      key={notification.key}
      // Positioning: Fixed, top-center. translate-x ensures it's centered.
      // Added min/max width for better control over toast size.
      className={`fixed top-5 left-1/2 p-3 text-center text-sm font-medium text-white z-50
                  min-w-[220px] max-w-sm rounded-md shadow-lg
                  ${isVisible ? 'animate-notification-show' : 'animate-notification-hide'}
                  bg-emerald-500 dark:bg-emerald-600`}
      // Ensure transform from animation doesn't get overridden by -translate-x-1/2 if not included in keyframes
      style={{ transform: isVisible ? 'translate(-50%, 0)' : 'translate(-50%, -24px)' }} 
    >
      {notification.message}
    </div>
  );
};

export default NotificationToast;