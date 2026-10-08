import { describe } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { RESIGNATION_CONFIG } from '../config/module.config';
import { resignationApi } from '../utils/resignationApi';
import { resignationSchema } from '../schemas/resignationSchema';

describe('Employee Resignation Management Module (Refactored Pilot)', () => {
  // 1. Generalized Config Test
  testModuleConfig(RESIGNATION_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(resignationApi, {
    basePath: RESIGNATION_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Generalized Zod Schema Validation Test
  testZodSchema(resignationSchema, {
    validPayload: {
      employee: '101',
      resignation_reason: 'CAREER_GROWTH',
      notice_period_type: '1',
      notice_period_days: 30,
      notice_period_start_date: '2026-10-15',
    },
    invalidCases: [
      {
        description: 'missing employee selection',
        payload: {
          employee: '',
          resignation_reason: 'CAREER_GROWTH',
          notice_period_type: '1',
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'employee',
        expectedError: 'required',
      },
      {
        description: 'missing resignation reason',
        payload: {
          employee: '101',
          resignation_reason: '',
          notice_period_type: '1',
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'resignation_reason',
        expectedError: 'required',
      },
      {
        description: 'reason is Other but reason_details is empty',
        payload: {
          employee: '101',
          resignation_reason: 'other',
          reason_details: '',
          notice_period_type: '1',
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'reason_details',
        expectedError: 'Reason details are required',
      },
      {
        description: 'notice policy is payment in lieu but amount is 0',
        payload: {
          employee: '101',
          resignation_reason: 'BETTER_OFFER',
          notice_period_type: 'payment_in_lieu',
          payment_in_lieu_amount: 0,
          notice_period_days: 30,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'payment_in_lieu_amount',
        expectedError: 'Valid payment amount is required',
      },
      {
        description: 'notice period days exceeds 365',
        payload: {
          employee: '101',
          resignation_reason: 'BETTER_OFFER',
          notice_period_type: '1',
          notice_period_days: 500,
          notice_period_start_date: '2026-10-15',
        },
        expectedPath: 'notice_period_days',
        expectedError: 'cannot exceed 365 days',
      },
    ],
  });

  // 4. Details Sections Config Test
  describe('Resignation Details Sections Config', () => {
    it('returns the 3 standard full-width details sections', async () => {
      const { buildResignationDetailsSections } = await import(
        '../hooks/useResignationDetailsConfig'
      );

      const mockDetails = {
        id: 12,
        notice_period_type: 'standard',
        employee_details: { employee_full_name: 'John Doe', employee_id: 'EMP-001' },
      };

      const sections = buildResignationDetailsSections(mockDetails);
      expect(sections).toHaveLength(3);
      expect(sections[0].title).toBe('Employee Profile');
      expect(sections[1].title).toBe('Resignation Terms & Timeline');
      expect(sections[2].title).toBe('Statement & Comments');

      // Check conditional visibility of lieu amount
      const termsSection = sections[1];
      const lieuField = termsSection.fields.find((f) => f.label === 'Payment in Lieu Amount');
      expect(lieuField?.hidden).toBe(true);
    });

    it('unhides payment in lieu amount when notice_period_type is payment_in_lieu', async () => {
      const { buildResignationDetailsSections } = await import(
        '../hooks/useResignationDetailsConfig'
      );

      const mockDetails = {
        id: 13,
        notice_period_type: 'payment_in_lieu',
        payment_in_lieu_amount: 50000,
        employee_details: { employee_full_name: 'Jane Doe' },
      };

      const sections = buildResignationDetailsSections(mockDetails);
      const termsSection = sections[1];
      const lieuField = termsSection.fields.find((f) => f.label === 'Payment in Lieu Amount');
      expect(lieuField?.hidden).toBe(false);
    });
  });

  // 5. Paginated Utils & Next URL Dropdown Test
  describe('Paginated Utils & Next URL Handling', () => {
    it('unwraps paginated responses and parses employee options correctly', async () => {
      const { parseDropdownOptions, getDropdownConfig } = await import(
        '@/config/dropdownRegistry'
      );

      const mockUtilsResponse = {
        employees: {
          count: 428,
          next: 'http://localhost:8000/api/employee/employee/employee-resignation-management/utils/?employee=true&company_id=1&employees_page=2',
          results: [
            {
              employee_id: 'TCL99999',
              employee_first_name: 'TCL',
              employee_middle_name: 'Informatix',
              employee_last_name: 'Ltd Admin',
              employee_department__name: 'test 4',
              employee_designation__title: 'test-1',
            },
            {
              employee_id: 'TCL88888',
              employee_first_name: 'Bilkis',
              employee_middle_name: '',
              employee_last_name: 'Ahmed',
              employee_department__name: 'test 4',
              employee_designation__title: 'Senior Software Engineer',
            },
          ],
        },
      };

      const employeeConfig = getDropdownConfig('employee');
      expect(employeeConfig).toBeDefined();
      expect(employeeConfig.apiKey).toBe('employee');
      expect(employeeConfig.responseKey).toBe('employees');
      expect(employeeConfig.pageParam).toBe('employees_page');
      expect(employeeConfig.searchParam).toBe('employee_search');

      const parsed = parseDropdownOptions(mockUtilsResponse, employeeConfig);
      expect(parsed).toHaveLength(2);
      expect(parsed[0].value).toBe('TCL99999');
      expect(parsed[0].label).toContain('TCL Informatix Ltd Admin');
      expect(parsed[0].label).toContain('(TCL99999)');
      expect(parsed[0].label).toContain('- test-1');

      expect(parsed[1].value).toBe('TCL88888');
      expect(parsed[1].label).toContain('Bilkis Ahmed');
      expect(parsed[1].label).toContain('(TCL88888)');
      expect(parsed[1].label).toContain('- Senior Software Engineer');
    });
  });
});
