import { describe, expect, it } from 'vitest';
import { countCharacters, countLines } from './textStats';

describe('textStats', () => {
  it('counts lines without splitting the text', () => {
    expect(countLines('')).toBe(0);
    expect(countLines('one')).toBe(1);
    expect(countLines('one\ntwo\nthree')).toBe(3);
    expect(countLines('one\n')).toBe(2);
  });
});

it('counts non-whitespace code points', () => {
  expect(countCharacters(' A\t𠮷\n　字')).toBe(3);
});
