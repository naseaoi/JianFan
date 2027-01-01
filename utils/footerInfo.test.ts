import { beforeEach, expect, it } from 'vitest';
import { formatFooterInfo, readStoredFooterInfo, writeStoredFooterInfo } from './footerInfo';

const EMPTY = { targetTime: '', before: '', after: '', clickEmoji: '' };
const at = (time: string) => new Date(time).getTime();

beforeEach(() => localStorage.clear());

it('新用户默认为空，产生使用痕迹后仍为空', () => {
  expect(readStoredFooterInfo()).toEqual(EMPTY);
  localStorage.setItem('savedTextStorageMode', 'local-cache');
  expect(readStoredFooterInfo()).toEqual(EMPTY);
});

it.each(['savedTextStorageMode', 'savedText'])('旧版用户（%s）迁移为原有文案', (key) => {
  localStorage.setItem(key, '');
  const info = readStoredFooterInfo();
  expect(formatFooterInfo(info, at('2025-02-27T05:30'))).toBe('🕘距离娟离开还有2天2小时😭');
  expect(formatFooterInfo(info, at('2025-03-01T08:00'))).toBe('🕘娟离开的第0天0小时😭');
  expect(formatFooterInfo(info, at('2025-03-11T11:59'))).toBe('🕘娟离开的第10天3小时😭');
  expect(readStoredFooterInfo()).toEqual(info);
});

it('未使用的大单位计入较小的单位，同一占位符可重复使用', () => {
  const format = (after: string) =>
    formatFooterInfo({ ...EMPTY, targetTime: '2025-03-01T08:00', after }, at('2025-03-03T09:05'));
  expect(format('{小时}:{分钟}')).toBe('49:5');
  expect(format('{分钟}')).toBe('2945');
  expect(format('{天数}/{天数} {分钟}')).toBe('2/2 65');
});

it('没有目标时间时原样显示内容', () => {
  expect(formatFooterInfo({ ...EMPTY, after: '早睡' }, 0)).toBe('早睡');
});

it('保存后可恢复，损坏的数据视为空', () => {
  localStorage.setItem('savedText', '');
  const info = { ...EMPTY, after: '早睡' };
  expect(writeStoredFooterInfo(info)).toBe(true);
  expect(readStoredFooterInfo()).toEqual(info);
  for (const broken of ['{', 'null', '[]', '{"after":"x"}', JSON.stringify({ ...info, targetTime: 'x' })]) {
    localStorage.setItem('footerInfo', broken);
    expect(readStoredFooterInfo()).toEqual(EMPTY);
  }
});
