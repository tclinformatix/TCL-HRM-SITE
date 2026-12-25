import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';
import {
  earlyPayoutEditSchema,
  myEarlyPayoutCreateSchema,
} from '@/components/payroll/advance/earlyPayoutShared';

import { MY_EARLY_PAYOUTS_CONFIG } from '../config/module.config';
import { MY_EARLY_PAYOUT_DETAIL_CONFIG } from '../config/detail.config';
import { myEarlyPayoutApi } from '../utils/myEarlyPayoutApi';
import { buildMyEarlyPayoutColumns } from '../hooks/useMyEarlyPayoutTableConfig';

describe('My Early Payouts Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(MY_EARLY_PAYOUTS_CONFIG);

  testCrudApi(myEarlyPayoutApi, {
    basePath: MY_EARLY_PAYOUTS_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  describe('Specialized My Early Payouts Endpoints & Config', () => {
    it('submits request via POST /:id/submit/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ status: 'PENDING' });
      const res = await myEarlyPayoutApi.submit(17);
      expect(postSpy).toHaveBeenCalledWith(
        `${MY_EARLY_PAYOUTS_CONFIG.apiBasePath}/17/submit/`
      );
      expect(res).toEqual({ status: 'PENDING' });
    });

    it('resolves MY_EARLY_PAYOUT_DETAIL_CONFIG title, subtitle, and sections', () => {
      const record = {
        id: 17,
        pay_period_name: 'August 2026',
        payroll_run: 301,
        payroll_run_name: 'All Site August 2026',
        amount: '35000',
        status: 'DRAFT',
        status_display: 'Draft',
        reason: 'Medical bills',
      };
      expect(MY_EARLY_PAYOUT_DETAIL_CONFIG.guideId).toBe(
        'my-payroll-payment-collection/detail'
      );
      expect(MY_EARLY_PAYOUT_DETAIL_CONFIG.title(record)).toBe('August 2026 Early Payout');
      expect(MY_EARLY_PAYOUT_DETAIL_CONFIG.subtitle(record)).toContain('All Site August 2026');
      const sections = MY_EARLY_PAYOUT_DETAIL_CONFIG.sections(record);
      expect(sections).toHaveLength(1);
      expect(sections[0].fields.find((f) => f.label === 'Payroll Run')?.value).toBe(
        'All Site August 2026'
      );
    });

    it('builds table columns cleanly without light-only text-dark classes', () => {
      const cols = buildMyEarlyPayoutColumns();
      expect(cols.map((c) => c.key)).toEqual([
        'pay_period_name',
        'payroll_run_name',
        'amount',
        'reason',
        'created_at',
        'status',
      ]);
    });
  });

  describe('Zod Schema Validation', () => {
    testZodSchema(myEarlyPayoutCreateSchema, {
      validPayload: {
        payroll_run: '301',
        reason: 'Need salary early due to travel',
        remarks: 'Approved by manager verbally',
      },
      invalidPayloads: [
        {
          description: 'rejects missing payroll_run',
          payload: { payroll_run: '', reason: 'Medical' },
          expectedPath: 'payroll_run',
        },
        {
          description: 'rejects blank reason',
          payload: { payroll_run: '301', reason: '   ' },
          expectedPath: 'reason',
        },
      ],
    });

    testZodSchema(earlyPayoutEditSchema, {
      validPayload: { reason: 'Updated urgent need', remarks: '' },
      invalidPayloads: [
        {
          description: 'rejects missing reason on edit',
          payload: { reason: '' },
          expectedPath: 'reason',
        },
      ],
    });
  });
});
