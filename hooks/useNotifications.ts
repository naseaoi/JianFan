import { useCallback, useState } from 'react';
import { NotificationItem } from '../types';

const MAX_NOTIFICATIONS = 3;

export function useNotifications() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const showNotification = useCallback((message: string) => {
    const newItem = { message, id: Date.now() };
    setNotifications((prev) => [...prev, newItem].slice(-MAX_NOTIFICATIONS));
  }, []);

  const dismissNotification = useCallback((id: number) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return {
    notifications,
    showNotification,
    dismissNotification,
  };
}
