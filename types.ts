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
export type Notify = (message: string, tone: NotificationTone) => void;

export type EditSource = 'type' | 'paste';

export interface TimelineStep {
  id: string;
  kind: 'origin' | 'edit' | 'action';
  label: string;
  detail?: string;
  text: string;
  updatedAt: number;
}

export interface JuanTimeComponents {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  timeDiff: number;
}

export interface EmojiParticle {
  id: number;
  x: number;
  y: number;
  emoji: string;
}
