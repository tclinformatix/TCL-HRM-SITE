import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { ADD_EMPLOYEE_CONFIG } from '../config/module.config';
import { onboardingApi } from '../utils/onboardingApi';
import {
  ADD_EMPLOYEE_DEFAULT_VALUES,
  addEmployeeSchema,
} from '../schemas/addEmployeeSchema';
import {
  MANDATORY_STEPS,
  buildOnboardingFormData,
  filterWorkShiftsByContext,
  isOptionalStepFilled,
  validateWizardSteps,
} from '../utils/wizardHelpers';

const VALID_EMPLOYEE_PAYLOAD = {
  ...ADD_EMPLOYEE_DEFAULT_VALUES,
  employee_company: '1',
  employee_appointment_location: '2',
  employee_working_location: '2',
  employee_department: '3',
  employee_designation: '4',
  employee_id: 'EMP-1001',
  employee_status: 'Active',
  employee_first_name: 'Aminul',
  employee_hiring_date: '2025-01-01',
  employee_joining_date: '2025-01-05',
  employee_gender: 'male',
  employee_fathers_name: 'Karim Rahman',
  employee_mothers_name: 'Salma Rahman',
  employee_marital_status: 'Single',
  employee_date_of_birth: '1995-05-10',
  employee_personal_contact_no: '+8801711111111',
  employee_personal_email: 'aminul@example.com',
  employee_present_address: 'Dhaka',
  employee_permanent_address: 'Dhaka',
  employee_highest_achieved_degree: 'Bachelor',
  employee_highest_achieving_institution_name: 'BUET',
  employee_nationality: 'Bangladeshi',
  employee_national_id: '1234567890',
  salary_structure: '10',
  salary_effective_from: '2025-01-05',
  employee_workshift: '1',
  schedule_effective_from: '2025-01-05',
  schedule_is_current: true,
};

describe('Add Employee Onboarding Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(ADD_EMPLOYEE_CONFIG);

  describe('Onboarding API Contract', () => {
    it('calls workshifts, emergency utils, auto-generate-id, and create-employee endpoints', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ employee_id: 'TCL-001' });
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ employee_id: 'TCL-001' });

      await onboardingApi.getWorkShifts();
      expect(getSpy).toHaveBeenCalledWith('/api/service_attendance/workshifts/get-workshifts/');

      await onboardingApi.getEmergencyContactUtils();
      expect(getSpy).toHaveBeenCalledWith(
        '/api/employee/employee/emergency-contact-information/utils/',
        { params: { static: 'true' } }
      );

      const generated = await onboardingApi.autoGenerateEmployeeId({
        companyId: '1',
        locationId: '2',
      });
      expect(generated).toBe('TCL-001');
      expect(getSpy).toHaveBeenCalledWith('/api/employee/employee/auto-generate-id/', {
        params: { company_id: '1', location_id: '2' },
      });

      const fd = new FormData();
      await onboardingApi.createEmployee(fd);
      expect(postSpy).toHaveBeenCalledWith('/api/employee/employee/create-employee/', fd);
    });
  });

  testZodSchema(addEmployeeSchema, {
    validPayload: VALID_EMPLOYEE_PAYLOAD,
    invalidCases: [
      {
        description: 'joining date before hiring date',
        payload: {
          ...VALID_EMPLOYEE_PAYLOAD,
          employee_hiring_date: '2025-02-01',
          employee_joining_date: '2025-01-10',
        },
        expectedPath: 'employee_joining_date',
      },
      {
        description: 'under 18 date of birth',
        payload: {
          ...VALID_EMPLOYEE_PAYLOAD,
          employee_date_of_birth: '2018-01-01',
        },
        expectedPath: 'employee_date_of_birth',
        expectedError: '18 years old',
      },
      {
        description: 'duplicate contact phone numbers',
        payload: {
          ...VALID_EMPLOYEE_PAYLOAD,
          employee_alternative_contact_no: '+8801711111111',
        },
        expectedPath: 'employee_alternative_contact_no',
      },
      {
        description: 'missing identity document on nationality step',
        payload: {
          ...VALID_EMPLOYEE_PAYLOAD,
          employee_national_id: '',
          employee_passport_number: '',
          employe_ssn: '',
          employee_birth_certificate_number: '',
        },
        expectedPath: 'employee_national_id',
        expectedError: 'At least one identity document',
      },
      {
        description: 'invalid Bangladeshi NID length',
        payload: {
          ...VALID_EMPLOYEE_PAYLOAD,
          employee_national_id: '12345',
        },
        expectedPath: 'employee_national_id',
      },
      {
        description: 'both custom base salary and hourly rate provided',
        payload: {
          ...VALID_EMPLOYEE_PAYLOAD,
          custom_base_salary: 50000,
          custom_hourly_rate: 500,
        },
        expectedPath: 'custom_base_salary',
      },
      {
        description: 'police case checked without description',
        payload: {
          ...VALID_EMPLOYEE_PAYLOAD,
          police_case_history: true,
          police_case_description: 'short',
        },
        expectedPath: 'police_case_description',
      },
    ],
  });

  describe('Wizard Helpers & FormData Builder', () => {
    it('tracks mandatory and optional step completion and serializes FormData', () => {
      const contacts = [
        {
          id: 1,
          employee_emergency_contact_name: 'Karim',
          employee_emergency_contact_relationship: 'Father',
          employee_emergency_contact_no: '+8801811111111',
          employee_emergency_contact_address: 'Dhaka',
        },
      ];

      const { completed } = validateWizardSteps(VALID_EMPLOYEE_PAYLOAD, {
        emergencyContacts: contacts,
      });
      MANDATORY_STEPS.forEach((step) => {
        expect(completed[step]).toBe(true);
      });

      expect(isOptionalStepFilled('bank', VALID_EMPLOYEE_PAYLOAD)).toBe(false);
      expect(
        isOptionalStepFilled('bank', { ...VALID_EMPLOYEE_PAYLOAD, bank_name: 'DBBL' })
      ).toBe(true);

      const shifts = [
        { id: 1, company: 1, location: [2] },
        { id: 2, company: 2 },
      ];
      expect(filterWorkShiftsByContext(shifts, { companyId: '1', locationId: '2' })).toEqual([
        shifts[0],
      ]);

      const fd = buildOnboardingFormData(VALID_EMPLOYEE_PAYLOAD, {
        emergencyContacts: contacts,
      });
      expect(fd.get('employee_id')).toBe('EMP-1001');
      expect(fd.get('workshift')).toBe('1');
      expect(fd.get('effective_from')).toBe('2025-01-05');
      expect(JSON.parse(fd.get('emergency_contacts'))).toHaveLength(1);
    });
  });
});
