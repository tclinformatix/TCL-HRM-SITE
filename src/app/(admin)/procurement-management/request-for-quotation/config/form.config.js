import { z } from 'zod';
import { todayDhaka } from '@/core';

export const CREATE_RFQ_SCHEMA = z
  .object({
    company: z.string().optional().default(''),
    creation_mode: z
      .enum(['requisition', 'po', ''])
      .refine((v) => v === 'requisition' || v === 'po', 'RFQ Creation Mode is required.'),
    raised_for_po_id: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v == null ? '' : String(v).trim())),
    po_id: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v == null ? '' : String(v).trim())),
    selected_supplier_ids: z
      .array(z.union([z.string(), z.number()]))
      .min(1, 'Please select at least one supplier.'),
    deadline: z
      .string()
      .trim()
      .min(1, 'Deadline is required.')
      .refine((v) => v >= todayDhaka(), 'Deadline date cannot be in the past.'),
    delivery_location: z
      .string()
      .trim()
      .min(1, 'Delivery Location is required.'),
    item_required_delivery_date: z
      .string()
      .optional()
      .default(''),
    terms_and_conditions_id: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v == null ? '' : String(v).trim())),
    notes: z.string().optional().default(''),
    auto_populate_lines: z.boolean().default(true),
  })
  .superRefine((vals, ctx) => {
    if (vals.creation_mode === 'requisition' && !vals.raised_for_po_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['raised_for_po_id'],
        message: 'Requisition selection is required.',
      });
    }
    if (vals.creation_mode === 'po') {
      if (!vals.po_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['po_id'],
          message: 'Purchase Order selection is required.',
        });
      }
      if (!vals.terms_and_conditions_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['terms_and_conditions_id'],
          message: 'Terms and conditions template is required.',
        });
      }
      if (!vals.item_required_delivery_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['item_required_delivery_date'],
          message: 'Item Required Delivery Date is required.',
        });
      } else if (vals.item_required_delivery_date < todayDhaka()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['item_required_delivery_date'],
          message: 'Item Required Delivery Date cannot be in the past.',
        });
      }
    }
  });

export const CREATE_RFQ_DEFAULTS = {
  company: '',
  creation_mode: '',
  raised_for_po_id: '',
  po_id: '',
  selected_supplier_ids: [],
  deadline: '',
  delivery_location: '',
  item_required_delivery_date: '',
  terms_and_conditions_id: '',
  notes: '',
  auto_populate_lines: true,
};

export const EDIT_RFQ_SCHEMA = z
  .object({
    is_po_source: z.boolean().default(false),
    deadline: z
      .string()
      .trim()
      .min(1, 'Deadline date is required.')
      .refine((v) => v >= todayDhaka(), 'Deadline date cannot be in the past.'),
    delivery_location: z
      .string()
      .trim()
      .min(1, 'Delivery Location is required.'),
    selected_supplier_ids: z
      .array(z.union([z.string(), z.number()]))
      .min(1, 'At least one supplier must be selected.'),
    item_required_delivery_date: z.string().optional().default(''),
    terms_and_conditions_id: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v == null ? '' : String(v).trim())),
    notes: z.string().optional().default(''),
  })
  .superRefine((vals, ctx) => {
    if (vals.is_po_source) {
      if (!vals.terms_and_conditions_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['terms_and_conditions_id'],
          message: 'Terms and conditions template is required.',
        });
      }
      if (!vals.item_required_delivery_date) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['item_required_delivery_date'],
          message: 'Item Required Delivery Date is required.',
        });
      } else if (vals.item_required_delivery_date < todayDhaka()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['item_required_delivery_date'],
          message: 'Item Required Delivery Date cannot be in the past.',
        });
      }
    }
  });

export function getEditRfqDefaults(record = null) {
  if (!record) {
    return {
      is_po_source: false,
      deadline: '',
      delivery_location: '',
      selected_supplier_ids: [],
      item_required_delivery_date: '',
      terms_and_conditions_id: '',
      notes: '',
    };
  }
  return {
    is_po_source: Boolean(record.po_id),
    deadline: record.deadline || '',
    delivery_location: record.delivery_location || '',
    selected_supplier_ids: Array.isArray(record.selected_suppliers_info)
      ? record.selected_suppliers_info.map((s) => String(s.id))
      : [],
    item_required_delivery_date: record.item_required_delivery_date || '',
    terms_and_conditions_id: record.terms_and_conditions_id
      ? String(record.terms_and_conditions_id)
      : '',
    notes: record.notes || '',
  };
}

export function toCreateRfqPayload(values) {
  const suppliers = (values.selected_supplier_ids || []).map(String);
  if (values.creation_mode === 'po') {
    return {
      mode: 'po',
      body: {
        po_id: values.po_id,
        selected_supplier_ids: suppliers,
        deadline: values.deadline,
        delivery_location: values.delivery_location,
        notes: values.notes || null,
        item_required_delivery_date: values.item_required_delivery_date,
        terms_and_conditions_id: Number(values.terms_and_conditions_id),
        auto_populate_lines: Boolean(values.auto_populate_lines),
      },
    };
  }
  return {
    mode: 'requisition',
    body: {
      raised_for_po_id: Number.isNaN(Number(values.raised_for_po_id))
        ? values.raised_for_po_id
        : Number(values.raised_for_po_id),
      selected_supplier_ids: suppliers,
      deadline: values.deadline,
      delivery_location: values.delivery_location,
      notes: values.notes || null,
      auto_populate_lines: Boolean(values.auto_populate_lines),
    },
  };
}

export function toEditRfqPayload(values) {
  return {
    notes: values.notes || null,
    delivery_location: values.delivery_location,
    deadline: values.deadline,
    selected_supplier_ids: (values.selected_supplier_ids || []).map(String),
    item_required_delivery_date: values.is_po_source
      ? values.item_required_delivery_date
      : null,
    terms_and_conditions_id: values.is_po_source
      ? Number(values.terms_and_conditions_id)
      : null,
  };
}

const FUTURE_DATE = '2099-12-31';

export const RFQ_FORM_TEST_CASES = {
  validPayload: {
    creation_mode: 'requisition',
    raised_for_po_id: '42',
    po_id: '',
    selected_supplier_ids: ['sup-1'],
    deadline: FUTURE_DATE,
    delivery_location: 'Central Site',
    item_required_delivery_date: '',
    terms_and_conditions_id: '',
    notes: '',
    auto_populate_lines: true,
  },
  invalidCases: [
    {
      name: 'missing suppliers',
      data: {
        creation_mode: 'requisition',
        raised_for_po_id: '42',
        po_id: '',
        selected_supplier_ids: [],
        deadline: FUTURE_DATE,
        delivery_location: 'Central Site',
      },
    },
    {
      name: 'past deadline',
      data: {
        creation_mode: 'requisition',
        raised_for_po_id: '42',
        po_id: '',
        selected_supplier_ids: ['sup-1'],
        deadline: '2020-01-01',
        delivery_location: 'Central Site',
      },
    },
    {
      name: 'po mode without terms template',
      data: {
        creation_mode: 'po',
        raised_for_po_id: '',
        po_id: 'po-1',
        selected_supplier_ids: ['sup-1'],
        deadline: FUTURE_DATE,
        delivery_location: 'Central Site',
        item_required_delivery_date: FUTURE_DATE,
        terms_and_conditions_id: '',
      },
    },
  ],
};
