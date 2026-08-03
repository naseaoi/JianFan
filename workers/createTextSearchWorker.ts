export function createTextSearchWorker(): Worker | null {
  if (typeof window === 'undefined' || window.Worker === undefined) {
    return null;
  }

  return new Worker(new URL('./textSearchWorker.ts', import.meta.url), { type: 'module' });
}
