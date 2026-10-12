import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { EMPLOYEE_INVESTMENT_CONFIG } from '../config/module.config';
import { employeeInvestmentManagementApi } from '../utils/employeeInvestmentManagementApi';
import {
  employeeInvestmentSchema,
  editEmployeeInvestmentSchema,
} from '../schemas/employeeInvestmentSchema';
import { buildEmployeeInvestmentDetailsSections } from '../hooks/useEmployeeInvestmentManagementDetailsConfig';

describe('Employee Investment Management Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(EMPLOYEE_INVESTMENT_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(employeeInvestmentManagementApi, {
    basePath: EMPLOYEE_INVESTMENT_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Custom API Action Endpoint Contract Tests (cancel & submit)
  describe('Specific Workflow API Endpoints', () => {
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
  });

  // 4. Generalized Zod Schema Validation Tests
  const currentYear = new Date().getFullYear();
  const validPayload = {
    employee: '42',
    fiscal_year: String(currentYear),
    investment_type: 'DPS',
    investment_amount: 50000,
    investment_date: new Date().toISOString().split('T')[0],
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
        investment_date: new Date().toISOString().split('T')[0],
      };
      const result = editEmployeeInvestmentSchema.safeParse(editPayload);
      expect(result.success).toBe(true);
    });
  });

  // 5. Details Section Structure Builder Test
  describe('buildEmployeeInvestmentDetailsSections', () => {
    it('builds canonical 3 sections with correct field mappings', () => {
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

      const sections = buildEmployeeInvestmentDetailsSections(mockRecord);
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
});
