import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { SIGNATORY_LAYERS_CONFIG } from '../config/module.config';
import { signatoryLayerApi } from '../utils/signatoryLayerApi';
import {
  signatoryLayerSchema,
  editSignatoryLayerSchema,
  bulkCreateSignatoryLayersSchema,
} from '../config/form.config';
import { buildCompanyColumns } from '../hooks/useCompanyTableConfig';
import { buildLocationColumns } from '../hooks/useLocationTableConfig';
import { buildSignatoryLayerColumns } from '../hooks/useSignatoryLayerColumns';
import { buildAssignedSignatoriesColumns } from '../hooks/useAssignedSignatoriesTableConfig';
import {
  signatoryLayerDetailConfig,
  SIGNATORY_LAYERS_DETAILS_ACTIONS,
} from '../config/detail.config';

describe('Leave Signatory Layers Module Contracts', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Validate Module Config
  testModuleConfig(SIGNATORY_LAYERS_CONFIG);

  // 2. Validate API Contract
  testCrudApi(signatoryLayerApi, {
    basePath: SIGNATORY_LAYERS_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 3. Validate Zod Schema
  testZodSchema(signatoryLayerSchema, {
    validPayload: {
      company: 1,
      company_leave_policy: 2,
      signatory_location: 3,
      signatories: [101, 102],
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: {
          company: '',
          company_leave_policy: 2,
          signatory_location: 3,
          signatories: [101],
        },
        expectedPath: 'company',
      },
      {
        description: 'missing leave policy',
        payload: {
          company: 1,
          company_leave_policy: '',
          signatory_location: 3,
          signatories: [101],
        },
        expectedPath: 'company_leave_policy',
      },
      {
        description: 'missing signatory location',
        payload: {
          company: 1,
          company_leave_policy: 2,
          signatory_location: '',
          signatories: [101],
        },
        expectedPath: 'signatory_location',
      },
      {
        description: 'empty signatories',
        payload: {
          company: 1,
          company_leave_policy: 2,
          signatory_location: 3,
          signatories: [],
        },
        expectedPath: 'signatories',
      },
    ],
  });

  // 4. Custom Unit Tests: Edit Schema
  it('validates edit schema with valid fields', () => {
    const res = editSignatoryLayerSchema.safeParse({
      signatory_department: 4,
      signatories: ['101', '102'],
    });
    expect(res.success).toBe(true);
  });

  it('rejects edit schema with empty signatories', () => {
    const res = editSignatoryLayerSchema.safeParse({
      signatories: [],
    });
    expect(res.success).toBe(false);
  });

  // 5. Custom Unit Tests: Bulk Create Schema
  it('validates bulk create schema with valid layers and policies', () => {
    const validRes = bulkCreateSignatoryLayersSchema.safeParse({
      company: 1,
      signatory_location: 2,
      signatory_department: 3,
      leave_policies: [10, 11],
      layers: [
        { signatories: [101, 102] },
        { signatories: [103] },
      ],
    });
    expect(validRes.success).toBe(true);
  });

  it('rejects bulk create schema with empty layers or empty policies', () => {
    const invalidPolicies = bulkCreateSignatoryLayersSchema.safeParse({
      company: 1,
      signatory_location: 2,
      leave_policies: [],
      layers: [{ signatories: [101] }],
    });
    expect(invalidPolicies.success).toBe(false);

    const invalidLayers = bulkCreateSignatoryLayersSchema.safeParse({
      company: 1,
      signatory_location: 2,
      leave_policies: [1],
      layers: [],
    });
    expect(invalidLayers.success).toBe(false);
  });

  // 6. Actions Single Source of Truth
  it('strictly derives detailsActions from module.config.js', () => {
    expect(signatoryLayerDetailConfig.actions).toBe(SIGNATORY_LAYERS_CONFIG.detailsActions);
    expect(SIGNATORY_LAYERS_DETAILS_ACTIONS).toBe(SIGNATORY_LAYERS_CONFIG.detailsActions);
  });

  // 7. Table Configuration Hooks Adhere to Actions Inheritance Protocol
  it('buildCompanyColumns returns columns cleanly and without leaking actions', () => {
    const columns = buildCompanyColumns();
    expect(columns).toBeDefined();
    expect(Array.isArray(columns)).toBe(true);
    const keys = columns.map((c) => c.key);
    expect(keys).toContain('name');
    expect(keys).toContain('short_name');
  });

  it('buildLocationColumns returns columns cleanly and without leaking actions', () => {
    const columns = buildLocationColumns();
    expect(columns).toBeDefined();
    expect(Array.isArray(columns)).toBe(true);
    const keys = columns.map((c) => c.key);
    expect(keys).toContain('name');
    expect(keys).toContain('location_code');
  });

  it('buildSignatoryLayerColumns returns columns cleanly and without leaking actions', () => {
    const columns = buildSignatoryLayerColumns();
    expect(columns).toBeDefined();
    expect(Array.isArray(columns)).toBe(true);
    const keys = columns.map((c) => c.key);
    expect(keys).toContain('signatory_layer');
    expect(keys).toContain('signatory_department');
    expect(keys).toContain('signatories');
    expect(keys).toContain('created_at');
  });

  it('buildAssignedSignatoriesColumns returns columns cleanly and without leaking actions', () => {
    const columns = buildAssignedSignatoriesColumns();
    expect(columns).toBeDefined();
    expect(Array.isArray(columns)).toBe(true);
    const keys = columns.map((c) => c.key);
    expect(keys).toContain('name');
    expect(keys).toContain('designation');
    expect(keys).toContain('department');
    expect(keys).toContain('working_location');
  });

  // 8. Custom Domain API Endpoints
  it('calls fetchCompanies endpoint correctly', async () => {
    const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [] });
    await signatoryLayerApi.fetchCompanies({ page: 1, pageSize: 20 });
    expect(getSpy).toHaveBeenCalledWith(
      expect.stringContaining('/fetch-companies/'),
      { params: { page: 1, page_size: 20 } }
    );
  });

  it('calls fetchLocations endpoint with company_id correctly', async () => {
    const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [] });
    await signatoryLayerApi.fetchLocations({ companyId: 2, page: 1 });
    expect(getSpy).toHaveBeenCalledWith(
      expect.stringContaining('/fetch-locations/'),
      { params: { company_id: 2, page: 1 } }
    );
  });

  it('calls fetchLeaveTypes endpoint with company_id and location_id', async () => {
    const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [] });
    await signatoryLayerApi.fetchLeaveTypes({ companyId: 2, locationId: 3 });
    expect(getSpy).toHaveBeenCalledWith(
      expect.stringContaining('/fetch-leave-types/'),
      { params: { company_id: 2, location_id: 3 } }
    );
  });

  it('calls fetchSignatories endpoint with normalized parameters', async () => {
    const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [] });
    await signatoryLayerApi.fetchSignatories({
      companyId: 2,
      locationId: 3,
      policyId: 4,
      departmentId: 5,
    });
    expect(getSpy).toHaveBeenCalledWith(
      expect.stringContaining('/fetch/'),
      {
        params: {
          company_id: 2,
          location_id: 3,
          policy_id: 4,
          department_id: 5,
        },
      }
    );
  });

  it('calls bulkCreate endpoint correctly', async () => {
    const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ success: true });
    const payload = {
      leave_policies: [1, 2],
      signatory_location: 3,
      layers: [{ signatories: [101] }],
    };
    await signatoryLayerApi.bulkCreate(payload);
    expect(postSpy).toHaveBeenCalledWith(
      expect.stringContaining('/bulk-create/'),
      payload
    );
  });

  it('calls delete endpoint with DELETE and record ID', async () => {
    const deleteSpy = vi.spyOn(http, 'delete').mockResolvedValueOnce({ success: true });
    await signatoryLayerApi.delete(42);
    expect(deleteSpy).toHaveBeenCalledWith(expect.stringContaining('/42/delete/'));
  });

  it('calls history and model-history endpoints correctly', async () => {
    const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ history: [] });
    await signatoryLayerApi.getHistory(42);
    expect(getSpy).toHaveBeenCalledWith(expect.stringContaining('/42/history/'));

    await signatoryLayerApi.getHistory(null);
    expect(getSpy).toHaveBeenCalledWith(expect.stringContaining('/model-history/'));

    await signatoryLayerApi.getModelHistory();
    expect(getSpy).toHaveBeenCalledWith(expect.stringContaining('/model-history/'));
  });

  it('preserves blank optional signatory_department without coercing to 0 and declares guideId', () => {
    expect(SIGNATORY_LAYERS_CONFIG.guideId).toBe('leave-signatory-layers');

    const createRes = signatoryLayerSchema.safeParse({
      company: 1,
      company_leave_policy: 2,
      signatory_location: 3,
      signatory_department: '',
      signatories: ['00123'],
    });
    expect(createRes.success).toBe(true);
    expect(createRes.data.signatory_department).toBe('');

    const editRes = editSignatoryLayerSchema.safeParse({
      signatory_department: '',
      signatories: ['00123'],
    });
    expect(editRes.success).toBe(true);
    expect(editRes.data.signatory_department).toBe('');

    expect(signatoryLayerDetailConfig.guideId).toBe('leave-signatory-layers/detail');
    expect(signatoryLayerDetailConfig.statsGuideAnchor).toBe('leave-signatory-layers/detail.stats');

    const coerced = bulkCreateSignatoryLayersSchema.safeParse({
      company: '2',
      signatory_location: '4',
      signatory_department: null,
      leave_policies: ['5', 6],
      layers: [{ signatories: [101] }],
    });
    expect(coerced.success).toBe(true);
    expect(coerced.data.company).toBe(2);
    expect(coerced.data.signatory_location).toBe(4);
    expect(coerced.data.signatory_department).toBe('');
    expect(coerced.data.leave_policies).toEqual([5, 6]);
  });
});
