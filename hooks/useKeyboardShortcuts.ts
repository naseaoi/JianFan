import { useEffect } from 'react';

interface UseKeyboardShortcutsParams {
  onUndo: () => void;
  onRedo: () => void;
  onFind: () => void;
  onReplace: () => void;
}

// 正文的撤销由时间线接管；查找框等单行输入保留浏览器自带的撤销。
function usesNativeUndo(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement;
}

export function useKeyboardShortcuts({ onUndo, onRedo, onFind, onReplace }: UseKeyboardShortcutsParams) {
  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing) {
        return;
      }

      const key = event.key.toLowerCase();
      const isUndo = key === 'z' && !event.shiftKey;
      const isRedo = (key === 'z' && event.shiftKey) || key === 'y';

      if (isUndo || isRedo) {
        if (usesNativeUndo(event.target)) {
          return;
        }
        event.preventDefault();
        (isUndo ? onUndo : onRedo)();
      } else if (key === 'f' || key === 'h') {
        event.preventDefault();
        (key === 'f' ? onFind : onReplace)();
      }
    };

    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [onFind, onRedo, onReplace, onUndo]);
}
