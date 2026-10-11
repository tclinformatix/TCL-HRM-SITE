import { describe, it, expect } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { BONUS_RECORD_CONFIG } from '../config/module.config';
import { bonusRecordsApi } from '../utils/bonusRecordsApi';
import { bonusRecordSchema, editBonusRecordSchema } from '../schemas/bonusRecordSchema';
import { buildBonusRecordDetailsSections } from '../hooks/useBonusRecordDetailsConfig';

describe('Bonus Records Module (Refactored Archetype A)', () => {
  // 1. Generalized Config Contract
  testModuleConfig(BONUS_RECORD_CONFIG);

  // 2. Generalized API Contract
  testCrudApi(bonusRecordsApi, {
    basePath: BONUS_RECORD_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Generalized Zod Schema Validation
  testZodSchema(bonusRecordSchema, {
    validPayload: {
      company: '1',
      employee: 'TCL10105',
      bonus_type: 2,
      pay_period: 23,
      bonus_amount: '6000.00',
      bonus_date: '2026-10-07',
      remarks: 'Quarterly performance reward',
    },
    invalidCases: [
      {
        description: 'missing company selection',
        payload: {
          company: '',
          employee: 'TCL10105',
          bonus_type: 2,
          pay_period: 23,
          bonus_amount: '6000.00',
          bonus_date: '2026-10-07',
        },
        expectedPath: 'company',
        expectedError: 'Company selection is required',
      },
      {
        description: 'missing employee',
        payload: {
          company: '1',
          employee: '',
          bonus_type: 2,
          pay_period: 23,
          bonus_amount: '6000.00',
          bonus_date: '2026-10-07',
        },
        expectedPath: 'employee',
        expectedError: 'Employee is required',
      },
      {
        description: 'missing bonus type',
        payload: {
          company: '1',
          employee: 'TCL10105',
          bonus_type: '',
          pay_period: 23,
          bonus_amount: '6000.00',
          bonus_date: '2026-10-07',
        },
        expectedPath: 'bonus_type',
        expectedError: 'Bonus type is required',
      },
      {
        description: 'missing pay period',
        payload: {
          company: '1',
          employee: 'TCL10105',
          bonus_type: 2,
          pay_period: '',
          bonus_amount: '6000.00',
          bonus_date: '2026-10-07',
        },
        expectedPath: 'pay_period',
        expectedError: 'Pay period is required',
      },
      {
        description: 'negative bonus amount',
        payload: {
          company: '1',
          employee: 'TCL10105',
          bonus_type: 2,
          pay_period: 23,
          bonus_amount: -500,
          bonus_date: '2026-10-07',
        },
        expectedPath: 'bonus_amount',
        expectedError: 'cannot be negative',
      },
      {
        description: 'missing bonus date',
        payload: {
          company: '1',
          employee: 'TCL10105',
          bonus_type: 2,
          pay_period: 23,
          bonus_amount: '6000.00',
          bonus_date: '',
        },
        expectedPath: 'bonus_date',
        expectedError: 'Bonus date is required',
      },
    ],
  });

  // 4. Edit Schema Isolation
  describe('Edit Schema Isolation', () => {
    it('allows edit schema without company or employee', () => {
      const editResult = editBonusRecordSchema.safeParse({
        bonus_type: 2,
        pay_period: 23,
        bonus_amount: '6000.00',
        bonus_date: '2026-10-07',
        remarks: 'Updated remarks',
      });
      expect(editResult.success).toBe(true);
    });

    it('rejects negative bonus amount in edit mode', () => {
      const editResult = editBonusRecordSchema.safeParse({
        bonus_type: 2,
        pay_period: 23,
        bonus_amount: -100,
        bonus_date: '2026-10-07',
      });
      expect(editResult.success).toBe(false);
      expect(editResult.error.issues[0].path).toContain('bonus_amount');
    });
  });

  // 5. Details Sections Config Test
  describe('Bonus Record Details Sections Config', () => {
    const mockDetails = {
      id: 6,
      company_id: '1',
      employee_details: {
        employee_id: 'TCL10105',
        employee_full_name: 'Md. Sakib Sami',
        company_name: 'Tanvir Constructions Limited',
        designation: 'Junior Software Engineer',
        department: 'Information and Technology (IT)',
      },
      bonus_type_details: {
        id: 2,
        bonus_name: 'Eid Bonus',
        bonus_code: 'EID-BONUS-3578EFFC',
        calculation_type: 'FIXED',
        default_amount: 5000.0,
        percentage: null,
        is_taxable: true,
      },
      pay_period_details: {
        id: 23,
        period_name: 'August 2026',
        start_date: '2026-08-01',
        end_date: '2026-08-31',
      },
      bonus_amount: '6000.00',
      calculated_amount: 5000.0,
      bonus_date: '2026-10-07',
      status: 'PENDING',
      status_display: 'Pending Approval',
      approved_by_details: {
        employee_full_name: 'Admin User',
      },
      approved_at: '2026-10-08T10:00:00Z',
      remarks: 'Awarded for performance',
      can_edit: true,
      can_delete: true,
      can_approve: true,
      can_reject: true,
      can_mark_as_paid: false,
    };

    it('returns the 4 standard details sections', () => {
      const sections = buildBonusRecordDetailsSections(mockDetails);
      expect(sections).toHaveLength(4);
      expect(sections[0].title).toBe('Employee Profile');
      expect(sections[1].title).toBe('Bonus Details & Calculation');
      expect(sections[2].title).toBe('Pay Period Schedule');
      expect(sections[3].title).toBe('Lifecycle & Audit Record');
    });

    it('formats employee profile correctly', () => {
      const sections = buildBonusRecordDetailsSections(mockDetails);
      const employeeSection = sections[0];
      const fullNameField = employeeSection.fields.find((f) => f.label === 'Employee Full Name');
      const idField = employeeSection.fields.find((f) => f.label === 'Employee ID');
      expect(fullNameField.value).toBe('Md. Sakib Sami');
      expect(idField.value).toBe('TCL10105');
      expect(idField.type).toBe('code');
    });

    it('formats bonus amount and calculated amount as currency', () => {
      const sections = buildBonusRecordDetailsSections(mockDetails);
      const bonusSection = sections[1];
      const amountField = bonusSection.fields.find((f) => f.label === 'Awarded Bonus Amount');
      const calcField = bonusSection.fields.find((f) => f.label === 'System Calculated Amount');
      expect(amountField.type).toBe('currency');
      expect(amountField.value).toBe('6000.00');
      expect(calcField.type).toBe('currency');
      expect(calcField.value).toBe(5000.0);
    });

    it('formats lifecycle and approved_by details', () => {
      const sections = buildBonusRecordDetailsSections(mockDetails);
      const lifecycleSection = sections[3];
      const approvedByField = lifecycleSection.fields.find((f) => f.label === 'Approved By');
      expect(approvedByField.value).toBe('Admin User');
    });
  });
});
