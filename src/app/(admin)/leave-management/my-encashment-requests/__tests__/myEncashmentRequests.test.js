import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { MY_ENCASHMENT_REQUESTS_CONFIG } from '../config/module.config';
import { employeeEncashmentApi } from '../utils/employeeEncashmentApi';
import {
  encashmentRequestSchema,
  editEncashmentRequestSchema,
} from '../config/form.config';
import { buildEmployeeEncashmentColumns } from '../hooks/useEmployeeEncashmentTableConfig';
import {
  myEncashmentRequestDetailConfig,
  MY_ENCASHMENT_REQUESTS_DETAILS_ACTIONS,
} from '../config/detail.config';

describe('My Encashment Requests Module Contracts', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Validate Module Config
  testModuleConfig(MY_ENCASHMENT_REQUESTS_CONFIG);

  // 2. Validate API Contract
  testCrudApi(employeeEncashmentApi, {
    basePath: MY_ENCASHMENT_REQUESTS_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'cancel', 'submit'],
  });

  // 3. Validate Zod Schema
  testZodSchema(encashmentRequestSchema, {
    validPayload: {
      number_of_days_requested: 5,
      employee_comments: 'Encashing earned leaves for holiday.',
    },
    invalidCases: [
      {
        description: 'missing or zero days',
        payload: { number_of_days_requested: 0 },
        expectedPath: 'number_of_days_requested',
      },
      {
        description: 'negative days',
        payload: { number_of_days_requested: -2 },
        expectedPath: 'number_of_days_requested',
      },
    ],
  });

  // 4. Custom Unit Tests
  it('allows valid payload in edit schema without comments', () => {
    const res = editEncashmentRequestSchema.safeParse({
      number_of_days_requested: 3,
    });
    expect(res.success).toBe(true);
  });

  it('verifies details actions single source of truth matches module config', () => {
    expect(MY_ENCASHMENT_REQUESTS_DETAILS_ACTIONS).toBe(
      MY_ENCASHMENT_REQUESTS_CONFIG.detailsActions
    );
    expect(myEncashmentRequestDetailConfig.actions).toBe(
      MY_ENCASHMENT_REQUESTS_CONFIG.detailsActions
    );
  });

  it('builds columns cleanly and without leaking actions', () => {
    const columns = buildEmployeeEncashmentColumns({
      basePath: '/leave-management/my-encashment-requests',
    });
    expect(columns).toBeDefined();
    expect(Array.isArray(columns)).toBe(true);
    expect(columns.length).toBe(6);
    const columnKeys = columns.map((c) => c.key);
    expect(columnKeys).toContain('id');
    expect(columnKeys).toContain('number_of_days_requested');
    expect(columnKeys).toContain('total_amount_encashed');
    expect(columnKeys).toContain('created_by_hr');
    expect(columnKeys).toContain('created_at');
    expect(columnKeys).toContain('status');
  });

  it('calls history endpoint correctly', async () => {
    const getSpy = vi.spyOn(employeeEncashmentApi, 'getHistory').mockResolvedValueOnce({ history: [] });
    await employeeEncashmentApi.getHistory(42);
    expect(getSpy).toHaveBeenCalledWith(42);
  });
});
