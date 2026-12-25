import { describe, it, expect } from 'vitest';
import { erpHttp } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { ASSET_METER_READING_CONFIG } from '../config/module.config';
import { ASSET_METER_READING_DETAIL_CONFIG } from '../config/detail.config';
import {
  assetMeterReadingSchema,
  normalizeAssetMeterReadingPayload,
} from '../config/form.config';
import {
  assetMeterReadingApi,
  ASSET_METER_READING_BASE_PATH,
  ASSET_METER_READING_UTILS_URL,
} from '../utils/assetMeterReadingApi';

describe('Asset Meter Reading Module (PR 2A)', () => {
  testModuleConfig(ASSET_METER_READING_CONFIG);

  testCrudApi(assetMeterReadingApi, {
    basePath: ASSET_METER_READING_BASE_PATH,
    utilsBasePath: ASSET_METER_READING_UTILS_URL,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils', 'getHistory'],
  });

  testZodSchema(assetMeterReadingSchema, {
    validPayload: {
      asset: '8',
      meter_type: 'HOUR_METER',
      reading_value: '142.355',
      source_note: 'Morning inspection',
    },
    invalidCases: [
      {
        description: 'missing asset',
        payload: { asset: '', meter_type: 'HOUR_METER', reading_value: '10' },
        expectedPath: 'asset',
      },
      {
        description: 'negative reading value',
        payload: { asset: '8', meter_type: 'HOUR_METER', reading_value: '-1' },
        expectedPath: 'reading_value',
      },
    ],
  });

  it('normalizes create vs edit payloads and omits asset on edit', () => {
    expect(ASSET_METER_READING_DETAIL_CONFIG.guideId).toBe('asset-meter-reading/detail');
    const created = normalizeAssetMeterReadingPayload(
      { asset: '8', meter_type: 'ODOMETER', reading_value: 25.123, source_note: ' Check ' },
      { isEdit: false }
    );
    expect(created).toEqual({
      asset: 8,
      meter_type: 'ODOMETER',
      reading_value: 25.123,
      source_note: 'Check',
    });

    const edited = normalizeAssetMeterReadingPayload(
      { asset: '8', meter_type: 'ODOMETER', reading_value: 30, source_note: 'Updated' },
      { isEdit: true }
    );
    expect(edited.asset).toBeUndefined();
  });

  it('exports declarative ASSET_METER_READING_FORM_CONFIG for both standalone and locked asset contexts', async () => {
    const {
      ASSET_METER_READING_FORM_CONFIG,
      buildAssetMeterReadingFormConfig,
    } = await import('../config/form.config');

    expect(ASSET_METER_READING_FORM_CONFIG.fetchDetail).toBe(true);
    expect(
      ASSET_METER_READING_FORM_CONFIG.fields.find((f) => f.name === 'company')?.editDisabled
    ).toBe(true);

    const nestedCfg = buildAssetMeterReadingFormConfig({
      lockedAssetId: '14',
      lockedAssetLabel: 'Generator (AST-14)',
      defaultCompanyId: 'co-2',
    });
    expect(nestedCfg.defaultValues.asset).toBe('14');
    expect(nestedCfg.defaultValues.asset_display).toBe('Generator (AST-14)');
    expect(nestedCfg.fields.find((f) => f.name === 'company')).toBeUndefined();
    expect(nestedCfg.fields.find((f) => f.name === 'asset_display')?.when({}, { isEdit: false })).toBe(
      true
    );
  });
});
