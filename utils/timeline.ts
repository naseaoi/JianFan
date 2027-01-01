import type { TimelineStep } from '../types';
import { readActionList } from './recipes';

export interface Timeline {
  steps: TimelineStep[];
  cursor: number;
}

const MAX_STEPS = 200;
export const MAX_CHARS = 30_000_000;

export function trimTimeline({ steps, cursor }: Timeline): Timeline {
  let start = Math.max(0, steps.length - MAX_STEPS);
  let chars = 0;
  for (let i = steps.length - 1; i >= start; i--) {
    chars += steps[i].text.length;
    if (chars > MAX_CHARS && i < steps.length - 2) {
      start = i + 1;
      break;
    }
  }
  return { steps: start ? steps.slice(start) : steps, cursor: Math.max(0, cursor - start) };
}

export function appendStep(timeline: Timeline, step: TimelineStep): Timeline {
  const { steps, cursor } = timeline;
  const current = steps[cursor];
  if (step.text === current.text) return timeline;
  if (
    cursor === steps.length - 1 &&
    current.kind === 'edit' &&
    current.label === '编辑' &&
    step.kind === 'edit' &&
    step.label === '编辑' &&
    step.updatedAt >= current.updatedAt &&
    step.updatedAt - current.updatedAt < 1000
  ) {
    // 历史存储以 id 和时间区分文本，同一毫秒内的改动也要得到新的时间。
    const updatedAt = Math.max(step.updatedAt, current.updatedAt + 1);
    return trimTimeline({ steps: [...steps.slice(0, cursor), { ...step, id: current.id, updatedAt }], cursor });
  }
  return trimTimeline({ steps: [...steps.slice(0, cursor + 1), step], cursor: cursor + 1 });
}

export function readTimeline(value: unknown): Timeline | null {
  if (!value || typeof value !== 'object') return null;
  const { steps, cursor } = value as Partial<Timeline>;
  if (
    !Array.isArray(steps) ||
    typeof cursor !== 'number' ||
    !Number.isInteger(cursor) ||
    cursor < 0 ||
    cursor >= steps.length
  )
    return null;
  const snapshots: TimelineStep[] = [];
  const ids = new Set<string>();
  for (const step of steps) {
    if (
      !step ||
      typeof step.id !== 'string' ||
      !step.id ||
      ids.has(step.id) ||
      !['origin', 'edit', 'action'].includes(step.kind) ||
      typeof step.label !== 'string' ||
      (step.detail !== undefined && typeof step.detail !== 'string') ||
      typeof step.text !== 'string' ||
      !Number.isFinite(step.updatedAt)
    )
      return null;
    ids.add(step.id);
    const { actions: storedActions, ...snapshot } = step;
    const actions = step.kind === 'action' ? readActionList(storedActions) : null;
    snapshots.push(actions ? { ...snapshot, actions } : snapshot);
  }
  return trimTimeline({ steps: snapshots, cursor });
}
