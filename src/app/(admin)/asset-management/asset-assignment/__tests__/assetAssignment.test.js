import { describe, it, expect, vi, beforeEach } from 'vitest';
import { erpHttp } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { ASSET_ASSIGNMENT_CONFIG } from '../config/module.config';
import { ASSET_ASSIGNMENT_DETAIL_CONFIG } from '../config/detail.config';
import {
  assetAssignmentSchema,
  normalizeAssetAssignmentPayload,
} from '../config/form.config';
import {
  assetAssignmentApi,
  ASSET_ASSIGNMENT_BASE_PATH,
  ASSET_ASSIGNMENT_UTILS_URL,
} from '../utils/assetAssignmentApi';

describe('Asset Assignment Module (PR 2A)', () => {
  testModuleConfig(ASSET_ASSIGNMENT_CONFIG);

  testCrudApi(assetAssignmentApi, {
    basePath: ASSET_ASSIGNMENT_BASE_PATH,
    utilsBasePath: ASSET_ASSIGNMENT_UTILS_URL,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'getUtils', 'getHistory'],
  });

  testZodSchema(assetAssignmentSchema, {
    validPayload: {
      asset: '15',
      operator: 'EMP-009',
      assigned_from: '2026-12-01',
      assigned_to: '2026-12-15',
      location: 'loc-uuid-1',
      project: 'PRJ-100',
      condition: 'Good',
      notes: 'Site handover',
    },
    invalidCases: [
      {
        description: 'missing asset',
        payload: { asset: '', operator: 'EMP-009' },
        expectedPath: 'asset',
      },
      {
        description: 'missing operator',
        payload: { asset: '15', operator: '' },
        expectedPath: 'operator',
      },
      {
        description: 'assigned_to before assigned_from',
        payload: {
          asset: '15',
          operator: 'EMP-009',
          assigned_from: '2026-12-15',
          assigned_to: '2026-12-01',
        },
        expectedPath: 'assigned_to',
      },
    ],
  });

  describe('PATCH Remove & pk rowKey Contracts', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('uses PATCH /{id}/remove/ for delete & remove (never HTTP DELETE)', async () => {
      const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValue({ detail: 'Removed' });
      const delSpy = vi.spyOn(erpHttp, 'delete');

      await assetAssignmentApi.delete(44);
      await assetAssignmentApi.remove(45);

      expect(patchSpy).toHaveBeenNthCalledWith(1, `${ASSET_ASSIGNMENT_BASE_PATH}/44/remove/`);
      expect(patchSpy).toHaveBeenNthCalledWith(2, `${ASSET_ASSIGNMENT_BASE_PATH}/45/remove/`);
      expect(delSpy).not.toHaveBeenCalled();
    });

    it('preserves pk rowKey and normalizes project_code / employee_id as strings', () => {
      expect(ASSET_ASSIGNMENT_CONFIG.rowKey).toBe('pk');
      expect(ASSET_ASSIGNMENT_DETAIL_CONFIG.guideId).toBe('asset-assignment/detail');

      const payload = normalizeAssetAssignmentPayload({
        asset: '12',
        operator: 'EMP-007',
        project: '101',
        location: 'loc-uuid',
        notes: ' Handover ',
      });
      expect(payload.asset).toBe(12);
      expect(payload.operator).toBe('EMP-007');
      expect(payload.project).toBe('101');
      expect(payload.location).toBe('loc-uuid');
      expect(payload.notes).toBe('Handover');
    });
  });
});
