import { describe, expect, it } from 'vitest';
import { countLines } from './textStats';

describe('textStats', () => {
  it('counts lines without splitting the text', () => {
    expect(countLines('')).toBe(1);
    expect(countLines('one')).toBe(1);
    expect(countLines('one\ntwo\nthree')).toBe(3);
    expect(countLines('one\n')).toBe(2);
  });
});
