import type { Recipe, RecordedAction } from '../types';
import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { HIGHLIGHT_BRACKET_OPTIONS } from '../utils/highlightBracketSettings';
import { useTextActions } from './useTextActions';

function setup(initial = '汉语', bracketPairs = HIGHLIGHT_BRACKET_OPTIONS.slice()) {
  const params = {
    bracketPairs,
    punctuation: '!',
    convert: vi.fn().mockResolvedValue('漢語'),
    preload: vi.fn(),
    notify: vi.fn(),
    commit: vi.fn().mockReturnValue(true),
  };
  return { ...params, ...renderHook((text: string) => useTextActions({ text, ...params }), { initialProps: initial }) };
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('disables conversion immediately but delays progress until 300ms', async () => {
  vi.useFakeTimers();
  const { result, preload, commit, notify, convert } = setup();
  result.current.preloadConversion('to-simplified');
  expect(preload).toHaveBeenCalledWith('tw');
  act(() => result.current.runAction('to-traditional'));
  expect(convert).toHaveBeenCalledWith('cn', '汉语');
  expect(result.current.convertingAction).toBe('to-traditional');
  act(() => vi.advanceTimersByTime(299));
  expect(result.current.progressAction).toBeNull();
  act(() => vi.advanceTimersByTime(1));
  expect(result.current.progressAction).toBe('to-traditional');
  await act(async () => {});
  expect(result.current.progressAction).toBeNull();
  expect(result.current.convertingAction).toBeNull();
  expect(commit).toHaveBeenCalledWith({
    actions: [{ type: 'convert', id: 'to-traditional' }],
    label: '转为繁体',
    text: '漢語',
  });
  expect(notify).not.toHaveBeenCalled();
});

it('cancels stale conversions and fast conversion progress', async () => {
  vi.useFakeTimers();
  const { result, rerender, notify, commit } = setup();
  act(() => result.current.runAction('to-traditional'));
  rerender('changed');
  await act(async () => {});
  act(() => vi.advanceTimersByTime(300));
  expect(result.current.progressAction).toBeNull();
  expect(commit).not.toHaveBeenCalled();
  expect(notify).toHaveBeenCalledWith('文本已变化，本次处理已取消', 'info');
});

it('commits labels, counts and replacements silently', async () => {
  const { result, notify, commit } = setup('a(x)\n中\n文');
  result.current.runAction('remove-parentheses');
  expect(commit).toHaveBeenLastCalledWith({
    actions: [{ type: 'transform', id: 'remove-parentheses' }],
    label: '去除括号',
    text: 'a\n中\n文',
    detail: '1 处',
  });
  result.current.runAction('remove-chinese-lines');
  expect(commit).toHaveBeenLastCalledWith({
    actions: [{ type: 'transform', id: 'remove-chinese-lines' }],
    label: '去除中文行',
    text: 'a(x)',
    detail: '2 行',
  });
  result.current.runAction('toggle-width');
  expect(commit).toHaveBeenLastCalledWith(
    expect.objectContaining({
      label: '转为全角',
      actions: [{ type: 'transform', id: 'toggle-width', widthMode: 'full' }],
    }),
  );
  result.current.runAction('apply-custom-punctuation');
  expect(commit).toHaveBeenLastCalledWith(
    expect.objectContaining({ actions: [{ type: 'transform', id: 'apply-custom-punctuation', punctuation: '!' }] }),
  );
  result.current.clearText();
  expect(commit).toHaveBeenLastCalledWith({ label: '清空', text: '' });
  await act(async () => result.current.replaceAll('a', 'b', {}));
  expect(commit).toHaveBeenLastCalledWith({
    actions: [{ type: 'replace', find: 'a', replace: 'b', options: {} }],
    label: '替换',
    text: 'b(x)\n中\n文',
    detail: '1 处',
  });
  expect(notify).not.toHaveBeenCalled();
});

it('notifies unchanged results, missing matches and failures', async () => {
  const { result, notify, commit, convert } = setup();
  commit.mockReturnValue(false);
  result.current.runAction('remove-empty-lines');
  expect(notify).toHaveBeenLastCalledWith('内容无变化', 'info');
  await act(async () => result.current.replaceAll('missing', 'b', {}));
  expect(notify).toHaveBeenLastCalledWith('未找到匹配内容', 'info');
  convert.mockRejectedValue(new Error());
  await act(async () => result.current.runAction('to-simplified'));
  expect(notify).toHaveBeenLastCalledWith('转换功能不可用', 'error');
});

it('returns clipboard success without a toast and reports failure', async () => {
  const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error());
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  const { result, notify } = setup();
  expect(await result.current.copy()).toBe(true);
  expect(notify).not.toHaveBeenCalled();
  expect(await result.current.copy()).toBe(false);
  expect(notify).toHaveBeenCalledWith('复制失败', 'error');
});

it('preserves worker counts and reports processing timeouts', async () => {
  vi.useFakeTimers();
  const worker = { postMessage: vi.fn(), terminate: vi.fn(), onmessage: vi.fn() };
  vi.stubGlobal(
    'Worker',
    vi.fn(function () {
      return worker;
    }),
  );
  const { result, commit, notify } = setup('a'.repeat(120_000));
  result.current.runAction('remove-number-prefixes');
  worker.onmessage({ data: { requestId: 1, text: 'done', count: 42 } });
  await Promise.resolve();
  expect(commit).toHaveBeenCalledWith({
    actions: [{ type: 'transform', id: 'remove-number-prefixes' }],
    label: '去除数字前缀',
    text: 'done',
    detail: '42 处',
  });
  result.current.runAction('remove-empty-lines');
  await vi.advanceTimersByTimeAsync(5000);
  expect(notify).toHaveBeenCalledWith('文本处理超时，操作已取消', 'error');
});

const convertStep: RecordedAction = { type: 'convert', id: 'to-traditional' };
const wrap: RecordedAction = { type: 'transform', id: 'auto-wrap-lines' };
const recipe = (...actions: RecordedAction[]): Recipe => ({ id: 'r', name: '整理', actions });

it('continues after misses and unchanged steps, using recorded parameters and current brackets', async () => {
  const { result, commit, notify, convert } = setup('a(x)【y】', HIGHLIGHT_BRACKET_OPTIONS.slice(0, 1));
  const input = recipe(
    wrap,
    { type: 'replace', find: 'A', replace: 'b', options: { caseSensitive: true } },
    { type: 'transform', id: 'remove-parentheses' },
    { type: 'transform', id: 'apply-custom-punctuation', punctuation: '。' },
    convertStep,
    { type: 'transform', id: 'toggle-width', widthMode: 'half' },
    { type: 'replace', find: 'a', replace: 'z', options: {} },
  );
  convert.mockResolvedValue('Ａb。');
  await act(async () => result.current.runRecipe(input));
  expect(convert).toHaveBeenCalledWith('cn', 'a【y】。');
  expect(commit).toHaveBeenCalledTimes(1);
  expect(commit).toHaveBeenCalledWith({ label: '整理', detail: '7 步', actions: input.actions, text: 'zb.' });
  expect(notify).not.toHaveBeenCalled();
});

it('abandons intermediate output on conversion failure and releases the lock', async () => {
  const { result, convert, notify, commit } = setup('a,b');
  convert.mockResolvedValue(null);
  await act(async () => result.current.runRecipe(recipe(wrap, convertStep, convertStep)));
  expect(convert).toHaveBeenCalledExactlyOnceWith('cn', 'a,\nb');
  expect(commit).not.toHaveBeenCalled();
  expect(notify).toHaveBeenCalledWith('「整理」第 2 步失败：转换功能不可用', 'error');
  expect(result.current.runningRecipeId).toBeNull();
  await act(async () =>
    result.current.runRecipe(
      recipe(wrap, { type: 'transform', id: 'apply-custom-punctuation', punctuation: 'x'.repeat(21) }),
    ),
  );
  expect(notify).toHaveBeenLastCalledWith('「整理」第 2 步失败：句末符号不能超过 20 字符', 'error');
  expect(commit).not.toHaveBeenCalled();
});

it('ignores concurrent runs and cancels when text changes during conversion', async () => {
  const { result, convert, notify, commit, rerender } = setup();
  act(() => {
    result.current.runRecipe(recipe(convertStep, wrap));
    result.current.runRecipe(recipe(convertStep));
  });
  expect(result.current.runningRecipeId).toBe('r');
  rerender('编辑');
  await act(async () => {});
  expect(convert).toHaveBeenCalledTimes(1);
  expect(commit).not.toHaveBeenCalled();
  expect(notify).toHaveBeenCalledExactlyOnceWith('文本已变化，本次处理已取消', 'info');
  expect(result.current.runningRecipeId).toBeNull();
});

it('reports unchanged final output without writing a step', async () => {
  const { result, commit, notify } = setup('a');
  await act(async () =>
    result.current.runRecipe(
      recipe(
        { type: 'transform', id: 'toggle-width', widthMode: 'full' },
        { type: 'transform', id: 'toggle-width', widthMode: 'half' },
      ),
    ),
  );
  expect(commit).not.toHaveBeenCalled();
  expect(notify).toHaveBeenCalledExactlyOnceWith('内容无变化', 'info');
});
