import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { MY_INVESTMENT_CONFIG } from '../config/module.config';
import { employeeInvestmentRequestApi } from '../utils/employeeInvestmentRequestApi';
import { myInvestmentRequestSchema } from '../schemas/myInvestmentRequestSchema';
import { buildMyInvestmentRequestDetailsSections } from '../hooks/useMyInvestmentRequestDetailsConfig';

describe('My Investment Requests Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(MY_INVESTMENT_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(employeeInvestmentRequestApi, {
    basePath: MY_INVESTMENT_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Custom API Action Endpoint Contract Tests (cancel & submit)
  describe('Specific Workflow API Endpoints', () => {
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
  });

  // 4. Generalized Zod Schema Validation Tests
  const currentYear = new Date().getFullYear();
  const validPayload = {
    fiscal_year: String(currentYear),
    investment_type: 'LIFE_INSURANCE',
    investment_amount: 25000,
    investment_date: new Date().toISOString().split('T')[0],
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

  // 5. Details Section Structure Builder Test
  describe('buildMyInvestmentRequestDetailsSections', () => {
    it('builds canonical 3 sections with correct field mappings', () => {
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

      const sections = buildMyInvestmentRequestDetailsSections(mockRecord);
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
});
