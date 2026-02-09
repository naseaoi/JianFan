
import '@testing-library/jest-dom';
import { vi } from 'vitest';

const mockConverterFactory = vi.fn().mockReturnValue((text: string) => text);

vi.mock('opencc-js/cn2t', () => ({
  Converter: mockConverterFactory,
}));

vi.mock('opencc-js/t2cn', () => ({
  Converter: mockConverterFactory,
}));

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // deprecated
    removeListener: vi.fn(), // deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Mock clipboard
Object.defineProperty(navigator, 'clipboard', {
  value: {
    writeText: vi.fn().mockResolvedValue(undefined),
  },
});
