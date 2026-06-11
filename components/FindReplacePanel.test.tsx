import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FindHighlightState } from '../types';
import FindReplacePanel from './FindReplacePanel';

const renderFindReplacePanel = () => {
  const onFindReplace = vi.fn();
  const onFindHighlightChange = vi.fn();
  let findShortcutHandler: ((selectedText?: string) => void) | null = null;
  let replaceShortcutHandler: ((selectedText?: string) => void) | null = null;

  render(
    <FindReplacePanel
      currentText="alpha beta alpha"
      onFindReplace={onFindReplace}
      onFindHighlightChange={onFindHighlightChange}
      registerFindShortcut={(handler) => {
        findShortcutHandler = handler;
      }}
      registerReplaceShortcut={(handler) => {
        replaceShortcutHandler = handler;
      }}
    />,
  );

  return {
    onFindReplace,
    onFindHighlightChange,
    getFindShortcutHandler: () => findShortcutHandler,
    getReplaceShortcutHandler: () => replaceShortcutHandler,
  };
};

const getLastHighlightState = (onFindHighlightChange: ReturnType<typeof vi.fn>): FindHighlightState => {
  const calls = onFindHighlightChange.mock.calls as Array<[FindHighlightState]>;
  return calls[calls.length - 1][0];
};

describe('FindReplacePanel', () => {
  it('navigates matches and reports the active match', () => {
    vi.useFakeTimers();

    try {
      const { onFindHighlightChange } = renderFindReplacePanel();

      fireEvent.change(screen.getByLabelText('查找内容'), { target: { value: 'alpha' } });
      act(() => {
        vi.advanceTimersByTime(150);
      });

      expect(screen.getByText('第 1 / 2 处')).toBeInTheDocument();
      expect(getLastHighlightState(onFindHighlightChange).activeMatchIndex).toBe(0);

      fireEvent.click(screen.getByRole('button', { name: '下一个命中' }));

      expect(screen.getByText('第 2 / 2 处')).toBeInTheDocument();
      expect(getLastHighlightState(onFindHighlightChange).activeMatchIndex).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('focuses shortcut targets and applies selected text', () => {
    const { getFindShortcutHandler, getReplaceShortcutHandler } = renderFindReplacePanel();
    const findInput = screen.getByLabelText('查找内容');
    const replaceInput = screen.getByLabelText('替换内容');

    act(() => {
      getFindShortcutHandler()?.('beta');
    });
    expect(findInput).toHaveValue('beta');
    expect(findInput).toHaveFocus();

    act(() => {
      getReplaceShortcutHandler()?.('alpha');
    });
    expect(findInput).toHaveValue('alpha');
    expect(replaceInput).toHaveFocus();
  });

  it('replaces all matches with active options', () => {
    vi.useFakeTimers();

    try {
      const { onFindReplace } = renderFindReplacePanel();

      fireEvent.change(screen.getByLabelText('查找内容'), { target: { value: 'alpha' } });
      fireEvent.change(screen.getByLabelText('替换内容'), { target: { value: 'x' } });
      act(() => {
        vi.advanceTimersByTime(150);
      });
      fireEvent.click(screen.getByRole('button', { name: '区分大小写' }));
      fireEvent.click(screen.getByRole('button', { name: '替换所有匹配项' }));

      expect(onFindReplace).toHaveBeenCalledWith('alpha', 'x', {
        caseSensitive: true,
        wholeWord: false,
        useRegex: false,
      });
    } finally {
      vi.useRealTimers();
    }
  });
});
