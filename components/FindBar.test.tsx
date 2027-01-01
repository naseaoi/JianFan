import React, { useRef, useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FindHighlightState } from '../types';
import { FindReplaceOptions } from '../utils/textTransforms';
import FindBar, { FindBarHandle } from './FindBar';

type ReplaceAllHandler = (find: string, replace: string, options: FindReplaceOptions) => void;
type HighlightChangeHandler = (state: FindHighlightState) => void;

interface HarnessProps {
  currentText?: string;
  initialOpen?: boolean;
  onReplaceAll?: ReplaceAllHandler;
  onHighlightChange?: HighlightChangeHandler;
  handleRef: React.MutableRefObject<FindBarHandle | null>;
}

const FindBarHarness: React.FC<HarnessProps> = ({
  currentText = 'alpha beta alpha',
  initialOpen = false,
  onReplaceAll = vi.fn<ReplaceAllHandler>(),
  onHighlightChange = vi.fn<HighlightChangeHandler>(),
  handleRef,
}) => {
  const [isOpen, setIsOpen] = useState(initialOpen);
  const barRef = useRef<FindBarHandle>(null);

  React.useEffect(() => {
    handleRef.current = barRef.current;
  });

  return (
    <FindBar
      ref={barRef}
      isOpen={isOpen}
      onOpen={() => setIsOpen(true)}
      onClose={() => setIsOpen(false)}
      currentText={currentText}
      onReplaceAll={onReplaceAll}
      onHighlightChange={onHighlightChange}
    />
  );
};

const getLastHighlightState = (
  onHighlightChange: ReturnType<typeof vi.fn<HighlightChangeHandler>>,
): FindHighlightState => {
  const calls = onHighlightChange.mock.calls;
  return calls[calls.length - 1][0];
};

describe('FindBar', () => {
  it('opens via ref, fills selected text, and focuses/selects the target input', () => {
    const handleRef: React.MutableRefObject<FindBarHandle | null> = { current: null };
    render(<FindBarHarness handleRef={handleRef} initialOpen={false} />);

    expect(screen.queryByLabelText('查找内容')).not.toBeInTheDocument();

    act(() => {
      handleRef.current?.open('find', 'beta');
    });

    const findInput = screen.getByLabelText('查找内容') as HTMLInputElement;
    expect(findInput).toHaveValue('beta');
    expect(findInput).toHaveFocus();
    expect(findInput.selectionStart).toBe(0);
    expect(findInput.selectionEnd).toBe(4);

    act(() => {
      handleRef.current?.open('replace', 'alpha');
    });

    const replaceInput = screen.getByLabelText('替换内容') as HTMLInputElement;
    expect(findInput).toHaveValue('alpha');
    expect(replaceInput).toHaveFocus();
  });

  it('navigates matches with buttons and Enter/Shift+Enter while ignoring IME composition', () => {
    vi.useFakeTimers();

    try {
      const handleRef: React.MutableRefObject<FindBarHandle | null> = { current: null };
      const onHighlightChange = vi.fn<HighlightChangeHandler>();
      const onReplaceAll = vi.fn<ReplaceAllHandler>();

      render(
        <FindBarHarness
          handleRef={handleRef}
          initialOpen={true}
          onHighlightChange={onHighlightChange}
          onReplaceAll={onReplaceAll}
        />,
      );

      const findInput = screen.getByLabelText('查找内容');
      expect(screen.queryByText(/\/|无命中/)).not.toBeInTheDocument();

      fireEvent.change(findInput, { target: { value: 'alpha' } });
      act(() => {
        vi.advanceTimersByTime(150);
      });

      expect(screen.getByText('1 / 2')).toBeInTheDocument();
      expect(getLastHighlightState(onHighlightChange).activeMatchIndex).toBe(0);

      fireEvent.click(screen.getByRole('button', { name: '下一个命中' }));
      expect(screen.getByText('2 / 2')).toBeInTheDocument();
      expect(getLastHighlightState(onHighlightChange).activeMatchIndex).toBe(1);

      fireEvent.keyDown(findInput, { key: 'Enter', isComposing: true });
      expect(screen.getByText('2 / 2')).toBeInTheDocument();

      fireEvent.keyDown(findInput, { key: 'Enter', shiftKey: true });
      expect(screen.getByText('1 / 2')).toBeInTheDocument();

      fireEvent.keyDown(findInput, { key: 'Enter' });
      expect(screen.getByText('2 / 2')).toBeInTheDocument();

      fireEvent.change(screen.getByLabelText('替换内容'), { target: { value: 'x' } });
      fireEvent.click(screen.getByRole('button', { name: '区分大小写' }));
      fireEvent.click(screen.getByRole('button', { name: '替换所有匹配项' }));

      expect(onReplaceAll).toHaveBeenCalledWith('alpha', 'x', {
        caseSensitive: true,
        wholeWord: false,
        useRegex: false,
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('clears highlights when closed via Escape and preserves query and options on reopen', () => {
    vi.useFakeTimers();

    try {
      const handleRef: React.MutableRefObject<FindBarHandle | null> = { current: null };
      const onHighlightChange = vi.fn<HighlightChangeHandler>();

      render(<FindBarHarness handleRef={handleRef} initialOpen={true} onHighlightChange={onHighlightChange} />);

      const findInput = screen.getByLabelText('查找内容');
      fireEvent.change(findInput, { target: { value: 'alpha' } });
      fireEvent.click(screen.getByRole('button', { name: '区分大小写' }));
      act(() => {
        vi.advanceTimersByTime(150);
      });

      expect(getLastHighlightState(onHighlightChange).matches).toHaveLength(2);

      fireEvent.keyDown(findInput, { key: 'Escape' });
      expect(screen.queryByLabelText('查找内容')).not.toBeInTheDocument();
      expect(getLastHighlightState(onHighlightChange)).toEqual({
        matches: [],
        activeMatchIndex: -1,
        navigationVersion: 0,
      });

      act(() => {
        handleRef.current?.open('find');
      });

      expect(screen.getByLabelText('查找内容')).toHaveValue('alpha');
      expect(screen.getByRole('button', { name: '区分大小写' })).toHaveAttribute('aria-pressed', 'true');
    } finally {
      vi.useRealTimers();
    }
  });
});
