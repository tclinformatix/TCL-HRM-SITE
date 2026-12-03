import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { COMPANY_RELATIONSHIP_CONFIG } from '../config/module.config';
import {
  buildCompanyRelationshipDetailsSections,
  COMPANY_RELATIONSHIP_DETAIL_CONFIG,
} from '../config/detail.config';
import {
  companyRelationshipApi,
  getRelationshipTypeConfig,
} from '../utils/companyRelationshipApi';
import {
  companyRelationshipSchema,
  editCompanyRelationshipSchema,
  buildRelationshipPayload,
} from '../schemas/relationshipSchema';

describe('Company Relationship Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(COMPANY_RELATIONSHIP_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares filterKeys, recordLabel formatter, and detailsPermissions', () => {
      expect(COMPANY_RELATIONSHIP_CONFIG.filterKeys).toEqual([
        'relationship_type',
        'is_active',
      ]);
      expect(COMPANY_RELATIONSHIP_CONFIG.listPermissions).toEqual(
        expect.arrayContaining(['view', 'create', 'update', 'audit-view', 'audit-view-model'])
      );
      expect(COMPANY_RELATIONSHIP_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'update', 'delete', 'audit-view'])
      );
      expect(
        COMPANY_RELATIONSHIP_CONFIG.recordLabel({
          from_company_name: 'Alpha',
          to_company_name: 'Beta',
        })
      ).toBe('Alpha → Beta');
    });
  });

  testCrudApi(companyRelationshipApi, {
    basePath: COMPANY_RELATIONSHIP_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  describe('Hierarchy & Network Endpoints', () => {
    it('calls by-company, subsidiaries, sisters, partners, and hierarchy endpoints', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({});
      await companyRelationshipApi.getByCompany(1);
      await companyRelationshipApi.getSubsidiaries(1);
      await companyRelationshipApi.getSisters(1);
      await companyRelationshipApi.getPartners(1);
      await companyRelationshipApi.getHierarchy(1);

      expect(getSpy).toHaveBeenCalledWith(`${COMPANY_RELATIONSHIP_CONFIG.apiBasePath}/by-company/1/`);
      expect(getSpy).toHaveBeenCalledWith(`${COMPANY_RELATIONSHIP_CONFIG.apiBasePath}/subsidiaries/1/`);
      expect(getSpy).toHaveBeenCalledWith(`${COMPANY_RELATIONSHIP_CONFIG.apiBasePath}/sisters/1/`);
      expect(getSpy).toHaveBeenCalledWith(`${COMPANY_RELATIONSHIP_CONFIG.apiBasePath}/partners/1/`);
      expect(getSpy).toHaveBeenCalledWith(`${COMPANY_RELATIONSHIP_CONFIG.apiBasePath}/hierarchy/1/`);
    });

    it('provides fallback relationship_types tuples when static utils omits them', async () => {
      vi.spyOn(http, 'get').mockResolvedValue({});
      const res = await companyRelationshipApi.getUtils({ static: 'true' });
      expect(res.relationship_types.length).toBeGreaterThanOrEqual(7);
    });

    it('getRelationshipTypeConfig resolves known and fallback relationship types', () => {
      expect(getRelationshipTypeConfig('SUBSIDIARY').label).toBe('Subsidiary');
      expect(getRelationshipTypeConfig('CUSTOM_TYPE').variant).toBe('secondary');
    });
  });

  testZodSchema(companyRelationshipSchema, {
    validPayload: {
      from_company: '1',
      to_company: '2',
      relationship_type: 'SUBSIDIARY',
      ownership_percentage: 51.5,
      start_date: '2025-01-01',
      end_date: '2026-01-01',
    },
    invalidCases: [
      {
        description: 'self relationship blocked',
        payload: { from_company: '1', to_company: '1', relationship_type: 'SUBSIDIARY' },
        expectedPath: 'to_company',
        expectedError: 'with itself',
      },
      {
        description: 'end_date earlier than start_date',
        payload: { from_company: '1', to_company: '2', relationship_type: 'PARTNER', start_date: '2026-05-01', end_date: '2025-01-01' },
        expectedPath: 'end_date',
        expectedError: 'earlier than Start Date',
      },
      {
        description: 'ownership percentage above 100',
        payload: { from_company: '1', to_company: '2', relationship_type: 'SUBSIDIARY', ownership_percentage: 120 },
        expectedPath: 'ownership_percentage',
        expectedError: 'between 0.00% and 100.00%',
      },
    ],
  });

  describe('Edit Schema & Details Sections', () => {
    it('validates edit payload and builds proper create/edit bodies', () => {
      expect(
        editCompanyRelationshipSchema.safeParse({
          relationship_type: 'SISTER',
          ownership_percentage: 40,
        }).success
      ).toBe(true);

      const editBody = buildRelationshipPayload(
        {
          from_company: '1',
          to_company: '2',
          relationship_type: 'SISTER',
          ownership_percentage: '45.5',
          start_date: '',
          end_date: '',
          description: '  Joint venture  ',
        },
        { isEdit: true }
      );
      expect(editBody).toEqual({
        relationship_type: 'SISTER',
        ownership_percentage: 45.5,
        start_date: null,
        end_date: null,
        description: 'Joint venture',
      });
    });

    it('builds relationship specs details section cleanly', () => {
      const sections = buildCompanyRelationshipDetailsSections({
        from_company: 1,
        to_company: 2,
        from_company_name: 'Alpha Ltd',
        to_company_name: 'Beta Ltd',
        relationship_type: 'SUBSIDIARY',
        ownership_percentage: 60,
        is_active: true,
      });
      expect(sections[0].guideAnchor).toBe('company-relationship/detail.specs');
      expect(
        COMPANY_RELATIONSHIP_DETAIL_CONFIG.title({
          from_company_name: 'Alpha',
          to_company_name: 'Beta',
        })
      ).toBe('Alpha → Beta');
    });
  });
});
