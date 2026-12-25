import { z } from 'zod';

const optStr = () =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim()));

export const EMPTY_CUSTOMER_CONTACT = {
  name: '',
  designation: '',
  phone: '',
  email: '',
  is_primary: false,
};

export const EMPTY_CUSTOMER_ADDRESS = {
  address_type: 'BILLING',
  label: '',
  address_line: '',
  city: '',
  district: '',
  country: 'Bangladesh',
  project: '',
  contact_person: '',
  contact_phone: '',
  is_default: false,
};

export const CUSTOMER_CONTACT_SCHEMA = z.object({
  name: z.string().optional().default(''),
  designation: z.string().optional().default(''),
  phone: z.string().optional().default(''),
  email: z.string().optional().default(''),
  is_primary: z.boolean().default(false),
});

export const CUSTOMER_ADDRESS_SCHEMA = z.object({
  address_type: z.string().default('BILLING'),
  label: z.string().optional().default(''),
  address_line: z.string().optional().default(''),
  city: z.string().optional().default(''),
  district: z.string().optional().default(''),
  country: z.string().optional().default('Bangladesh'),
  project: optStr(),
  contact_person: z.string().optional().default(''),
  contact_phone: z.string().optional().default(''),
  is_default: z.boolean().default(false),
});

export const CUSTOMER_SCHEMA = z
  .object({
    customer_name: z.string().trim().min(1, 'Customer name is required.'),
    trade_name: z.string().optional().default(''),
    customer_type: z.string().default('COMPANY'),
    customer_group: optStr(),
    contact_no: z.string().optional().default(''),
    email: z.string().optional().default(''),
    website: z.string().optional().default(''),
    tin_no: z.string().optional().default(''),
    bin_no: z.string().optional().default(''),
    trade_license_no: z.string().optional().default(''),
    currency: optStr(),
    salesperson: optStr(),
    payment_term: optStr(),
    default_tax_code: optStr(),
    vds_applicable: z.boolean().default(false),
    ait_applicable: z.boolean().default(false),
    credit_limit: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v == null ? '0' : String(v).trim()))
      .refine(
        (v) => v === '' || (Number.isFinite(Number(v)) && Number(v) >= 0),
        'Credit limit cannot be negative.'
      ),
    ar_account: optStr(),
    intercompany_company: optStr(),
    notes: z.string().optional().default(''),
    is_active: z.boolean().default(true),
    contacts: z.array(CUSTOMER_CONTACT_SCHEMA).default([]),
    addresses: z.array(CUSTOMER_ADDRESS_SCHEMA).default([]),
  })
  .superRefine((vals, ctx) => {
    if (vals.customer_type === 'INTERCOMPANY' && !vals.intercompany_company) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['intercompany_company'],
        message: 'Pick the sister company this customer represents.',
      });
    }
    (vals.contacts || []).forEach((c, idx) => {
      if (!String(c.name || '').trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['contacts', idx, 'name'],
          message: 'Every contact needs a name.',
        });
      }
    });
    (vals.addresses || []).forEach((a, idx) => {
      if (!String(a.address_line || '').trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['addresses', idx, 'address_line'],
          message: 'Every address needs an address line.',
        });
      }
    });
  });

export function getCustomerDefaults(detail = null) {
  if (!detail) {
    return {
      customer_name: '',
      trade_name: '',
      customer_type: 'COMPANY',
      customer_group: '',
      contact_no: '',
      email: '',
      website: '',
      tin_no: '',
      bin_no: '',
      trade_license_no: '',
      currency: '',
      salesperson: '',
      payment_term: '',
      default_tax_code: '',
      vds_applicable: false,
      ait_applicable: false,
      credit_limit: '0',
      ar_account: '',
      intercompany_company: '',
      notes: '',
      is_active: true,
      contacts: [],
      addresses: [{ ...EMPTY_CUSTOMER_ADDRESS, is_default: true }],
    };
  }
  return {
    customer_name: detail.customer_name || '',
    trade_name: detail.trade_name || '',
    customer_type: detail.customer_type || 'COMPANY',
    customer_group: detail.customer_group ? String(detail.customer_group) : '',
    contact_no: detail.contact_no || '',
    email: detail.email || '',
    website: detail.website || '',
    tin_no: detail.tin_no || '',
    bin_no: detail.bin_no || '',
    trade_license_no: detail.trade_license_no || '',
    currency: detail.currency ? String(detail.currency) : '',
    salesperson: detail.salesperson ? String(detail.salesperson) : '',
    payment_term: detail.payment_term ? String(detail.payment_term) : '',
    default_tax_code: detail.default_tax_code
      ? String(detail.default_tax_code)
      : '',
    vds_applicable: Boolean(detail.vds_applicable),
    ait_applicable: Boolean(detail.ait_applicable),
    credit_limit: String(detail.credit_limit ?? '0'),
    ar_account: detail.ar_account ? String(detail.ar_account) : '',
    intercompany_company: detail.intercompany_company
      ? String(detail.intercompany_company)
      : '',
    notes: detail.notes || '',
    is_active: detail.is_active !== false,
    contacts: (detail.contacts || []).map(({ id: _id, ...rest }) => ({
      name: rest.name || '',
      designation: rest.designation || '',
      phone: rest.phone || '',
      email: rest.email || '',
      is_primary: Boolean(rest.is_primary),
    })),
    addresses: (detail.addresses || []).map(
      ({ id: _id, project_name: _pn, ...rest }) => ({
        address_type: rest.address_type || 'BILLING',
        label: rest.label || '',
        address_line: rest.address_line || '',
        city: rest.city || '',
        district: rest.district || '',
        country: rest.country || 'Bangladesh',
        project: rest.project ? String(rest.project) : '',
        contact_person: rest.contact_person || '',
        contact_phone: rest.contact_phone || '',
        is_default: Boolean(rest.is_default),
      })
    ),
  };
}

export function toCustomerPayload(values, companyId) {
  const nullable = [
    'customer_group',
    'currency',
    'salesperson',
    'payment_term',
    'default_tax_code',
    'ar_account',
    'intercompany_company',
  ];
  const payload = {
    company: companyId,
    customer_name: values.customer_name,
    trade_name: values.trade_name || '',
    customer_type: values.customer_type || 'COMPANY',
    customer_group: values.customer_group || null,
    contact_no: values.contact_no || '',
    email: values.email || '',
    website: values.website || '',
    tin_no: values.tin_no || '',
    bin_no: values.bin_no || '',
    trade_license_no: values.trade_license_no || '',
    currency: values.currency || null,
    salesperson: values.salesperson || null,
    payment_term: values.payment_term || null,
    default_tax_code: values.default_tax_code || null,
    vds_applicable: Boolean(values.vds_applicable),
    ait_applicable: Boolean(values.ait_applicable),
    credit_limit: values.credit_limit || '0',
    ar_account: values.ar_account || null,
    intercompany_company:
      values.customer_type === 'INTERCOMPANY'
        ? values.intercompany_company || null
        : null,
    notes: values.notes || '',
    is_active: Boolean(values.is_active),
    contacts: values.contacts || [],
    addresses: (values.addresses || []).map((a) => ({
      ...a,
      project: a.project || null,
    })),
  };
  nullable.forEach((key) => {
    if (!payload[key]) payload[key] = null;
  });
  return payload;
}

export const CREDIT_HOLD_SCHEMA = z
  .object({
    releasing: z.boolean().default(false),
    reason: z.string().optional().default(''),
  })
  .superRefine((vals, ctx) => {
    if (!vals.releasing && !String(vals.reason || '').trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason'],
        message: 'Give a reason for putting the customer on hold.',
      });
    }
  });
