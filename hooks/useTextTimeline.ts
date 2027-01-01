import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { EditSource, TimelineStep } from '../types';
import { deletePersistentValue, readPersistentValue } from '../utils/persistentStore';
import { readStorageItem } from '../utils/safeStorage';
import { appendStep, readTimeline, trimTimeline, type Timeline } from '../utils/timeline';
import { readStoredTimeline, writeStoredTimeline } from '../utils/timelineStore';

interface TimelineParams {
  text: string;
  setText: (text: string) => void;
  isTextHydrated: boolean;
}

type ActionStep = Pick<TimelineStep, 'label' | 'detail' | 'text' | 'actions'>;

function makeStep(kind: TimelineStep['kind'], data: ActionStep): TimelineStep {
  const id = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  return { id, kind, ...data, updatedAt: Date.now() };
}

function origin(text: string): Timeline {
  return { steps: [makeStep('origin', { text, label: text ? '原文' : '空白' })], cursor: 0 };
}

function localHistory(): unknown {
  try {
    return JSON.parse(readStorageItem('savedHistory') ?? 'null');
  } catch {
    return null;
  }
}

async function restore(): Promise<Timeline | TimelineStep[] | null> {
  const stored = await readStoredTimeline();
  if (stored !== undefined) {
    const timeline = readTimeline(stored);
    if (!timeline) throw new Error('Stored timeline is unreadable');
    return timeline;
  }
  const legacy = (await readPersistentValue('saved-history')) ?? localHistory();
  if (!Array.isArray(legacy)) return null;
  return legacy
    .filter((text): text is string => typeof text === 'string')
    .map((text) => makeStep('action', { label: '旧记录', text }));
}

function reconcile(saved: Timeline | TimelineStep[] | null, pending: Timeline): Timeline {
  if (!saved || pending.steps[0].kind !== 'origin') return pending;
  if (Array.isArray(saved)) {
    return trimTimeline({ steps: [...saved, ...pending.steps], cursor: saved.length + pending.cursor });
  }
  const [initial, ...changes] = pending.steps;
  const current = saved.steps[saved.cursor];
  if (!changes.length && current.text === initial.text) return saved;
  const steps = saved.steps.slice(0, saved.cursor + 1);
  // An empty placeholder before text hydration is not a user edit.
  if (initial.text !== current.text && (initial.text || !changes.length || pending.cursor === 0)) {
    steps.push(makeStep('edit', { label: '编辑', text: initial.text }));
  }
  return trimTimeline({ steps: [...steps, ...changes], cursor: steps.length - 1 + pending.cursor });
}

export function useTextTimeline({ text, setText, isTextHydrated }: TimelineParams) {
  const [timeline, setTimeline] = useState(() => origin(text));
  const latest = useRef(timeline);
  const cleared = useRef(false);
  const [ready, setReady] = useState(false);
  const writable = useRef(true);
  const cleaned = useRef(false);
  // 恢复只能合并一次：热更新会重跑 effect，再次合并会让步骤重复。
  const restored = useRef(false);

  const update = useCallback((next: Timeline) => {
    latest.current = next;
    setTimeline(next);
  }, []);

  useLayoutEffect(() => {
    if (!ready && !cleared.current && latest.current.steps.length === 1 && latest.current.steps[0].text !== text) {
      update(origin(text));
    }
  }, [ready, text, update]);

  useEffect(() => {
    if (!isTextHydrated || restored.current) return;
    let cancelled = false;
    void restore().then(
      (saved) => {
        if (cancelled) return;
        restored.current = true;
        if (!cleared.current) update(reconcile(saved, latest.current));
        setReady(true);
      },
      () => {
        if (cancelled) return;
        restored.current = true;
        // A failed read must never be followed by overwriting the unread timeline.
        writable.current = false;
        setReady(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [isTextHydrated, update]);

  useEffect(() => {
    if (!ready || !writable.current) return;
    let idle: number | undefined;
    let fallback: number | undefined;
    const save = async () => {
      try {
        await writeStoredTimeline(timeline);
        if (cleaned.current) return;
        await deletePersistentValue('saved-history');
        for (const key of [
          'savedHistory',
          'savedRedoHistory',
          'historyStorageMode',
          'historyLimit',
          'historyMaxChars',
        ]) {
          localStorage.removeItem(key);
        }
        cleaned.current = true;
      } catch {
        // Keep the in-memory timeline and retry on the next change.
      }
    };
    const timer = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === 'function') {
        idle = window.requestIdleCallback(() => void save(), { timeout: 1000 });
      } else fallback = window.setTimeout(() => void save(), 0);
    }, 450);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(fallback);
      if (idle !== undefined) window.cancelIdleCallback?.(idle);
    };
  }, [ready, timeline]);

  const append = useCallback(
    (step: TimelineStep) => {
      const next = appendStep(latest.current, step);
      if (next === latest.current) return false;
      update(next);
      setText(step.text);
      return true;
    },
    [setText, update],
  );

  const edit = useCallback(
    (text: string, source: EditSource) => {
      append(makeStep('edit', { label: source === 'paste' ? '粘贴' : '编辑', text }));
    },
    [append],
  );
  const commit = useCallback((data: ActionStep) => append(makeStep('action', data)), [append]);
  const goTo = useCallback(
    (index: number) => {
      const { steps, cursor } = latest.current;
      if (!Number.isInteger(index) || !steps[index] || cursor === index) return;
      update({ steps, cursor: index });
      setText(steps[index].text);
    },
    [setText, update],
  );
  const undo = useCallback(() => goTo(latest.current.cursor - 1), [goTo]);
  const redo = useCallback(() => goTo(latest.current.cursor + 1), [goTo]);
  const clear = useCallback(() => {
    cleared.current = true;
    // 用户主动放弃旧历史后，可以覆盖未能读出的记录。
    writable.current = true;
    const { steps, cursor } = latest.current;
    update(origin(steps[cursor].text));
  }, [update]);
  const { steps, cursor } = timeline;
  return {
    steps,
    cursor,
    canUndo: cursor > 0,
    canRedo: cursor < steps.length - 1,
    edit,
    commit,
    goTo,
    undo,
    redo,
    clear,
  };
}
