import { useCallback, useRef, useState } from 'react';
import { NotificationTone, Notify } from '../types';

export interface Notification {
  id: number;
  message: string;
  tone: NotificationTone;
}

export function useNotifications() {
  const [notification, setNotification] = useState<Notification | null>(null);
  const lastIdRef = useRef(0);

  const notify: Notify = useCallback((message, tone) => {
    const nextId = Math.max(Date.now(), lastIdRef.current + 1);
    lastIdRef.current = nextId;
    setNotification({ id: nextId, message, tone });
  }, []);

  const dismiss = useCallback(() => {
    setNotification(null);
  }, []);

  return {
    notification,
    notify,
    dismiss,
  };
}
