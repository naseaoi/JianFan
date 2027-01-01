import { useEffect, useRef, useState } from 'react';
import { TEXT_ACTION_LABELS, type ConvertAction, type TextActionId } from '../config/textActions';
import type { HighlightBracketPair, Notify } from '../types';
import type { FindReplaceOptions } from '../utils/textTransforms';
import type { TextTransformResult } from '../workers/executeTextTransform';
import { runFindReplaceTask } from '../workers/runFindReplaceTask';
import { runTextTransformTask } from '../workers/runTextTransformTask';

interface UseTextActionsParams {
  text: string;
  bracketPairs: readonly HighlightBracketPair[];
  punctuation: string;
  commit: (step: { label: string; detail?: string; text: string }) => boolean;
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
  const currentText = useRef(text);
  currentText.current = text;
  const conversion = useRef(0);
  const replacement = useRef(0);
  const transform = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const [convertingAction, setConverting] = useState<ConvertAction | null>(null);
  const [progressAction, setProgress] = useState<ConvertAction | null>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function stale(id: number, latest: number) {
    if (id === latest && currentText.current === text) return false;
    notify('文本已变化，本次处理已取消', 'info');
    return true;
  }

  function apply(label: string, text: string, detail?: string) {
    if (!commit({ label, text, detail })) notify('内容无变化', 'info');
  }

  async function runConversion(action: ConvertAction) {
    if (!text.trim()) return notify('请输入文本后再转换', 'info');
    const id = ++conversion.current;
    window.clearTimeout(timer.current);
    setConverting(action);
    setProgress(null);
    timer.current = window.setTimeout(() => setProgress(action), 300);
    try {
      const result = await convert(direction(action), text);
      if (stale(id, conversion.current)) return;
      if (result === null) return notify('转换功能不可用', 'error');
      apply(TEXT_ACTION_LABELS[action], result);
    } catch {
      if (id === conversion.current) notify('转换功能不可用', 'error');
    } finally {
      if (id === conversion.current) {
        window.clearTimeout(timer.current);
        setConverting(null);
        setProgress(null);
      }
    }
  }

  function runAction(action: TextActionId): void {
    if (action === 'to-traditional' || action === 'to-simplified') {
      void runConversion(action);
      return;
    }
    if (action === 'apply-custom-punctuation' && !punctuation.trim()) return notify('请输入有效的句末符号', 'info');
    const id = ++transform.current;
    const finish = (result: TextTransformResult) => {
      if (stale(id, transform.current)) return;
      if (result.error) return notify(result.error, 'error');
      const label = result.mode ? (result.mode === 'full' ? '转为全角' : '转为半角') : TEXT_ACTION_LABELS[action];
      const unit = action === 'remove-chinese-lines' || action === 'remove-empty-lines' ? '行' : '处';
      apply(label, result.text, result.count === undefined ? undefined : `${result.count} ${unit}`);
    };
    const options =
      action === 'remove-parentheses' ? { bracketPairs } : action === 'apply-custom-punctuation' ? { punctuation } : {};
    const task = runTextTransformTask(action, text, options);
    if (task instanceof Promise) void task.then(finish, () => notify('文本处理功能运行失败', 'error'));
    else finish(task);
  }

  function replaceAll(find: string, replace: string, options: FindReplaceOptions): void {
    if (!find) return notify('请输入查找内容', 'info');
    if (!text) return notify('文本内容为空', 'info');
    const id = ++replacement.current;
    void runFindReplaceTask(text, find, replace, options).then(
      (result) => {
        if (stale(id, replacement.current)) return;
        if (result.error) return notify(result.error, 'error');
        if (!result.matchCount) return notify('未找到匹配内容', 'info');
        apply('替换', result.text, `${result.matchCount} 处`);
      },
      () => notify('替换功能运行失败', 'error'),
    );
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
    replaceAll,
    copy,
    clearText: () => apply('清空', ''),
    preloadConversion: (id: ConvertAction) => preload(direction(id)),
    convertingAction,
    progressAction,
  };
}
