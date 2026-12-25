import { z } from 'zod';

const PRIORITY_ENUM = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'], {
  errorMap: () => ({ message: 'Priority is required' }),
});

export const createRequisitionSchema = z.object({
  company: z.string().min(1, 'Company is required'),
  project: z.string().min(1, 'Project is required'),
  cost_center: z.string().min(1, 'Cost center is required'),
  from_store: z.string().optional().default(''),
  to_store: z.string().min(1, 'To store is required'),
  priority: PRIORITY_ENUM.default('MEDIUM'),
  requested_by: z.string().min(1, 'Requested by is required'),
  required_by_date: z.string().optional().default(''),
  expected_delivery_date: z.string().optional().default(''),
  description: z.string().optional().default(''),
});

export const editRequisitionSchema = z.object({
  priority: PRIORITY_ENUM,
  cost_center: z.string().min(1, 'Cost center is required'),
  from_store: z.string().optional().default(''),
  to_store: z.string().min(1, 'To store is required'),
  required_by_date: z.string().optional().default(''),
  expected_delivery_date: z.string().optional().default(''),
  description: z.string().optional().default(''),
  remarks: z.string().optional().default(''),
});

export const REQUISITION_CREATE_DEFAULTS = {
  company: '',
  project: '',
  cost_center: '',
  from_store: '',
  to_store: '',
  priority: 'MEDIUM',
  requested_by: '',
  required_by_date: '',
  expected_delivery_date: '',
  description: '',
};

export function buildCreateRequisitionPayload(values) {
  const payload = {
    project: values.project || undefined,
    cost_center: values.cost_center || null,
    from_store: values.from_store || null,
    to_store: values.to_store || undefined,
    priority: values.priority || 'MEDIUM',
    description: values.description || '',
    requested_by: values.requested_by || undefined,
    required_by_date: values.required_by_date || null,
    expected_delivery_date: values.expected_delivery_date || null,
  };
  Object.keys(payload).forEach((k) => {
    if (payload[k] === undefined) delete payload[k];
  });
  return payload;
}

export function buildUpdateRequisitionPayload(values) {
  const payload = {
    priority: values.priority || undefined,
    cost_center: values.cost_center || null,
    from_store: values.from_store || null,
    to_store: values.to_store || undefined,
    description: values.description ?? '',
    remarks: values.remarks ?? '',
    required_by_date: values.required_by_date || null,
    expected_delivery_date: values.expected_delivery_date || null,
  };
  Object.keys(payload).forEach((k) => {
    if (payload[k] === undefined) delete payload[k];
  });
  return payload;
}
