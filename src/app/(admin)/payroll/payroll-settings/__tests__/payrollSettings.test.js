import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';
import { authenticatedFetch } from '@/utils/secureTokenManager';

vi.mock('@/utils/secureTokenManager', () => ({
  authenticatedFetch: vi.fn(),
}));

import {
  ATTENDANCE_PAY_RULES_CONFIG,
  PAYROLL_SETTINGS_CONFIG,
} from '../config/module.config';
import { buildPayrollSettingsFormConfig } from '../config/form.config';
import { payrollSettingsApi } from '../utils/payrollSettingsApi';
import { attendancePayRuleApi } from '../utils/attendancePayRuleApi';
import { payrollDisbursementSettingsApi } from '@/utils/payrollDisbursementSettingsApi';
import {
  PAYROLL_SETTINGS_DEFAULT_VALUES,
  attendancePayRuleSchema,
  payrollSettingsSchema,
  toAttendancePayRulePayload,
  toPayrollSettingsPayload,
} from '../schemas/payrollSettingsSchema';

describe('Payroll Settings & Attendance Pay Rules (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(PAYROLL_SETTINGS_CONFIG);
  testModuleConfig(ATTENDANCE_PAY_RULES_CONFIG);

  testCrudApi(attendancePayRuleApi, {
    basePath: ATTENDANCE_PAY_RULES_CONFIG.apiBasePath,
    methods: ['get', 'create', 'update', 'delete', 'getUtils', 'getHistory', 'getModelHistory'],
  });

  testZodSchema(payrollSettingsSchema, {
    validPayload: {
      ...PAYROLL_SETTINGS_DEFAULT_VALUES,
      company: '1',
    },
    invalidCases: [
      {
        description: 'fiscal end before fiscal start when auto tax enabled',
        payload: {
          ...PAYROLL_SETTINGS_DEFAULT_VALUES,
          company: '1',
          tax_calculation_enabled: true,
          auto_calculate_tax: true,
          fiscal_start: '2027-07-01',
          fiscal_end: '2026-06-30',
        },
        expectedPath: 'fiscal_end',
      },
      {
        description: 'pay period start day out of range',
        payload: {
          ...PAYROLL_SETTINGS_DEFAULT_VALUES,
          company: '1',
          pay_period_start_day: 32,
        },
        expectedPath: 'pay_period_start_day',
      },
    ],
  });

  testZodSchema(attendancePayRuleSchema, {
    validPayload: {
      company: '1',
      status: 'late',
      mode: 'THRESHOLD',
      pay_percentage: '100.00',
      occurrence_threshold: 3,
      penalty_days: '1.00',
      penalty_percentage: '100.00',
      effective_from: '2026-01-01',
      effective_to: '',
      is_active: true,
    },
    invalidCases: [
      {
        description: 'effective_to earlier than effective_from',
        payload: {
          company: '1',
          status: 'absent',
          mode: 'PER_OCCURRENCE',
          pay_percentage: '0.00',
          effective_from: '2026-03-01',
          effective_to: '2026-02-01',
        },
        expectedPath: 'effective_to',
      },
      {
        description: 'pay_percentage exceeds 100',
        payload: {
          company: '1',
          status: 'half_day',
          mode: 'PER_OCCURRENCE',
          pay_percentage: '120',
          effective_from: '2026-01-01',
        },
        expectedPath: 'pay_percentage',
      },
    ],
  });

  describe('Payload Builders & Custom Endpoints', () => {
    it('strips auto-tax fields when tax calculation is disabled', () => {
      const payload = toPayrollSettingsPayload({
        ...PAYROLL_SETTINGS_DEFAULT_VALUES,
        company: '2',
        tax_calculation_enabled: false,
      });
      expect(payload.company).toBe(2);
      expect(payload).not.toHaveProperty('fiscal_start');
      expect(payload).not.toHaveProperty('exemption_amount');
    });

    it('formats attendance pay rule payloads cleanly', () => {
      const payload = toAttendancePayRulePayload({
        company: '2',
        location: '10',
        department: '',
        status: 'absent',
        mode: 'PER_OCCURRENCE',
        pay_percentage: 0,
        occurrence_threshold: 1,
        penalty_days: 1,
        penalty_percentage: 100,
        effective_from: '2026-01-01',
        effective_to: '',
        is_active: true,
      });
      expect(payload).toEqual({
        company: 2,
        location: 10,
        department: null,
        status: 'absent',
        mode: 'PER_OCCURRENCE',
        pay_percentage: '0.00',
        occurrence_threshold: 1,
        penalty_days: '1.00',
        penalty_percentage: '100.00',
        effective_from: '2026-01-01',
        effective_to: null,
        is_active: true,
      });
    });

    it('handles confirmed 404 absence vs 500 error in payrollSettingsApi.getCompanySettings', async () => {
      authenticatedFetch.mockResolvedValueOnce(new Response('Not found', { status: 404 }));
      expect(await payrollSettingsApi.getCompanySettings('1')).toBeNull();

      authenticatedFetch.mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Server failure' }), { status: 500 })
      );
      await expect(payrollSettingsApi.getCompanySettings('1')).rejects.toMatchObject({
        message: 'Server failure',
        status: 500,
      });
    });

    it('targets attendance preview and disbursement settings endpoints via httpClient', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({});
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ id: 5 });
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValue({ id: 5 });

      await attendancePayRuleApi.preview('EMP-1', 12);
      expect(getSpy).toHaveBeenCalledWith(
        '/api/service_payroll/payroll-settings/attendance-rules/preview/',
        { params: { employee_id: 'EMP-1', pay_period_id: 12 } }
      );

      await payrollDisbursementSettingsApi.get('1');
      expect(getSpy).toHaveBeenCalledWith('/api/service_payroll/payroll/disbursement-settings/', {
        params: { company_id: '1' },
      });

      await payrollDisbursementSettingsApi.save(null, { company: '1' });
      expect(postSpy).toHaveBeenCalledWith(
        '/api/service_payroll/payroll/disbursement-settings/create/',
        { company: '1' }
      );

      await payrollDisbursementSettingsApi.save({ id: 5 }, { company: '1' });
      expect(patchSpy).toHaveBeenCalledWith(
        '/api/service_payroll/payroll/disbursement-settings/5/update/',
        { company: '1' }
      );
    });

    it('builds declarative Arch F formConfig and exposes getConfig/getLookups for CrudConfigPage', async () => {
      const cfg = buildPayrollSettingsFormConfig({
        companyId: '7',
        lookups: {
          frequency_choices: { MONTHLY: 'Monthly' },
          currency_choices: { BDT: 'BDT' },
          exemption_choices: { FIXED: 'Fixed' },
        },
      });
      expect(cfg.sections.map((s) => s.key)).toEqual(['general', 'overtime', 'tax', 'penalty']);
      expect(cfg.defaultValues.company).toBe('7');
      expect(cfg.initialValues(null).company).toBe('7');
      expect(cfg.initialValues({ company: 9, payroll_frequency: 'MONTHLY' }).company).toBe('9');

      const submitted = cfg.transformSubmit({
        ...PAYROLL_SETTINGS_DEFAULT_VALUES,
        company: '',
        tax_calculation_enabled: false,
      });
      expect(submitted.company).toBe(7);
      expect(submitted).not.toHaveProperty('fiscal_start');

      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ frequency_choices: {} });
      await payrollSettingsApi.getLookups();
      expect(getSpy).toHaveBeenCalledWith('/api/service_payroll/payroll-settings/utils/', {
        params: { static: 'true' },
      });

      authenticatedFetch.mockResolvedValueOnce(new Response('Not found', { status: 404 }));
      expect(await payrollSettingsApi.getConfig('7')).toBeNull();
    });
  });
});
