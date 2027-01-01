import { RefObject, useEffect, useRef } from 'react';

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

interface UseDialogBehaviorParams {
  isOpen: boolean;
  onClose: () => void;
  isKeyboardHandlingEnabled?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
}

export function useDialogBehavior({
  isOpen,
  onClose,
  isKeyboardHandlingEnabled = true,
  initialFocusRef,
}: UseDialogBehaviorParams) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    previousActiveElementRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const rafId = window.requestAnimationFrame(() => {
      const focusTarget = initialFocusRef?.current ?? dialogRef.current;
      focusTarget?.focus();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      previousActiveElementRef.current?.focus();
    };
  }, [initialFocusRef, isOpen]);

  useEffect(() => {
    if (!isOpen || !isKeyboardHandlingEnabled) {
      return;
    }

    const handleKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab' || !dialogRef.current) {
        return;
      }

      const focusableElements = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(focusableSelector)).filter(
        (element) => element.offsetParent !== null || element === document.activeElement,
      );
      if (focusableElements.length === 0) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && (document.activeElement === firstElement || document.activeElement === dialogRef.current)) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener('keydown', handleKeydown);
    return () => document.removeEventListener('keydown', handleKeydown);
  }, [isKeyboardHandlingEnabled, isOpen, onClose]);

  return {
    dialogRef,
  };
}
