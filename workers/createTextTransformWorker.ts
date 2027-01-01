export function createTextTransformWorker(): Worker | null {
  if (typeof window === 'undefined' || window.Worker === undefined) {
    return null;
  }

  try {
    return new Worker(new URL('./textTransformWorker.ts', import.meta.url), { type: 'module' });
  } catch {
    // Browser policy can block construction even when Worker is exposed.
    return null;
  }
}
