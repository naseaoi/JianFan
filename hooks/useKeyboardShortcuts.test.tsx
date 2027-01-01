import { fireEvent, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useKeyboardShortcuts } from './useKeyboardShortcuts';

const renderKeyboardShortcuts = () => {
  const handlers = {
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    onFind: vi.fn(),
    onReplace: vi.fn(),
  };

  renderHook(() => useKeyboardShortcuts(handlers));

  return handlers;
};

describe('useKeyboardShortcuts', () => {
  it('runs undo and redo shortcuts outside editable fields', () => {
    const handlers = renderKeyboardShortcuts();

    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    fireEvent.keyDown(window, { key: 'y', ctrlKey: true });

    expect(handlers.onUndo).toHaveBeenCalledTimes(1);
    expect(handlers.onRedo).toHaveBeenCalledTimes(1);
  });

  it('keeps native undo and redo inside single-line inputs', () => {
    const handlers = renderKeyboardShortcuts();
    const input = document.createElement('input');
    input.type = 'text';
    document.body.append(input);
    input.focus();

    fireEvent.keyDown(input, { key: 'z', ctrlKey: true });
    fireEvent.keyDown(input, { key: 'y', ctrlKey: true });

    expect(handlers.onUndo).not.toHaveBeenCalled();
    expect(handlers.onRedo).not.toHaveBeenCalled();

    input.remove();
  });

  it('takes over undo and redo inside the editor textarea', () => {
    const handlers = renderKeyboardShortcuts();
    const textarea = document.createElement('textarea');
    document.body.append(textarea);

    expect(fireEvent.keyDown(textarea, { key: 'z', ctrlKey: true })).toBe(false);
    expect(fireEvent.keyDown(textarea, { key: 'Z', ctrlKey: true, shiftKey: true })).toBe(false);

    expect(handlers.onUndo).toHaveBeenCalledTimes(1);
    expect(handlers.onRedo).toHaveBeenCalledTimes(1);

    textarea.remove();
  });

  it('runs find and replace shortcuts', () => {
    const handlers = renderKeyboardShortcuts();

    fireEvent.keyDown(window, { key: 'f', ctrlKey: true });
    fireEvent.keyDown(window, { key: 'h', ctrlKey: true });

    expect(handlers.onFind).toHaveBeenCalledTimes(1);
    expect(handlers.onReplace).toHaveBeenCalledTimes(1);
  });
});
