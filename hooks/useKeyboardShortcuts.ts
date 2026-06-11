import { useEffect } from 'react';

interface UseKeyboardShortcutsParams {
  onUndo: () => void;
  onRedo: () => void;
  onFind: () => void;
  onReplace: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target.isContentEditable) {
    return true;
  }

  const tagName = target.tagName.toLowerCase();
  if (tagName === 'textarea') {
    return true;
  }

  if (tagName !== 'input') {
    return false;
  }

  const input = target as HTMLInputElement;
  const type = input.type.toLowerCase();
  return ['email', 'number', 'password', 'search', 'tel', 'text', 'url'].includes(type);
}

export function useKeyboardShortcuts({
  onUndo,
  onRedo,
  onFind,
  onReplace,
  canUndo,
  canRedo,
}: UseKeyboardShortcutsParams) {
  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      const isModifierPressed = event.ctrlKey || event.metaKey;
      if (!isModifierPressed) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === 'z' && !event.shiftKey) {
        if (isEditableTarget(event.target) || !canUndo) {
          return;
        }
        event.preventDefault();
        onUndo();
        return;
      }

      if ((key === 'z' && event.shiftKey) || key === 'y') {
        if (isEditableTarget(event.target) || !canRedo) {
          return;
        }
        event.preventDefault();
        onRedo();
        return;
      }

      if (key === 'f') {
        event.preventDefault();
        onFind();
        return;
      }

      if (key === 'h') {
        event.preventDefault();
        onReplace();
      }
    };

    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [canRedo, canUndo, onFind, onRedo, onReplace, onUndo]);
}
