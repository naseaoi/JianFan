import type { FooterInfoContent } from '../types';
import { readStorageItem, writeStorageItem } from './safeStorage';

const FOOTER_INFO_STORAGE_KEY = 'footerInfo';
const MINUTE = 60 * 1000;

/** 从大到小排列，缺省的大单位由后面的单位吸收，例如只用 {小时} 时显示总小时数。 */
const TIME_TOKENS = [
  { token: '{天数}', duration: 24 * 60 * MINUTE },
  { token: '{小时}', duration: 60 * MINUTE },
  { token: '{分钟}', duration: MINUTE },
];

export const FOOTER_INFO_TOKENS = TIME_TOKENS.map(({ token }) => token);

const EMPTY_FOOTER_INFO: FooterInfoContent = { targetTime: '', before: '', after: '', clickEmoji: '' };

/** 旧版写死的内容，只用于迁移。 */
const LEGACY_FOOTER_INFO: FooterInfoContent = {
  targetTime: '2025-03-01T08:00',
  before: '🕘距离娟离开还有{天数}天{小时}小时😭',
  after: '🕘娟离开的第{天数}天{小时}小时😭',
  clickEmoji: '😭',
};

export function hasTimeToken(text: string): boolean {
  return FOOTER_INFO_TOKENS.some((token) => text.includes(token));
}

export function formatFooterInfo({ targetTime, before, after }: FooterInfoContent, now: number): string {
  if (!targetTime) return after;

  const diff = new Date(targetTime).getTime() - now;
  let text = diff > 0 ? before : after;
  let rest = Math.abs(diff);
  for (const { token, duration } of TIME_TOKENS) {
    if (!text.includes(token)) continue;
    text = text.replaceAll(token, String(Math.floor(rest / duration)));
    rest %= duration;
  }
  return text;
}

function isFooterInfo(value: unknown): value is FooterInfoContent {
  if (!value || typeof value !== 'object') return false;
  const { targetTime, before, after, clickEmoji } = value as Record<string, unknown>;
  return (
    typeof targetTime === 'string' &&
    (!targetTime || !Number.isNaN(new Date(targetTime).getTime())) &&
    typeof before === 'string' &&
    typeof after === 'string' &&
    typeof clickEmoji === 'string'
  );
}

/** 首次读取即写入，之后的使用痕迹便不会被误认为来自旧版。须在正文写入存储之前调用。 */
export function readStoredFooterInfo(): FooterInfoContent {
  const raw = readStorageItem(FOOTER_INFO_STORAGE_KEY);
  if (raw === null) {
    const isLegacyUser = ['savedTextStorageMode', 'savedText'].some((key) => readStorageItem(key) !== null);
    const info = isLegacyUser ? LEGACY_FOOTER_INFO : EMPTY_FOOTER_INFO;
    writeStoredFooterInfo(info);
    return info;
  }

  try {
    const stored: unknown = JSON.parse(raw);
    return isFooterInfo(stored) ? stored : EMPTY_FOOTER_INFO;
  } catch {
    return EMPTY_FOOTER_INFO;
  }
}

export function writeStoredFooterInfo(info: FooterInfoContent): boolean {
  return writeStorageItem(FOOTER_INFO_STORAGE_KEY, JSON.stringify(info));
}
