import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  DROPDOWN_REGISTRY,
  FEATURE_KEYS,
  PERMISSIONS,
  erpHttp,
} from '@/core';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { PRICE_LISTS_CONFIG } from '../config/module.config';
import {
  PRICE_LIST_SCHEMA,
  getPriceListDefaults,
  toPriceListPayload,
} from '../config/form.config';
import {
  PRICE_LISTS_DETAIL_CONFIG,
  buildPriceListSections,
  buildPriceListStats,
} from '../config/detail.config';
import {
  ERP_COMPANY_UTILS_URL,
  PRICE_LISTS_BASE_PATH,
  priceListApi,
} from '../utils/priceListApi';
import {
  isPriceListDraft,
  isPriceListEditable,
  isPriceListLatestApproved,
} from '../utils/helper';

const validPriceList = {
  name: 'Q4 Standard Sales List',
  kind: 'SALES',
  currency: '1',
  customer: '',
  customer_group: '4',
  priority: '10',
  valid_from: '2026-12-01',
  valid_to: '2026-12-31',
  notes: 'Winter promo',
  lines: [
    {
      item: '101',
      uom: '2',
      min_quantity: '1',
      unit_price: '1250',
      discount_percent: '5',
    },
  ],
};

describe('Price Lists Module (PR 5A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(PRICE_LISTS_CONFIG);

  testCrudApi(priceListApi, {
    basePath: PRICE_LISTS_BASE_PATH,
    utilsBasePath: ERP_COMPANY_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(PRICE_LIST_SCHEMA, {
    validPayload: validPriceList,
    invalidCases: [
      {
        description: 'missing price list name',
        payload: { ...validPriceList, name: '   ' },
        expectedPath: 'name',
      },
      {
        description: 'selecting both customer and customer group',
        payload: { ...validPriceList, customer: '7', customer_group: '4' },
        expectedPath: 'customer_group',
      },
      {
        description: 'valid_to before valid_from',
        payload: { ...validPriceList, valid_to: '2026-11-15' },
        expectedPath: 'valid_to',
      },
      {
        description: 'duplicate item, uom, and min_quantity break',
        payload: {
          ...validPriceList,
          lines: [
            validPriceList.lines[0],
            { ...validPriceList.lines[0], unit_price: '1200' },
          ],
        },
        expectedPath: 'lines.1.min_quantity',
      },
      {
        description: 'negative unit price',
        payload: {
          ...validPriceList,
          lines: [{ ...validPriceList.lines[0], unit_price: '-5' }],
        },
        expectedPath: 'lines.0.unit_price',
      },
    ],
  });

  it('registers ERP permissions, signatoryModelName pricelist, and omits locked v2+ scope fields', async () => {
    const feat = FEATURES_REGISTRY[FEATURE_KEYS.PRICE_LISTS];
    expect(feat.isHrm).toBe(false);
    expect(feat.actions).toEqual(
      expect.arrayContaining([
        PERMISSIONS.VIEW,
        PERMISSIONS.CREATE,
        PERMISSIONS.UPDATE,
        PERMISSIONS.DELETE,
        PERMISSIONS.SUBMIT,
        PERMISSIONS.AUDIT_VIEW,
        PERMISSIONS.AUDIT_VIEW_MODEL,
      ])
    );
    expect(PRICE_LISTS_CONFIG.signatoryModelName).toBe('pricelist');
    expect(DROPDOWN_REGISTRY.erp_sales_price_list_kind).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_sales_price_list_status).toBeDefined();

    const createPayload = toPriceListPayload(validPriceList, { companyId: 3 });
    expect(createPayload).toMatchObject({
      company: 3,
      name: 'Q4 Standard Sales List',
      kind: 'SALES',
      customer: null,
      customer_group: 4,
    });

    const v2Payload = toPriceListPayload(validPriceList, {
      companyId: 3,
      isEdit: true,
      isVersionLocked: true,
    });
    expect(v2Payload).not.toHaveProperty('kind');
    expect(v2Payload).not.toHaveProperty('currency');
    expect(v2Payload).not.toHaveProperty('customer');
    expect(v2Payload).not.toHaveProperty('customer_group');
    expect(v2Payload).not.toHaveProperty('company');

    expect(getPriceListDefaults().lines).toHaveLength(1);

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});

    await priceListApi.getLookups(3);
    expect(getSpy).toHaveBeenCalledWith(`${PRICE_LISTS_BASE_PATH}/lookups/`, {
      params: { company: 3 },
    });

    await priceListApi.getItems(3, 'cement');
    expect(getSpy).toHaveBeenCalledWith(`${PRICE_LISTS_BASE_PATH}/items/`, {
      params: { company: 3, search: 'cement' },
    });

    await priceListApi.submitApproval(44);
    expect(postSpy).toHaveBeenCalledWith(
      `${PRICE_LISTS_BASE_PATH}/44/submit-approval/`
    );

    await priceListApi.newVersion(44, '2027-01-01');
    expect(postSpy).toHaveBeenCalledWith(
      `${PRICE_LISTS_BASE_PATH}/44/new-version/`,
      { valid_from: '2027-01-01' }
    );

    await priceListApi.archive(44);
    expect(postSpy).toHaveBeenCalledWith(`${PRICE_LISTS_BASE_PATH}/44/archive/`);

    expect(isPriceListEditable({ status: 'DRAFT' })).toBe(true);
    expect(isPriceListEditable({ status: 'REJECTED' })).toBe(true);
    expect(isPriceListEditable({ status: 'APPROVED' })).toBe(false);
    expect(isPriceListDraft({ status: 'DRAFT' })).toBe(true);
    expect(
      isPriceListLatestApproved({
        status: 'APPROVED',
        version: 2,
        versions: [{ version: 1 }, { version: 2 }],
      })
    ).toBe(true);
    expect(
      isPriceListLatestApproved({
        status: 'APPROVED',
        version: 1,
        versions: [{ version: 1 }, { version: 2 }],
      })
    ).toBe(false);

    expect(buildPriceListStats({ version: 2, lines: [{}] })).toHaveLength(4);
    expect(buildPriceListSections({ name: 'List' })).toHaveLength(1);
    expect(PRICE_LISTS_DETAIL_CONFIG.guideId).toBe('price-lists/detail');
  });
});
