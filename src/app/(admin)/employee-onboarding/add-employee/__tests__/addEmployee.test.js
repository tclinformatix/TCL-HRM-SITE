import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

import { ADD_EMPLOYEE_CONFIG } from '../config/module.config';
import { employeeBulkApi, onboardingApi } from '../utils/onboardingApi';
import { useEmployeeIdAutoGeneration } from '../hooks/useEmployeeIdAutoGeneration';
import {
  ADD_EMPLOYEE_DEFAULT_VALUES,
  addEmployeeSchema,
} from '../schemas/addEmployeeSchema';
import {
  MANDATORY_STEPS,
  buildOnboardingFormData,
  filterWorkShiftsByContext,
  isOptionalStepFilled,
  savedOptionLabels,
  stepOfError,
  validateWizardSteps,
  withSavedOption,
  wizardValuesFromRequest,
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

  describe('Calendar Date Boundary Parity (18th Birthday & Active Schedule End)', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('treats exact 18th birthday and active schedule ending today as valid on local calendar basis', () => {
      // Mid-day local time in 2026-06-15 so calendar comparison is immune to UTC midnight shift
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 5, 15, 12, 0, 0));

      const onEighteenthBirthday = addEmployeeSchema.safeParse({
        ...VALID_EMPLOYEE_PAYLOAD,
        employee_date_of_birth: '2008-06-15',
        schedule_effective_to: '2026-06-15',
        schedule_is_current: true,
      });
      expect(onEighteenthBirthday.success).toBe(true);

      const oneDayTooYoung = addEmployeeSchema.safeParse({
        ...VALID_EMPLOYEE_PAYLOAD,
        employee_date_of_birth: '2008-06-16',
      });
      expect(oneDayTooYoung.success).toBe(false);
      expect(oneDayTooYoung.error.issues[0].path).toContain('employee_date_of_birth');

      const activeScheduleYesterday = addEmployeeSchema.safeParse({
        ...VALID_EMPLOYEE_PAYLOAD,
        schedule_effective_to: '2026-06-14',
        schedule_is_current: true,
      });
      expect(activeScheduleYesterday.success).toBe(false);
      expect(activeScheduleYesterday.error.issues[0].path).toContain('schedule_effective_to');
    });
  });

  describe('useEmployeeIdAutoGeneration Race & Invalidation Guards', () => {
    let root = null;
    let container = null;

    afterEach(async () => {
      if (root) {
        await act(async () => {
          root.unmount();
        });
      }
      container?.remove();
      root = null;
      container = null;
    });

    const createDeferred = () => {
      let resolve;
      let reject;
      const promise = new Promise((res, rej) => {
        resolve = res;
        reject = rej;
      });
      return { promise, resolve, reject };
    };

    const flush = () =>
      act(async () => {
        for (let i = 0; i < 8; i += 1) {
          await Promise.resolve();
        }
      });

    it('drops stale responses from earlier selections and clears previous automatic ID when context changes', async () => {
      const reqA = createDeferred();
      const reqB = createDeferred();
      const reqC = createDeferred();

      const fetchEmployeeId = vi
        .fn()
        .mockReturnValueOnce(reqA.promise)
        .mockReturnValueOnce(reqB.promise)
        .mockReturnValueOnce(reqC.promise);

      const formValues = { employee_id: '' };
      const setValue = vi.fn((field, val) => {
        formValues[field] = val;
      });
      const latest = { current: null };

      function Harness({ props }) {
        latest.current = useEmployeeIdAutoGeneration(props);
        return null;
      }

      container = document.createElement('div');
      document.body.appendChild(container);
      root = createRoot(container);

      // 1. Select location A (slow response)
      await act(async () => {
        root.render(
          React.createElement(Harness, {
            props: {
              companyId: '1',
              appointmentLocationId: 'locA',
              departmentId: '',
              setValue,
              fetchEmployeeId,
            },
          })
        );
      });

      // 2. Switch to location B before A finishes; B finishes first with ID-B
      await act(async () => {
        root.render(
          React.createElement(Harness, {
            props: {
              companyId: '1',
              appointmentLocationId: 'locB',
              departmentId: '',
              setValue,
              fetchEmployeeId,
            },
          })
        );
      });

      await act(async () => {
        reqB.resolve('ID-B');
      });
      await flush();

      expect(formValues.employee_id).toBe('ID-B');
      expect(latest.current.generatedId).toBe('ID-B');

      // Now stale response A arrives late — must be ignored
      await act(async () => {
        reqA.resolve('ID-A');
      });
      await flush();

      expect(formValues.employee_id).toBe('ID-B');
      expect(latest.current.generatedId).toBe('ID-B');

      // 3. Switch to location C — previous automatic ID-B must clear immediately even if C fails
      await act(async () => {
        root.render(
          React.createElement(Harness, {
            props: {
              companyId: '1',
              appointmentLocationId: 'locC',
              departmentId: '',
              setValue,
              fetchEmployeeId,
            },
          })
        );
      });

      expect(formValues.employee_id).toBe('');
      expect(latest.current.generatedId).toBe('');

      await act(async () => {
        reqC.reject(new Error('ID service down'));
      });
      await flush();

      expect(formValues.employee_id).toBe('');
      expect(latest.current.idGenerationError).toBe('ID service down');
    });

    it('invalidates in-flight automatic generation when user switches to a manual ID', async () => {
      const pending = createDeferred();
      const fetchEmployeeId = vi.fn().mockReturnValueOnce(pending.promise);
      const formValues = { employee_id: '' };
      const setValue = vi.fn((field, val) => {
        formValues[field] = val;
      });
      const latest = { current: null };

      function Harness() {
        latest.current = useEmployeeIdAutoGeneration({
          companyId: '1',
          appointmentLocationId: 'locA',
          setValue,
          fetchEmployeeId,
        });
        return null;
      }

      container = document.createElement('div');
      document.body.appendChild(container);
      root = createRoot(container);

      await act(async () => {
        root.render(React.createElement(Harness));
      });

      expect(latest.current.isGeneratingId).toBe(true);

      await act(async () => {
        formValues.employee_id = 'MANUAL-999';
        latest.current.handleEmployeeIdChange('MANUAL-999');
      });

      expect(latest.current.isIdManuallyChanged).toBe(true);
      expect(latest.current.isGeneratingId).toBe(false);

      await act(async () => {
        pending.resolve('AUTO-111');
      });
      await flush();

      // Must keep manual ID and ignore late auto response
      expect(formValues.employee_id).toBe('MANUAL-999');
      expect(latest.current.generatedId).toBe('');
    });
  });

  describe('Approval, supporting documents and resubmission', () => {
    const file = (name) => new File(['x'], name, { type: 'application/pdf' });

    it('hosts bulk upload', () => {
      expect(ADD_EMPLOYEE_CONFIG.actions).toEqual(
        expect.arrayContaining(['bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json'])
      );
      expect(typeof employeeBulkApi.upload).toBe('function');
    });

    it('sends the bank and salary documents', () => {
      const selectedFiles = { bank_document: file('cheque.pdf'), salary_document: file('offer.pdf') };
      const formData = buildOnboardingFormData(VALID_EMPLOYEE_PAYLOAD, { selectedFiles });
      expect(formData.get('bank_document').name).toBe('cheque.pdf');
      expect(formData.get('salary_document').name).toBe('offer.pdf');
    });

    it('asks for the bank details when only the document was given', () => {
      const { errors } = validateWizardSteps(VALID_EMPLOYEE_PAYLOAD, {
        selectedFiles: { bank_document: file('cheque.pdf') },
      });
      expect(errors.bank).toBeTruthy();
    });

    it('knows which step an API error is about', () => {
      expect(stepOfError('Bank Information: account_number: Too short.')).toBe('bank');
      expect(stepOfError('Emergency Contact: Required')).toBe('contact');
      expect(stepOfError('Failed to submit')).toBeNull();
    });

    it('fills the form from a rejected request', () => {
      const request = {
        form: {
          employee_id: 'ONB100',
          employee_first_name: 'Nadia',
          employee_company: 1,
          employee_department: 7,
          workshift: 4,
          effective_from: '2026-01-05',
          employee_middle_name: null,
          emergency_contacts: [{ employee_emergency_contact_name: 'Rahim' }],
        },
        changes: [
          { index: 0, fields: [{ name: 'employee_department', new: 'IT' }] },
        ],
      };
      const { values, emergencyContacts } = wizardValuesFromRequest(request);
      expect(values).toMatchObject({
        employee_id: 'ONB100',
        employee_company: '1',
        employee_department: '7',
        employee_workshift: '4',
        salary_effective_from: '2026-01-05',
        employee_middle_name: ADD_EMPLOYEE_DEFAULT_VALUES.employee_middle_name,
      });
      expect(emergencyContacts).toHaveLength(1);

      const labels = savedOptionLabels(request);
      expect(withSavedOption([], labels, ['employee_department'])).toEqual([
        { value: '7', label: 'IT' },
      ]);
      const loaded = [{ value: 7, label: 'IT' }];
      expect(withSavedOption(loaded, labels, ['employee_department'])).toBe(loaded);
    });
  });
});
