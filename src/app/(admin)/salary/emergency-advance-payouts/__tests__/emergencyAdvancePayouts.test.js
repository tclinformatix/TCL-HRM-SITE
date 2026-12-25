import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { EMERGENCY_ADVANCE_PAYOUT_CONFIG } from '../config/module.config';
import {
  EMERGENCY_ADVANCE_PAYOUT_DETAIL_CONFIG,
  buildEmergencyAdvancePayoutDetailsSections,
} from '../config/detail.config';
import { emergencyAdvancePayoutApi, errorBody, errorText } from '../utils/emergencyAdvancePayoutApi';
import { editEmergencyAdvancePayoutSchema } from '../schemas/emergencyAdvancePayoutSchema';
import { buildEmergencyAdvancePayoutColumns } from '../hooks/useEmergencyAdvancePayoutTableConfig';

describe('Emergency Advance & Early Payouts Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(EMERGENCY_ADVANCE_PAYOUT_CONFIG);

  testCrudApi(emergencyAdvancePayoutApi, {
    basePath: EMERGENCY_ADVANCE_PAYOUT_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  describe('Specialized Emergency Workflow Endpoints', () => {
    it('fetches employee context, creation state, summary, resolution, and for-run cleanly', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({});

      await emergencyAdvancePayoutApi.getEmployeeContext('1', 'TCL101');
      expect(getSpy).toHaveBeenCalledWith(
        `${EMERGENCY_ADVANCE_PAYOUT_CONFIG.apiBasePath}/employee-context/`,
        { params: { company_id: '1', employee_id: 'TCL101' } }
      );

      await emergencyAdvancePayoutApi.getCreationState('1', 'TCL101', '12');
      expect(getSpy).toHaveBeenCalledWith(
        `${EMERGENCY_ADVANCE_PAYOUT_CONFIG.apiBasePath}/creation-state/`,
        { params: { company_id: '1', employee_id: 'TCL101', pay_period_id: '12' } }
      );

      await emergencyAdvancePayoutApi.getCreationState('1', 'TCL101', '12', 42);
      expect(getSpy).toHaveBeenCalledWith(
        `${EMERGENCY_ADVANCE_PAYOUT_CONFIG.apiBasePath}/creation-state/`,
        { params: { company_id: '1', employee_id: 'TCL101', pay_period_id: '12', record_id: 42 } }
      );

      await emergencyAdvancePayoutApi.getSummary({ companyId: '1', status: 'UNRESOLVED' });
      expect(getSpy).toHaveBeenCalledWith(
        `${EMERGENCY_ADVANCE_PAYOUT_CONFIG.apiBasePath}/summary/`,
        { params: { company_id: '1', status: 'UNRESOLVED' } }
      );

      await emergencyAdvancePayoutApi.getResolution(8);
      expect(getSpy).toHaveBeenCalledWith(
        `${EMERGENCY_ADVANCE_PAYOUT_CONFIG.apiBasePath}/8/resolution/`
      );

      await emergencyAdvancePayoutApi.getForRun(301);
      expect(getSpy).toHaveBeenCalledWith(
        `${EMERGENCY_ADVANCE_PAYOUT_CONFIG.apiBasePath}/for-run/`,
        { params: { payroll_run_id: 301 } }
      );
    });

    it('submits bulkCreate, resolveViaPayroll, and startAdvance via POST', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ ok: true });

      await emergencyAdvancePayoutApi.bulkCreate({ rows: [] }, { preview: true });
      expect(postSpy).toHaveBeenCalledWith(
        `${EMERGENCY_ADVANCE_PAYOUT_CONFIG.apiBasePath}/bulk-create/?preview=true`,
        { rows: [] }
      );

      await emergencyAdvancePayoutApi.resolveViaPayroll(8, { method: 'CASH' });
      expect(postSpy).toHaveBeenCalledWith(
        `${EMERGENCY_ADVANCE_PAYOUT_CONFIG.apiBasePath}/8/resolve/payroll/`,
        { method: 'CASH' }
      );

      await emergencyAdvancePayoutApi.startAdvance(8, { amount: 5000, submit_now: true });
      expect(postSpy).toHaveBeenCalledWith(
        `${EMERGENCY_ADVANCE_PAYOUT_CONFIG.apiBasePath}/8/resolve/advance/`,
        { amount: 5000, submit_now: true }
      );
    });

    it('parses errorBody and errorText cleanly from structured API errors', () => {
      const err = new Error(JSON.stringify({ code: 'over_cap', error: ['Too high'] }));
      expect(errorBody(err)).toEqual({ code: 'over_cap', error: ['Too high'] });
      expect(errorText(err)).toBe('Too high');
      expect(errorText(new Error('Plain failure'))).toBe('Plain failure');
    });
  });

  describe('Details Config, Table Columns, and Zod Edit Schema', () => {
    it('builds declarative details sections and columns', () => {
      const record = {
        id: 8,
        employee_id: 'TCL105',
        employee_name: 'Nadia Islam',
        pay_period_name: 'September 2026',
        amount: '12000',
        suggested_amount: '15000',
        status: 'UNRESOLVED',
        status_display: 'Unresolved',
        reason: 'Hospitalization',
        resolution: {
          payroll: { status: 'APPROVED', net_salary: 40000, outstanding: 40000 },
        },
      };
      expect(EMERGENCY_ADVANCE_PAYOUT_DETAIL_CONFIG.title(record)).toBe('Nadia Islam');
      expect(EMERGENCY_ADVANCE_PAYOUT_DETAIL_CONFIG.subtitle(record)).toBe(
        '#8 • TCL105 • September 2026'
      );
      const sections = buildEmergencyAdvancePayoutDetailsSections(record);
      expect(sections).toHaveLength(3);
      expect(sections.map((s) => s.title)).toEqual([
        'Request Overview',
        'Payroll for the Period',
        'Record & Audit Trail',
      ]);

      const cols = buildEmergencyAdvancePayoutColumns();
      expect(cols.map((c) => c.key)).toEqual([
        'employee_name',
        'pay_period_name',
        'amount',
        'status',
        'resolution_route',
        'next_action',
        'disbursement_date',
        'created_at',
      ]);
    });

    testZodSchema(editEmergencyAdvancePayoutSchema, {
      validPayload: {
        amount: 12000,
        reason: 'Medical emergency',
        remarks: 'Updated figure',
        acknowledge_over_cap: false,
      },
      invalidPayloads: [
        {
          description: 'rejects zero amount',
          payload: { amount: 0, reason: 'Medical emergency' },
          expectedPath: 'amount',
        },
        {
          description: 'rejects empty reason',
          payload: { amount: 5000, reason: '' },
          expectedPath: 'reason',
        },
      ],
    });
  });
});
