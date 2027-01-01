import React from 'react';
import { TimelineStep } from '../types';

export interface HistoryListProps {
  steps: TimelineStep[];
  cursor: number;
  onGoTo: (index: number) => void;
}

interface GroupedHistoryItem {
  startIndex: number;
  endIndex: number;
  step: TimelineStep;
}

const EDIT_STEP_LABEL = '编辑';
const TITLE_PREVIEW_LENGTH = 120;

function groupTimelineSteps(steps: TimelineStep[]): GroupedHistoryItem[] {
  const groups: GroupedHistoryItem[] = [];

  for (let index = 0; index < steps.length; index += 1) {
    const step = steps[index];
    const previousGroup = groups[groups.length - 1];

    if (step.label === EDIT_STEP_LABEL && previousGroup?.step.label === EDIT_STEP_LABEL) {
      previousGroup.endIndex = index;
      previousGroup.step = step;
    } else {
      groups.push({ startIndex: index, endIndex: index, step });
    }
  }

  return groups.reverse();
}

function formatStepTimestamp(timestamp: number, now: Date): string {
  const date = new Date(timestamp);
  const isSameDay =
    date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();

  if (isSameDay) {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  return `${date.getMonth() + 1}/${date.getDate()}`;
}

const HistoryList: React.FC<HistoryListProps> = ({ steps, cursor, onGoTo }) => {
  const listRef = React.useRef<HTMLOListElement>(null);
  const activeItemRef = React.useRef<HTMLButtonElement>(null);

  const items = React.useMemo(() => groupTimelineSteps(steps), [steps]);

  React.useEffect(() => {
    const list = listRef.current;
    const activeItem = activeItemRef.current;
    if (!list || !activeItem) {
      return;
    }

    const listRect = list.getBoundingClientRect();
    const itemRect = activeItem.getBoundingClientRect();

    if (itemRect.top < listRect.top) {
      list.scrollTop -= listRect.top - itemRect.top;
    } else if (itemRect.bottom > listRect.bottom) {
      list.scrollTop += itemRect.bottom - listRect.bottom;
    }
  }, [cursor, steps]);

  const now = new Date();

  return (
    <ol ref={listRef} className="scroll-thin min-h-0 flex-1 space-y-0.5 overflow-y-auto">
      {items.map((item) => {
        const isCurrent = cursor >= item.startIndex && cursor <= item.endIndex;
        const isAfterCursor = item.startIndex > cursor;
        const metaText = item.step.detail || formatStepTimestamp(item.step.updatedAt, now);

        return (
          <li key={item.step.id}>
            <button
              ref={isCurrent ? activeItemRef : undefined}
              type="button"
              onClick={() => onGoTo(item.endIndex)}
              aria-current={isCurrent ? 'step' : undefined}
              title={item.step.text.slice(0, TITLE_PREVIEW_LENGTH)}
              className={`flex min-h-8 w-full items-center justify-between gap-3 rounded-md px-2 py-1 text-left text-[13px] transition-colors hover:bg-raise hover:text-ink ${
                isCurrent ? 'text-ink' : 'text-dim'
              } ${isAfterCursor ? 'opacity-60' : ''}`}
            >
              <span className="truncate">{item.step.label}</span>
              <span className="flex-shrink-0 tabular-nums text-dim">{metaText}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
};

export default HistoryList;
