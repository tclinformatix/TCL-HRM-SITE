import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, isErpPath, DROPDOWN_REGISTRY } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { UOM_CONFIG } from '../config/module.config';
import { UOM_DETAIL_CONFIG } from '../config/detail.config';
import {
  uomCreateSchema,
  uomEditSchema,
  normalizeUomPayload,
  buildUomFormConfig,
  UOM_FORM_CONFIG,
} from '../config/form.config';
import { uomApi, uomBulkApi, UOM_BASE_PATH, UOM_UTILS_URL } from '../utils/uomApi';

describe('Unit of Measurement Module (PR 3A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(UOM_CONFIG);

  testCrudApi(uomApi, {
    basePath: UOM_BASE_PATH,
    utilsBasePath: UOM_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(uomCreateSchema, {
    validPayload: {
      company: '1',
      name: 'Kilogram',
      symbol: 'kg',
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: { company: '', name: 'Kilogram', symbol: 'kg' },
        expectedPath: 'company',
      },
      {
        description: 'blank name',
        payload: { company: '1', name: '   ', symbol: 'kg' },
        expectedPath: 'name',
      },
      {
        description: 'blank symbol',
        payload: { company: '1', name: 'Kilogram', symbol: '' },
        expectedPath: 'symbol',
      },
    ],
  });

  it('calls ERP history/model-history endpoints and registers bulk API on ERP path', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    await uomApi.getHistory(7);
    expect(getSpy).toHaveBeenCalledWith(`${UOM_BASE_PATH}/7/get-uom-history/`);

    await uomApi.getModelHistory({ company_id: '1' });
    expect(getSpy).toHaveBeenCalledWith(`${UOM_BASE_PATH}/get-uom-model-history/`, {
      params: { company_id: '1' },
    });

    expect(isErpPath(`${UOM_BASE_PATH}/bulk`)).toBe(true);
    expect(typeof uomBulkApi.upload).toBe('function');
    expect(typeof uomBulkApi.history).toBe('function');
  });

  it('normalizes create/edit payloads and verifies dropdown/guide contracts', () => {
    expect(UOM_CONFIG.isHrm).toBe(false);
    expect(UOM_CONFIG.bulkUpload).toBe(true);
    expect(UOM_DETAIL_CONFIG.guideId).toBe('unit-of-measurement/detail');
    expect(DROPDOWN_REGISTRY.erp_inv_uom.searchParam).toBe('uom_search');
    expect(DROPDOWN_REGISTRY.erp_inv_uom.pageParam).toBe('uom_page');

    expect(normalizeUomPayload({ company: '1', name: ' Meter ', symbol: ' m ' })).toEqual({
      company: 1,
      name: 'Meter',
      symbol: 'm',
    });

    expect(
      normalizeUomPayload({ company: '1', name: ' Meter ', symbol: ' m ' }, { isEdit: true })
    ).toEqual({
      name: 'Meter',
      symbol: 'm',
    });

    expect(uomEditSchema.safeParse({ name: 'Meter', symbol: 'm' }).success).toBe(true);

    expect(UOM_FORM_CONFIG.modelName).toBe('UOM');
    expect(UOM_FORM_CONFIG.fields.map((f) => f.name)).toEqual(['company', 'name', 'symbol']);
    expect(UOM_FORM_CONFIG.fields[0].editDisabled).toBe(true);
    const scopedForm = buildUomFormConfig({ defaultCompanyId: '4', lockCompany: true });
    expect(scopedForm.defaultValues.company).toBe('4');
    expect(scopedForm.fields[0].disabled).toBe(true);
  });
});
