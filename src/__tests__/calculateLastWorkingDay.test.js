import { describe, it, expect } from 'vitest';
import { calculateLastWorkingDay } from '@/core';

describe('calculateLastWorkingDay Utility', () => {
  it('calculates last working day correctly from ISO date string', () => {
    // 2026-10-08 + 30 days = 2026-11-07 (October has 31 days)
    const result = calculateLastWorkingDay('2026-10-08', 30);
    expect(result).toBe('2026-11-07');
  });

  it('calculates last working day correctly from DD/MM/YYYY date string', () => {
    const result = calculateLastWorkingDay('08/10/2026', 30);
    expect(result).toBe('2026-11-07');
  });

  it('calculates last working day correctly from DD-MM-YYYY date string', () => {
    const result = calculateLastWorkingDay('08-10-2026', 30);
    expect(result).toBe('2026-11-07');
  });

  it('calculates last working day correctly from Date object', () => {
    const date = new Date(2026, 9, 8); // month 9 is October
    const result = calculateLastWorkingDay(date, 30);
    expect(result).toBe('2026-11-07');
  });

  it('returns same date if days is 0', () => {
    const result = calculateLastWorkingDay('2026-10-08', 0);
    expect(result).toBe('2026-10-08');
  });

  it('returns null if start date is null, undefined, or empty string', () => {
    expect(calculateLastWorkingDay(null, 30)).toBeNull();
    expect(calculateLastWorkingDay(undefined, 30)).toBeNull();
    expect(calculateLastWorkingDay('', 30)).toBeNull();
    expect(calculateLastWorkingDay('   ', 30)).toBeNull();
  });

  it('returns null if start date is invalid string', () => {
    expect(calculateLastWorkingDay('invalid-date', 30)).toBeNull();
  });
});
