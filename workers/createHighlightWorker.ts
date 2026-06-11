export function createHighlightWorker(): Worker | null {
  if (typeof window === 'undefined' || window.Worker === undefined) {
    return null;
  }

  return new Worker(new URL('./highlightWorker.ts', import.meta.url), { type: 'module' });
}
