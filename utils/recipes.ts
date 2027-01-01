import { RECIPE_MAX_COUNT, RECIPE_MAX_ACTIONS, RECIPE_MAX_NAME_LENGTH } from '../config/recipeConfig';
import { TEXT_ACTION_LABELS } from '../config/textActions';
import { REPLACE_MAX_PATTERN_LENGTH, REPLACE_MAX_REPLACEMENT_LENGTH } from '../config/textSearchConfig';
import { TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH } from '../config/textTransformConfig';
import type { Recipe, RecordedAction, TimelineStep } from '../types';
import { TEXT_LINE_BREAK } from './textPunctuation';

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isAction(value: unknown): value is RecordedAction {
  if (!isObject(value)) return false;
  const { type, id, punctuation, find, replace, options } = value;
  if (type === 'replace') {
    return (
      typeof find === 'string' &&
      find.length > 0 &&
      find.length <= REPLACE_MAX_PATTERN_LENGTH &&
      typeof replace === 'string' &&
      replace.length <= REPLACE_MAX_REPLACEMENT_LENGTH &&
      isObject(options) &&
      Object.entries(options).every(
        ([key, flag]) => ['caseSensitive', 'wholeWord', 'useRegex'].includes(key) && typeof flag === 'boolean',
      )
    );
  }
  if (id === 'to-traditional' || id === 'to-simplified') return type === 'convert';
  if (type !== 'transform' || typeof id !== 'string' || !Object.hasOwn(TEXT_ACTION_LABELS, id)) return false;
  if (id === 'apply-custom-punctuation')
    return (
      typeof punctuation === 'string' &&
      !!punctuation.trim() &&
      punctuation.length <= TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH
    );
  return punctuation === undefined;
}

export function isActionList(value: unknown): value is RecordedAction[] {
  return Array.isArray(value) && value.length > 0 && value.length <= RECIPE_MAX_ACTIONS && value.every(isAction);
}

// 旧版把全角、半角存为同一个操作，用 widthMode 区分方向。
function upgradeAction(value: unknown): unknown {
  if (!isObject(value) || value.id !== 'toggle-width') return value;
  const { widthMode, ...action } = value;
  if (widthMode !== 'full' && widthMode !== 'half') return value;
  return { ...action, id: widthMode === 'full' ? 'to-full-width' : 'to-half-width' };
}

export function readActionList(value: unknown): RecordedAction[] | null {
  const actions: unknown = Array.isArray(value) ? value.map(upgradeAction) : null;
  return isActionList(actions) ? actions : null;
}

export function readRecipes(value: unknown): Recipe[] {
  const recipes: Recipe[] = [];
  if (!Array.isArray(value)) return recipes;
  for (const entry of value) {
    if (!isObject(entry)) continue;
    const { id, name } = entry;
    const actions = readActionList(entry.actions);
    if (
      typeof id !== 'string' ||
      !id.trim() ||
      recipes.some((recipe) => recipe.id === id) ||
      typeof name !== 'string' ||
      !name.trim() ||
      name.trim().length > RECIPE_MAX_NAME_LENGTH ||
      !actions
    )
      continue;
    recipes.push({ id, name: name.trim(), actions });
    if (recipes.length === RECIPE_MAX_COUNT) break;
  }
  return recipes;
}

export function collectRecipeActions(steps: readonly TimelineStep[], cursor: number): RecordedAction[] {
  const groups: RecordedAction[][] = [];
  for (let i = cursor; i >= 0; i--) {
    const step = steps[i];
    if (step.kind === 'origin' || step.label === '粘贴') break;
    if (step.kind === 'edit') continue;
    if (!step.actions?.length) break;
    groups.push(step.actions);
  }
  return groups.reverse().flat();
}

function excerpt(text: string) {
  const chars = Array.from(text.split(TEXT_LINE_BREAK).join('↵'));
  return chars.length > 20 ? chars.slice(0, 20).join('') + '…' : chars.join('');
}

export function describeAction(action: RecordedAction): string {
  if (action.type === 'replace') {
    const find = excerpt(action.find);
    const label = action.replace ? `替换 “${find}” 为 “${excerpt(action.replace)}”` : `删除 “${find}”`;
    return label + (action.options.useRegex ? '（正则）' : '');
  }
  if (action.id === 'apply-custom-punctuation') return `${TEXT_ACTION_LABELS[action.id]} “${action.punctuation}”`;
  return TEXT_ACTION_LABELS[action.id];
}
