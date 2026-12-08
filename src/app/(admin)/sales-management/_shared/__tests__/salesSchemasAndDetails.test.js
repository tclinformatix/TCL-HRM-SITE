import { describe, it, expect } from 'vitest';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { buildSalesComposerSchema as buildSalesDocumentSchema } from '../SalesDocumentComposerModal';
import { buildQuotationSections } from '../../quotations/config/detail.config';
import {
  buildSalesOrderSections,
  buildSalesOrderStats,
} from '../../sales-orders/config/detail.config';
import {
  buildDeliverySections,
  buildDeliveryStats,
} from '../../deliveries/config/detail.config';
import {
  buildSalesInvoiceSections,
  buildSalesInvoiceStats,
} from '../../sales-invoices/config/detail.config';
import {
  buildSalesReturnSections,
  buildSalesReturnStats,
} from '../../sales-returns/config/detail.config';
import {
  buildCreditNoteSections,
  buildCreditNoteStats,
} from '../../credit-notes/config/detail.config';
import {
  buildDebitNoteSections,
  buildDebitNoteStats,
} from '../../debit-notes/config/detail.config';
import {
  INTERCOMPANY_RELATION_SCHEMA,
  getIntercompanyDefaults,
  toIntercompanyPayload,
} from '../../intercompany/config/form.config';
import {
  buildIntercompanySections,
  buildIntercompanyStats,
} from '../../intercompany/config/detail.config';

const validDocument = {
  customer: '12',
  document_date: '2026-12-07',
  payment_term: '3',
  price_list: '',
  salesperson: '',
  ship_to: '',
  project: '',
  customer_reference: 'PO-100',
  header_discount_percent: '0',
  header_discount_amount: '0',
  notes: '',
  terms: '',
  lines: [{ item: '55', quantity: '2', unit_price: '500' }],
};

const validRelation = {
  company: '1',
  buyer_company: '2',
  seller_customer: '10',
  due_from_account: '101',
  ic_revenue_account: '',
  price_list: '',
  buyer_vendor: '20',
  due_to_account: '201',
  receiving_warehouse: '30',
  buyer_agent: '40',
  notes: '',
  is_active: true,
};

describe('PR 5B Zod Schemas & Detail Config Builders', () => {
  const baseSchema = buildSalesDocumentSchema();

  testZodSchema(baseSchema, {
    validPayload: validDocument,
    invalidCases: [
      {
        description: 'missing customer',
        payload: { ...validDocument, customer: '' },
        expectedPath: 'customer',
      },
      {
        description: 'missing document date',
        payload: { ...validDocument, document_date: '' },
        expectedPath: 'document_date',
      },
      {
        description: 'no item lines',
        payload: { ...validDocument, lines: [] },
        expectedPath: 'lines',
      },
      {
        description: 'line with non-positive quantity',
        payload: {
          ...validDocument,
          lines: [{ item: '55', quantity: '0', unit_price: '500' }],
        },
        expectedPath: 'lines',
      },
    ],
  });

  testZodSchema(INTERCOMPANY_RELATION_SCHEMA, {
    validPayload: validRelation,
    invalidCases: [
      {
        description: 'same seller and buyer company',
        payload: { ...validRelation, buyer_company: '1' },
        expectedPath: 'buyer_company',
      },
      {
        description: 'missing seller customer',
        payload: { ...validRelation, seller_customer: '' },
        expectedPath: 'seller_customer',
      },
      {
        description: 'missing buyer receiving warehouse',
        payload: { ...validRelation, receiving_warehouse: '' },
        expectedPath: 'receiving_warehouse',
      },
    ],
  });

  it('enforces sales order extra validations (INTERNAL_PROJECT and BLANKET)', () => {
    const orderSchema = buildSalesDocumentSchema((vals) => {
      if (vals.order_type === 'INTERNAL_PROJECT' && !vals.project) {
        return 'An own-project supply order needs the project.';
      }
      if (vals.order_type === 'BLANKET' && !vals.valid_until) {
        return 'A blanket order needs the last date for call-offs.';
      }
      return null;
    });

    expect(
      orderSchema.safeParse({
        ...validDocument,
        order_type: 'INTERNAL_PROJECT',
        project: '',
      }).success
    ).toBe(false);

    expect(
      orderSchema.safeParse({
        ...validDocument,
        order_type: 'BLANKET',
        valid_until: '',
      }).success
    ).toBe(false);

    expect(
      orderSchema.safeParse({
        ...validDocument,
        order_type: 'BLANKET',
        valid_until: '2027-03-31',
      }).success
    ).toBe(true);
  });

  it('builds intercompany defaults, payloads, and O2C detail KPI/section configs', () => {
    const defaults = getIntercompanyDefaults(null, 5);
    expect(defaults.company).toBe('5');
    expect(toIntercompanyPayload(validRelation)).toMatchObject({
      company: '1',
      buyer_company: '2',
      seller_customer: '10',
      buyer_vendor: '20',
    });

    expect(buildQuotationSections({ customer_name: 'ABC' })).toHaveLength(1);
    expect(buildSalesOrderStats({ grand_total: 1000 })).toHaveLength(4);
    expect(buildSalesOrderSections({ customer_name: 'ABC' })).toHaveLength(1);
    expect(buildDeliveryStats({ cogs_amount: 400, attachments: [] })).toHaveLength(4);
    expect(buildDeliverySections({ customer_name: 'ABC' })).toHaveLength(1);
    expect(buildSalesInvoiceStats({ grand_total: 500, status: 'POSTED' })).toHaveLength(4);
    expect(buildSalesInvoiceSections({ customer_name: 'ABC' })).toHaveLength(1);
    expect(buildSalesReturnStats({ lines: [], total_cost: 200 })).toHaveLength(4);
    expect(buildSalesReturnSections({ delivery_no: 'DO-1' })).toHaveLength(1);
    expect(buildCreditNoteStats({ grand_total: 100 })).toHaveLength(4);
    expect(buildCreditNoteSections({ customer_name: 'ABC' })).toHaveLength(1);
    expect(buildDebitNoteStats({ grand_total: 100 })).toHaveLength(4);
    expect(buildDebitNoteSections({ customer_name: 'ABC' })).toHaveLength(1);
    expect(buildIntercompanyStats([{ status: 'EXCEPTION' }])()).toHaveLength(4);
    expect(buildIntercompanySections({ seller_name: 'S', buyer_name: 'B' })).toHaveLength(2);
  });
});
