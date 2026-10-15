import { Badge } from 'react-bootstrap';
import {
  salaryAppraisalSettingsSchema,
  editSalaryAppraisalSettingsSchema,
} from '../schemas/salaryAppraisalSettingsSchema';
import {
  companySalaryAppraisalSettingsApi,
  MONTH_OPTIONS,
} from '../utils/companySalaryAppraisalSettingsApi';

/**
 * Universal Form Configuration: Company Salary Appraisal Settings
 *
 * Single source of truth for all form operations (Create Modal, Edit Modal, Inline Cards).
 * Handles reactive field dependencies, RHF validation, and responsive alignment.
 */
export const companySalaryAppraisalSettingsFormConfig = {
  modelName: 'Salary Appraisal Setting',
  schema: salaryAppraisalSettingsSchema,
  editSchema: editSalaryAppraisalSettingsSchema,
  utilsApi: companySalaryAppraisalSettingsApi.getUtils,

  defaultValues: {
    company: '',
    policy: '',
    month: 7,
    date: 1,
    skip_employees: [],
  },

  transformSubmit: (data, { isEdit, record }) => {
    if (isEdit) {
      return {
        policy: data.policy,
        date: Number(data.date),
        month: Number(data.month),
        skip_employees: Array.isArray(data.skip_employees)
          ? data.skip_employees
          : (record?.skip_employees || []),
      };
    }
    return data;
  },

  fields: [
    // 1. Company Selection (Full Width, disabled in Edit mode)
    {
      name: 'company',
      label: 'Company',
      type: 'dropdown',
      registryType: 'company',
      placeholder: 'Select Company...',
      required: true,
      col: 12,
      autoSelectSingle: true,
      resetOnChange: ['skip_employees'],
      editDisabled: true,
    },

    // 2. Appraisal Policy Percentage (Full Width)
    {
      name: 'policy',
      label: 'Appraisal Policy Percentage',
      type: 'percent',
      placeholder: 'e.g. 5.00',
      required: true,
      col: 12,
    },

    // 3. Execution Month (Side-by-side, Col md={6})
    {
      name: 'month',
      label: 'Execution Month',
      type: 'dropdown',
      placeholder: 'Select Month...',
      options: MONTH_OPTIONS,
      required: true,
      col: 6,
    },

    // 4. Execution Day of Month (Side-by-side, Col md={6})
    {
      name: 'date',
      label: 'Execution Day of Month',
      type: 'number',
      placeholder: 'Day 1 - 31',
      min: 1,
      max: 31,
      required: true,
      col: 6,
    },

    // 5. Exempt Employees (Dependent on company selection)
    {
      name: 'skip_employees',
      label: 'Exempted Employees (Optional)',
      type: 'multiSelect',
      registryType: 'employee',
      placeholder: 'Search employees by name or ID...',
      col: 12,
      dependsOn: 'company',
      disabled: ({ company }) => !company,
      helperText: 'Selected employees will be skipped during automatic appraisal runs for this company.',
      initialSelectedItems: (record) =>
        record?.skip_employees_details?.map((emp) => ({
          id: emp.employee_id,
          employee_id: emp.employee_id,
          employee_full_name: emp.employee_full_name,
          name: `${emp.employee_full_name} (${emp.employee_id})`,
        })) || record?.skip_employees_details,
    },
  ],
};

/**
 * Domain Action Form Configuration: Add Exempt Employees
 *
 * Fully declarative configuration powering the exemption modal.
 * Automatically marks already-exempt employees with a warning pill and disables them.
 * Seamlessly merges existing skip_employees with new selections on submit.
 */
export const addExemptEmployeesFormConfig = {
  modelName: 'Exempt Employees',
  utilsApi: companySalaryAppraisalSettingsApi.getUtils,

  defaultValues: {
    new_skip_employees: [],
  },

  submitDisabled: (values) =>
    !values?.new_skip_employees || values.new_skip_employees.length === 0,

  beforeFields: ({ record }) => {
    const currentCount = Array.isArray(record?.skip_employees)
      ? record.skip_employees.length
      : 0;
    const companyName = record?.company_name || record?.company_details?.name;

    return (
      <div className="mb-3 d-flex align-items-center justify-content-between p-2 px-3 border rounded bg-light-subtle">
        <div>
          <span className="text-muted fs-11 text-uppercase fw-semibold d-block">
            Company
          </span>
          <span className="fw-semibold text-dark fs-14">{companyName}</span>
        </div>
        <Badge
          bg="secondary-subtle"
          className="text-secondary border fs-12 fw-normal px-2 py-1"
        >
          {currentCount} Currently Exempt
        </Badge>
      </div>
    );
  },

  transformSubmit: (data, { record }) => {
    const currentList = Array.isArray(record?.skip_employees)
      ? record.skip_employees.map(String)
      : [];
    const merged = Array.from(
      new Set([
        ...currentList,
        ...(data.new_skip_employees || []).map(String),
      ])
    );

    return {
      policy: record.policy,
      date: record.date,
      month: record.month,
      skip_employees: merged,
    };
  },

  fields: [
    {
      name: 'new_skip_employees',
      label: 'Employees to Exempt',
      type: 'multiSelect',
      registryType: 'employee',
      placeholder: 'Search and select employees by name or code...',
      col: 12,
      formatOption: (option, raw, { record }) => {
        const currentList = Array.isArray(record?.skip_employees)
          ? record.skip_employees.map(String)
          : [];
        if (currentList.includes(String(option.id))) {
          return {
            ...option,
            disabled: true,
            pills: [{ text: 'Already Exempt', variant: 'warning' }],
          };
        }
        return option;
      },
      helperText:
        'Employees already exempted from auto-appraisal are marked and disabled.',
    },
  ],
};

export const formConfig = companySalaryAppraisalSettingsFormConfig;
export default companySalaryAppraisalSettingsFormConfig;
