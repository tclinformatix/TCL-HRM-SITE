import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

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

  it('disables requireCompany for self-service listing and omits unsupported audit actions', () => {
    expect(MY_ENCASHMENT_REQUESTS_CONFIG.requireCompany).toBe(false);
    expect(MY_ENCASHMENT_REQUESTS_CONFIG.headerActions).not.toContain('modelHistory');
    expect(MY_ENCASHMENT_REQUESTS_CONFIG.detailsActions).not.toContain('history');
  });

  // 2. Validate API Contract
  testCrudApi(employeeEncashmentApi, {
    basePath: MY_ENCASHMENT_REQUESTS_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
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
      {
        description: 'fractional days',
        payload: { number_of_days_requested: 2.5 },
        expectedPath: 'number_of_days_requested',
      },
    ],
  });

  // 4. Custom Unit Tests
  it('allows valid payload in edit schema without comments and rejects fractional days', () => {
    expect(
      editEncashmentRequestSchema.safeParse({ number_of_days_requested: 3 }).success
    ).toBe(true);
    expect(
      editEncashmentRequestSchema.safeParse({ number_of_days_requested: 1.5 }).success
    ).toBe(false);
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

  it('calls cancel, submit, getEncashable, and positional get() via http', async () => {
    const base = MY_ENCASHMENT_REQUESTS_CONFIG.apiBasePath;

    const patchSpy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ status: 'CANCELLED' });
    await employeeEncashmentApi.cancel(42);
    expect(patchSpy).toHaveBeenCalledWith(`${base}/42/cancel/`, {});

    const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ status: 'SUBMITTED' });
    await employeeEncashmentApi.submit(42);
    expect(postSpy).toHaveBeenCalledWith(`${base}/42/submit/`, {});

    const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ encashable: {} });
    await employeeEncashmentApi.getEncashable();
    expect(getSpy).toHaveBeenCalledWith(
      `${base}/utils/`,
      { params: { encashable: 'true' } }
    );

    await employeeEncashmentApi.get(3, 15, 'test');
    expect(getSpy).toHaveBeenCalledWith(
      `${base}/fetch/`,
      { params: expect.objectContaining({ page: 3, page_size: 15, search: 'test' }) }
    );
  });

  it('declares detail guideId and rejects non-numeric or blank days cleanly via core Zod helpers', () => {
    expect(myEncashmentRequestDetailConfig.guideId).toBe('employee-encashment/detail');
    expect(myEncashmentRequestDetailConfig.statsGuideAnchor).toBe('employee-encashment/detail.stats');

    const stringDays = encashmentRequestSchema.safeParse({
      number_of_days_requested: '3',
    });
    expect(stringDays.success).toBe(true);
    expect(stringDays.data.number_of_days_requested).toBe(3);

    const invalidDays = encashmentRequestSchema.safeParse({
      number_of_days_requested: 'abc',
    });
    expect(invalidDays.success).toBe(false);
    expect(invalidDays.error?.issues[0]?.message).toBe('Days must be a valid number.');
  });
});
