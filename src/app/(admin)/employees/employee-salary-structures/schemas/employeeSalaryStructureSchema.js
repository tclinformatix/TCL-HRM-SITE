import { z } from 'zod';
import { zRequiredId, zOptionalNumber } from '@/core';

const baseFields = {
  salary_structure: zRequiredId('Salary structure is required.'),
  custom_base_salary: zOptionalNumber({
    invalidMessage: 'Custom base salary must be a valid number.',
    min: 0,
    minMessage: 'Custom base salary must be a positive number.',
  }),
  custom_hourly_rate: zOptionalNumber({
    invalidMessage: 'Custom hourly rate must be a valid number.',
    min: 0,
    minMessage: 'Custom hourly rate must be a positive number.',
  }),
  effective_from: z.string().trim().min(1, 'Effective from date is required.'),
  effective_to: z.string().optional().or(z.literal('')),
  is_active: z.boolean().default(true),
  remarks: z.string().optional().or(z.literal('')),
};

const dateOrderRefine = (data) => {
  if (data.effective_to && data.effective_from) {
    return new Date(data.effective_to) >= new Date(data.effective_from);
  }
  return true;
};

const dateOrderError = {
  message: 'Effective to date must be on or after effective from date.',
  path: ['effective_to'],
};

export const createEmployeeSalaryStructureSchema = z
  .object({
    company: zRequiredId('Company is required.'),
    employee: zRequiredId('Employee is required.'),
    ...baseFields,
  })
  .refine(dateOrderRefine, dateOrderError);

export const editEmployeeSalaryStructureSchema = z
  .object({
    company: z.union([z.string(), z.number()]).optional(),
    employee: z.union([z.string(), z.number()]).optional(),
    ...baseFields,
  })
  .refine(dateOrderRefine, dateOrderError);

export function buildEmployeeSalaryStructurePayload(values, { isEdit = false } = {}) {
  const structNum = Number(values.salary_structure);
  const base = {
    salary_structure: Number.isFinite(structNum) && structNum > 0 ? structNum : values.salary_structure,
    effective_from: values.effective_from,
    effective_to: values.effective_to ? values.effective_to : null,
    custom_base_salary:
      values.custom_base_salary !== undefined &&
      values.custom_base_salary !== null &&
      values.custom_base_salary !== ''
        ? String(values.custom_base_salary)
        : null,
    custom_hourly_rate:
      values.custom_hourly_rate !== undefined &&
      values.custom_hourly_rate !== null &&
      values.custom_hourly_rate !== ''
        ? String(values.custom_hourly_rate)
        : null,
    is_active: Boolean(values.is_active),
    remarks: values.remarks?.trim() || '',
  };

  if (!isEdit) {
    return {
      employee: values.employee,
      ...base,
    };
  }

  return base;
}

export default createEmployeeSalaryStructureSchema;
