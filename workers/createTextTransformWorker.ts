export function createTextTransformWorker(): Worker | null {
  if (typeof window === 'undefined' || window.Worker === undefined) {
    return null;
  }

  return new Worker(new URL('./textTransformWorker.ts', import.meta.url), { type: 'module' });
}
