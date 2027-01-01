import { expect, it } from 'vitest';
import { appendStep, MAX_CHARS, readTimeline, trimTimeline } from './timeline';

const edit = { id: 'a', kind: 'edit', text: 'abc', label: '编辑', updatedAt: 100 } as const;
const timeline = { steps: [edit], cursor: 0 };

it('coalesces only within the edit window and preserves identity', () => {
  expect(appendStep(timeline, edit)).toBe(timeline);
  const next = { ...edit, id: 'b', text: 'abcd', updatedAt: 1099 };
  expect(appendStep(timeline, next).steps).toEqual([{ ...next, id: 'a' }]);
  expect(appendStep(timeline, { ...next, updatedAt: 100 }).steps[0].updatedAt).toBe(101);
  expect(appendStep(timeline, { ...next, updatedAt: 1100 }).steps).toHaveLength(2);
  expect(appendStep({ steps: [edit, next], cursor: 0 }, { ...next, text: 'new' }).steps.map((s) => s.text)).toEqual([
    'abc',
    'new',
  ]);
});

it('drops oldest snapshots while preserving at least the newest two', () => {
  const steps = Array.from({ length: 205 }, (_, i) => ({ ...edit, id: String(i) }));
  expect(trimTimeline({ steps, cursor: 204 })).toEqual({ steps: steps.slice(5), cursor: 199 });
  const large = { ...edit, text: 'a'.repeat(MAX_CHARS * 0.6) };
  expect(trimTimeline({ steps: [edit, large, large], cursor: 2 }).steps).toHaveLength(2);
});

it('validates stored snapshots and cursor', () => {
  expect(readTimeline(timeline)).toEqual(timeline);
  for (const invalid of [{ cursor: -1 }, { cursor: 1 }, { steps: [edit, edit] }, { steps: [{ ...edit, text: 5 }] }]) {
    expect(readTimeline({ ...timeline, ...invalid })).toBeNull();
  }
});

it('discards only invalid actions, retaining other snapshots and cursor', () => {
  const valid = { ...edit, kind: 'action', actions: [{ type: 'convert', id: 'to-traditional' }] };
  const next = { ...valid, id: 'b', text: 'next' };
  const stored = { cursor: 1, steps: [valid, { ...next, actions: [null] }] };
  const restored = readTimeline(stored);
  expect(restored?.cursor).toBe(1);
  expect(restored?.steps[0]).toEqual(valid);
  expect(restored?.steps[1]).not.toHaveProperty('actions');
  expect(restored?.steps[1].text).toBe('next');
});

it('upgrades legacy width actions in stored steps', () => {
  const legacy = { ...edit, kind: 'action', actions: [{ type: 'transform', id: 'toggle-width', widthMode: 'half' }] };
  expect(readTimeline({ cursor: 0, steps: [legacy] })?.steps[0].actions).toEqual([
    { type: 'transform', id: 'to-half-width' },
  ]);
});
