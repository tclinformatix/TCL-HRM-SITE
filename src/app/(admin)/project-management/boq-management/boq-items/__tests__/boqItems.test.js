import { describe, it, expect, vi, afterEach } from 'vitest';
vi.mock('@/utils/openPdfPreview', () => ({ openPdfPreview: vi.fn() }));
import { openPdfPreview } from '@/utils/openPdfPreview';
import { erpHttp, getDropdownConfig, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { BOQ_ITEMS_CONFIG } from '../config/module.config';
import {
  boqItemSchema,
  normalizeBoqItemPayload,
} from '../config/form.config';
import {
  boqLineItemApi,
  boqLineItemBulkApi,
  BOQ_ITEM_BASE_PATH,
  BOQ_ITEM_UTILS_URL,
  BOQ_ITEM_PDF_PATH,
} from '../utils/boqItemApi';

describe('BOQ Items Module (PR 2D)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(BOQ_ITEMS_CONFIG);

  testCrudApi(boqLineItemApi, {
    basePath: BOQ_ITEM_BASE_PATH,
    utilsBasePath: BOQ_ITEM_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  const validBoqItem = {
    project_code: 'PRJ-001',
    boq_header: '12',
    work_type: '5',
    work_breakdown: '44',
    item_name: 'Excavation Works',
    unit: '2',
    quantity: '10.1234',
    rate: '250.5',
    description: 'Site excavation up to 3m depth',
    reference_to_client_BOQ: 'CL-101',
  };

  testZodSchema(boqItemSchema, {
    validPayload: validBoqItem,
    invalidCases: [
      {
        description: 'missing project',
        payload: { ...validBoqItem, project_code: '' },
        expectedPath: 'project_code',
      },
      {
        description: 'non-numeric boq_header',
        payload: { ...validBoqItem, boq_header: 'abc' },
        expectedPath: 'boq_header',
      },
      {
        description: 'missing work_breakdown',
        payload: { ...validBoqItem, work_breakdown: '' },
        expectedPath: 'work_breakdown',
      },
      {
        description: 'zero quantity',
        payload: { ...validBoqItem, quantity: 0 },
        expectedPath: 'quantity',
      },
      {
        description: 'negative rate',
        payload: { ...validBoqItem, rate: -5 },
        expectedPath: 'rate',
      },
      {
        description: 'blank description',
        payload: { ...validBoqItem, description: '   ' },
        expectedPath: 'description',
      },
    ],
  });

  it('extracts nested work_breakdown pk safely in Zod preprocess', () => {
    const parsed = boqItemSchema.safeParse({
      project_code: 'PRJ-001',
      boq_header: 12,
      work_type: 5,
      work_breakdown: { pk: 88, name: 'Substructure', code: 'WBS-01' },
      item_name: 'Piling',
      unit: 3,
      quantity: 2,
      rate: 100,
      description: 'Concrete piling',
      reference_to_client_BOQ: '',
    });
    expect(parsed.success).toBe(true);
    expect(parsed.data.work_breakdown).toBe('88');
  });

  it('normalizes BOQ item payload with ceilTo3Decimals math', () => {
    const payload = normalizeBoqItemPayload({
      boq_header: '12',
      work_breakdown: '88',
      item_name: '  Concrete Pour  ',
      description: '  M30 Grade  ',
      unit: '4',
      quantity: '1.1111',
      rate: '10.0001',
      reference_to_client_BOQ: '  REF-7  ',
    });

    expect(payload).toEqual({
      boq_header: 12,
      work_breakdown: 88,
      item_name: 'Concrete Pour',
      description: 'M30 Grade',
      unit: '4',
      quantity: 1.112,
      rate: 10.001,
      estimated_cost: 11.122,
      reference_to_client_BOQ: 'REF-7',
    });
  });

  it('registers all BOQ Item MetadataBuilder dropdown keys cleanly', () => {
    expect(BOQ_ITEMS_CONFIG.isHrm).toBe(false);
    expect(BOQ_ITEMS_CONFIG.hasDetailsPage).toBe(false);
    expect(isErpPath(BOQ_ITEM_BASE_PATH)).toBe(true);

    const headerFilter = getDropdownConfig('erp_boq_item_header');
    expect(headerFilter?.apiKey).toBe('boq_header');
    expect(headerFilter?.valueKey).toBe('code');
    expect(headerFilter?.queryParamKey).toBe('boq_header_code');

    const headerPk = getDropdownConfig('erp_boq_item_header_pk');
    expect(headerPk?.valueKey).toBe('pk');
    expect(headerPk?.queryParamKey).toBe('boq_header');

    const wbCfg = getDropdownConfig('erp_boq_work_breakdown');
    expect(wbCfg?.apiKey).toBe('work_breakdown');
    expect(wbCfg?.queryParamKey).toBe('work_breakdown_id');

    const uomCfg = getDropdownConfig('erp_boq_uom');
    expect(uomCfg?.apiKey).toBe('uom');
    expect(uomCfg?.searchParam).toBe('uom_search');
  });

  it('calls getByHeader, getWorkBreakdownHierarchy, PDF preview, and ERP bulk API', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({ results: [] });

    await boqLineItemApi.getByHeader({ boqHeaderCode: 'BOQ-01', page: 2, search: 'steel' });
    expect(getSpy).toHaveBeenCalledWith(
      `${BOQ_ITEM_BASE_PATH}/fetch-boq-header-line-items/`,
      expect.objectContaining({
        boq_header_code: 'BOQ-01',
        page: 2,
        search: 'steel',
      })
    );

    await boqLineItemApi.getWorkBreakdownHierarchy({
      companyId: '1',
      projectCode: 'PRJ-01',
      workTypeId: '5',
      parentId: 10,
    });
    expect(getSpy).toHaveBeenCalledWith(BOQ_ITEM_UTILS_URL, {
      work_breakdown_hierarchy: 'true',
      company_id: '1',
      project_code: 'PRJ-01',
      work_type_id: '5',
      parent_id: 10,
    });

    boqLineItemApi.openPdf(77);
    expect(openPdfPreview).toHaveBeenCalledWith({
      path: BOQ_ITEM_PDF_PATH,
      query: { boq_item_id: 77 },
    });

    expect(boqLineItemBulkApi).toBeDefined();
    expect(typeof boqLineItemBulkApi.upload).toBe('function');
  });
});
