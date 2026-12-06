import { describe, it, expect } from 'vitest';
import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL';

/**
 * Generalized contract test runner for Archetype C Report Hubs (HRM & ERP).
 *
 * @param {object} config - Descriptor created via `defineReportConfig`
 * @param {object} reportApi - API object created via `createReportApi`
 * @param {object} [options]
 * @param {boolean} [options.isHrm] - Expected service domain (defaults to config.isHrm)
 * @param {string} [options.sampleSlug] - Optional report slug to verify PDF/Excel path builders
 */
export function testReportHubConfig(config, reportApi, { isHrm = config?.isHrm, sampleSlug } = {}) {
  describe(`Report Hub Contract: ${config?.featureName || config?.apiBasePath}`, () => {
    it('targets the expected service baseUrl and companyNameKey', () => {
      const expectedIsHrm = isHrm !== false;
      expect(config.isHrm).toBe(expectedIsHrm);
      expect(config.companyNameKey).toBe(expectedIsHrm ? 'name' : 'company_name');
      expect(config.apiBasePath).toBeTruthy();

      if (reportApi) {
        expect(reportApi.baseUrl).toBe(expectedIsHrm ? BaseURL : ERP_BASE_URL);
        expect(typeof reportApi.getCatalogue).toBe('function');
        expect(typeof reportApi.getFilterOptions).toBe('function');
        expect(typeof reportApi.getCompanies).toBe('function');
        expect(typeof reportApi.getPreview).toBe('function');
        expect(typeof reportApi.downloadExcel).toBe('function');
      }
    });

    if (sampleSlug && reportApi) {
      it(`builds PDF and Excel endpoints for "${sampleSlug}"`, () => {
        const cleanBase = String(config.apiBasePath || '').replace(/\/$/, '');
        if (typeof reportApi.reportPdfPath === 'function') {
          expect(reportApi.reportPdfPath(sampleSlug)).toBe(`${cleanBase}/${sampleSlug}/pdf/`);
        }
        if (typeof reportApi.reportExcelPath === 'function') {
          expect(reportApi.reportExcelPath(sampleSlug)).toBe(`${cleanBase}/${sampleSlug}/excel/`);
        }
      });
    }
  });
}

export default testReportHubConfig;
