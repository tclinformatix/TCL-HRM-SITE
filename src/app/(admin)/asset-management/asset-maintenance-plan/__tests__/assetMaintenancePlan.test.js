import { describe, it, expect } from 'vitest';
import { erpHttp, getDropdownConfig } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { ASSET_MAINTENANCE_PLAN_CONFIG } from '../config/module.config';
import { ASSET_MAINTENANCE_PLAN_DETAIL_CONFIG } from '../config/detail.config';
import {
  assetMaintenancePlanSchema,
  normalizeAssetMaintenancePlanPayload,
} from '../config/form.config';
import {
  assetMaintenancePlanApi,
  ASSET_MAINTENANCE_PLAN_BASE_PATH,
  ASSET_MAINTENANCE_PLAN_UTILS_URL,
} from '../utils/assetMaintenancePlanApi';

describe('Asset Maintenance Plan Module (PR 2A)', () => {
  testModuleConfig(ASSET_MAINTENANCE_PLAN_CONFIG);

  testCrudApi(assetMaintenancePlanApi, {
    basePath: ASSET_MAINTENANCE_PLAN_BASE_PATH,
    utilsBasePath: ASSET_MAINTENANCE_PLAN_UTILS_URL,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils', 'getHistory'],
  });

  testZodSchema(assetMaintenancePlanSchema, {
    validPayload: {
      asset: '7',
      name: 'Excavator 250-Hour Service',
      interval_days: '',
      interval_hours: '250',
      last_service_date: '2026-11-01',
      last_service_hour_meter: '1000',
      active: true,
    },
    invalidCases: [
      {
        description: 'both interval_days and interval_hours supplied (XOR violation)',
        payload: {
          asset: '7',
          name: 'Conflicting Plan',
          interval_days: '30',
          interval_hours: '250',
          active: true,
        },
        expectedPath: 'interval_days',
      },
      {
        description: 'neither interval_days nor interval_hours supplied (XOR violation)',
        payload: {
          asset: '7',
          name: 'Empty Interval Plan',
          interval_days: '',
          interval_hours: '',
          active: true,
        },
        expectedPath: 'interval_days',
      },
      {
        description: 'non-integer interval_days',
        payload: {
          asset: '7',
          name: 'Fractional Days Plan',
          interval_days: '12.5',
          interval_hours: '',
          active: true,
        },
        expectedPath: 'interval_days',
      },
    ],
  });

  it('preserves intentional backend maintainance URL spelling and normalizes XOR payload', () => {
    expect(ASSET_MAINTENANCE_PLAN_BASE_PATH).toContain('asset-maintainance-plan');
    expect(ASSET_MAINTENANCE_PLAN_UTILS_URL).toContain('asset-maintainance-plan');
    expect(getDropdownConfig('erp_asset_maintenance_status')?.responseKey).toBe(
      'asset_maintainance_plan_status'
    );
    expect(ASSET_MAINTENANCE_PLAN_DETAIL_CONFIG.guideId).toBe(
      'asset-maintenance-plan/detail'
    );

    const payload = normalizeAssetMaintenancePlanPayload({
      asset: '7',
      name: ' Monthly Check ',
      interval_days: '30',
      interval_hours: '',
      last_service_date: '2026-11-01',
      last_service_hour_meter: '500',
      active: true,
    });
    expect(payload).toEqual({
      asset: 7,
      name: 'Monthly Check',
      interval_days: 30,
      interval_hours: null,
      last_service_date: '2026-11-01',
      last_service_hour_meter: 500,
      active: true,
    });
  });

  it('exports declarative ASSET_MAINTENANCE_PLAN_FORM_CONFIG with mutual XOR interval disabling', async () => {
    const {
      ASSET_MAINTENANCE_PLAN_FORM_CONFIG,
      buildAssetMaintenancePlanFormConfig,
    } = await import('../config/form.config');

    expect(ASSET_MAINTENANCE_PLAN_FORM_CONFIG.fetchDetail).toBe(true);
    const daysField = ASSET_MAINTENANCE_PLAN_FORM_CONFIG.fields.find(
      (f) => f.name === 'interval_days'
    );
    const hoursField = ASSET_MAINTENANCE_PLAN_FORM_CONFIG.fields.find(
      (f) => f.name === 'interval_hours'
    );
    expect(daysField?.disabled({ interval_hours: '250' })).toBe(true);
    expect(daysField?.disabled({ interval_hours: '' })).toBe(false);
    expect(hoursField?.disabled({ interval_days: '30' })).toBe(true);

    const lockedCfg = buildAssetMaintenancePlanFormConfig({
      lockedAssetId: '18',
      lockedAssetLabel: 'Bulldozer',
      defaultCompanyId: 'co-4',
    });
    expect(lockedCfg.defaultValues.asset).toBe('18');
    expect(lockedCfg.defaultValues.company).toBe('co-4');
  });
});
