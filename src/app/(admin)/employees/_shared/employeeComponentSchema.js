import { z } from 'zod';
import { zRequiredId, zRequiredNumber } from '@/core';

export function createEmployeeComponentSchemas({
  typeField,
  typeLabel,
  amountLabel = 'Amount',
}) {
  const baseFields = {
    [typeField]: zRequiredId(`${typeLabel} is required.`),
    amount: zRequiredNumber({
      invalidMessage: `Please enter a valid positive ${amountLabel.toLowerCase()}.`,
      min: 0.01,
      minMessage: `${amountLabel} must be greater than 0.`,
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

  const createSchema = z
    .object({
      company: z.union([z.string(), z.number()]).optional(),
      employee: zRequiredId('Please select an employee.'),
      ...baseFields,
    })
    .refine(dateOrderRefine, dateOrderError);

  const editSchema = z
    .object({
      employee: z.union([z.string(), z.number()]).optional(),
      ...baseFields,
    })
    .refine(dateOrderRefine, dateOrderError);

  const buildPayload = (values, { isEdit = false, record = null, includeEmployeeOnEdit = false } = {}) => {
    const typeNum = Number(values[typeField]);
    const payload = {
      [typeField]: Number.isFinite(typeNum) && typeNum > 0 ? typeNum : values[typeField],
      amount: Number(values.amount),
      effective_from: values.effective_from,
      effective_to: values.effective_to ? values.effective_to : null,
      is_active: Boolean(values.is_active),
      remarks: values.remarks?.trim() || '',
    };

    if (!isEdit) {
      payload.employee = values.employee;
    } else if (includeEmployeeOnEdit) {
      const empId = record?.employee || record?.employee_details?.employee_id || values.employee;
      if (empId) payload.employee = empId;
    }

    return payload;
  };

  return { createSchema, editSchema, buildPayload };
}
