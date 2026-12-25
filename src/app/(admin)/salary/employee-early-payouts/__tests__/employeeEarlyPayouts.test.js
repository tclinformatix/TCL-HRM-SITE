import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';
import { hrEarlyPayoutCreateSchema } from '@/components/payroll/advance/earlyPayoutShared';

import { EMPLOYEE_EARLY_PAYOUTS_CONFIG } from '../config/module.config';
import { EMPLOYEE_EARLY_PAYOUT_DETAIL_CONFIG } from '../config/detail.config';
import { earlyPayoutApi } from '../utils/earlyPayoutApi';
import { buildEarlyPayoutColumns } from '../hooks/useEarlyPayoutTableConfig';

describe('Employee Early Payouts Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(EMPLOYEE_EARLY_PAYOUTS_CONFIG);

  testCrudApi(earlyPayoutApi, {
    basePath: EMPLOYEE_EARLY_PAYOUTS_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  describe('RBAC Scoping & Specialized API Endpoints', () => {
    it('includes mark-as-pay on detailsPermissions only and uses payroll_run_employee filter', () => {
      expect(EMPLOYEE_EARLY_PAYOUTS_CONFIG.detailsPermissions).toContain('mark-as-pay');
      expect(EMPLOYEE_EARLY_PAYOUTS_CONFIG.listPermissions).not.toContain('mark-as-pay');
      expect(EMPLOYEE_EARLY_PAYOUTS_CONFIG.filterKeys).toEqual([
        'payroll_run',
        'payroll_run_employee',
        'status',
      ]);
      expect(EMPLOYEE_EARLY_PAYOUTS_CONFIG.guideFilterAliases).toEqual({
        payroll_run_employee: 'employee',
      });
    });

    it('submits and marks early payout as paid via dedicated POST endpoints', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ status: 'PAID' });

      await earlyPayoutApi.submit(36);
      expect(postSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_EARLY_PAYOUTS_CONFIG.apiBasePath}/36/submit/`
      );

      await earlyPayoutApi.markAsPaid(36);
      expect(postSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_EARLY_PAYOUTS_CONFIG.apiBasePath}/36/mark-as-paid/`,
        {}
      );
    });

    it('routes collection-level history to /model-history/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({});
      await earlyPayoutApi.getHistory();
      expect(getSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_EARLY_PAYOUTS_CONFIG.apiBasePath}/model-history/`
      );
    });

    it('resolves EMPLOYEE_EARLY_PAYOUT_DETAIL_CONFIG & table columns cleanly', () => {
      const record = {
        id: 36,
        employee_id: 'TCL101',
        employee_name: 'Salma Akter',
        payroll_run: 301,
        payroll_run_name: 'All Site August 2026',
        amount: '42000',
        status: 'APPROVED',
      };
      expect(EMPLOYEE_EARLY_PAYOUT_DETAIL_CONFIG.title(record)).toBe('Salma Akter');
      expect(EMPLOYEE_EARLY_PAYOUT_DETAIL_CONFIG.subtitle(record)).toBe(
        'TCL101 • All Site August 2026'
      );
      const cols = buildEarlyPayoutColumns();
      expect(cols.map((c) => c.key)).toEqual([
        'employee_name',
        'payroll_run_name',
        'amount',
        'reason',
        'status',
        'created_at',
      ]);
    });
  });

  describe('Zod Schema Validation', () => {
    testZodSchema(hrEarlyPayoutCreateSchema, {
      validPayload: {
        company: '1',
        payroll_run: '301',
        employee: 'TCL101',
        reason: 'Emergency family travel',
        remarks: '',
      },
      invalidPayloads: [
        {
          description: 'rejects missing company',
          payload: { company: '', payroll_run: '301', employee: 'TCL101', reason: 'Urgent' },
          expectedPath: 'company',
        },
        {
          description: 'rejects missing payroll_run',
          payload: { company: '1', payroll_run: '', employee: 'TCL101', reason: 'Urgent' },
          expectedPath: 'payroll_run',
        },
        {
          description: 'rejects missing employee',
          payload: { company: '1', payroll_run: '301', employee: '', reason: 'Urgent' },
          expectedPath: 'employee',
        },
      ],
    });
  });
});
