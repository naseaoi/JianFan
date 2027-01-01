import { useRef, useState } from 'react';
import { RECIPE_MAX_COUNT, RECIPE_MAX_NAME_LENGTH } from '../config/recipeConfig';
import type { Recipe, RecordedAction } from '../types';
import { isActionList, readRecipes } from '../utils/recipes';
import { readStorageItem, writeStorageItem } from '../utils/safeStorage';

function loadRecipes(): Recipe[] {
  try {
    return readRecipes(JSON.parse(readStorageItem('recipes') ?? '[]'));
  } catch {
    return [];
  }
}

export function useRecipes() {
  const [recipes, setRecipes] = useState(loadRecipes);
  const latest = useRef(recipes);

  function persist(next: Recipe[]) {
    if (!writeStorageItem('recipes', JSON.stringify(next))) return false;
    latest.current = next;
    setRecipes(next);
    return true;
  }

  function saveRecipe({ id, name, actions }: { id?: string; name: string; actions: RecordedAction[] }): boolean {
    name = name.trim();
    if (!name || name.length > RECIPE_MAX_NAME_LENGTH || !isActionList(actions)) return false;
    const current = latest.current;
    if (id === undefined) {
      if (current.length >= RECIPE_MAX_COUNT) return false;
      return persist([...current, { id: crypto.randomUUID(), name, actions }]);
    }
    if (!current.some((recipe) => recipe.id === id)) return false;
    return persist(current.map((recipe) => (recipe.id === id ? { id, name, actions } : recipe)));
  }

  function deleteRecipe(id: string) {
    persist(latest.current.filter((recipe) => recipe.id !== id));
  }

  return { recipes, saveRecipe, deleteRecipe };
}
