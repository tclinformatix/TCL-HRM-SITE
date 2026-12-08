import { describe, it, expect, vi, beforeEach } from 'vitest';
import { erpHttp, getDropdownConfig } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { ASSET_CONFIG } from '../config/module.config';
import { ASSET_DETAIL_CONFIG } from '../config/detail.config';
import {
  assetSchema,
  buildAssetCreateSchema,
  normalizeAssetPayload,
  resolveRequirementMap,
} from '../config/form.config';
import { assetApi, ASSET_BASE_PATH, ASSET_UTILS_URL } from '../utils/assetApi';

describe('Asset Directory Module (PR 2A)', () => {
  testModuleConfig(ASSET_CONFIG);

  testCrudApi(assetApi, {
    basePath: ASSET_BASE_PATH,
    utilsBasePath: ASSET_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['getById', 'create', 'update', 'delete', 'getUtils', 'getHistory'],
  });

  testZodSchema(assetSchema, {
    validPayload: {
      name: 'CAT 320D Excavator',
      category: '1',
      sub_category: '2',
      current_location: 'loc-uuid-1',
      custodian: 'EMP-100',
      project: 'PRJ-01',
      ip_address: '192.168.1.10',
      requires_fuel_log: true,
      requires_meter_log: true,
      requires_work_log: true,
    },
    invalidCases: [
      {
        description: 'missing asset name',
        payload: {
          name: '',
          category: '1',
          sub_category: '2',
          current_location: 'loc-1',
          custodian: 'EMP-1',
        },
        expectedPath: 'name',
      },
      {
        description: 'invalid IP address',
        payload: {
          name: 'Server 1',
          category: '1',
          sub_category: '2',
          current_location: 'loc-1',
          custodian: 'EMP-1',
          ip_address: '999.999.1.1',
        },
        expectedPath: 'ip_address',
      },
      {
        description: 'work log enabled without fuel & meter logs',
        payload: {
          name: 'Crane 1',
          category: '1',
          sub_category: '2',
          current_location: 'loc-1',
          custodian: 'EMP-1',
          requires_fuel_log: false,
          requires_meter_log: true,
          requires_work_log: true,
        },
        expectedPath: 'requires_work_log',
      },
    ],
  });

  describe('Path-Scoped List, Dynamic Field Schema & Status Contracts', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('embeds company_id in the URL path for GET /asset/{companyId}/list/', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ results: [], count: 0 });
      await assetApi.get({
        company_id: 'co-42',
        page: 2,
        page_size: 10,
        status: 'ACTIVE',
        category_id: '5',
      });
      expect(getSpy).toHaveBeenCalledWith(`${ASSET_BASE_PATH}/co-42/list/`, {
        params: {
          page: 2,
          page_size: 10,
          status: 'ACTIVE',
          category_id: '5',
        },
      });
    });

    it('patches asset status via /{id}/change-status/', async () => {
      const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValueOnce({ status: 'IDLE' });
      await assetApi.changeStatus(99, 'IDLE');
      expect(patchSpy).toHaveBeenCalledWith(`${ASSET_BASE_PATH}/99/change-status/`, {
        status: 'IDLE',
      });
    });

    it('fetches sub-category requirements with explicit asset_sub_categories=true flag', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ asset_sub_categories: { results: [] } });
      await assetApi.getSubCategoriesWithRequirements('co-1', '5');
      expect(getSpy).toHaveBeenCalledWith(ASSET_UTILS_URL, {
        params: {
          company_id: 'co-1',
          category_id: '5',
          asset_sub_categories: 'true',
          page_size: 100,
        },
      });
    });

    it('enforces dynamic REQUIRED fields resolved from category + sub-category overrides', () => {
      const reqMap = resolveRequirementMap({
        inherited: [{ field_name: 'Serial Number', requirement: 'REQUIRED' }],
        specific: [{ field_name: 'Brand', requirement: 'HIDDEN' }],
      });
      expect(reqMap.serial_no.requirement).toBe('REQUIRED');
      expect(reqMap.brand.requirement).toBe('HIDDEN');

      const dynamicSchema = buildAssetCreateSchema(reqMap);
      const res = dynamicSchema.safeParse({
        name: 'Generator',
        category: '1',
        sub_category: '2',
        current_location: 'loc-1',
        custodian: 'EMP-1',
        serial_no: '',
      });
      expect(res.success).toBe(false);

      const normalized = normalizeAssetPayload(
        {
          name: 'Generator',
          category: '1',
          sub_category: '2',
          current_location: 'loc-1',
          custodian: 'EMP-1',
          serial_no: 'SN-88',
          brand: 'ShouldBeOmitted',
          purchase_cost: '45000.5',
        },
        { companyId: 'co-1', requirementMap: reqMap }
      );
      expect(normalized.brand).toBeUndefined();
      expect(normalized.serial_no).toBe('SN-88');
      expect(normalized.purchase_cost).toBe(45000.5);
      expect(normalized.company).toBe('co-1');
    });

    it('exposes registered asset dropdowns & detail guideId', () => {
      expect(getDropdownConfig('erp_asset_list_category')?.apiKey).toBe('asset_categories');
      expect(getDropdownConfig('erp_asset_list_sub_category')?.apiKey).toBe('asset_sub_categories');
      expect(ASSET_DETAIL_CONFIG.guideId).toBe('asset/detail');
    });

    it('exports declarative asset log tab configs and supports company field default/normalization', async () => {
      const {
        ASSET_WORK_LOGS_TAB,
        ASSET_METER_READINGS_TAB,
        ASSET_FUEL_LOGS_TAB,
        ASSET_MAINTENANCE_PLANS_TAB,
      } = await import('../config/module.config');
      const { getDefaultAssetValues } = await import('../config/form.config');

      expect(ASSET_WORK_LOGS_TAB.parentKey).toBe('asset_id');
      expect(ASSET_METER_READINGS_TAB.requiresParentEdit).toBe(false);
      expect(ASSET_FUEL_LOGS_TAB.companyParamKey).toBe('company_id');
      expect(ASSET_MAINTENANCE_PLANS_TAB.defaultPageSize).toBe(10);

      const defaults = getDefaultAssetValues(null, { defaultCompanyId: 'co-77' });
      expect(defaults.company).toBe('co-77');

      const fromFormCompany = normalizeAssetPayload({
        company: 'co-88',
        name: 'Loader',
        category: '1',
        sub_category: '2',
        current_location: 'loc-1',
        custodian: 'EMP-2',
      });
      expect(fromFormCompany.company).toBe('co-88');
    });
  });
});
