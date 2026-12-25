import { describe, it, expect, vi, afterEach } from 'vitest';
import { DROPDOWN_REGISTRY, erpHttp } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import {
  VOUCHER_TYPE_MANAGEMENT_CONFIG,
  VOUCHER_TYPE_BASE_PATH,
  VOUCHER_TYPE_UTILS_URL,
} from '../config/module.config';
import {
  journalFormSchema,
  getDefaultJournalValues,
  normalizeJournalPayload,
  VOUCHER_TYPE_FORM_CONFIG,
} from '../config/form.config';
import { VOUCHER_TYPE_DETAIL_CONFIG } from '../config/detail.config';
import { voucherTypeApi } from '../utils/voucherTypeApi';

describe('Voucher Type Management Module (Phase 1.5 Arch B)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(VOUCHER_TYPE_MANAGEMENT_CONFIG);

  testCrudApi(voucherTypeApi, {
    basePath: VOUCHER_TYPE_BASE_PATH,
    utilsBasePath: VOUCHER_TYPE_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(journalFormSchema, {
    validPayload: {
      company: 'c-uuid-1',
      name: 'Sales Journal',
      type: 'Sale',
      default_currency: 'cur-1',
      custom_fields: [{ name: 'invoice_ref', type: 'string', value: 'INV' }],
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: { company: '', name: 'Sales Journal', type: 'Sale', default_currency: 'cur-1' },
        expectedPath: 'company',
      },
      {
        description: 'duplicate custom field name',
        payload: {
          company: 'c-uuid-1',
          name: 'Sales Journal',
          type: 'Sale',
          default_currency: 'cur-1',
          custom_fields: [
            { name: 'ref', type: 'string', value: '' },
            { name: 'Ref', type: 'int', value: '1' },
          ],
        },
        expectedPath: 'custom_fields',
      },
    ],
  });

  it('hydrates edit defaults/initialOptions and normalizes submit payload cleanly', () => {
    expect(DROPDOWN_REGISTRY.erp_acc_journal_category.responseKey).toBe('journal_categories');
    expect(DROPDOWN_REGISTRY.erp_acc_journal_currency.apiKey).toBe('company_currency');

    const defaults = getDefaultJournalValues({
      company: 'c-uuid-1',
      name: 'General Journal',
      code: 'GJ',
      type: 'GENERAL',
      default_currency: 4,
      required_fields: { batch_no: 'int' },
      required_fields_values: { batch_no: 12 },
    });

    expect(defaults).toEqual({
      company: 'c-uuid-1',
      name: 'General Journal',
      code: 'GJ',
      type: 'General',
      default_currency: '4',
      custom_fields: [{ name: 'batch_no', type: 'int', value: '12' }],
    });

    expect(
      normalizeJournalPayload({
        company: 'c-uuid-1',
        name: '  Cash Journal  ',
        type: 'Cash',
        default_currency: '4',
        custom_fields: [{ name: 'limit', type: 'float', value: '12.5' }],
      })
    ).toEqual({
      company: 'c-uuid-1',
      name: 'Cash Journal',
      type: 'CASH',
      default_currency: '4',
      required_fields: { limit: 'float' },
      required_fields_values: { limit: 12.5 },
    });

    const currencyField = VOUCHER_TYPE_FORM_CONFIG.fields.find((f) => f.name === 'default_currency');
    expect(
      currencyField.initialOption({ default_currency: 4, default_currency_name: 'BDT' })
    ).toEqual({ value: '4', label: 'BDT' });

    expect(VOUCHER_TYPE_DETAIL_CONFIG.hasDetailsPage).toBe(false);
    expect(VOUCHER_TYPE_DETAIL_CONFIG.title({ name: 'Sales Journal' })).toContain('Sales Journal');
  });
});
