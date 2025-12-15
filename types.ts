
export type Theme = 'light' | 'dark' | 'system';

export interface NotificationItem {
  id: number;
  message: string;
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

declare global {
  interface Window {
    OpenCC: {
      Converter: (options: { from: string; to: string }) => (text: string) => string;
    };
  }
}
