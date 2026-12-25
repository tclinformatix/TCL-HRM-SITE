import { z } from 'zod';

export const WEEKDAY_CHOICES = [
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
  { value: 'sunday', label: 'Sunday' },
];

export const DAY_BADGE_VARIANTS = {
  monday: 'primary',
  tuesday: 'success',
  wednesday: 'info',
  thursday: 'warning',
  friday: 'danger',
  saturday: 'secondary',
  sunday: 'dark',
};

export function getDayBadgeVariant(day) {
  return DAY_BADGE_VARIANTS[String(day || '').toLowerCase()] || 'secondary';
}

export function formatWeekdayLabel(day) {
  if (!day || typeof day !== 'string') return '';
  return day.charAt(0).toUpperCase() + day.slice(1);
}

/**
 * Mode B Validation Schema — Create Employee Specific Holiday
 */
export const createEmployeeSpecificHolidaySchema = z.object({
  company: z.union([z.string(), z.number()]).optional().default(''),
  employee: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim() !== '', {
    message: 'Employee is required',
  }),
  holiday_days: z
    .array(z.string())
    .min(1, 'At least one holiday day must be selected'),
});

/**
 * Mode B Validation Schema — Edit Employee Specific Holiday (employee immutable)
 */
export const editEmployeeSpecificHolidaySchema = z.object({
  employee: z.union([z.string(), z.number()]).optional().default(''),
  holiday_days: z
    .array(z.string())
    .min(1, 'At least one holiday day must be selected'),
});

/**
 * Mode B Validation Schema — Bulk Update Employee Specific Holidays
 */
export const bulkEmployeeSpecificHolidaySchema = z.object({
  company: z.union([z.string(), z.number()]).optional().default(''),
  location_id: z.union([z.string(), z.number()]).optional().default(''),
  department_id: z.union([z.string(), z.number()]).optional().default(''),
  designation_id: z.union([z.string(), z.number()]).optional().default(''),
  employees: z
    .array(z.string())
    .min(1, 'At least one employee must be selected'),
  holiday_days: z
    .array(z.string())
    .min(1, 'At least one holiday day must be selected'),
});

/**
 * Builds the exact backend payload for create & update employee specific holiday
 */
export function buildEmployeeSpecificHolidayPayload(values) {
  return {
    employee: values.employee,
    holiday_days: Array.isArray(values.holiday_days) ? values.holiday_days : [],
  };
}

/**
 * Builds the exact backend payload for POST /employee-specific-holiday/bulk-update/
 */
export function buildBulkEmployeeSpecificHolidayPayload(values) {
  const days = Array.isArray(values.holiday_days) ? values.holiday_days : [];
  const employees = Array.isArray(values.employees) ? values.employees : [];
  return {
    employees: employees.map((empId) => ({
      employee: empId,
      holiday_days: days,
    })),
  };
}
