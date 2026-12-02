import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';
import { DETAILS_ACTIONS } from '@/core';

import { EMPLOYEE_INVESTMENT_CONFIG } from '../config/module.config';
import {
  EMPLOYEE_INVESTMENT_DETAIL_CONFIG,
  buildEmployeeInvestmentDetailsSections,
} from '../config/detail.config';
import {
  employeeInvestmentManagementApi,
  normalizeInvestmentRecord,
} from '../utils/employeeInvestmentManagementApi';
import {
  employeeInvestmentSchema,
  editEmployeeInvestmentSchema,
} from '../config/form.config';
import { useEmployeeInvestmentManagementTableConfig } from '../hooks/useEmployeeInvestmentManagementTableConfig';

describe('Employee Investment Management Module (Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(EMPLOYEE_INVESTMENT_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares proper headerActions and listActions', () => {
      expect(EMPLOYEE_INVESTMENT_CONFIG.headerActions).toContain('create');
      expect(EMPLOYEE_INVESTMENT_CONFIG.headerActions).toContain('modelHistory');
      expect(EMPLOYEE_INVESTMENT_CONFIG.listActions).toContain('view');
      expect(EMPLOYEE_INVESTMENT_CONFIG.listActions).toContain('history');
    });

    it('declares detailsActions for workflow and audit', () => {
      expect(EMPLOYEE_INVESTMENT_CONFIG.detailsActions).toContain('edit');
      expect(EMPLOYEE_INVESTMENT_CONFIG.detailsActions).toContain('submit');
      expect(EMPLOYEE_INVESTMENT_CONFIG.detailsActions).toContain('cancel');
      expect(EMPLOYEE_INVESTMENT_CONFIG.detailsActions).toContain('history');
    });

    it('declares filters, search, and emptyText config', () => {
      expect(EMPLOYEE_INVESTMENT_CONFIG.filterKeys).toEqual([
        'employee',
        'fiscal_year',
        'declaration_status',
      ]);
      expect(EMPLOYEE_INVESTMENT_CONFIG.search.placeholder).toBe('Search by employee name or ID...');
      expect(EMPLOYEE_INVESTMENT_CONFIG.emptyText).toBe('No investment declarations found.');
    });
  });

  // 2. Generalized API Contract Test
  testCrudApi(employeeInvestmentManagementApi, {
    basePath: EMPLOYEE_INVESTMENT_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Custom API Action Endpoint Contract Tests & Normalization
  describe('Specific Workflow API Endpoints and Normalization', () => {
    it('cancels investment record via PATCH /cancel/', async () => {
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValue({ status: 'Cancelled' });
      const res = await employeeInvestmentManagementApi.cancel(99);
      expect(patchSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_INVESTMENT_CONFIG.apiBasePath}/99/cancel/`
      );
      expect(res).toEqual({ status: 'Cancelled' });
    });

    it('submits investment record via POST /submit/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ status: 'Submitted' });
      const res = await employeeInvestmentManagementApi.submit(99);
      expect(postSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_INVESTMENT_CONFIG.apiBasePath}/99/submit/`
      );
      expect(res).toEqual({ status: 'Submitted' });
    });

    it('normalizes single records and arrays with status and status_display', () => {
      const raw = {
        id: 1,
        declaration_status: 'DRAFT',
        declaration_status_display: 'Draft',
      };
      const normalized = normalizeInvestmentRecord(raw);
      expect(normalized.status).toBe('DRAFT');
      expect(normalized.status_display).toBe('Draft');

      const nullNormalized = normalizeInvestmentRecord(null);
      expect(nullNormalized).toBeNull();
    });

    it('normalizes list response items in get method', async () => {
      vi.spyOn(http, 'get').mockResolvedValue({
        results: [
          { id: 10, declaration_status: 'APPROVED', declaration_status_display: 'Approved' },
        ],
      });
      const data = await employeeInvestmentManagementApi.get({ page: 1 });
      expect(data.results[0].status).toBe('APPROVED');
      expect(data.results[0].status_display).toBe('Approved');
    });

    it('normalizes single record in getById method', async () => {
      vi.spyOn(http, 'get').mockResolvedValue({
        id: 10,
        declaration_status: 'SUBMITTED',
        declaration_status_display: 'Submitted',
      });
      const data = await employeeInvestmentManagementApi.getById(10);
      expect(data.status).toBe('SUBMITTED');
      expect(data.status_display).toBe('Submitted');
    });
  });

  // 4. Universal Details Config Contract Tests
  describe('EMPLOYEE_INVESTMENT_DETAIL_CONFIG Contracts', () => {
    const mockRecord = {
      id: 10,
      declaration_status: 'DRAFT',
      declaration_status_display: 'Draft',
      investment_type: 'DPS',
      investment_type_display: 'Deposit Pension Scheme',
      fiscal_year: '2026',
      investment_amount: '120000.00',
      investment_date: '2026-01-15',
      maturity_date: '2028-01-15',
      declaration_date: '2026-01-16',
      days_to_maturity: 730,
      is_matured: false,
      investment_description: 'Test DPS declaration',
      investment_document: 'https://example.com/doc.pdf',
      created_by_hr: true,
      employee_details: {
        employee_full_name: 'Jane Doe',
        employee_id: 'EMP-001',
        employee_department_name: 'Engineering',
        employee_designation_name: 'Senior Architect',
        employee_status: 'Active',
      },
    };

    it('has correct declarative actions', () => {
      const { EDIT, SUBMIT, CANCEL, HISTORY } = DETAILS_ACTIONS;
      expect(EMPLOYEE_INVESTMENT_DETAIL_CONFIG.actions).toEqual([
        EDIT,
        SUBMIT,
        CANCEL,
        HISTORY,
      ]);
    });

    it('resolves title correctly', () => {
      expect(EMPLOYEE_INVESTMENT_DETAIL_CONFIG.title(mockRecord)).toBe(
        'Jane Doe - Investment Details'
      );
      expect(EMPLOYEE_INVESTMENT_DETAIL_CONFIG.title({})).toBe(
        'Employee - Investment Details'
      );
    });

    it('resolves subtitle correctly', () => {
      const subtitle = EMPLOYEE_INVESTMENT_DETAIL_CONFIG.subtitle(mockRecord);
      expect(subtitle).toContain('Fiscal Year: 2026');
      expect(subtitle).toContain('Declared:');
    });

    it('resolves status and status_display correctly', () => {
      expect(EMPLOYEE_INVESTMENT_DETAIL_CONFIG.status(mockRecord)).toBe('Draft');
      expect(EMPLOYEE_INVESTMENT_DETAIL_CONFIG.status_display(mockRecord)).toBe('Draft');
    });

    it('declares 4 summary stats cards', () => {
      expect(EMPLOYEE_INVESTMENT_DETAIL_CONFIG.stats).toBeDefined();
      expect(EMPLOYEE_INVESTMENT_DETAIL_CONFIG.stats).toHaveLength(4);
      expect(EMPLOYEE_INVESTMENT_DETAIL_CONFIG.stats[0].label).toBe('Investment Amount');
      expect(EMPLOYEE_INVESTMENT_DETAIL_CONFIG.stats[1].label).toBe('Fiscal Year');
    });

    it('builds canonical 3 sections with correct field mappings', () => {
      const sections = EMPLOYEE_INVESTMENT_DETAIL_CONFIG.sections(mockRecord);
      expect(sections).toHaveLength(3);

      expect(sections[0].title).toBe('Employee Profile');
      expect(sections[0].fields.find((f) => f.label === 'Full Name').value).toBe('Jane Doe');
      expect(sections[0].fields.find((f) => f.label === 'Declaration Origin').value).toBe(
        'Declared by HR'
      );

      expect(sections[1].title).toBe('Investment Overview & Financial Terms');
      expect(sections[1].fields.find((f) => f.label === 'Declaration Status').value).toBe('Draft');
      expect(sections[1].fields.find((f) => f.label === 'Investment Amount').value).toBe('120000.00');

      expect(sections[2].title).toBe('Statement & Supporting Documentation');
      expect(sections[2].fields.find((f) => f.label === 'Supporting Document').value).toBe(
        'https://example.com/doc.pdf'
      );
    });
  });

  // 5. Generalized Zod Schema Validation Tests
  const now = new Date();
  const currentYear = now.getFullYear();
  const localTodayStr = `${currentYear}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const validPayload = {
    employee: '42',
    fiscal_year: String(currentYear),
    investment_type: 'DPS',
    investment_amount: 50000,
    investment_date: localTodayStr,
    maturity_date: `${currentYear + 2}-12-31`,
    investment_description: 'Monthly DPS plan',
  };

  testZodSchema(employeeInvestmentSchema, {
    validPayload,
    invalidCases: [
      {
        description: 'missing employee selection',
        payload: { ...validPayload, employee: '' },
        expectedPath: 'employee',
        expectedError: 'required',
      },
      {
        description: 'missing fiscal year',
        payload: { ...validPayload, fiscal_year: '' },
        expectedPath: 'fiscal_year',
        expectedError: 'required',
      },
      {
        description: 'missing investment type',
        payload: { ...validPayload, investment_type: '' },
        expectedPath: 'investment_type',
        expectedError: 'required',
      },
      {
        description: 'zero investment amount',
        payload: { ...validPayload, investment_amount: 0 },
        expectedPath: 'investment_amount',
        expectedError: 'greater than 0',
      },
      {
        description: 'negative investment amount',
        payload: { ...validPayload, investment_amount: -1000 },
        expectedPath: 'investment_amount',
        expectedError: 'greater than 0',
      },
      {
        description: 'missing investment date',
        payload: { ...validPayload, investment_date: '' },
        expectedPath: 'investment_date',
        expectedError: 'required',
      },
      {
        description: 'maturity date before investment date',
        payload: {
          ...validPayload,
          investment_date: `${currentYear}-06-01`,
          maturity_date: `${currentYear}-05-01`,
        },
        expectedPath: 'maturity_date',
        expectedError: 'after investment date',
      },
    ],
  });

  describe('Edit Schema Isolation', () => {
    it('allows omitting employee in edit schema', () => {
      const editPayload = {
        fiscal_year: String(currentYear),
        investment_type: 'DPS',
        investment_amount: 60000,
        investment_date: localTodayStr,
      };
      const result = editEmployeeInvestmentSchema.safeParse(editPayload);
      expect(result.success).toBe(true);
    });

    it('uses consistent local calendar-date semantics for Jan 1 and local day boundaries', () => {
      vi.useFakeTimers();
      try {
        vi.setSystemTime(new Date(2026, 10, 29, 19, 0, 0));

        const janFirst = employeeInvestmentSchema.safeParse({
          ...validPayload,
          fiscal_year: '2026',
          investment_date: '2026-01-01',
          maturity_date: '2028-01-01',
        });
        expect(janFirst.success).toBe(true);

        const todayLocal = employeeInvestmentSchema.safeParse({
          ...validPayload,
          fiscal_year: '2026',
          investment_date: '2026-11-29',
          maturity_date: '2028-11-29',
        });
        expect(todayLocal.success).toBe(true);

        const tomorrowLocal = employeeInvestmentSchema.safeParse({
          ...validPayload,
          fiscal_year: '2026',
          investment_date: '2026-11-30',
          maturity_date: '2028-11-30',
        });
        expect(tomorrowLocal.success).toBe(false);
        expect(tomorrowLocal.error.issues[0].message).toContain('cannot be in the future');
      } finally {
        vi.useRealTimers();
      }
    });

    it('coerces numeric IDs, string amounts, and optional empty employee via core Zod helpers', () => {
      const coerced = employeeInvestmentSchema.safeParse({
        ...validPayload,
        employee: 42,
        fiscal_year: currentYear,
        investment_type: 105,
        investment_amount: '75000',
      });
      expect(coerced.success).toBe(true);
      expect(coerced.data.employee).toBe('42');
      expect(coerced.data.fiscal_year).toBe(String(currentYear));
      expect(coerced.data.investment_type).toBe('105');
      expect(coerced.data.investment_amount).toBe(75000);

      const nonNumericAmount = employeeInvestmentSchema.safeParse({
        ...validPayload,
        investment_amount: 'abc',
      });
      expect(nonNumericAmount.success).toBe(false);
      expect(nonNumericAmount.error.issues[0].message).toBe('Investment amount must be a number.');

      const nullEmployeeEdit = editEmployeeInvestmentSchema.safeParse({
        employee: null,
        fiscal_year: currentYear,
        investment_type: 'DPS',
        investment_amount: '25000',
        investment_date: localTodayStr,
      });
      expect(nullEmployeeEdit.success).toBe(true);
    });
  });
});
