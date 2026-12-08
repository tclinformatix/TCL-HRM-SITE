import { z } from 'zod';

export const RAISE_REQUISITION_SCHEMA = z
  .object({
    requisition_id: z
      .union([z.string(), z.number()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v.length > 0, 'Approved Requisition is required.'),
    raise_entire: z.boolean().default(true),
    line_item_ids: z.array(z.union([z.string(), z.number()])).default([]),
    remarks: z.string().optional().default(''),
  })
  .superRefine((vals, ctx) => {
    if (!vals.raise_entire && (!vals.line_item_ids || vals.line_item_ids.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['line_item_ids'],
        message: 'Please select at least one line item to raise.',
      });
    }
  });

export const RAISE_REQUISITION_DEFAULTS = {
  requisition_id: '',
  raise_entire: true,
  line_item_ids: [],
  remarks: '',
};

export const RAISED_REQUISITION_EDIT_SCHEMA = z.object({
  remarks: z.string().optional().default(''),
});

export const RAISED_REQUISITION_EDIT_FORM_CONFIG = {
  modelName: 'Remarks',
  icon: 'solar:pen-2-broken',
  size: 'md',
  fetchDetail: false,
  schema: RAISED_REQUISITION_EDIT_SCHEMA,
  editSchema: RAISED_REQUISITION_EDIT_SCHEMA,
  defaultValues: { remarks: '' },
  initialValues: (record) => ({ remarks: record?.remarks || '' }),
  transformSubmit: (values) => ({ remarks: values.remarks || '' }),
  fields: [
    {
      name: 'remarks',
      label: 'Remarks',
      type: 'textarea',
      rows: 3,
      col: 12,
      placeholder: 'Enter remarks...',
    },
  ],
};

export function toRaiseRequisitionPayload(values) {
  const payload = {
    requisition_id: values.requisition_id,
    raise_entire: Boolean(values.raise_entire),
    remarks: values.remarks || '',
  };
  if (!values.raise_entire) {
    payload.line_item_ids = (values.line_item_ids || []).map(String);
  }
  return payload;
}

export const RAISE_REQUISITION_FORM_TEST_CASES = {
  validPayload: {
    requisition_id: 'req-uuid-1',
    raise_entire: true,
    line_item_ids: [],
    remarks: 'Urgent procurement',
  },
  invalidCases: [
    {
      name: 'missing requisition_id',
      data: {
        requisition_id: '',
        raise_entire: true,
        line_item_ids: [],
        remarks: '',
      },
    },
    {
      name: 'partial raise with empty line_item_ids',
      data: {
        requisition_id: 'req-uuid-1',
        raise_entire: false,
        line_item_ids: [],
        remarks: '',
      },
    },
  ],
};
