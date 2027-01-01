import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TimelineStep } from '../types';
import HistoryList from './HistoryList';

const createStep = (overrides: Partial<TimelineStep> & { id: string; label: string }): TimelineStep => ({
  kind: 'action',
  text: overrides.label,
  updatedAt: new Date(2027, 0, 1, 9, 5).getTime(),
  ...overrides,
});

describe('HistoryList', () => {
  it('renders newest first, merges consecutive edit steps, and goes to the last step in a merged group', () => {
    const onGoTo = vi.fn();
    const steps: TimelineStep[] = [
      createStep({ id: 's0', kind: 'origin', label: '原文', text: 'initial text' }),
      createStep({ id: 's1', kind: 'edit', label: '编辑', text: 'edit 1' }),
      createStep({ id: 's2', kind: 'edit', label: '编辑', text: 'edit 2' }),
      createStep({ id: 's3', kind: 'edit', label: '编辑', text: 'edit 3' }),
      createStep({ id: 's4', kind: 'action', label: '去除空行', detail: '2 处', text: 'cleaned text' }),
      createStep({ id: 's5', kind: 'edit', label: '编辑', text: 'edit 4' }),
    ];

    render(<HistoryList steps={steps} cursor={5} onGoTo={onGoTo} />);

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(4);
    expect(buttons[0]).toHaveTextContent('编辑');
    expect(buttons[1]).toHaveTextContent('去除空行');
    expect(buttons[1]).toHaveTextContent('2 处');
    expect(buttons[2]).toHaveTextContent('编辑');
    expect(buttons[3]).toHaveTextContent('原文');

    fireEvent.click(buttons[2]);
    expect(onGoTo).toHaveBeenCalledWith(3);

    fireEvent.click(buttons[1]);
    expect(onGoTo).toHaveBeenCalledWith(4);
  });

  it('marks merged edit group as current when cursor is on any step inside the group and dims undone steps', () => {
    const onGoTo = vi.fn();
    const steps: TimelineStep[] = [
      createStep({ id: 's0', kind: 'origin', label: '原文', text: 'a'.repeat(150) }),
      createStep({ id: 's1', kind: 'edit', label: '编辑', text: 'edit 1' }),
      createStep({ id: 's2', kind: 'edit', label: '编辑', text: 'edit 2' }),
      createStep({ id: 's3', kind: 'action', label: '转为简体', text: 'converted' }),
    ];

    render(<HistoryList steps={steps} cursor={1} onGoTo={onGoTo} />);

    const buttons = screen.getAllByRole('button');
    // buttons order: [s3 (转为简体), s1..s2 (编辑), s0 (原文)]
    expect(buttons[0]).not.toHaveAttribute('aria-current');
    expect(buttons[0]).toHaveClass('opacity-60');

    expect(buttons[1]).toHaveAttribute('aria-current', 'step');
    expect(buttons[1]).toHaveClass('text-ink');
    expect(buttons[1]).not.toHaveClass('opacity-60');

    expect(buttons[2]).not.toHaveAttribute('aria-current');
    expect(buttons[2]).toHaveClass('text-dim');
    expect(buttons[2]).not.toHaveClass('opacity-60');
    expect(buttons[2]).toHaveAttribute('title', 'a'.repeat(120));
  });

  it('formats same-day timestamps as HH:mm and earlier dates as M/D when detail is absent', () => {
    const now = new Date();
    const todayMorning = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 5).getTime();
    const earlierDate = new Date(now.getFullYear() - 1, 2, 7, 14, 30).getTime();

    const steps: TimelineStep[] = [
      createStep({ id: 's0', kind: 'origin', label: '原文', updatedAt: earlierDate }),
      createStep({ id: 's1', kind: 'edit', label: '编辑', updatedAt: todayMorning }),
    ];

    render(<HistoryList steps={steps} cursor={1} onGoTo={vi.fn()} />);

    const buttons = screen.getAllByRole('button');
    expect(buttons[0]).toHaveTextContent('08:05');
    expect(buttons[1]).toHaveTextContent('3/7');
  });
});
