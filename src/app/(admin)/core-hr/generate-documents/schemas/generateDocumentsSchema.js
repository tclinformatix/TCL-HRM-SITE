import { z } from 'zod';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const isValidIsoDate = (val) => {
  if (!ISO_DATE_REGEX.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
};

const trimmedString = () =>
  z.preprocess((v) => (v === undefined || v === null ? '' : String(v).trim()), z.string());

const requiredString = (label) =>
  trimmedString().refine((v) => v.length > 0, { message: `${label} is required.` });

const requiredPositiveId = (label) =>
  trimmedString()
    .refine((v) => v.length > 0, { message: `${label} is required.` })
    .refine(
      (v) => {
        if (!v) return true;
        const n = Number(v);
        return Number.isInteger(n) && n > 0;
      },
      { message: `${label} must be a valid selection.` }
    );

const optionalPositiveId = (label) =>
  trimmedString().refine(
    (v) => {
      if (!v) return true;
      const n = Number(v);
      return Number.isInteger(n) && n > 0;
    },
    { message: `${label} must be a valid selection.` }
  );

const optionalNonNegativeNumber = (label) =>
  trimmedString().refine(
    (v) => {
      if (!v) return true;
      const n = Number(v);
      return Number.isFinite(n) && n >= 0;
    },
    { message: `${label} must be a valid non-negative number.` }
  );

export const NEW_EMPLOYEE_DOC_DEFAULTS = {
  employee_first_name: '',
  employee_middle_name: '',
  employee_last_name: '',
  employee_personal_phone_no: '',
  employee_email: '',
  employee_present_address: '',
  employee_company: '',
  employee_department: '',
  employee_designation: '',
  employee_working_location: '',
  employee_appointment_location: '',
  employee_joining_date: '',
  employee_hiring_date: '',
  reports_to: '',
  salary_structure: '',
  custom_base_salary: '',
  mobile_bill: '',
  overtime: '',
  notes: '',
};

export const newEmployeeDocSchema = z
  .object({
    employee_first_name: requiredString('First Name'),
    employee_middle_name: trimmedString(),
    employee_last_name: requiredString('Last Name'),
    employee_personal_phone_no: requiredString('Personal Phone'),
    employee_email: trimmedString().refine(
      (v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      { message: 'Please enter a valid email address.' }
    ),
    employee_present_address: trimmedString(),
    employee_company: requiredPositiveId('Company'),
    employee_working_location: requiredPositiveId('Working Location'),
    employee_appointment_location: optionalPositiveId('Appointment Location'),
    employee_department: requiredPositiveId('Department'),
    employee_designation: requiredPositiveId('Designation'),
    reports_to: requiredString('Reports To'),
    employee_joining_date: requiredString('Joining Date').refine(isValidIsoDate, {
      message: 'Joining Date must be a valid YYYY-MM-DD date.',
    }),
    employee_hiring_date: trimmedString().refine((v) => v === '' || isValidIsoDate(v), {
      message: 'Hiring Date must be a valid YYYY-MM-DD date.',
    }),
    salary_structure: requiredPositiveId('Salary Structure'),
    custom_base_salary: optionalNonNegativeNumber('Custom Base Salary'),
    mobile_bill: optionalNonNegativeNumber('Mobile Bill'),
    overtime: trimmedString(),
    notes: trimmedString(),
  })
  .superRefine((data, ctx) => {
    if (
      data.employee_hiring_date &&
      isValidIsoDate(data.employee_hiring_date) &&
      isValidIsoDate(data.employee_joining_date) &&
      data.employee_hiring_date > data.employee_joining_date
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['employee_hiring_date'],
        message: 'Hiring date cannot be after joining date.',
      });
    }
  });

export function toNewEmployeeDocPayload(values = {}, templateId) {
  const customBase = values.custom_base_salary ? Number(values.custom_base_salary) : null;
  const mobileBill = values.mobile_bill ? Number(values.mobile_bill) : null;

  return {
    employee_first_name: String(values.employee_first_name || '').trim(),
    employee_middle_name: String(values.employee_middle_name || '').trim(),
    employee_last_name: String(values.employee_last_name || '').trim(),
    employee_personal_phone_no: String(values.employee_personal_phone_no || '').trim(),
    employee_email: String(values.employee_email || '').trim(),
    employee_present_address: String(values.employee_present_address || '').trim(),
    employee_company: Number(values.employee_company),
    employee_department: Number(values.employee_department),
    employee_designation: Number(values.employee_designation),
    employee_working_location: Number(values.employee_working_location),
    employee_appointment_location: values.employee_appointment_location
      ? Number(values.employee_appointment_location)
      : null,
    employee_joining_date: values.employee_joining_date,
    employee_hiring_date: values.employee_hiring_date || values.employee_joining_date,
    reports_to: values.reports_to || null,
    template: Number(templateId),
    salary_structure: Number(values.salary_structure),
    custom_base_salary: customBase !== null && Number.isFinite(customBase) ? customBase : null,
    mobile_bill: mobileBill !== null && Number.isFinite(mobileBill) ? mobileBill : null,
    overtime: String(values.overtime || '').trim(),
    notes: String(values.notes || '').trim(),
  };
}

export default newEmployeeDocSchema;
