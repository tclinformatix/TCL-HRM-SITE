import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';
import { authenticatedFetch } from '@/utils/secureTokenManager';

vi.mock('@/utils/secureTokenManager', () => ({
  authenticatedFetch: vi.fn(),
}));

import { PAYROLL_GROUP_CONFIG } from '../config/module.config';
import { GroupConflictError, payrollGroupApi, toPayload } from '../utils/payrollGroupApi';
import { payrollGroupSchema } from '../schemas/payrollGroupSchema';

describe('Payroll Groups Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(PAYROLL_GROUP_CONFIG);

  testCrudApi(payrollGroupApi, {
    basePath: PAYROLL_GROUP_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'delete', 'getUtils', 'getHistory', 'getModelHistory'],
  });

  testZodSchema(payrollGroupSchema, {
    validPayload: {
      company: '1',
      name: 'Operators',
      description: 'Plant operators',
      is_active: true,
      employee_ids: ['101', '102'],
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: { company: '', name: 'Operators', is_active: true, employee_ids: [] },
        expectedPath: 'company',
      },
      {
        description: 'blank group name',
        payload: { company: '1', name: '   ', is_active: true, employee_ids: [] },
        expectedPath: 'name',
      },
      {
        description: 'group name exceeding 100 chars',
        payload: { company: '1', name: 'A'.repeat(101), is_active: true, employee_ids: [] },
        expectedPath: 'name',
      },
    ],
  });

  describe('Payroll Group API & Conflict Contracts', () => {
    const base = PAYROLL_GROUP_CONFIG.apiBasePath;

    it('builds normalized payload and handles options/employees endpoints', async () => {
      const payload = toPayload({
        company: '5',
        name: '  Drivers  ',
        description: '  Fleet  ',
        is_active: true,
        employee_ids: [10, 20],
        move_existing: false,
      });
      expect(payload).toEqual({
        company: 5,
        name: 'Drivers',
        description: 'Fleet',
        is_active: true,
        employee_ids: ['10', '20'],
        move_existing: false,
      });

      const getSpy = vi.spyOn(http, 'get').mockResolvedValue([]);
      await payrollGroupApi.options('5');
      expect(getSpy).toHaveBeenCalledWith(`${base}/options/`, { params: { company_id: '5' } });

      await payrollGroupApi.employees('5');
      expect(getSpy).toHaveBeenCalledWith(`${base}/employees/`, { params: { company_id: '5' } });
    });

    it('throws GroupConflictError with conflict rows on HTTP 409 during create/update', async () => {
      const conflicts = [
        { id: 10, employee_id: 'EMP-10', name: 'Karim', group_id: 2, group: 'Field' },
      ];
      authenticatedFetch.mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Conflict', conflicts }), { status: 409 })
      );

      await expect(
        payrollGroupApi.create({ company: '1', name: 'Operators', employee_ids: ['10'] })
      ).rejects.toMatchObject({
        name: 'GroupConflictError',
        conflicts,
      });

      authenticatedFetch.mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 9, name: 'Operators' }), { status: 200 })
      );
      const saved = await payrollGroupApi.update(9, {
        company: '1',
        name: 'Operators',
        employee_ids: ['10'],
        move_existing: true,
      });
      expect(saved).toEqual({ id: 9, name: 'Operators' });
      const [, init] = authenticatedFetch.mock.calls.at(-1);
      expect(init.method).toBe('PATCH');
      expect(JSON.parse(init.body)).not.toHaveProperty('company');
      expect(JSON.parse(init.body).move_existing).toBe(true);
    });

    it('GroupConflictError is an instance of Error with empty array fallback', () => {
      const err = new GroupConflictError('Conflict');
      expect(err).toBeInstanceOf(Error);
      expect(err.conflicts).toEqual([]);
    });
  });
});
