import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  applyActiveHistoryQueryParams,
  popHistoryQueryParams,
  pushHistoryQueryParams,
  runWithHistoryParams,
} from '@/utils/historyQueryScope';

describe('historyQueryScope (no global window.fetch mutation)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('injects active query params onto history/audit GET URLs only and restores cleanly on completion or error', async () => {
    expect(applyActiveHistoryQueryParams('/api/loan/model-history/', 'GET')).toBe('/api/loan/model-history/');

    await expect(
      runWithHistoryParams({ page: 2, search: 'salary', year: 2026 }, async () => {
        const historyUrl = applyActiveHistoryQueryParams('/api/loan/model-history/', 'GET');
        expect(historyUrl).toContain('page=2');
        expect(historyUrl).toContain('search=salary');
        expect(historyUrl).toContain('year=2026');

        // Non-history URLs and non-GET requests are never modified.
        expect(applyActiveHistoryQueryParams('/api/loan/fetch/', 'GET')).toBe('/api/loan/fetch/');
        expect(applyActiveHistoryQueryParams('/api/loan/audit/', 'POST')).toBe('/api/loan/audit/');

        throw new Error('simulated failure');
      })
    ).rejects.toThrow('simulated failure');

    // Cleanly popped after rejection.
    expect(applyActiveHistoryQueryParams('/api/loan/model-history/', 'GET')).toBe('/api/loan/model-history/');
  });

  it('deletes scope entries safely by token even if popped out of order', () => {
    const t1 = pushHistoryQueryParams({ page: 1 });
    const t2 = pushHistoryQueryParams({ page: 2 });
    popHistoryQueryParams(t1);
    expect(applyActiveHistoryQueryParams('http://api.test/history/', 'GET')).toContain('page=2');
    popHistoryQueryParams(t2);
    expect(applyActiveHistoryQueryParams('http://api.test/history/', 'GET')).toBe('http://api.test/history/');
  });
});
