import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';
import { buildMultipartFormData } from '@/components/business-company/BrandAssets';

import { COMPANY_CONFIG } from '../config/module.config';
import { buildCompanyDetailsSections, COMPANY_DETAIL_CONFIG } from '../config/detail.config';
import { companyApi } from '../utils/companyApi';
import { companySchema, buildCompanyPayload } from '../schemas/companySchema';

describe('Company Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(COMPANY_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares requireCompany as false and hasDetailsPage as true', () => {
      expect(COMPANY_CONFIG.requireCompany).toBe(false);
      expect(COMPANY_CONFIG.hasDetailsPage).toBe(true);
      expect(COMPANY_CONFIG.isHrm).toBe(true);
      expect(COMPANY_CONFIG.filterKeys).toEqual(['company_type', 'status']);
      expect(COMPANY_CONFIG.listPermissions).toEqual(['view', 'create', 'audit-view-model', 'audit-view']);
      expect(COMPANY_CONFIG.detailsPermissions).toEqual(['view', 'update', 'audit-view']);
    });
  });

  testCrudApi(companyApi, {
    basePath: COMPANY_CONFIG.apiBasePath,
    methods: ['get', 'getById'],
  });

  describe('Multipart Create / Update Contracts', () => {
    it('posts FormData to /create/ including industries array', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ id: 10 });
      await companyApi.create({ name: 'Acme Ltd', company_type: 'PRIVATE', industries: [1, 3] });
      expect(postSpy).toHaveBeenCalledTimes(1);
      const [url, body] = postSpy.mock.calls[0];
      expect(url).toBe(`${COMPANY_CONFIG.apiBasePath}/create/`);
      expect(body).toBeInstanceOf(FormData);
      expect(body.get('name')).toBe('Acme Ltd');
      expect(body.getAll('industries')).toEqual(['1', '3']);
    });

    it('patches FormData to /{id}/update/ preserving cleared optional fields', async () => {
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValue({ id: 10 });
      await companyApi.update(10, { name: 'Acme Updated', website: '' });
      const [url, body] = patchSpy.mock.calls[0];
      expect(url).toBe(`${COMPANY_CONFIG.apiBasePath}/10/update/`);
      expect(body).toBeInstanceOf(FormData);
      expect(body.get('website')).toBe('');
    });

    it('buildMultipartFormData handles booleans and trimmed strings', () => {
      const fd = buildMultipartFormData({ name: '  TCL  ', is_parent_company: true, website: '' });
      expect(fd.get('name')).toBe('TCL');
      expect(fd.get('is_parent_company')).toBe('true');
      expect(fd.get('website')).toBeNull();
    });
  });

  testZodSchema(companySchema, {
    validPayload: {
      name: 'Tanvir Constructions Limited',
      company_type: 'PRIVATE',
      email: 'info@tcl.com',
      website: 'https://tcl.com',
      industries: [1, 2],
    },
    invalidCases: [
      {
        description: 'missing company name',
        payload: { name: '', company_type: 'PRIVATE' },
        expectedPath: 'name',
        expectedError: 'required',
      },
      {
        description: 'missing company type',
        payload: { name: 'TCL', company_type: '' },
        expectedPath: 'company_type',
        expectedError: 'required',
      },
      {
        description: 'invalid email format',
        payload: { name: 'TCL', company_type: 'PRIVATE', email: 'not-an-email' },
        expectedPath: 'email',
        expectedError: 'valid email',
      },
      {
        description: 'invalid website URL',
        payload: { name: 'TCL', company_type: 'PRIVATE', website: 'bad-url' },
        expectedPath: 'website',
        expectedError: 'valid website URL',
      },
    ],
  });

  describe('Payload & Details Builders', () => {
    it('normalizes fields via buildCompanyPayload', () => {
      const payload = buildCompanyPayload({
        name: '  Acme Corp  ',
        company_type: 'PUBLIC',
        industries: ['1', 2],
        is_parent_company: true,
      });
      expect(payload.name).toBe('Acme Corp');
      expect(payload.industries).toEqual([1, 2]);
      expect(payload.is_parent_company).toBe(true);
    });

    it('builds company overview, contact, and profile sections', () => {
      const sections = buildCompanyDetailsSections({
        name: 'Acme Corp',
        company_type_display: 'Private Limited',
        country: 'BD',
        city: 'Dhaka',
        website: 'acme.com',
        is_parent_company: true,
        industries_names: ['Construction', 'IT'],
      });
      expect(sections).toHaveLength(3);
      expect(sections.map((s) => s.guideAnchor)).toEqual([
        'company/detail.overview',
        'company/detail.contact',
        'company/detail.profile',
      ]);
      expect(COMPANY_DETAIL_CONFIG.title({ name: 'Acme' })).toBe('Acme');
    });
  });
});
