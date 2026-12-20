import '@testing-library/jest-dom/vitest';
import React from 'react';
import { vi } from 'vitest';

// Mock next/image in jsdom unit tests
vi.mock('next/image', () => ({
  default: (
    rawProps: React.ImgHTMLAttributes<HTMLImageElement> & {
      fill?: boolean;
      priority?: boolean;
      quality?: number;
    },
  ) => {
    const props = { ...rawProps };
    delete props.fill;
    delete props.priority;
    delete props.quality;
    return React.createElement('img', { ...props, alt: props.alt ?? '' });
  },
}));

// Mock matchMedia for reduced-motion hooks
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
