import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { WORKING_LOCATION_TRANSFER_REQUEST_CONFIG } from '../config/module.config';
import {
  buildWorkingLocationTransferRequestSections,
  WORKING_LOCATION_TRANSFER_REQUEST_DETAIL_CONFIG,
} from '../config/detail.config';
import { workingLocationTransferRequestApi } from '../utils/workingLocationTransferRequestApi';
import {
  createWorkingLocationTransferRequestSchema,
  editWorkingLocationTransferRequestSchema,
  buildWorkingLocationTransferRequestPayload,
} from '../schemas/workingLocationTransferRequestSchema';

describe('Working Location Transfer Requests Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(WORKING_LOCATION_TRANSFER_REQUEST_CONFIG);

  describe('Module Configuration Spec', () => {
    it('configures self-service non-company-scoped listing and workflow details actions', () => {
      expect(WORKING_LOCATION_TRANSFER_REQUEST_CONFIG.requireCompany).toBe(false);
      expect(WORKING_LOCATION_TRANSFER_REQUEST_CONFIG.filterKeys).toEqual(['status']);
      expect(WORKING_LOCATION_TRANSFER_REQUEST_CONFIG.listPermissions).toEqual(
        expect.arrayContaining(['view', 'create', 'audit-view'])
      );
      expect(WORKING_LOCATION_TRANSFER_REQUEST_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'update', 'submit', 'cancel', 'delete', 'audit-view'])
      );
    });
  });

  testCrudApi(workingLocationTransferRequestApi, {
    basePath: WORKING_LOCATION_TRANSFER_REQUEST_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  describe('Workflow & Delete Fallback Endpoints', () => {
    it('calls submit, cancel, and delete fallback when 405 is returned', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ status: 'SUBMITTED' });
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValue({ status: 'CANCELLED' });

      await workingLocationTransferRequestApi.submit(9);
      await workingLocationTransferRequestApi.cancel(9);

      expect(postSpy).toHaveBeenCalledWith(
        `${WORKING_LOCATION_TRANSFER_REQUEST_CONFIG.apiBasePath}/9/submit/`
      );
      expect(patchSpy).toHaveBeenCalledWith(
        `${WORKING_LOCATION_TRANSFER_REQUEST_CONFIG.apiBasePath}/9/cancel/`
      );

      const delSpy = vi
        .spyOn(http, 'delete')
        .mockRejectedValueOnce({ status: 405 })
        .mockResolvedValueOnce({ ok: true });

      await workingLocationTransferRequestApi.delete(9);
      expect(delSpy).toHaveBeenNthCalledWith(
        1,
        `${WORKING_LOCATION_TRANSFER_REQUEST_CONFIG.apiBasePath}/9/delete/`
      );
      expect(delSpy).toHaveBeenNthCalledWith(
        2,
        `${WORKING_LOCATION_TRANSFER_REQUEST_CONFIG.apiBasePath}/9/`
      );
    });
  });

  testZodSchema(createWorkingLocationTransferRequestSchema, {
    validPayload: {
      company: '1',
      transferred_location: '12',
      transfer_date: '2026-10-15',
      reason: 'Project relocation',
    },
    invalidCases: [
      {
        description: 'missing destination location',
        payload: { transfer_date: '2026-10-15', reason: 'Project relocation' },
        expectedPath: 'transferred_location',
      },
      {
        description: 'blank reason',
        payload: { transferred_location: '12', transfer_date: '2026-10-15', reason: '' },
        expectedPath: 'reason',
      },
    ],
  });

  testZodSchema(editWorkingLocationTransferRequestSchema, {
    validPayload: {
      transferred_location: '14',
      transfer_date: '2026-11-01',
      reason: 'Updated transfer date',
    },
  });

  describe('Payload & Detail Sections', () => {
    it('builds self-service create and edit payloads without employee field', () => {
      const payload = buildWorkingLocationTransferRequestPayload({
        company: '1',
        transferred_location: '12',
        transfer_date: '2026-10-15',
        reason: '  Relocating near family  ',
      });
      expect(payload).toEqual({
        transferred_location: 12,
        transfer_date: '2026-10-15',
        reason: 'Relocating near family',
      });
    });

    it('builds details sections with expected guide anchors', () => {
      const sections = buildWorkingLocationTransferRequestSections({
        status: 'PENDING',
        transfer_date: '2026-10-15',
        reason: 'Site requirement',
      });
      expect(sections.map((s) => s.guideAnchor)).toEqual([
        'employee-working-location-transfer-request/detail.transfer_route_schedule',
        'employee-working-location-transfer-request/detail.transfer_reason_justification',
        'employee-working-location-transfer-request/detail.employee_initiator_profile',
      ]);
      expect(WORKING_LOCATION_TRANSFER_REQUEST_DETAIL_CONFIG.title({})).toBe(
        'My Working Location Transfer Request'
      );
    });
  });
});
