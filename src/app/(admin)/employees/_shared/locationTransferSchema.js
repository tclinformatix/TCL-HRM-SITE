import { z } from 'zod';
import { zRequiredId } from '@/core';

export function createLocationTransferSchemas({ requireEmployee = false } = {}) {
  const baseFields = {
    company: z.union([z.string(), z.number()]).optional(),
    transferred_location: zRequiredId('Destination working location is required.'),
    transfer_date: z.string().trim().min(1, 'Transfer effective date is required.'),
    reason: z.string().trim().min(1, 'Reason for transfer is required.'),
  };

  const createSchema = z.object({
    ...(requireEmployee
      ? { employee: zRequiredId('Employee selection is required.') }
      : {}),
    ...baseFields,
  });

  const editSchema = z.object({
    employee: z.union([z.string(), z.number()]).optional(),
    ...baseFields,
  });

  const buildPayload = (values, { isEdit = false } = {}) => {
    const locNum = Number(values.transferred_location);
    const payload = {
      transferred_location: Number.isFinite(locNum) && locNum > 0 ? locNum : values.transferred_location,
      transfer_date: values.transfer_date,
      reason: values.reason.trim(),
    };

    if (!isEdit && requireEmployee && values.employee) {
      payload.employee = values.employee;
    }

    return payload;
  };

  return { createSchema, editSchema, buildPayload };
}
