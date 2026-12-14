import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, DROPDOWN_REGISTRY } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import {
  WAREHOUSE_CONFIG,
  BIN_LOCATION_CONFIG,
  WAREHOUSE_BIN_LOCATIONS_TAB,
} from '../config/module.config';
import { WAREHOUSE_DETAIL_CONFIG } from '../config/detail.config';
import {
  warehouseSchema,
  binLocationCreateSchema,
  normalizeWarehousePayload,
  normalizeBinLocationPayload,
  buildWarehouseFormConfig,
  buildBinLocationFormConfig,
  WAREHOUSE_FORM_CONFIG,
} from '../config/form.config';
import {
  warehouseApi,
  WAREHOUSE_BASE_PATH,
  WAREHOUSE_UTILS_URL,
} from '../utils/warehouseApi';
import {
  binLocationApi,
  BIN_LOCATION_BASE_PATH,
  BIN_LOCATION_UTILS_URL,
} from '../utils/binLocationApi';
import {
  warehouseDashboardApi,
  INVENTORY_DASHBOARD_BASE_PATH,
} from '../utils/warehouseDashboardApi';

describe('Warehouse Management & Bin Locations Module (PR 3A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(WAREHOUSE_CONFIG);
  testModuleConfig(BIN_LOCATION_CONFIG);

  testCrudApi(warehouseApi, {
    basePath: WAREHOUSE_BASE_PATH,
    utilsBasePath: WAREHOUSE_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testCrudApi(binLocationApi, {
    basePath: BIN_LOCATION_BASE_PATH,
    utilsBasePath: BIN_LOCATION_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(warehouseSchema, {
    validPayload: {
      name: 'Central Godown',
      warehouse_type: 'MAIN',
      project: 'PRJ-001',
      cost_center: '3',
      address: 'Plot 12, Industrial Area',
      is_active: true,
    },
    invalidCases: [
      {
        description: 'blank warehouse name',
        payload: {
          name: '',
          warehouse_type: 'MAIN',
          project: 'PRJ-001',
          address: 'Plot 12',
        },
        expectedPath: 'name',
      },
      {
        description: 'missing warehouse type',
        payload: {
          name: 'Central',
          warehouse_type: '',
          project: 'PRJ-001',
          address: 'Plot 12',
        },
        expectedPath: 'warehouse_type',
      },
      {
        description: 'missing project',
        payload: {
          name: 'Central',
          warehouse_type: 'MAIN',
          project: '',
          address: 'Plot 12',
        },
        expectedPath: 'project',
      },
      {
        description: 'blank address',
        payload: {
          name: 'Central',
          warehouse_type: 'MAIN',
          project: 'PRJ-001',
          address: '  ',
        },
        expectedPath: 'address',
      },
    ],
  });

  testZodSchema(binLocationCreateSchema, {
    validPayload: {
      warehouse: '5',
      name: 'Rack A - Shelf 1',
      is_active: true,
    },
    invalidCases: [
      {
        description: 'missing warehouse',
        payload: { warehouse: '', name: 'Rack A' },
        expectedPath: 'warehouse',
      },
      {
        description: 'blank bin name',
        payload: { warehouse: '5', name: '' },
        expectedPath: 'name',
      },
    ],
  });

  it('calls toggleStatus, history, dashboard APIs, and verifies MetadataBuilder search params', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValue({});

    await warehouseApi.toggleStatus(2);
    expect(patchSpy).toHaveBeenCalledWith(`${WAREHOUSE_BASE_PATH}/2/toggle-status/`);

    await binLocationApi.toggleStatus(9);
    expect(patchSpy).toHaveBeenCalledWith(`${BIN_LOCATION_BASE_PATH}/9/toggle-status/`);

    await warehouseDashboardApi.getCompanySummary('1');
    expect(getSpy).toHaveBeenCalledWith(`${INVENTORY_DASHBOARD_BASE_PATH}/company-summary/`, {
      params: { company_id: '1' },
    });

    await warehouseDashboardApi.getWarehouseSummary('1', '2');
    expect(getSpy).toHaveBeenCalledWith(`${INVENTORY_DASHBOARD_BASE_PATH}/warehouse-summary/`, {
      params: { company_id: '1', warehouse_id: '2' },
    });

    expect(WAREHOUSE_DETAIL_CONFIG.guideId).toBe('warehouse-management/detail');
    expect(DROPDOWN_REGISTRY.erp_inv_warehouse_project.searchParam).toBe('project_search');
    expect(DROPDOWN_REGISTRY.erp_inv_warehouse_cost_center.searchParam).toBe('cost_center_search');
    expect(DROPDOWN_REGISTRY.erp_inv_warehouse_type.responseKey).toBe('warehouse_types');

    expect(
      normalizeWarehousePayload({
        name: ' Site Store ',
        warehouse_type: 'SITE',
        project: ' PRJ-01 ',
        cost_center: '',
        address: ' Sector 7 ',
        is_active: true,
      })
    ).toEqual({
      name: 'Site Store',
      warehouse_type: 'SITE',
      project: 'PRJ-01',
      cost_center: null,
      address: 'Sector 7',
      is_active: true,
    });

    expect(
      normalizeBinLocationPayload({ warehouse: '2', name: ' Zone A ', is_active: true })
    ).toEqual({
      warehouse: 2,
      name: 'Zone A',
      is_active: true,
    });

    expect(WAREHOUSE_BIN_LOCATIONS_TAB.parentKey).toBe('warehouse_id');
    expect(WAREHOUSE_FORM_CONFIG.fields[0].editDisabled).toBe(true);
    expect(buildWarehouseFormConfig({ defaultCompanyId: '6' }).defaultValues.company).toBe('6');
    const binForm = buildBinLocationFormConfig({ defaultWarehouseId: '2', warehouseLabel: 'WH-02' });
    expect(binForm.defaultValues.warehouse).toBe('2');
    expect(binForm.fields[0].disabled).toBe(true);
  });
});
