import type { ConvertAction } from './config/textActions';
import type { FindReplaceOptions } from './utils/textTransforms';
import type { TextTransformAction } from './workers/textTransformMessages';

export type Theme = 'light' | 'dark' | 'system';

export interface HighlightBracketPair {
  id: string;
  label: string;
  open: string;
  close: string;
}

export interface TextRange {
  start: number;
  end: number;
}

export interface FindHighlightState {
  matches: TextRange[];
  activeMatchIndex: number;
  navigationVersion: number;
}

export type NotificationTone = 'success' | 'info' | 'error';
export interface Notification {
  id: number;
  message: string;
  tone: NotificationTone;
}

export type Notify = (message: string, tone: NotificationTone) => void;

export type EditSource = 'type' | 'paste';

/** 一次处理的完整参数，可脱离当时的文本重新执行。 */
export type RecordedAction =
  | { type: 'convert'; id: ConvertAction }
  | { type: 'transform'; id: TextTransformAction; punctuation?: string; widthMode?: 'full' | 'half' }
  | { type: 'replace'; find: string; replace: string; options: FindReplaceOptions };

export interface Recipe {
  id: string;
  name: string;
  actions: RecordedAction[];
}

export interface TimelineStep {
  id: string;
  kind: 'origin' | 'edit' | 'action';
  label: string;
  detail?: string;
  text: string;
  updatedAt: number;
  actions?: RecordedAction[];
}

export interface FooterInfoContent {
  /** 本地时间 YYYY-MM-DDTHH:mm；为空时始终显示 after。 */
  targetTime: string;
  before: string;
  after: string;
  clickEmoji: string;
}

export interface EmojiParticle {
  id: number;
  x: number;
  y: number;
  emoji: string;
}
