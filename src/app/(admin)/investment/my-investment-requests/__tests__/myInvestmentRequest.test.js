import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';
import { DETAILS_ACTIONS } from '@/core';

import { MY_INVESTMENT_CONFIG } from '../config/module.config';
import {
  MY_INVESTMENT_DETAIL_CONFIG,
  buildMyInvestmentRequestDetailsSections,
} from '../config/detail.config';
import {
  employeeInvestmentRequestApi,
  normalizeInvestmentRequestRecord,
} from '../utils/employeeInvestmentRequestApi';
import { myInvestmentRequestSchema } from '../config/form.config';

describe('My Investment Requests Module (Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(MY_INVESTMENT_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares proper headerActions, listActions, and detailsActions', () => {
      expect(MY_INVESTMENT_CONFIG.headerActions).toContain('create');
      expect(MY_INVESTMENT_CONFIG.listActions).toContain('view');
      expect(MY_INVESTMENT_CONFIG.listActions).toContain('history');
      expect(MY_INVESTMENT_CONFIG.detailsActions).toContain('edit');
      expect(MY_INVESTMENT_CONFIG.detailsActions).toContain('submit');
      expect(MY_INVESTMENT_CONFIG.detailsActions).toContain('cancel');
      expect(MY_INVESTMENT_CONFIG.detailsActions).toContain('history');
    });

    it('declares filters, search config, and emptyText', () => {
      expect(MY_INVESTMENT_CONFIG.filterKeys).toEqual([
        'fiscal_year',
        'investment_type',
        'declaration_status',
      ]);
      expect(MY_INVESTMENT_CONFIG.search.placeholder).toBe('Search investment requests...');
      expect(MY_INVESTMENT_CONFIG.emptyText).toBe('No investment requests found.');
    });
  });

  // 2. Generalized API Contract Test
  testCrudApi(employeeInvestmentRequestApi, {
    basePath: MY_INVESTMENT_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Custom API Action Endpoint Contract Tests & Normalization
  describe('Specific Workflow API Endpoints and Normalization', () => {
    it('cancels investment request via PATCH /cancel/', async () => {
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValue({ status: 'Cancelled' });
      const res = await employeeInvestmentRequestApi.cancel(55);
      expect(patchSpy).toHaveBeenCalledWith(
        `${MY_INVESTMENT_CONFIG.apiBasePath}/55/cancel/`
      );
      expect(res).toEqual({ status: 'Cancelled' });
    });

    it('submits investment request via POST /submit/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ status: 'Submitted' });
      const res = await employeeInvestmentRequestApi.submit(55);
      expect(postSpy).toHaveBeenCalledWith(
        `${MY_INVESTMENT_CONFIG.apiBasePath}/55/submit/`
      );
      expect(res).toEqual({ status: 'Submitted' });
    });

    it('normalizes single records and arrays with status and status_display', () => {
      const raw = {
        id: 1,
        declaration_status: 'SUBMITTED',
        declaration_status_display: 'Submitted',
      };
      const normalized = normalizeInvestmentRequestRecord(raw);
      expect(normalized.status).toBe('SUBMITTED');
      expect(normalized.status_display).toBe('Submitted');

      const nullNormalized = normalizeInvestmentRequestRecord(null);
      expect(nullNormalized).toBeNull();
    });

    it('normalizes list response items in get method', async () => {
      vi.spyOn(http, 'get').mockResolvedValue({
        results: [
          { id: 10, declaration_status: 'APPROVED', declaration_status_display: 'Approved' },
        ],
      });
      const data = await employeeInvestmentRequestApi.get({ page: 1 });
      expect(data.results[0].status).toBe('APPROVED');
      expect(data.results[0].status_display).toBe('Approved');
    });

    it('normalizes single record in getById method', async () => {
      vi.spyOn(http, 'get').mockResolvedValue({
        id: 10,
        declaration_status: 'DRAFT',
        declaration_status_display: 'Draft',
      });
      const data = await employeeInvestmentRequestApi.getById(10);
      expect(data.status).toBe('DRAFT');
      expect(data.status_display).toBe('Draft');
    });
  });

  // 4. Universal Details Config Contract Tests
  describe('MY_INVESTMENT_DETAIL_CONFIG Contracts', () => {
    const mockRecord = {
      id: 12,
      declaration_status: 'SUBMITTED',
      declaration_status_display: 'Submitted',
      investment_type: 'LIFE_INSURANCE',
      investment_type_display: 'Life Insurance',
      fiscal_year: '2026',
      investment_amount: '50000.00',
      investment_date: '2026-02-01',
      maturity_date: '2031-02-01',
      declaration_date: '2026-02-02',
      days_to_maturity: 1825,
      is_matured: false,
      investment_description: 'Self-service insurance investment declaration',
      investment_document: 'https://example.com/insurance.pdf',
      created_by_hr: false,
      employee_details: {
        employee_full_name: 'John Smith',
        employee_id: 'EMP-007',
        employee_department_name: 'Operations',
        employee_designation_name: 'Operations Specialist',
        employee_status: 'Active',
      },
    };

    it('has correct declarative actions', () => {
      const { EDIT, SUBMIT, CANCEL, HISTORY } = DETAILS_ACTIONS;
      expect(MY_INVESTMENT_DETAIL_CONFIG.actions).toEqual([
        EDIT,
        SUBMIT,
        CANCEL,
        HISTORY,
      ]);
    });

    it('resolves title correctly', () => {
      expect(MY_INVESTMENT_DETAIL_CONFIG.title(mockRecord)).toBe(
        'My Investment Request - Life Insurance'
      );
      expect(MY_INVESTMENT_DETAIL_CONFIG.title({})).toBe(
        'My Investment Request - Investment Request'
      );
    });

    it('resolves subtitle correctly', () => {
      const subtitle = MY_INVESTMENT_DETAIL_CONFIG.subtitle(mockRecord);
      expect(subtitle).toContain('Fiscal Year: 2026');
      expect(subtitle).toContain('Declared:');
    });

    it('resolves status and status_display correctly', () => {
      expect(MY_INVESTMENT_DETAIL_CONFIG.status(mockRecord)).toBe('Submitted');
      expect(MY_INVESTMENT_DETAIL_CONFIG.status_display(mockRecord)).toBe('Submitted');
    });

    it('declares summary stats correctly', () => {
      expect(Array.isArray(MY_INVESTMENT_DETAIL_CONFIG.stats)).toBe(true);
      expect(MY_INVESTMENT_DETAIL_CONFIG.stats).toHaveLength(4);

      const amountStat = MY_INVESTMENT_DETAIL_CONFIG.stats[0];
      expect(amountStat.label).toBe('Investment Amount');
      expect(amountStat.value(mockRecord)).toContain('50,000');

      const yearStat = MY_INVESTMENT_DETAIL_CONFIG.stats[1];
      expect(yearStat.label).toBe('Fiscal Year');
      expect(yearStat.value(mockRecord)).toBe('2026');
    });

    it('builds canonical sections with correct field mappings', () => {
      const sections = MY_INVESTMENT_DETAIL_CONFIG.sections(mockRecord);
      expect(sections).toHaveLength(3);

      expect(sections[0].title).toBe('Investment Overview & Terms');
      expect(sections[0].fields.find((f) => f.label === 'Declaration Status').value).toBe('Submitted');
      expect(sections[0].fields.find((f) => f.label === 'Investment Amount').value).toBe('50000.00');

      expect(sections[1].title).toBe('Employee Information');
      expect(sections[1].fields.find((f) => f.label === 'Employee Name').value).toBe('John Smith');
      expect(sections[1].fields.find((f) => f.label === 'Declaration Origin').value).toBe(
        'Employee Self-Service'
      );

      expect(sections[2].title).toBe('Statement & Supporting Documentation');
      expect(sections[2].fields.find((f) => f.label === 'Supporting Document').value).toBe(
        'https://example.com/insurance.pdf'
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
    fiscal_year: String(currentYear),
    investment_type: 'LIFE_INSURANCE',
    investment_amount: 25000,
    investment_date: localTodayStr,
    maturity_date: `${currentYear + 5}-12-31`,
    investment_description: 'Annual life insurance premium',
  };

  testZodSchema(myInvestmentRequestSchema, {
    validPayload,
    invalidCases: [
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
        payload: { ...validPayload, investment_amount: -500 },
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
          investment_date: `${currentYear}-08-01`,
          maturity_date: `${currentYear}-07-01`,
        },
        expectedPath: 'maturity_date',
        expectedError: 'after investment date',
      },
    ],
  });

  describe('Local Calendar Date Semantics', () => {
    it('accepts Jan 1 for its fiscal year and rejects tomorrow across local/UTC boundaries', () => {
      vi.useFakeTimers();
      try {
        vi.setSystemTime(new Date(2026, 10, 29, 19, 0, 0));

        const janFirst = myInvestmentRequestSchema.safeParse({
          ...validPayload,
          fiscal_year: '2026',
          investment_date: '2026-01-01',
          maturity_date: '2028-01-01',
        });
        expect(janFirst.success).toBe(true);

        const todayLocal = myInvestmentRequestSchema.safeParse({
          ...validPayload,
          fiscal_year: '2026',
          investment_date: '2026-11-29',
          maturity_date: '2028-11-29',
        });
        expect(todayLocal.success).toBe(true);

        const tomorrowLocal = myInvestmentRequestSchema.safeParse({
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

    it('coerces numeric fiscal years, IDs, and string amounts cleanly', () => {
      const coerced = myInvestmentRequestSchema.safeParse({
        ...validPayload,
        fiscal_year: currentYear,
        investment_type: 105,
        investment_amount: '55000',
      });
      expect(coerced.success).toBe(true);
      expect(coerced.data.fiscal_year).toBe(String(currentYear));
      expect(coerced.data.investment_type).toBe('105');
      expect(coerced.data.investment_amount).toBe(55000);

      const badAmount = myInvestmentRequestSchema.safeParse({
        ...validPayload,
        investment_amount: 'not-a-number',
      });
      expect(badAmount.success).toBe(false);
      expect(badAmount.error.issues[0].message).toBe('Investment amount must be a number.');
    });
  });
});
