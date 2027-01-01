import { expect, it } from 'vitest';
import type { RecordedAction, TimelineStep } from '../types';
import { collectRecipeActions, describeAction, readRecipes } from './recipes';

const convert: RecordedAction = { type: 'convert', id: 'to-simplified' };
const transform: RecordedAction = { type: 'transform', id: 'remove-empty-lines' };
const replace: RecordedAction = { type: 'replace', find: 'English:', replace: 'x', options: { wholeWord: true } };
const step: TimelineStep = {
  id: 'a',
  kind: 'action',
  label: '整理',
  text: '',
  updatedAt: 0,
  actions: [convert, transform],
};

it('collects expanded actions in order, skips edits and ignores redo', () => {
  for (const boundary of [
    { kind: 'origin' },
    { kind: 'edit', label: '粘贴' },
    { label: '清空', actions: undefined },
    { label: '旧记录', actions: undefined },
  ] as const) {
    expect(
      collectRecipeActions(
        [
          step,
          { ...step, ...boundary },
          step,
          { ...step, kind: 'edit', label: '编辑' },
          { ...step, actions: [replace] },
          step,
        ],
        4,
      ),
    ).toEqual([convert, transform, replace]);
  }
});

it('describes action parameters and truncates search and replacement independently', () => {
  expect(describeAction(convert)).toBe('转为简体');
  expect(describeAction(transform)).toBe('去除空行');
  expect(describeAction({ type: 'transform', id: 'apply-custom-punctuation', punctuation: '。' })).toBe(
    '添加句末符号 “。”',
  );
  expect(describeAction({ type: 'transform', id: 'to-full-width' })).toBe('转为全角');
  expect(describeAction({ type: 'transform', id: 'to-half-width' })).toBe('转为半角');
  expect(describeAction(replace)).toBe('替换 “English:” 为 “x”');
  expect(describeAction({ ...replace, replace: '', options: { useRegex: true } })).toBe('删除 “English:”（正则）');
  const word = 'a'.repeat(19);
  expect(describeAction({ ...replace, find: word + '\r\nb', replace: word + '\nx' })).toBe(
    `替换 “${word}↵…” 为 “${word}↵…”`,
  );
});

it('upgrades legacy width actions when reading recipes', () => {
  const legacy = (widthMode: string) => ({ type: 'transform', id: 'toggle-width', widthMode });
  expect(readRecipes([{ id: 'a', name: '整理', actions: [legacy('full'), convert, legacy('half')] }])).toEqual([
    {
      id: 'a',
      name: '整理',
      actions: [{ type: 'transform', id: 'to-full-width' }, convert, { type: 'transform', id: 'to-half-width' }],
    },
  ]);
});

it('drops malformed recipes and duplicate ids while preserving valid entries up to the limit', () => {
  const valid = { id: 'a', name: '整理', actions: [convert, transform, replace] };
  const invalid = [
    null,
    {},
    { ...convert, id: 'bad' },
    { ...transform, id: 'to-traditional' },
    { ...transform, id: 'constructor' },
    { ...transform, id: 'apply-custom-punctuation', punctuation: ' ' },
    { ...transform, id: 'toggle-width' },
    { ...transform, id: 'toggle-width', widthMode: 'auto' },
    { ...replace, find: '' },
    { ...replace, options: { useRegex: 1 } },
    { ...replace, options: null },
  ];
  expect(readRecipes({})).toEqual([]);
  expect(
    readRecipes([
      null,
      {},
      { ...valid, id: '' },
      { ...valid, name: ' ' },
      { ...valid, name: 'x'.repeat(21) },
      { ...valid, actions: [] },
      { ...valid, actions: Array(31).fill(convert) },
      ...invalid.map((item) => ({ ...valid, actions: [convert, item] })),
      { ...valid, name: ' 整理 ' },
      valid,
    ]),
  ).toEqual([valid]);
  expect(readRecipes(Array.from({ length: 21 }, (_, i) => ({ ...valid, id: String(i) })))).toHaveLength(20);
});
