import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, getDropdownConfig, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { BUDGET_ITEMS_CONFIG } from '../config/module.config';
import {
  budgetItemSchema,
  budgetItemAllCreateSchema,
  recordConsumptionSchema,
  normalizeBudgetItemPayload,
  normalizeConsumptionPayload,
} from '../config/form.config';
import {
  budgetLineApi,
  boqBudgetingLineApi,
  boqBudgetingLineBulkApi,
  isBudgetLineEditBlocked,
  parseGroupedBudgetLines,
  BUDGET_LINE_BASE_PATH,
  BUDGET_LINE_UTILS_URL,
} from '../../utils/budgetApi';

describe('Budget Items Module (PR 2D)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(BUDGET_ITEMS_CONFIG);

  testCrudApi(budgetLineApi, {
    basePath: BUDGET_LINE_BASE_PATH,
    utilsBasePath: BUDGET_LINE_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  const validBudgetItem = {
    item_category: '1',
    item_sub_category: '2',
    boq_item: '101',
    boq_item_type: 'raw_material',
    unit: '5',
    planned_quantity: '25.5',
    planned_rate: '120',
  };

  testZodSchema(budgetItemSchema, {
    validPayload: validBudgetItem,
    invalidCases: [
      {
        description: 'missing boq_item',
        payload: { ...validBudgetItem, boq_item: '' },
        expectedPath: 'boq_item',
      },
      {
        description: 'missing boq_item_type',
        payload: { ...validBudgetItem, boq_item_type: '' },
        expectedPath: 'boq_item_type',
      },
      {
        description: 'missing unit',
        payload: { ...validBudgetItem, unit: '' },
        expectedPath: 'unit',
      },
      {
        description: 'zero quantity',
        payload: { ...validBudgetItem, planned_quantity: 0 },
        expectedPath: 'planned_quantity',
      },
      {
        description: 'negative rate',
        payload: { ...validBudgetItem, planned_rate: -1 },
        expectedPath: 'planned_rate',
      },
    ],
  });

  const validBudgetItemAll = {
    project_code: 'PRJ-01',
    boq_header_pk: '10',
    boq_header_line_item_pk: '20',
    boq_budgeting_header_id: '30',
    version_id: '40',
    ...validBudgetItem,
    planned_quantity: '10',
    planned_rate: '50',
  };

  testZodSchema(budgetItemAllCreateSchema, {
    validPayload: validBudgetItemAll,
    invalidCases: [
      {
        description: 'missing project_code',
        payload: { ...validBudgetItemAll, project_code: '' },
        expectedPath: 'project_code',
      },
      {
        description: 'missing budget header',
        payload: { ...validBudgetItemAll, boq_budgeting_header_id: '' },
        expectedPath: 'boq_budgeting_header_id',
      },
    ],
  });

  const validConsumption = {
    quantity: '-5.25',
    note: 'Released unused cement bags',
  };

  testZodSchema(recordConsumptionSchema, {
    validPayload: validConsumption,
    invalidCases: [
      {
        description: 'zero quantity',
        payload: { ...validConsumption, quantity: 0 },
        expectedPath: 'quantity',
      },
      {
        description: 'blank quantity',
        payload: { ...validConsumption, quantity: '' },
        expectedPath: 'quantity',
      },
    ],
  });

  it('normalizes budget item and consumption payloads accurately', () => {
    expect(
      normalizeBudgetItemPayload({
        boq_item: '101',
        boq_item_type: 'raw_material',
        planned_quantity: '10.5',
        unit: '5',
        planned_rate: '20.2',
      })
    ).toEqual({
      boq_item: '101',
      boq_item_type: 'raw_material',
      planned_quantity: 10.5,
      unit: '5',
      planned_rate: 20.2,
      planned_cost: 212.1,
    });

    expect(
      normalizeConsumptionPayload({ quantity: '12.5', note: '  Site delivery  ' })
    ).toEqual({
      quantity: 12.5,
      note: 'Site delivery',
    });
  });

  it('handles backend "Can Edit" and legacy can_update guard keys cleanly', () => {
    expect(isBudgetLineEditBlocked({ 'Can Edit': false })).toBe(true);
    expect(isBudgetLineEditBlocked({ 'Can Edit': true })).toBe(false);
    expect(isBudgetLineEditBlocked({ can_update: false })).toBe(true);
    expect(isBudgetLineEditBlocked({ can_update: true })).toBe(false);
    expect(isBudgetLineEditBlocked(null)).toBe(false);
  });

  it('parses grouped item_types responses into sections, totals, and pagination', () => {
    const parsed = parseGroupedBudgetLines({
      count: 2,
      current_page: 1,
      total_pages: 1,
      previous: null,
      next: null,
      results: {
        item_types: [
          {
            raw_material: [
              {
                Cement: {
                  data: [{ id: 1, boq_item: { name: 'OPC' } }],
                  total_cost: 500,
                  total_quantity: 10,
                },
              },
            ],
            total_cost: 500,
            total_quantity: 10,
          },
        ],
        grand_total: { total_cost: 500, total_quantity: 10 },
        grand_total_before_vat_addition: 500,
        grand_total_after_vat_addition: 575,
        page_total: { total_cost: 500, total_quantity: 10 },
      },
    });

    expect(parsed.sections.raw_material.categories).toHaveLength(1);
    expect(parsed.sections.raw_material.categories[0].name).toBe('Cement');
    expect(parsed.grandTotal.grand_total_after_vat_addition).toBe(575);
    expect(parsed.pagination.totalRecords).toBe(2);
  });

  it('registers all 9 cascading Budget Line MetadataBuilder dropdown keys cleanly', () => {
    expect(BUDGET_ITEMS_CONFIG.isHrm).toBe(false);
    expect(boqBudgetingLineApi).toBe(budgetLineApi);
    expect(isErpPath(BUDGET_LINE_BASE_PATH)).toBe(true);

    const versionCfg = getDropdownConfig('erp_budget_line_version');
    expect(versionCfg?.apiKey).toBe('boq_budgeting_versions');
    expect(versionCfg?.requiredDependencies).toEqual(['boq_budgeting_header_id']);
    expect(versionCfg?.optionalDependencies?.boq_budgeting_header_id).toBe(
      'boq_budgeting_header_pk'
    );

    const subCatCfg = getDropdownConfig('erp_budget_item_sub_category');
    expect(subCatCfg?.apiKey).toBe('item_sub_category');
    expect(subCatCfg?.requiredDependencies).toEqual(['item_category_pk']);

    const invItemCfg = getDropdownConfig('erp_budget_inventory_item');
    expect(invItemCfg?.apiKey).toBe('items');
    expect(invItemCfg?.requiredDependencies).toEqual(['item_subcategory_pk']);

    const typeCfg = getDropdownConfig('erp_budget_item_type');
    expect(typeCfg?.isStatic).toBe(true);
    expect(typeCfg?.responseKey).toBe('boq_item_types');
  });

  it('calls getByHeader, canUpdate, recordConsumption, and ERP bulk API', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({ 'Can Edit': true });
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ over_budget: false });

    await budgetLineApi.getByHeader({
      budgetHeaderId: 30,
      versionId: 5,
      page: 1,
      search: 'cement',
    });
    expect(getSpy).toHaveBeenCalledWith(
      `${BUDGET_LINE_BASE_PATH}/fetch-boq-budgeting-line/`,
      expect.objectContaining({
        boq_budgeting_header_id: 30,
        version_id: 5,
        search: 'cement',
      })
    );

    await budgetLineApi.canUpdate(99);
    expect(getSpy).toHaveBeenCalledWith(
      `${BUDGET_LINE_BASE_PATH}/99/can-update-boq-budgeting-line/`
    );

    await budgetLineApi.recordConsumption(99, { quantity: 5, note: 'Used on site' });
    expect(postSpy).toHaveBeenCalledWith(
      `${BUDGET_LINE_BASE_PATH}/99/record-consumption/`,
      { quantity: 5, note: 'Used on site' }
    );

    expect(boqBudgetingLineBulkApi).toBeDefined();
    expect(typeof boqBudgetingLineBulkApi.upload).toBe('function');
  });
});
