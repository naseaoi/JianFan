
export type Theme = 'light' | 'dark';

export interface NotificationState {
  message: string;
  show: boolean;
  key: number; // To re-trigger animation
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
