import { expect, it, vi } from 'vitest';
import { runTextTransformTask } from './runTextTransformTask';

it('applies an explicit width direction locally and in the worker', async () => {
  expect(runTextTransformTask('toggle-width', 'aＢ', { widthMode: 'half' })).toEqual({ text: 'aB', mode: 'half' });
  expect(runTextTransformTask('toggle-width', 'aＢ')).toEqual({ text: 'ａＢ', mode: 'full' });
  const previous = self.onmessage;
  const post = vi.spyOn(self, 'postMessage').mockImplementation(() => {});
  try {
    await import('./textTransformWorker');
    self.onmessage?.(
      new MessageEvent('message', {
        data: { requestId: 1, action: 'toggle-width', text: 'Ａ', options: { widthMode: 'full' } },
      }),
    );
    expect(post).toHaveBeenCalledWith({ requestId: 1, text: 'Ａ', mode: 'full' });
  } finally {
    self.onmessage = previous;
    post.mockRestore();
  }
});
