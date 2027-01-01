import { useTextActions } from './useTextActions';
import type { Recipe } from '../types';
import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MAX_CHARS } from '../utils/timeline';
import { useTextTimeline } from './useTextTimeline';

const store = vi.hoisted(() => ({
  readPersistentValue: vi.fn(),
  deletePersistentValue: vi.fn(),
}));
const timelineStore = vi.hoisted(() => ({ readStoredTimeline: vi.fn(), writeStoredTimeline: vi.fn() }));
vi.mock('../utils/persistentStore', () => store);
vi.mock('../utils/timelineStore', () => timelineStore);
const saved = {
  cursor: 0,
  steps: [{ id: 'saved', kind: 'origin', label: '原文', text: 'old', updatedAt: 0 }],
};
function setup(initial = '', hydrated = true) {
  return renderHook(
    (isTextHydrated: boolean) => {
      const [text, setText] = useState(initial);
      return { text, ...useTextTimeline({ text, setText, isTextHydrated }) };
    },
    { initialProps: hydrated },
  );
}
const flush = () =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(500);
  });
beforeEach(() => {
  vi.useFakeTimers();
  vi.resetAllMocks();
  localStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
});

it('merges typing, separates paste, truncates redo and navigates synchronously', async () => {
  const { result } = setup();
  await flush();
  act(() => {
    result.current.edit('a', 'type');
    result.current.edit('ab', 'type');
    result.current.edit('abc', 'paste');
    result.current.edit('abcd', 'type');
  });
  expect(result.current.steps.map((s) => s.label)).toEqual(['空白', '编辑', '粘贴', '编辑']);
  act(() => {
    result.current.undo();
    result.current.undo();
    result.current.goTo(-1);
  });
  expect(result.current.text).toBe('ab');
  act(() => {
    expect(result.current.commit({ label: 'same', text: 'ab' })).toBe(false);
    result.current.redo();
    result.current.commit({ label: 'action', text: 'new' });
  });
  expect(result.current.canRedo).toBe(false);
  expect(result.current.steps.map((s) => s.text)).toEqual(['', 'ab', 'abc', 'new']);
  act(() => result.current.clear());
  expect(result.current.steps).toMatchObject([{ kind: 'origin', label: '原文', text: 'new' }]);
});

it('waits for hydration and attaches pending edits after restored steps', async () => {
  let resolve!: (value: unknown) => void;
  timelineStore.readStoredTimeline.mockReturnValueOnce(
    new Promise((r) => {
      resolve = r;
    }),
  );
  const { result, rerender } = setup('', false);
  act(() => result.current.edit('a', 'type'));
  expect(timelineStore.readStoredTimeline).not.toHaveBeenCalled();
  rerender(true);
  act(() => result.current.edit('b', 'paste'));
  await flush();
  expect(timelineStore.writeStoredTimeline).not.toHaveBeenCalled();
  await act(async () => resolve(saved));
  expect(result.current.steps.map((s) => s.text)).toEqual(['old', 'a', 'b']);
  expect(result.current.cursor).toBe(2);
});

it('reconciles mismatched text and persists the cursor', async () => {
  timelineStore.readStoredTimeline.mockResolvedValueOnce(saved);
  const { result } = setup('new');
  await flush();
  expect(result.current.steps[1]).toMatchObject({ label: '编辑', text: 'new' });
  expect(result.current.steps[1].id).not.toBe('saved');
  act(() => result.current.undo());
  await flush();
  expect(timelineStore.writeStoredTimeline).toHaveBeenLastCalledWith({
    steps: result.current.steps,
    cursor: 0,
  });
});

it.each([true, false])(
  'migrates history with database precedence %s, removing keys only after successful write',
  async (database) => {
    store.readPersistentValue.mockResolvedValueOnce(database ? ['db'] : undefined);
    timelineStore.writeStoredTimeline.mockRejectedValueOnce(new Error('quota'));
    localStorage.setItem('savedHistory', '["local"]');
    localStorage.setItem('historyLimit', '1');
    const { result } = setup('now');
    await act(async () => {});
    await flush();
    expect(result.current.steps).toMatchObject([{ label: '旧记录', text: database ? 'db' : 'local' }, { text: 'now' }]);
    expect(timelineStore.writeStoredTimeline).toHaveBeenCalledTimes(1);
    expect(store.deletePersistentValue).not.toHaveBeenCalled();
    expect(localStorage.getItem('savedHistory')).not.toBeNull();
    act(() => result.current.edit('later', 'paste'));
    await flush();
    expect(store.deletePersistentValue).toHaveBeenCalledWith('saved-history');
    expect(localStorage.getItem('savedHistory')).toBeNull();
    expect(localStorage.getItem('historyLimit')).toBeNull();
  },
);

it('retains only session steps when storage is unavailable and applies both budgets', async () => {
  timelineStore.readStoredTimeline.mockRejectedValueOnce(new Error());
  const { result } = setup();
  act(() => {
    for (let i = 0; i < 205; i++) result.current.edit(String(i), 'paste');
  });
  expect(result.current.steps).toHaveLength(200);
  act(() => {
    result.current.edit('a'.repeat(MAX_CHARS * 0.6), 'paste');
    result.current.edit('b'.repeat(MAX_CHARS * 0.6), 'paste');
  });
  await flush();
  expect(result.current.steps).toHaveLength(2);
  expect(timelineStore.writeStoredTimeline).not.toHaveBeenCalled();
  expect(localStorage.getItem('savedHistory')).toBeNull();
});

it('keeps an unreadable stored timeline until the user clears history', async () => {
  timelineStore.readStoredTimeline.mockResolvedValueOnce({ ...saved, steps: [{ ...saved.steps[0], text: undefined }] });
  const { result } = setup('now');
  await flush();
  act(() => result.current.edit('later', 'paste'));
  await flush();
  expect(timelineStore.writeStoredTimeline).not.toHaveBeenCalled();
  act(() => result.current.clear());
  await flush();
  expect(timelineStore.writeStoredTimeline).toHaveBeenCalledOnce();
});

it('preserves the redo branch of a matching saved cursor', async () => {
  timelineStore.readStoredTimeline.mockResolvedValueOnce({
    ...saved,
    steps: [...saved.steps, { ...saved.steps[0], id: 'next', text: 'next' }],
  });
  const { result } = setup('old');
  await flush();
  expect(result.current.canRedo).toBe(true);
  act(() => result.current.redo());
  expect(result.current.text).toBe('next');
});

it('keeps the restored text as the origin when hydration changes the initial value', async () => {
  const { result, rerender } = renderHook(
    (text: string) => useTextTimeline({ text, setText: vi.fn(), isTextHydrated: !!text }),
    { initialProps: '' },
  );
  rerender('hydrated');
  await flush();
  expect(result.current.steps).toMatchObject([{ text: 'hydrated', label: '原文', kind: 'origin' }]);
});

it('merges the stored timeline only once when the restore effect runs again', async () => {
  timelineStore.readStoredTimeline.mockImplementation(() => Promise.resolve({ ...saved, steps: [...saved.steps] }));
  const { result, rerender } = setup('old');
  await flush();
  act(() => result.current.edit('old!', 'type'));
  rerender(false);
  rerender(true);
  await flush();
  expect(result.current.steps.map((step) => step.text)).toEqual(['old', 'old!']);
});

it('persists all recipe actions as one step and undoes it after reload', async () => {
  const input: Recipe = {
    id: 'r',
    name: '整理',
    actions: [
      { type: 'transform', id: 'to-full-width' },
      { type: 'transform', id: 'apply-custom-punctuation', punctuation: '。' },
    ],
  };
  const { result, unmount } = renderHook(() => {
    const [text, setText] = useState('a');
    const timeline = useTextTimeline({ text, setText, isTextHydrated: true });
    return useTextActions({
      text,
      commit: timeline.commit,
      convert: vi.fn(),
      preload: vi.fn(),
      notify: vi.fn(),
      bracketPairs: [],
      punctuation: '!',
    });
  });
  await flush();
  await act(async () => result.current.runRecipe(input));
  await flush();
  const stored = timelineStore.writeStoredTimeline.mock.lastCall?.[0];
  expect(stored.steps).toHaveLength(2);
  unmount();
  timelineStore.readStoredTimeline.mockResolvedValueOnce(stored);
  const restored = setup('ａ。').result;
  await flush();
  expect(restored.current.steps[1]).toMatchObject({ label: '整理', detail: '2 步', actions: input.actions });
  act(() => restored.current.undo());
  expect(restored.current.text).toBe('a');
});
