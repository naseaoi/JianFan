import type { TextTransformAction } from '../workers/textTransformMessages';

export const CLEANUP_ACTIONS = [
  'remove-parentheses',
  'remove-chinese-lines',
  'remove-empty-lines',
  'remove-number-prefixes',
  'remove-end-punctuation',
] as const satisfies readonly TextTransformAction[];

export type CleanupAction = (typeof CLEANUP_ACTIONS)[number];
export type ConvertAction = 'to-traditional' | 'to-simplified';
export type TextActionId = TextTransformAction | ConvertAction;

export const TEXT_ACTION_LABELS: Record<TextActionId, string> = {
  'to-traditional': '转为繁体',
  'to-simplified': '转为简体',
  'auto-wrap-lines': '自动换行',
  'to-full-width': '转为全角',
  'to-half-width': '转为半角',
  'remove-parentheses': '去除括号',
  'remove-chinese-lines': '去除中文行',
  'remove-empty-lines': '去除空行',
  'remove-number-prefixes': '去除数字前缀',
  'remove-end-punctuation': '去除句末符号',
  'apply-custom-punctuation': '添加句末符号',
};
