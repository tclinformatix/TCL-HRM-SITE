import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { COMPANY_LOCATION_CONFIG } from '../config/module.config';
import {
  buildCompanyLocationDetailsSections,
  COMPANY_LOCATION_DETAIL_CONFIG,
} from '../config/detail.config';
import { companyLocationApi } from '../utils/companyLocationApi';
import {
  companyLocationSchema,
  buildCompanyLocationPayload,
} from '../schemas/companyLocationSchema';

describe('Company Location Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(COMPANY_LOCATION_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares company requirement, details actions, and location_type filter', () => {
      expect(COMPANY_LOCATION_CONFIG.requireCompany).toBe(true);
      expect(COMPANY_LOCATION_CONFIG.hasDetailsPage).toBe(true);
      expect(COMPANY_LOCATION_CONFIG.filterKeys).toEqual(['location_type']);
      expect(COMPANY_LOCATION_CONFIG.listPermissions).toEqual(['view', 'create', 'audit-view-model', 'audit-view']);
      expect(COMPANY_LOCATION_CONFIG.detailsPermissions).toEqual(['view', 'update', 'delete', 'audit-view']);
    });
  });

  testCrudApi(companyLocationApi, {
    basePath: COMPANY_LOCATION_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  testZodSchema(companyLocationSchema, {
    validPayload: {
      company: '1',
      name: 'Dhaka HQ',
      location_type: 'HQ',
      location_id_prefix: '101',
      country: 'BD',
      city: 'Dhaka',
      address_line1: 'House 12, Road 4, Banani',
      email: 'hq@tcl.com',
      phone: '+880 1700-000000',
    },
    invalidCases: [
      {
        description: 'missing location name',
        payload: { company: '1', name: '', location_type: 'HQ', location_id_prefix: '101', country: 'BD', city: 'Dhaka', address_line1: 'Banani' },
        expectedPath: 'name',
        expectedError: 'required',
      },
      {
        description: 'non-positive location_id_prefix',
        payload: { company: '1', name: 'HQ', location_type: 'HQ', location_id_prefix: '0', country: 'BD', city: 'Dhaka', address_line1: 'Banani' },
        expectedPath: 'location_id_prefix',
        expectedError: 'positive integer',
      },
      {
        description: 'missing address_line1',
        payload: { company: '1', name: 'HQ', location_type: 'HQ', location_id_prefix: '101', country: 'BD', city: 'Dhaka', address_line1: '' },
        expectedPath: 'address_line1',
        expectedError: 'required',
      },
      {
        description: 'invalid email format',
        payload: { company: '1', name: 'HQ', location_type: 'HQ', location_id_prefix: '101', country: 'BD', city: 'Dhaka', address_line1: 'Banani', email: 'bad' },
        expectedPath: 'email',
        expectedError: 'valid email',
      },
    ],
  });

  describe('Payload & Details Builders', () => {
    it('coerces company and location_id_prefix to numbers', () => {
      const payload = buildCompanyLocationPayload({
        company: '2',
        name: '  Chattogram Branch  ',
        location_type: 'BRANCH',
        location_id_prefix: '202',
        country: 'BD',
        city: '  Chattogram  ',
        address_line1: '  Agrabad  ',
        is_active: true,
      });
      expect(payload.company).toBe(2);
      expect(payload.location_id_prefix).toBe(202);
      expect(payload.city).toBe('Chattogram');
    });

    it('builds location detail sections with correct anchors', () => {
      const sections = buildCompanyLocationDetailsSections({
        name: 'Dhaka HQ',
        location_code: 'LOC-001',
        is_active: true,
        country: 'BD',
        city: 'Dhaka',
        address_line1: 'Banani',
      });
      expect(sections.map((s) => s.guideAnchor)).toEqual([
        'company-location/detail.overview',
        'company-location/detail.address',
        'company-location/detail.audit',
      ]);
      expect(COMPANY_LOCATION_DETAIL_CONFIG.status({ is_active: true })).toBe('ACTIVE');
      expect(COMPANY_LOCATION_DETAIL_CONFIG.status({ is_active: false })).toBe('INACTIVE');
    });
  });
});
