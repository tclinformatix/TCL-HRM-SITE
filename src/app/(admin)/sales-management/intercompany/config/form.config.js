import { z } from 'zod';
import {
  relationForm,
  relationPayload,
} from '@/components/sales/intercompanyHelpers';

const reqId = (label) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, `${label} is required.`);

const optStr = () =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim()));

export const INTERCOMPANY_RELATION_SCHEMA = z
  .object({
    company: reqId('Selling company'),
    buyer_company: reqId('Buying company'),
    seller_customer: reqId('Customer for the buyer'),
    due_from_account: reqId('Due-from account'),
    ic_revenue_account: optStr(),
    price_list: optStr(),
    buyer_vendor: reqId('Vendor for the seller'),
    due_to_account: reqId('Due-to account'),
    receiving_warehouse: reqId('Receiving warehouse'),
    buyer_agent: reqId('Buyer document owner'),
    notes: z.string().optional().default(''),
    is_active: z.boolean().default(true),
  })
  .superRefine((vals, ctx) => {
    if (vals.company && vals.buyer_company && vals.company === vals.buyer_company) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['buyer_company'],
        message: 'Selling and buying companies must be different.',
      });
    }
  });

export const getIntercompanyDefaults = (relation = null, defaultCompany = '') => {
  const base = relationForm(relation);
  if (!relation && defaultCompany) {
    base.company = String(defaultCompany);
  }
  return base;
};

export const toIntercompanyPayload = (values) => relationPayload(values);
