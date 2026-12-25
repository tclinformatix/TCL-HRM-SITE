import { describe, it, expect, vi, beforeEach } from 'vitest';
import { erpHttp } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { ASSET_WORK_LOG_CONFIG } from '../config/module.config';
import { ASSET_WORK_LOG_DETAIL_CONFIG } from '../config/detail.config';
import {
  assetWorkLogSchema,
  calculateLiveRunHours,
  normalizeAssetWorkLogPayload,
} from '../config/form.config';
import {
  assetWorkLogApi,
  ASSET_WORK_LOG_BASE_PATH,
  ASSET_WORK_LOG_UTILS_URL,
} from '../utils/assetWorkLogApi';

describe('Asset Work Log Module (PR 2A)', () => {
  testModuleConfig(ASSET_WORK_LOG_CONFIG);

  testCrudApi(assetWorkLogApi, {
    basePath: ASSET_WORK_LOG_BASE_PATH,
    utilsBasePath: ASSET_WORK_LOG_UTILS_URL,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils', 'getHistory'],
  });

  testZodSchema(assetWorkLogSchema, {
    validPayload: {
      asset: '5',
      asset_meter_reading: '101',
      asset_fuel_reading: '202',
      work_date: '2026-12-05',
      start_time: '08:00',
      end_time: '16:30',
      start_meter: '100',
      end_meter: '108.5',
      project: 'PRJ-01',
      cost_center: 'cc-1',
      operator: 'EMP-001',
      work_description: 'Foundation excavation',
      remarks: 'Completed on schedule',
    },
    invalidCases: [
      {
        description: 'missing meter reading reference',
        payload: {
          asset: '5',
          asset_meter_reading: '',
          asset_fuel_reading: '202',
          work_date: '2026-12-05',
          start_time: '08:00',
          end_time: '16:00',
          start_meter: '10',
          end_meter: '18',
          work_description: 'Digging',
        },
        expectedPath: 'asset_meter_reading',
      },
      {
        description: 'missing work description',
        payload: {
          asset: '5',
          asset_meter_reading: '101',
          asset_fuel_reading: '202',
          work_date: '2026-12-05',
          start_time: '08:00',
          end_time: '16:00',
          start_meter: '10',
          end_meter: '18',
          work_description: '',
        },
        expectedPath: 'work_description',
      },
    ],
  });

  describe('Dependent MetadataBuilder Flags & Run Hours Computation', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('requests unpaginated asset_meter_reading & asset_fuel_log with explicit MetadataBuilder flags', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({
        asset_meter_reading: [],
        asset_fuel_log: [],
      });
      await assetWorkLogApi.getAssetDependencies('co-1', '5');
      expect(getSpy).toHaveBeenCalledWith(ASSET_WORK_LOG_UTILS_URL, {
        params: {
          company_id: 'co-1',
          asset_id: '5',
          asset_meter_reading: 'true',
          asset_fuel_log: 'true',
        },
      });
    });

    it('computes overnight and same-day run hours and appends :00 seconds on submit', () => {
      expect(ASSET_WORK_LOG_DETAIL_CONFIG.guideId).toBe('asset-work-log/detail');
      expect(calculateLiveRunHours('08:00', '16:30')).toBe('08:30:00');
      expect(calculateLiveRunHours('22:00', '02:00')).toBe('04:00:00');

      const payload = normalizeAssetWorkLogPayload({
        asset: '5',
        asset_meter_reading: '101',
        asset_fuel_reading: '202',
        work_date: '2026-12-05',
        start_time: '08:00',
        end_time: '16:30',
        start_meter: 10,
        end_meter: 18.5,
        work_description: ' Work ',
        remarks: '',
      });
      expect(payload.start_time).toBe('08:00:00');
      expect(payload.end_time).toBe('16:30:00');
      expect(payload.asset).toBe(5);
    });

    it('defaults work_date to Dhaka today and validates end_meter >= start_meter on edit', async () => {
      const { getDefaultAssetWorkLogValues, assetWorkLogEditSchema } = await import(
        '../config/form.config'
      );
      const defaults = getDefaultAssetWorkLogValues(null, '9', 'co-3');
      expect(defaults.company).toBe('co-3');
      expect(defaults.asset).toBe('9');
      expect(defaults.work_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);

      const invalidEdit = assetWorkLogEditSchema.safeParse({
        work_date: '2026-12-05',
        start_time: '08:00',
        end_time: '12:00',
        start_meter: '50',
        end_meter: '40',
        work_description: 'Excavation',
      });
      expect(invalidEdit.success).toBe(false);
    });
  });
});
