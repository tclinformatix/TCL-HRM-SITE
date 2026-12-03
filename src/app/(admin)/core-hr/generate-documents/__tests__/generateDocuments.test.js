import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GENERATE_DOCUMENTS_CONFIG } from '../config/module.config';
import {
  NEW_EMPLOYEE_DOC_DEFAULTS,
  newEmployeeDocSchema,
  toNewEmployeeDocPayload,
} from '../schemas/generateDocumentsSchema';
import { generateDocumentsApi } from '../utils/generateDocumentsApi';

vi.mock('@/utils/httpClient', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    http: {
      get: vi.fn(),
      post: vi.fn(),
    },
  };
});

import { http } from '@/utils/httpClient';

const VALID_NEW_EMP = {
  ...NEW_EMPLOYEE_DOC_DEFAULTS,
  employee_first_name: 'Nadia',
  employee_last_name: 'Rahman',
  employee_personal_phone_no: '01711000000',
  employee_email: 'nadia@example.com',
  employee_company: '1',
  employee_working_location: '4',
  employee_department: '7',
  employee_designation: '12',
  reports_to: 'EMP001',
  employee_joining_date: '2026-08-01',
  employee_hiring_date: '2026-07-20',
  salary_structure: '3',
  custom_base_salary: '55000',
  mobile_bill: '1500',
};

describe('Core HR Generate Documents Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('defines canonical module config', () => {
    expect(GENERATE_DOCUMENTS_CONFIG.featureName).toBe('generate-documents');
    expect(GENERATE_DOCUMENTS_CONFIG.actions).toEqual(['view', 'export']);
    expect(GENERATE_DOCUMENTS_CONFIG.apiBasePath).toBe('/api/core_hr/document-templates');
  });

  it('accepts valid new-employee document payload and maps types cleanly', () => {
    const parsed = newEmployeeDocSchema.safeParse(VALID_NEW_EMP);
    expect(parsed.success).toBe(true);

    const payload = toNewEmployeeDocPayload(parsed.data, '9');
    expect(payload).toMatchObject({
      employee_first_name: 'Nadia',
      employee_last_name: 'Rahman',
      employee_company: 1,
      employee_working_location: 4,
      employee_appointment_location: null,
      employee_department: 7,
      employee_designation: 12,
      reports_to: 'EMP001',
      template: 9,
      salary_structure: 3,
      custom_base_salary: 55000,
      mobile_bill: 1500,
      employee_hiring_date: '2026-07-20',
    });
  });

  it('defaults hiring date to joining date when omitted', () => {
    const parsed = newEmployeeDocSchema.safeParse({
      ...VALID_NEW_EMP,
      employee_hiring_date: '',
    });
    expect(parsed.success).toBe(true);
    const payload = toNewEmployeeDocPayload(parsed.data, 5);
    expect(payload.employee_hiring_date).toBe('2026-08-01');
  });

  it('rejects impossible calendar dates, hiring after joining, and negative salary', () => {
    expect(
      newEmployeeDocSchema.safeParse({
        ...VALID_NEW_EMP,
        employee_joining_date: '2026-02-30',
      }).success
    ).toBe(false);

    expect(
      newEmployeeDocSchema.safeParse({
        ...VALID_NEW_EMP,
        employee_hiring_date: '2026-08-05',
        employee_joining_date: '2026-08-01',
      }).success
    ).toBe(false);

    expect(
      newEmployeeDocSchema.safeParse({
        ...VALID_NEW_EMP,
        custom_base_salary: '-100',
      }).success
    ).toBe(false);

    expect(
      newEmployeeDocSchema.safeParse({
        ...VALID_NEW_EMP,
        employee_company: 'abc',
      }).success
    ).toBe(false);
  });

  it('routes template, employee, dropdown, and generation calls through httpClient', async () => {
    http.get.mockResolvedValue([]);
    http.post.mockResolvedValue({ id: 55 });

    await generateDocumentsApi.getTemplates();
    expect(http.get).toHaveBeenCalledWith('/api/core_hr/document-templates/');

    await generateDocumentsApi.getEmployees();
    expect(http.get).toHaveBeenCalledWith('/api/employee/employees/fetch-all/');

    await generateDocumentsApi.createForExistingEmployee({ employee_id: 'EMP001', template: 2 });
    expect(http.post).toHaveBeenCalledWith(
      '/api/core_hr/document-generations/create_for_existing_employee/',
      { employee_id: 'EMP001', template: 2 }
    );

    await generateDocumentsApi.createForNewEmployee({ template: 2 });
    expect(http.post).toHaveBeenCalledWith(
      '/api/core_hr/document-generations/create_for_new_employee/',
      { template: 2 }
    );
  });
});
