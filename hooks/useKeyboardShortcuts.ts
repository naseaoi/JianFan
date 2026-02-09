import { useEffect } from 'react';

interface UseKeyboardShortcutsParams {
  onUndo: () => void;
  onRedo: () => void;
  onFind: () => void;
  onReplace: () => void;
}

export function useKeyboardShortcuts({ onUndo, onRedo, onFind, onReplace }: UseKeyboardShortcutsParams) {
  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      const isModifierPressed = event.ctrlKey || event.metaKey;
      if (!isModifierPressed) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault();
        onUndo();
        return;
      }

      if ((key === 'z' && event.shiftKey) || key === 'y') {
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
  }, [onFind, onRedo, onReplace, onUndo]);
}
