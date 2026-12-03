import { z } from 'zod';

/**
 * Validates international and local phone strings (6-20 digits).
 */
export const isValidPhoneNumber = (value) => {
  if (!value || typeof value !== 'string' || value.trim() === '') return true;
  const trimmed = value.trim();
  const digitsOnly = trimmed.replace(/\D/g, '');
  return /^(\+?[0-9\s\-()]{6,20})$/.test(trimmed) && digitsOnly.length >= 6 && digitsOnly.length <= 20;
};

const toTrimmed = (v) => (v === undefined || v === null ? '' : String(v).trim());

const toOptionalString = z.preprocess(
  (v) => (v === '' || v === undefined || v === null ? null : String(v)),
  z.string().nullable()
);

const formatLocalDateOnly = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const toOptionalDateInput = z.preprocess(
  (v) => {
    if (v === '' || v === undefined || v === null || v === 'Invalid Date') return null;
    if (v instanceof Date) {
      return Number.isNaN(v.getTime()) ? null : formatLocalDateOnly(v);
    }
    return String(v);
  },
  z.string().nullable()
);

const toOptionalNumber = z.preprocess(
  (v) => (v === '' || v === undefined || v === null ? null : Number(v)),
  z.number().nullable()
);

const toMixedRequiredId = (label) =>
  z.preprocess(
    (v) => (v === undefined || v === null ? '' : String(v).trim()),
    z.string().min(1, `${label} is required`)
  );

const parseDateOnly = (val) => {
  if (!val) return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    return new Date(val.getFullYear(), val.getMonth(), val.getDate());
  }
  const str = String(val).trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const d = new Date(year, month, day);
    return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day ? d : null;
  }
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

export const ADD_EMPLOYEE_DEFAULT_VALUES = {
  employee_company: '',
  employee_appointment_location: '',
  employee_working_location: '',
  employee_salary_location: '',
  employee_department: '',
  employee_designation: '',
  employee_id: '',
  employee_status: 'Active',
  employee_first_name: '',
  employee_middle_name: '',
  employee_last_name: '',
  employee_hiring_date: '',
  employee_joining_date: '',
  employee_resigned_date: null,
  employee_termination_date: null,
  employee_retired_date: null,
  employee_inactive_date: null,

  employee_gender: 'male',
  employee_fathers_name: '',
  employee_mothers_name: '',
  employee_marital_status: 'Single',
  employee_spouse_name: '',
  employee_blood_group: 'A+',
  employee_date_of_birth: '',
  employee_religion: 'Islam',

  employee_personal_contact_no: '',
  employee_alternative_contact_no: '',
  employee_office_contact_no: '',
  employee_personal_email: '',
  employee_office_email: '',
  employee_present_address: '',
  employee_permanent_address: '',

  employee_highest_achieved_degree: 'Bachelor',
  employee_highest_achieving_institution_name: '',

  employee_previous_organization_name: '',
  employee_previous_organization_designation: '',
  employee_previous_organization_joining_date: null,
  employee_previous_organization_leaving_date: null,

  employee_nationality: 'Bangladeshi',
  employee_national_id: '',
  employee_passport_number: '',
  employe_ssn: '',
  employee_birth_certificate_number: '',

  bank_name: '',
  branch_name: '',
  account_number: '',
  account_type: 'Salary',
  account_holder_name: '',
  bank_address: '',

  asthma_history: false,
  diabetes_history: false,
  heart_disease_history: false,
  epilepsy_history: false,
  kidney_disease_history: false,
  blood_pressure_history: false,
  allergy_history: '',

  police_case_history: false,
  police_case_description: '',

  salary_structure: '',
  salary_effective_from: '',
  salary_effective_to: null,
  custom_base_salary: null,
  custom_hourly_rate: null,
  salary_remarks: '',

  employee_workshift: '',
  schedule_effective_from: '',
  schedule_effective_to: null,
  schedule_is_current: true,
};

/**
 * Full 11-step Employee Onboarding Zod Schema.
 */
export const addEmployeeSchema = z
  .object({
    // Step 1: Basic Info
    employee_company: toMixedRequiredId('Company'),
    employee_appointment_location: toMixedRequiredId('Appointment location'),
    employee_working_location: toMixedRequiredId('Working location'),
    employee_salary_location: toOptionalString,
    employee_department: toMixedRequiredId('Department'),
    employee_designation: toMixedRequiredId('Designation'),
    employee_id: toMixedRequiredId('Employee ID'),
    employee_status: z.string().min(1, 'Employment status is required'),
    employee_first_name: z.preprocess(
      (v) => toTrimmed(v),
      z.string().min(1, 'First name is required')
    ),
    employee_middle_name: toOptionalString,
    employee_last_name: toOptionalString,
    employee_hiring_date: toMixedRequiredId('Hiring date'),
    employee_joining_date: toMixedRequiredId('Joining date'),
    employee_resigned_date: toOptionalDateInput,
    employee_termination_date: toOptionalDateInput,
    employee_retired_date: toOptionalDateInput,
    employee_inactive_date: toOptionalDateInput,

    // Step 2: Personal Info
    employee_gender: toMixedRequiredId('Gender'),
    employee_fathers_name: toMixedRequiredId("Father's name"),
    employee_mothers_name: toMixedRequiredId("Mother's name"),
    employee_marital_status: toMixedRequiredId('Marital status'),
    employee_spouse_name: toOptionalString,
    employee_blood_group: toOptionalString,
    employee_date_of_birth: toMixedRequiredId('Date of birth'),
    employee_religion: toOptionalString,

    // Step 3: Contact Info
    employee_personal_contact_no: z
      .preprocess((v) => toTrimmed(v), z.string().min(1, 'Personal contact is required'))
      .refine(isValidPhoneNumber, 'Please enter a valid phone number (6-20 digits)'),
    employee_alternative_contact_no: toOptionalString.refine(
      (v) => !v || isValidPhoneNumber(v),
      'Please enter a valid phone number (6-20 digits)'
    ),
    employee_office_contact_no: toOptionalString.refine(
      (v) => !v || isValidPhoneNumber(v),
      'Please enter a valid phone number (6-20 digits)'
    ),
    employee_personal_email: z.preprocess(
      (v) => toTrimmed(v),
      z
        .string()
        .min(1, 'Personal email is required')
        .email('Please enter a valid email address')
    ),
    employee_office_email: toOptionalString.refine(
      (v) => !v || z.string().email().safeParse(v).success,
      'Please enter a valid email address'
    ),
    employee_present_address: toMixedRequiredId('Present address'),
    employee_permanent_address: toMixedRequiredId('Permanent address'),

    // Step 4: Education
    employee_highest_achieved_degree: toMixedRequiredId('Highest degree'),
    employee_highest_achieving_institution_name: toMixedRequiredId('Institution name'),

    // Step 5 (Optional): Experience
    employee_previous_organization_name: toOptionalString,
    employee_previous_organization_designation: toOptionalString,
    employee_previous_organization_joining_date: toOptionalDateInput,
    employee_previous_organization_leaving_date: toOptionalDateInput,

    // Step 6: Nationality
    employee_nationality: toMixedRequiredId('Nationality'),
    employee_national_id: toOptionalString,
    employee_passport_number: toOptionalString,
    employe_ssn: toOptionalString,
    employee_birth_certificate_number: toOptionalString.refine(
      (v) => !v || v.length <= 30,
      'Birth certificate number must be at most 30 characters'
    ),

    // Step 7 (Optional): Bank
    bank_name: toOptionalString,
    branch_name: toOptionalString,
    account_number: toOptionalString.refine(
      (v) => !v || (v.trim().length >= 6 && v.trim().length <= 50 && /^\d+(-\d+)?$/.test(v.trim())),
      'Account number must be between 6 and 50 characters and can only contain digits with at most one hyphen'
    ),
    account_type: toOptionalString,
    account_holder_name: toOptionalString,
    bank_address: toOptionalString,

    // Step 8 (Optional): Medical History
    asthma_history: z.boolean().default(false),
    diabetes_history: z.boolean().default(false),
    heart_disease_history: z.boolean().default(false),
    epilepsy_history: z.boolean().default(false),
    kidney_disease_history: z.boolean().default(false),
    blood_pressure_history: z.boolean().default(false),
    allergy_history: toOptionalString.refine(
      (v) => !v || v.trim().length >= 3,
      'Allergy history must be at least 3 characters if provided'
    ),

    // Step 9 (Optional): Police Case
    police_case_history: z.boolean().default(false),
    police_case_description: toOptionalString,

    // Step 10: Salary Structure
    salary_structure: toMixedRequiredId('Salary structure'),
    salary_effective_from: toMixedRequiredId('Effective from date'),
    salary_effective_to: toOptionalDateInput,
    custom_base_salary: toOptionalNumber.refine(
      (v) => v === null || (!Number.isNaN(v) && v >= 0),
      'Custom base salary must be greater than or equal to 0'
    ),
    custom_hourly_rate: toOptionalNumber.refine(
      (v) => v === null || (!Number.isNaN(v) && v >= 0),
      'Custom hourly rate must be greater than or equal to 0'
    ),
    salary_remarks: z.string().optional().default(''),

    // Step 11: Work Schedule
    employee_workshift: toMixedRequiredId('Work shift'),
    schedule_effective_from: toMixedRequiredId('Schedule effective from date'),
    schedule_effective_to: toOptionalDateInput,
    schedule_is_current: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    const hireDate = parseDateOnly(data.employee_hiring_date);
    const joinDate = parseDateOnly(data.employee_joining_date);
    if (hireDate && joinDate && joinDate < hireDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['employee_joining_date'],
        message: 'Joining date cannot be earlier than hiring date',
      });
    }

    const statusDateRules = {
      Resigned: ['employee_resigned_date', 'Resignation'],
      Terminated: ['employee_termination_date', 'Termination'],
      Retired: ['employee_retired_date', 'Retirement'],
      Inactive: ['employee_inactive_date', 'Inactive'],
    };
    const statusRule = statusDateRules[data.employee_status];
    if (statusRule) {
      const [dateKey, label] = statusRule;
      const statusDate = parseDateOnly(data[dateKey]);
      if (!data[dateKey] || !statusDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [dateKey],
          message: `${label} date is required when status is ${data.employee_status}`,
        });
      } else if (joinDate && statusDate < joinDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [dateKey],
          message: `${label} date cannot be before joining date`,
        });
      }
    }

    // DOB: not in future & min 18 years old (both inputs & cutoffs on local calendar basis)
    const today = startOfToday();
    const dob = parseDateOnly(data.employee_date_of_birth);
    if (!dob) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['employee_date_of_birth'],
        message: 'Date of birth is required',
      });
    } else if (dob > today) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['employee_date_of_birth'],
        message: 'Date of birth cannot be in the future',
      });
    } else {
      const minAgeDate = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
      if (dob > minAgeDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['employee_date_of_birth'],
          message: 'Employee must be at least 18 years old',
        });
      }
    }

    // Distinct phone numbers
    const phones = [
      data.employee_personal_contact_no,
      data.employee_alternative_contact_no,
      data.employee_office_contact_no,
    ]
      .map((p) => (p ? String(p).trim() : ''))
      .filter(Boolean)
      .map((p) => p.replace(/\D/g, ''));
    if (phones.length !== new Set(phones).size) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['employee_alternative_contact_no'],
        message: 'Personal, alternative, and office contact numbers must be distinct from each other',
      });
    }

    // Experience dates
    const hasOtherExp = Boolean(
      data.employee_previous_organization_designation ||
        data.employee_previous_organization_joining_date ||
        data.employee_previous_organization_leaving_date
    );
    if (hasOtherExp && !data.employee_previous_organization_name) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['employee_previous_organization_name'],
        message: 'Previous organization name is required if any previous employment detail is provided',
      });
    }
    const expJoin = parseDateOnly(data.employee_previous_organization_joining_date);
    const expLeave = parseDateOnly(data.employee_previous_organization_leaving_date);
    if (expJoin && expJoin > today) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['employee_previous_organization_joining_date'],
        message: 'Previous job joining date cannot be in the future',
      });
    }
    if (expLeave) {
      if (!expJoin) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['employee_previous_organization_joining_date'],
          message: 'Previous job joining date is required if leaving date is provided',
        });
      } else if (expLeave < expJoin) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['employee_previous_organization_leaving_date'],
          message: 'Previous job leaving date cannot be before joining date',
        });
      }
      if (expLeave > today) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['employee_previous_organization_leaving_date'],
          message: 'Previous job leaving date cannot be in the future',
        });
      }
    }

    // Nationality & Identity document
    const hasDoc = Boolean(
      toTrimmed(data.employee_national_id) ||
        toTrimmed(data.employee_passport_number) ||
        toTrimmed(data.employe_ssn) ||
        toTrimmed(data.employee_birth_certificate_number)
    );
    if (!hasDoc) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['employee_national_id'],
        message: 'At least one identity document (National ID, Passport Number, SSN, or Birth Certificate Number) is required',
      });
    }
    if (data.employee_national_id && toTrimmed(data.employee_national_id)) {
      const nid = toTrimmed(data.employee_national_id);
      const validFormat =
        /^\d+$/.test(nid) &&
        (data.employee_nationality !== 'Bangladeshi' || [10, 13, 17].includes(nid.length));
      if (!validFormat) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['employee_national_id'],
          message: 'National ID must be digits only (10, 13, or 17 digits for Bangladeshi nationality)',
        });
      }
    }
    if (
      data.employee_passport_number &&
      toTrimmed(data.employee_passport_number) &&
      !/^[a-zA-Z0-9]{6,30}$/.test(toTrimmed(data.employee_passport_number))
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['employee_passport_number'],
        message: 'Passport number must be 6-30 alphanumeric characters',
      });
    }

    // Bank conditional required fields
    const hasAnyBank = Boolean(
      data.bank_name ||
        data.branch_name ||
        data.account_number ||
        data.account_holder_name ||
        data.bank_address
    );
    if (hasAnyBank) {
      if (!data.bank_name) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bank_name'],
          message: 'Bank name is required if bank details are entered',
        });
      }
      if (!data.branch_name) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['branch_name'],
          message: 'Branch name is required if bank details are entered',
        });
      }
      if (!data.account_number) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['account_number'],
          message: 'Account number is required if bank details are entered',
        });
      }
      if (!data.account_holder_name) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['account_holder_name'],
          message: 'Account holder name is required if bank details are entered',
        });
      }
    }

    // Police case conditional
    if (data.police_case_history) {
      const desc = toTrimmed(data.police_case_description);
      if (desc.length < 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['police_case_description'],
          message: !desc
            ? 'Police case description is required when police case history is checked'
            : 'Police case description must be at least 10 characters',
        });
      }
    }

    // Salary structure overrides & dates
    const salFrom = parseDateOnly(data.salary_effective_from);
    const salTo = parseDateOnly(data.salary_effective_to);
    if (salFrom && salTo && salTo < salFrom) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['salary_effective_to'],
        message: 'Effective to date cannot be earlier than effective from date',
      });
    }
    if (data.custom_base_salary && data.custom_hourly_rate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['custom_base_salary'],
        message: 'Cannot provide both custom base salary and hourly rate',
      });
    }

    // Work schedule dates
    const schedFrom = parseDateOnly(data.schedule_effective_from);
    const schedTo = parseDateOnly(data.schedule_effective_to);
    if (schedFrom && schedTo && schedTo < schedFrom) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['schedule_effective_to'],
        message: 'Schedule effective to date cannot be earlier than effective from date',
      });
    }
    if (data.schedule_is_current && schedTo && schedTo < today) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['schedule_effective_to'],
        message: 'Effective to date cannot be in the past for active schedule',
      });
    }
  });
