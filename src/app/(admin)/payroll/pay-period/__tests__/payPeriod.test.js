import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { PAY_PERIOD_CONFIG } from '../config/module.config';
import { payPeriodApi } from '../utils/payPeriodApi';
import {
  bulkStatusUpdateSchema,
  generatePeriodsSchema,
  payPeriodSchema,
  toGeneratePeriodsPayload,
  toPayPeriodPayload,
} from '../schemas/payPeriodSchema';

describe('Pay Period Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(PAY_PERIOD_CONFIG);

  testCrudApi(payPeriodApi, {
    basePath: PAY_PERIOD_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'delete', 'getUtils', 'getHistory', 'getModelHistory'],
  });

  testZodSchema(payPeriodSchema, {
    validPayload: {
      company: '1',
      period_name: 'January 2026',
      start_date: '2026-01-01',
      end_date: '2026-01-31',
      payment_date: '2026-02-05',
      status: 'OPEN',
    },
    invalidCases: [
      {
        description: 'end date earlier than start date',
        payload: {
          company: '1',
          period_name: 'Invalid Period',
          start_date: '2026-02-01',
          end_date: '2026-01-15',
          payment_date: '2026-02-05',
          status: 'OPEN',
        },
        expectedPath: 'end_date',
      },
      {
        description: 'missing period name',
        payload: {
          company: '1',
          period_name: '',
          start_date: '2026-01-01',
          end_date: '2026-01-31',
          payment_date: '2026-02-05',
          status: 'OPEN',
        },
        expectedPath: 'period_name',
      },
    ],
  });

  testZodSchema(generatePeriodsSchema, {
    validPayload: {
      company_id: '1',
      start_date: '2026-01-01',
      periods_count: 12,
    },
    invalidCases: [
      {
        description: 'periods_count exceeds 60',
        payload: { company_id: '1', start_date: '2026-01-01', periods_count: 61 },
        expectedPath: 'periods_count',
      },
      {
        description: 'periods_count is zero',
        payload: { company_id: '1', start_date: '2026-01-01', periods_count: 0 },
        expectedPath: 'periods_count',
      },
    ],
  });

  describe('Pay Period Custom Endpoints & Payloads', () => {
    const base = PAY_PERIOD_CONFIG.apiBasePath;

    it('uses PUT for update and targets dashboard, generate-periods, and bulk-status-update', async () => {
      const putSpy = vi.spyOn(http, 'put').mockResolvedValue({ id: 7 });
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({});
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({});
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValue({});

      const payload = toPayPeriodPayload({
        company: '2',
        period_name: ' March 2026 ',
        start_date: '2026-03-01',
        end_date: '2026-03-31',
        payment_date: '2026-04-05',
        status: 'OPEN',
      });
      expect(payload.company).toBe(2);
      expect(payload.period_name).toBe('March 2026');

      await payPeriodApi.update(7, payload);
      expect(putSpy).toHaveBeenCalledWith(`${base}/7/update/`, payload);

      await payPeriodApi.getDashboard(7);
      expect(getSpy).toHaveBeenCalledWith(`${base}/7/dashboard/`);

      await payPeriodApi.getDetails(7);
      expect(getSpy).toHaveBeenCalledWith(`${base}/7/fetch-pay-period/`);

      const genPayload = toGeneratePeriodsPayload({
        company_id: '2',
        start_date: '2026-01-01',
        periods_count: '12',
      });
      await payPeriodApi.generatePeriods(genPayload);
      expect(postSpy).toHaveBeenCalledWith(`${base}/generate-periods/`, {
        company_id: 2,
        start_date: '2026-01-01',
        periods_count: 12,
      });

      expect(bulkStatusUpdateSchema.safeParse({ status: 'CLOSED' }).success).toBe(true);
      await payPeriodApi.bulkStatusUpdate({ period_ids: [1, 2], status: 'CLOSED' });
      expect(patchSpy).toHaveBeenCalledWith(`${base}/bulk-status-update/`, {
        period_ids: [1, 2],
        status: 'CLOSED',
      });
    });
  });
});
