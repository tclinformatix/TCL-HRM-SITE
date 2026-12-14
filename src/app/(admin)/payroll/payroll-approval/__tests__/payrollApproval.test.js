import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FEATURE_KEYS, FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { PAYROLL_APPROVAL_CONFIG } from '../config/module.config';
import { buildPayrollApprovalSchema } from '../schemas/payrollApprovalSchema';
import {
  calculateCanOverride,
  formatLatestComment,
  getAllCommentsFormatted,
  getApprovalStatusVariant,
  isOverrideTransition,
  payrollApprovalApi,
} from '../utils/payrollApprovalApi';

vi.mock('@/utils/httpClient', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    http: {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    },
  };
});

import { http } from '@/utils/httpClient';

describe('Payroll Approval Module (HRM Arch B)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('registers canonical HRM feature and module config', () => {
    const feat = FEATURES_REGISTRY[FEATURE_KEYS.PAYROLL_APPROVAL];
    expect(feat).toBeDefined();
    expect(feat.isHrm).toBe(true);
    expect(feat.url).toBe('/payroll/payroll-approval');
    expect(PAYROLL_APPROVAL_CONFIG.featureName).toBe('payroll-approval');
    expect(PAYROLL_APPROVAL_CONFIG.actions).toEqual(['view', 'approve', 'reject']);
  });

  it('calculates override authority and transition detection accurately', () => {
    expect(
      calculateCanOverride({ signatory_layer_number: 3, highest_layer_number: 3 })
    ).toBe(true);
    expect(
      calculateCanOverride({ signatory_layer_number: 2, highest_layer_number: 3 })
    ).toBe(false);
    expect(calculateCanOverride({ signatory_layer_number: 1 })).toBe(false);

    expect(isOverrideTransition('approve', { can_override: true, status: 'Rejected' })).toBe(true);
    expect(isOverrideTransition('reject', { can_override: true, status: 'Approved' })).toBe(true);
    expect(isOverrideTransition('approve', { can_override: true, status: 'Pending' })).toBe(false);
    expect(isOverrideTransition('reject', { can_override: false, status: 'Approved' })).toBe(false);
  });

  it('enforces comment requirements dynamically for approve, reject, and override flows', () => {
    const standardApprove = buildPayrollApprovalSchema({ action: 'approve', isOverride: false });
    expect(standardApprove.safeParse({ comment: '' }).success).toBe(true);

    const standardReject = buildPayrollApprovalSchema({ action: 'reject', isOverride: false });
    expect(standardReject.safeParse({ comment: '   ' }).success).toBe(false);
    expect(standardReject.safeParse({ comment: 'Totals mismatch' }).success).toBe(true);

    const overrideApprove = buildPayrollApprovalSchema({ action: 'approve', isOverride: true });
    expect(overrideApprove.safeParse({ comment: '' }).success).toBe(false);
    expect(overrideApprove.safeParse({ comment: 'Executive approval' }).success).toBe(true);
  });

  it('formats comment history sorted newest-first and resolves status badges', () => {
    const comments = {
      '2026-01-01 09:00': 'First note',
      '2026-01-02 10:30': 'Latest note',
    };
    expect(formatLatestComment(comments)).toBe('Latest note (2026-01-02 10:30) +1 more');
    expect(getAllCommentsFormatted(comments)).toEqual([
      { timestamp: '2026-01-02 10:30', comment: 'Latest note' },
      { timestamp: '2026-01-01 09:00', comment: 'First note' },
    ]);
    expect(formatLatestComment({})).toBe('—');
    expect(getApprovalStatusVariant('Pending')).toBe('warning');
    expect(getApprovalStatusVariant('Approved')).toBe('success');
    expect(getApprovalStatusVariant('Rejected')).toBe('danger');
    expect(getApprovalStatusVariant('Bypassed')).toBe('info');
  });

  it('routes all approval endpoints via HRM http client with exact payloads', async () => {
    http.get.mockResolvedValueOnce([
      { id: 1, signatory_layer_number: 2, highest_layer_number: 2, status: 'Pending' },
    ]);
    const list = await payrollApprovalApi.getAll();
    expect(http.get).toHaveBeenCalledWith('/api/service_payroll/payroll-approval/fetch-all/');
    expect(list[0].can_override).toBe(true);

    http.get.mockResolvedValueOnce({
      id: 7,
      signatory_layer_number: 1,
      highest_layer_number: 2,
    });
    const detail = await payrollApprovalApi.getById(7);
    expect(http.get).toHaveBeenCalledWith(
      '/api/service_payroll/payroll-approval/7/fetch-approval/'
    );
    expect(detail.can_override).toBe(false);

    http.get.mockResolvedValueOnce([]);
    await payrollApprovalApi.getApprovalStatuses(42);
    expect(http.get).toHaveBeenCalledWith(
      '/api/service_payroll/payroll-approval/fetch-all-approval-status/',
      { params: { payroll_run_id: 42 } }
    );

    http.get.mockResolvedValueOnce({ id: 42 });
    await payrollApprovalApi.getPayrollRun(42);
    expect(http.get).toHaveBeenCalledWith(
      '/api/service_payroll/payroll-runs/42/fetch-payroll-run/'
    );

    http.post.mockResolvedValue({});
    await payrollApprovalApi.approve(7, '');
    expect(http.post).toHaveBeenCalledWith('/api/service_payroll/payroll-approval/7/approve/', {
      comment: 'Approved',
    });

    await payrollApprovalApi.reject(7, 'Incorrect overtime');
    expect(http.post).toHaveBeenCalledWith('/api/service_payroll/payroll-approval/7/reject/', {
      comment: 'Incorrect overtime',
    });
  });
});
