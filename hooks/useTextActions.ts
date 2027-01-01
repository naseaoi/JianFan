import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { TEXT_ACTION_LABELS, type ConvertAction, type TextActionId } from '../config/textActions';
import type { HighlightBracketPair, Notify, Recipe, RecordedAction, TimelineStep } from '../types';
import { describeAction } from '../utils/recipes';
import type { FindReplaceOptions } from '../utils/textTransforms';
import type { TextTransformResult } from '../workers/executeTextTransform';
import { runFindReplaceTask } from '../workers/runFindReplaceTask';
import { runTextTransformTask } from '../workers/runTextTransformTask';

interface UseTextActionsParams {
  text: string;
  bracketPairs: readonly HighlightBracketPair[];
  punctuation: string;
  commit: (step: Pick<TimelineStep, 'label' | 'detail' | 'text' | 'actions'>) => boolean;
  notify: Notify;
  convert: (from: 'cn' | 'tw', text: string) => Promise<string | null>;
  preload: (from: 'cn' | 'tw') => void;
}

function direction(id: ConvertAction) {
  return id === 'to-traditional' ? 'cn' : 'tw';
}

export function useTextActions({
  text,
  bracketPairs,
  punctuation,
  commit,
  notify,
  convert,
  preload,
}: UseTextActionsParams) {
  const revision = useRef(0);
  useLayoutEffect(() => {
    revision.current++;
  }, [text]);
  const requests = useRef({ convert: 0, replace: 0, transform: 0 });
  const running = useRef(false);
  const [runningRecipeId, setRunningRecipeId] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const [convertingAction, setConverting] = useState<ConvertAction | null>(null);
  const [progressAction, setProgress] = useState<ConvertAction | null>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function stale(version: number, superseded = false) {
    if (!superseded && revision.current === version) return false;
    notify('文本已变化，本次处理已取消', 'info');
    return true;
  }

  function apply(label: string, text: string, actions?: RecordedAction[], detail?: string) {
    if (!commit({ label, text, detail, ...(actions && { actions }) })) notify('内容无变化', 'info');
  }

  function execute(action: RecordedAction, input: string): TextTransformResult | Promise<TextTransformResult> {
    switch (action.type) {
      case 'convert':
        return convert(direction(action.id), input).then((result) =>
          result === null ? { text: input, error: '转换功能不可用' } : { text: result },
        );
      case 'replace':
        return runFindReplaceTask(input, action.find, action.replace, action.options).then(
          ({ text, matchCount, error }) => ({ text, count: matchCount, error }),
        );
      case 'transform':
        return runTextTransformTask(action.id, input, {
          bracketPairs: action.id === 'remove-parentheses' ? bracketPairs : undefined,
          punctuation: action.punctuation,
          widthMode: action.widthMode,
        });
    }
  }

  const failure = { convert: '转换功能不可用', replace: '替换功能运行失败', transform: '文本处理功能运行失败' };

  async function runSingle(action: RecordedAction) {
    const version = revision.current;
    const id = ++requests.current[action.type];
    if (action.type === 'convert') {
      window.clearTimeout(timer.current);
      setConverting(action.id);
      setProgress(null);
      timer.current = window.setTimeout(() => setProgress(action.id), 300);
    }
    let result: TextTransformResult;
    try {
      const task = execute(action, text);
      result = task instanceof Promise ? await task : task;
    } catch {
      result = { text, error: failure[action.type] };
    } finally {
      if (action.type === 'convert' && id === requests.current.convert) {
        window.clearTimeout(timer.current);
        setConverting(null);
        setProgress(null);
      }
    }
    if (stale(version, id !== requests.current[action.type])) return;
    if (result.error) return notify(result.error, 'error');
    if (action.type === 'replace') {
      if (!result.count) return notify('未找到匹配内容', 'info');
      return apply('替换', result.text, [action], `${result.count} 处`);
    }
    if (action.type === 'transform' && result.mode) action.widthMode = result.mode;
    const label = result.mode ? describeAction(action) : TEXT_ACTION_LABELS[action.id];
    const unit = action.id === 'remove-chinese-lines' || action.id === 'remove-empty-lines' ? '行' : '处';
    apply(label, result.text, [action], result.count === undefined ? undefined : `${result.count} ${unit}`);
  }

  function runAction(id: TextActionId): void {
    if (id === 'to-traditional' || id === 'to-simplified') {
      if (!text.trim()) return notify('请输入文本后再转换', 'info');
      void runSingle({ type: 'convert', id });
    } else if (id === 'apply-custom-punctuation') {
      if (!punctuation.trim()) return notify('请输入有效的句末符号', 'info');
      void runSingle({ type: 'transform', id, punctuation });
    } else {
      void runSingle({ type: 'transform', id });
    }
  }

  function replaceAll(find: string, replace: string, options: FindReplaceOptions): void {
    if (!find) return notify('请输入查找内容', 'info');
    if (!text) return notify('文本内容为空', 'info');
    void runSingle({ type: 'replace', find, replace, options });
  }

  async function executeRecipe(recipe: Recipe) {
    const version = revision.current;
    let output = text;
    try {
      for (const [index, action] of recipe.actions.entries()) {
        let result: TextTransformResult;
        try {
          result = await execute(action, output);
        } catch (error) {
          result = { text: output, error: (error instanceof Error && error.message) || failure[action.type] };
        }
        if (stale(version)) return;
        if (result.error) return notify(`「${recipe.name}」第 ${index + 1} 步失败：${result.error}`, 'error');
        output = result.text;
      }
      if (output === text) return notify('内容无变化', 'info');
      apply(recipe.name, output, recipe.actions, `${recipe.actions.length} 步`);
    } finally {
      running.current = false;
      setRunningRecipeId(null);
    }
  }

  function runRecipe(recipe: Recipe): void {
    if (running.current) return;
    running.current = true;
    setRunningRecipeId(recipe.id);
    void executeRecipe(recipe);
  }

  async function copy(): Promise<boolean> {
    if (!text) {
      notify('内容为空', 'info');
      return false;
    }
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      notify('复制失败', 'error');
      return false;
    }
  }

  return {
    runAction,
    runRecipe,
    runningRecipeId,
    replaceAll,
    copy,
    clearText: () => apply('清空', ''),
    preloadConversion: (id: ConvertAction) => preload(direction(id)),
    convertingAction,
    progressAction,
  };
}
