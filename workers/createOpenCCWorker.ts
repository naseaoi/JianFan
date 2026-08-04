export function createOpenCCWorker(): Worker | null {
  if (typeof window === 'undefined' || window.Worker === undefined) {
    return null;
  }

  return new Worker(new URL('./openCCWorker.ts', import.meta.url), { type: 'module' });
}
