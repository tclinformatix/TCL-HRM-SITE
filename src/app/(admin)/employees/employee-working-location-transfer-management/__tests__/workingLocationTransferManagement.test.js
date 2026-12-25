import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG } from '../config/module.config';
import {
  buildWorkingLocationTransferManagementSections,
  WORKING_LOCATION_TRANSFER_MANAGEMENT_DETAIL_CONFIG,
} from '../config/detail.config';
import { workingLocationTransferManagementApi } from '../utils/workingLocationTransferManagementApi';
import {
  createWorkingLocationTransferManagementSchema,
  editWorkingLocationTransferManagementSchema,
  buildWorkingLocationTransferManagementPayload,
} from '../schemas/workingLocationTransferManagementSchema';

describe('Working Location Transfer Management Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares filterKeys and workflow permissions', () => {
      expect(WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG.filterKeys).toEqual([
        'employee',
        'current_location',
        'transferred_location',
        'status',
      ]);
      expect(WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG.listPermissions).toEqual(
        expect.arrayContaining(['view', 'create', 'audit-view', 'audit-view-model'])
      );
      expect(WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'update', 'submit', 'cancel', 'delete', 'audit-view'])
      );
    });
  });

  testCrudApi(workingLocationTransferManagementApi, {
    basePath: WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  describe('Workflow & Delete Fallback Endpoints', () => {
    it('calls submit, cancel, and delete fallback when 404 is returned', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ status: 'SUBMITTED' });
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValue({ status: 'CANCELLED' });

      await workingLocationTransferManagementApi.submit(7);
      await workingLocationTransferManagementApi.cancel(7);

      expect(postSpy).toHaveBeenCalledWith(
        `${WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG.apiBasePath}/7/submit/`
      );
      expect(patchSpy).toHaveBeenCalledWith(
        `${WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG.apiBasePath}/7/cancel/`
      );

      const delSpy = vi
        .spyOn(http, 'delete')
        .mockRejectedValueOnce({ status: 404 })
        .mockResolvedValueOnce({ ok: true });

      await workingLocationTransferManagementApi.delete(7);
      expect(delSpy).toHaveBeenNthCalledWith(
        1,
        `${WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG.apiBasePath}/7/delete/`
      );
      expect(delSpy).toHaveBeenNthCalledWith(
        2,
        `${WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG.apiBasePath}/7/`
      );
    });
  });

  testZodSchema(createWorkingLocationTransferManagementSchema, {
    validPayload: {
      employee: 'EMP-001',
      transferred_location: '12',
      transfer_date: '2026-10-15',
      reason: 'Site deployment relocation',
    },
    invalidCases: [
      {
        description: 'missing employee',
        payload: {
          transferred_location: '12',
          transfer_date: '2026-10-15',
          reason: 'Relocation',
        },
        expectedPath: 'employee',
      },
      {
        description: 'missing destination location',
        payload: {
          employee: 'EMP-001',
          transfer_date: '2026-10-15',
          reason: 'Relocation',
        },
        expectedPath: 'transferred_location',
      },
      {
        description: 'blank reason',
        payload: {
          employee: 'EMP-001',
          transferred_location: '12',
          transfer_date: '2026-10-15',
          reason: '   ',
        },
        expectedPath: 'reason',
      },
    ],
  });

  testZodSchema(editWorkingLocationTransferManagementSchema, {
    validPayload: {
      transferred_location: '12',
      transfer_date: '2026-10-15',
      reason: 'Updated schedule',
    },
  });

  describe('Payload & Detail Sections', () => {
    it('builds create and edit payloads cleanly', () => {
      const createPayload = buildWorkingLocationTransferManagementPayload({
        employee: 'EMP-001',
        transferred_location: '12',
        transfer_date: '2026-10-15',
        reason: '  Site expansion  ',
      });
      expect(createPayload).toEqual({
        employee: 'EMP-001',
        transferred_location: 12,
        transfer_date: '2026-10-15',
        reason: 'Site expansion',
      });

      const editPayload = buildWorkingLocationTransferManagementPayload(
        {
          employee: 'EMP-001',
          transferred_location: '15',
          transfer_date: '2026-11-01',
          reason: 'Updated',
        },
        { isEdit: true }
      );
      expect(editPayload).not.toHaveProperty('employee');
      expect(editPayload.transferred_location).toBe(15);
    });

    it('builds details sections with expected guide anchors', () => {
      const sections = buildWorkingLocationTransferManagementSections({
        status: 'DRAFT',
        transfer_date: '2026-10-15',
        reason: 'Project assignment',
        employee_details: { employee_full_name: 'Jane Doe', employee_id: 'EMP-001' },
      });
      expect(sections.map((s) => s.guideAnchor)).toEqual([
        'employee-working-location-transfer-management/detail.transfer_route_schedule',
        'employee-working-location-transfer-management/detail.transfer_reason_justification',
        'employee-working-location-transfer-management/detail.employee_initiator_profile',
      ]);
      expect(WORKING_LOCATION_TRANSFER_MANAGEMENT_DETAIL_CONFIG.title({})).toBe(
        'Working Location Transfer'
      );
    });
  });
});
