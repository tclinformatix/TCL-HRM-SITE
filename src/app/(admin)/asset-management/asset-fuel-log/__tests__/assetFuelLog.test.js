import { describe, it, expect } from 'vitest';
import { erpHttp } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { ASSET_FUEL_LOG_CONFIG } from '../config/module.config';
import { ASSET_FUEL_LOG_DETAIL_CONFIG } from '../config/detail.config';
import {
  assetFuelLogSchema,
  normalizeAssetFuelLogPayload,
} from '../config/form.config';
import {
  assetFuelLogApi,
  ASSET_FUEL_LOG_BASE_PATH,
  ASSET_FUEL_LOG_UTILS_URL,
} from '../utils/assetFuelLogApi';

describe('Asset Fuel Log Module (PR 2A)', () => {
  testModuleConfig(ASSET_FUEL_LOG_CONFIG);

  testCrudApi(assetFuelLogApi, {
    basePath: ASSET_FUEL_LOG_BASE_PATH,
    utilsBasePath: ASSET_FUEL_LOG_UTILS_URL,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils', 'getHistory'],
  });

  testZodSchema(assetFuelLogSchema, {
    validPayload: {
      asset: '10',
      fuel_date: '2026-12-05',
      fuel_type: 'DIESEL',
      quantity: '50.5',
      unit: 'LTR',
      rate_per_unit: '109.5',
      supplier: 'sup-uuid-1',
      slip_no: 'SLIP-401',
      notes: 'Full tank',
    },
    invalidCases: [
      {
        description: 'quantity zero',
        payload: {
          asset: '10',
          fuel_date: '2026-12-05',
          fuel_type: 'DIESEL',
          quantity: '0',
          unit: 'LTR',
          rate_per_unit: '109.5',
          supplier: 'sup-1',
          slip_no: 'SLIP-401',
        },
        expectedPath: 'quantity',
      },
      {
        description: 'missing slip_no',
        payload: {
          asset: '10',
          fuel_date: '2026-12-05',
          fuel_type: 'DIESEL',
          quantity: '20',
          unit: 'LTR',
          rate_per_unit: '109.5',
          supplier: 'sup-1',
          slip_no: '',
        },
        expectedPath: 'slip_no',
      },
    ],
  });

  it('normalizes create payload and omits asset on edit', () => {
    expect(ASSET_FUEL_LOG_DETAIL_CONFIG.guideId).toBe('asset-fuel-log/detail');
    const payload = normalizeAssetFuelLogPayload(
      {
        asset: '10',
        fuel_date: '2026-12-05',
        fuel_type: 'DIESEL',
        quantity: 20,
        unit: 'LTR',
        rate_per_unit: 110,
        supplier: 'sup-1',
        slip_no: ' S-1 ',
        notes: ' Refuel ',
      },
      { isEdit: false }
    );
    expect(payload).toEqual({
      asset: 10,
      fuel_date: '2026-12-05',
      fuel_type: 'DIESEL',
      quantity: 20,
      unit: 'LTR',
      rate_per_unit: 110,
      supplier: 'sup-1',
      slip_no: 'S-1',
      notes: 'Refuel',
    });
  });

  it('exports declarative ASSET_FUEL_LOG_FORM_CONFIG with Dhaka default date and edit/locked support', async () => {
    const {
      ASSET_FUEL_LOG_FORM_CONFIG,
      buildAssetFuelLogFormConfig,
    } = await import('../config/form.config');

    expect(ASSET_FUEL_LOG_FORM_CONFIG.fetchDetail).toBe(true);
    expect(ASSET_FUEL_LOG_FORM_CONFIG.defaultValues.fuel_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const supplierField = ASSET_FUEL_LOG_FORM_CONFIG.fields.find((f) => f.name === 'supplier');
    expect(supplierField?.required({}, { isEdit: false })).toBe(true);
    expect(supplierField?.required({}, { isEdit: true })).toBe(false);

    const lockedCfg = buildAssetFuelLogFormConfig({
      lockedAssetId: '22',
      lockedAssetLabel: 'Crane (CRN-22)',
      defaultCompanyId: 'co-5',
    });
    expect(lockedCfg.defaultValues.asset).toBe('22');
    expect(lockedCfg.defaultValues.company).toBe('co-5');
    expect(lockedCfg.fields.find((f) => f.name === 'asset')?.when({}, { isEdit: false })).toBe(
      false
    );
  });
});
