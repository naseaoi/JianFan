import { expect, it, vi } from 'vitest';
import { runTextTransformTask } from './runTextTransformTask';

it('applies an explicit width direction locally and in the worker', async () => {
  expect(runTextTransformTask('to-half-width', 'aＢ')).toEqual({ text: 'aB' });
  expect(runTextTransformTask('to-full-width', 'aＢ')).toEqual({ text: 'ａＢ' });
  const previous = self.onmessage;
  const post = vi.spyOn(self, 'postMessage').mockImplementation(() => {});
  try {
    await import('./textTransformWorker');
    self.onmessage?.(
      new MessageEvent('message', {
        data: { requestId: 1, action: 'to-half-width', text: 'Ａ', options: {} },
      }),
    );
    expect(post).toHaveBeenCalledWith({ requestId: 1, text: 'A' });
  } finally {
    self.onmessage = previous;
    post.mockRestore();
  }
});
