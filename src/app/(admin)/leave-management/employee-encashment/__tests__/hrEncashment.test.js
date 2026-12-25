import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { HR_ENCASHMENT_CONFIG } from '../config/module.config';
import { hrEncashmentApi } from '../utils/hrEncashmentApi';
import {
  createHREncashmentSchema,
  editHREncashmentSchema,
} from '../config/form.config';
import { buildHREncashmentColumns } from '../hooks/useHREncashmentTableConfig';
import {
  hrEncashmentDetailConfig,
  HR_ENCASHMENT_DETAILS_ACTIONS,
} from '../config/detail.config';

describe('Employee Encashment Management (HR View) Module Contracts', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Validate Module Config
  testModuleConfig(HR_ENCASHMENT_CONFIG);

  // 2. Validate API Contract
  testCrudApi(hrEncashmentApi, {
    basePath: HR_ENCASHMENT_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Validate Zod Schema
  testZodSchema(createHREncashmentSchema, {
    validPayload: {
      employee: 'EMP-001',
      number_of_days_requested: 5,
      employee_comments: 'Encashment approved by management.',
    },
    invalidCases: [
      {
        description: 'missing employee',
        payload: { employee: '', number_of_days_requested: 5 },
        expectedPath: 'employee',
      },
      {
        description: 'missing or zero days',
        payload: { employee: 'EMP-001', number_of_days_requested: 0 },
        expectedPath: 'number_of_days_requested',
      },
      {
        description: 'negative days',
        payload: { employee: 'EMP-001', number_of_days_requested: -3 },
        expectedPath: 'number_of_days_requested',
      },
    ],
  });

  // 4. Custom Unit Tests: Create & Edit Schema Regressions
  it('rejects blank company string with friendly error, fractional days, and oversized comments', () => {
    const blankCompany = createHREncashmentSchema.safeParse({
      company: '',
      employee: 'EMP-001',
      number_of_days_requested: 5,
    });
    expect(blankCompany.success).toBe(false);
    expect(blankCompany.error?.issues[0]?.message).toBe('Company is required.');

    const fractionalCreate = createHREncashmentSchema.safeParse({
      employee: 'EMP-001',
      number_of_days_requested: 2.5,
    });
    expect(fractionalCreate.success).toBe(false);

    const fractionalEdit = editHREncashmentSchema.safeParse({
      number_of_days_requested: 2.5,
    });
    expect(fractionalEdit.success).toBe(false);

    const longComment = editHREncashmentSchema.safeParse({
      number_of_days_requested: 2,
      employee_comments: 'a'.repeat(501),
    });
    expect(longComment.success).toBe(false);
  });

  it('allows valid payload in edit schema without employee or company', () => {
    const res = editHREncashmentSchema.safeParse({
      number_of_days_requested: 4,
    });
    expect(res.success).toBe(true);
  });

  it('rejects zero days in edit schema', () => {
    const res = editHREncashmentSchema.safeParse({
      number_of_days_requested: 0,
    });
    expect(res.success).toBe(false);
  });

  // 5. Details Actions Single Source of Truth
  it('verifies details actions single source of truth matches module config and passes raw status', () => {
    expect(hrEncashmentDetailConfig.actions).toBe(HR_ENCASHMENT_CONFIG.detailsActions);
    expect(HR_ENCASHMENT_DETAILS_ACTIONS).toBe(HR_ENCASHMENT_CONFIG.detailsActions);
    expect(hrEncashmentDetailConfig.status({ status: 'DRAFT', status_display: 'Draft' })).toBe('DRAFT');
    expect(hrEncashmentDetailConfig.status_display({ status: 'DRAFT', status_display: 'Draft' })).toBe('Draft');
  });

  // 6. Table Hook Actions Inheritance Protocol
  it('builds columns cleanly and without leaking actions', () => {
    const columns = buildHREncashmentColumns({ basePath: '/leave-management/employee-encashment' });
    expect(columns).toBeDefined();
    expect(Array.isArray(columns)).toBe(true);
    const columnKeys = columns.map((c) => c.key);
    expect(columnKeys).toContain('employee');
    expect(columnKeys).toContain('number_of_days_requested');
    expect(columnKeys).toContain('total_amount_encashed');
    expect(columnKeys).toContain('created_by_hr');
    expect(columnKeys).toContain('created_at');
    expect(columnKeys).toContain('status');
  });

  // 7. Workflow and Additional API Endpoints
  it('calls cancel endpoint with PATCH and record ID', async () => {
    const spy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ id: 10, status: 'Cancelled' });
    await hrEncashmentApi.cancel(10);
    expect(spy).toHaveBeenCalledWith(
      expect.stringContaining('/10/cancel/'),
      {}
    );
  });

  it('calls submit endpoint with POST and record ID', async () => {
    const spy = vi.spyOn(http, 'post').mockResolvedValueOnce({ id: 10, status: 'Submitted' });
    await hrEncashmentApi.submit(10);
    expect(spy).toHaveBeenCalledWith(
      expect.stringContaining('/10/submit/'),
      {}
    );
  });

  it('calls getHistory endpoint with GET and record ID', async () => {
    const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ history: [] });
    await hrEncashmentApi.getHistory(10);
    expect(spy).toHaveBeenCalledWith(
      expect.stringContaining('/10/history/')
    );
  });

  it('calls getModelHistory endpoint with GET', async () => {
    const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ history: [] });
    await hrEncashmentApi.getModelHistory();
    expect(spy).toHaveBeenCalledWith(
      expect.stringContaining('/model-history/'),
      { params: {} }
    );
  });

  it('calls getEncashable endpoint with GET and encashable params', async () => {
    const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ encashable: {} });
    await hrEncashmentApi.getEncashable({ company_id: 1, employee_id: 'EMP-01' });
    expect(spy).toHaveBeenCalledWith(
      expect.stringContaining('/utils/'),
      expect.objectContaining({
        params: expect.objectContaining({
          encashable: 'true',
          company_id: 1,
          employee_id: 'EMP-01',
        }),
      })
    );
  });

  it('declares detail guideId and rejects non-numeric days cleanly via core Zod helpers', () => {
    expect(hrEncashmentDetailConfig.guideId).toBe('hr-encashment/detail');
    expect(hrEncashmentDetailConfig.statsGuideAnchor).toBe('hr-encashment/detail.stats');

    const stringDays = createHREncashmentSchema.safeParse({
      employee: 101,
      number_of_days_requested: '4',
    });
    expect(stringDays.success).toBe(true);
    expect(stringDays.data.employee).toBe('101');
    expect(stringDays.data.number_of_days_requested).toBe(4);

    const invalidDays = createHREncashmentSchema.safeParse({
      employee: 'EMP-001',
      number_of_days_requested: 'abc',
    });
    expect(invalidDays.success).toBe(false);
    expect(invalidDays.error?.issues[0]?.message).toBe('Days requested must be a valid number.');
  });
});
