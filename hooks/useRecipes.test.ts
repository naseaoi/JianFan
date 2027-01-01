import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import { useRecipes } from './useRecipes';

const action = { type: 'convert', id: 'to-simplified' } as const;
const draft = { name: ' 整理 ', actions: [action] };
beforeEach(() => localStorage.clear());

it('recovers from malformed storage, saves, updates and deletes by id', () => {
  localStorage.setItem('recipes', '{');
  const { result, unmount } = renderHook(useRecipes);
  expect(result.current.recipes).toEqual([]);
  act(() => expect(result.current.saveRecipe(draft)).toBe(true));
  const [{ id, name }] = result.current.recipes;
  expect(name).toBe('整理');
  const update = { ...draft, id, name: '转换' };
  act(() => expect(result.current.saveRecipe(update)).toBe(true));
  unmount();
  const restored = renderHook(useRecipes).result;
  expect(restored.current.recipes).toEqual([update]);
  act(() => restored.current.deleteRecipe(id));
  expect(restored.current.recipes).toEqual([]);
  expect(localStorage.getItem('recipes')).toBe('[]');
});

it('rejects invalid drafts without changes and allows updating at capacity', () => {
  const { result } = renderHook(useRecipes);
  act(() => {
    for (let i = 0; i < 20; i++) expect(result.current.saveRecipe(draft)).toBe(true);
  });
  const { recipes, saveRecipe } = result.current;
  const id = recipes[0].id;
  const stored = localStorage.getItem('recipes');
  for (const invalid of [
    draft,
    { ...draft, id: 'missing' },
    { ...draft, id, name: ' ' },
    { ...draft, id, name: 'a'.repeat(21) },
    { ...draft, id, actions: [] },
    { ...draft, id, actions: Array(31).fill(action) },
  ])
    expect(saveRecipe(invalid)).toBe(false);
  expect(result.current.recipes).toBe(recipes);
  expect(localStorage.getItem('recipes')).toBe(stored);
  act(() => expect(saveRecipe({ id, name: 'a'.repeat(20), actions: Array(30).fill(action) })).toBe(true));
  expect(result.current.recipes).toHaveLength(20);
});
