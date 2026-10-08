import { describe } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { RESIGNATION_CONFIG } from '../config/module.config';
import { resignationApi } from '../utils/resignationApi';
import { resignationSchema } from '../schemas/resignationSchema';

describe('Employee Resignation Management Module (Refactored Pilot)', () => {
  // 1. Generalized Config Test
  testModuleConfig(RESIGNATION_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(resignationApi, {
    basePath: RESIGNATION_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Generalized Zod Schema Validation Test
  testZodSchema(resignationSchema, {
    validPayload: {
      employee: '101',
      resignation_reason: 'CAREER_GROWTH',
      notice_period_type: '1',
      notice_period_days: 30,
      notice_period_start_date: '2026-10-15',
    },
    invalidCases: [
      {
        description: 'missing employee selection',
        payload: {
          employee: '',
          resignation_reason: 'CAREER_GROWTH',
          notice_period_type: '1',
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'employee',
        expectedError: 'required',
      },
      {
        description: 'missing resignation reason',
        payload: {
          employee: '101',
          resignation_reason: '',
          notice_period_type: '1',
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'resignation_reason',
        expectedError: 'required',
      },
      {
        description: 'reason is Other but reason_details is empty',
        payload: {
          employee: '101',
          resignation_reason: 'other',
          reason_details: '',
          notice_period_type: '1',
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'reason_details',
        expectedError: 'Reason details are required',
      },
      {
        description: 'notice policy is payment in lieu but amount is 0',
        payload: {
          employee: '101',
          resignation_reason: 'BETTER_OFFER',
          notice_period_type: 'payment_in_lieu',
          payment_in_lieu_amount: 0,
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'payment_in_lieu_amount',
        expectedError: 'Valid payment amount is required',
      },
      {
        description: 'notice period days exceeds 365',
        payload: {
          employee: '101',
          resignation_reason: 'BETTER_OFFER',
          notice_period_type: '1',
          notice_period_days: 500,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'notice_period_days',
        expectedError: 'cannot exceed 365 days',
      },
    ],
  });
});
