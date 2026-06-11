
import '@testing-library/jest-dom';
import { vi } from 'vitest';

const mockCn2tConverterFactory = vi.fn().mockReturnValue((text: string) => text);
const mockT2cnConverterFactory = vi.fn().mockReturnValue((text: string) => text);

vi.mock('opencc-js/cn2t', () => ({
  Converter: mockCn2tConverterFactory,
}));

vi.mock('opencc-js/t2cn', () => ({
  Converter: mockT2cnConverterFactory,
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
