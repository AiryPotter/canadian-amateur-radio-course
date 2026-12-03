import { describe, it, expect } from 'vitest';
import { nextTabIndex } from './tablist.js';

describe('nextTabIndex (ARIA tabs keyboard model)', () => {
  it('moves right and left with wrap-around', () => {
    expect(nextTabIndex('ArrowRight', 0, 6)).toBe(1);
    expect(nextTabIndex('ArrowRight', 5, 6)).toBe(0);
    expect(nextTabIndex('ArrowLeft', 0, 6)).toBe(5);
    expect(nextTabIndex('ArrowLeft', 3, 6)).toBe(2);
  });
  it('jumps to the ends with Home and End', () => {
    expect(nextTabIndex('Home', 4, 6)).toBe(0);
    expect(nextTabIndex('End', 1, 6)).toBe(5);
  });
  it('ignores other keys and empty lists', () => {
    expect(nextTabIndex('Enter', 2, 6)).toBeNull();
    expect(nextTabIndex('ArrowDown', 2, 6)).toBeNull();
    expect(nextTabIndex('ArrowRight', 0, 0)).toBeNull();
  });
});
