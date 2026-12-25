import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getFeature } from '@/config/featuresRegistry';
import { PAYROLL_REPORTS_CONFIG } from '../config/module.config';
import { payrollReportApi, REPORTS_BASE_PATH } from '../utils/payrollReportApi';
import PayrollReportsPage from '../page.jsx';

describe('Payroll Reports Module Contracts (Archetype C: Report Hub)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('Module Configuration', () => {
    it('is registered in canonical featuresRegistry with HRM flag', () => {
      const feature = getFeature(PAYROLL_REPORTS_CONFIG.featureKey);
      expect(feature).toBeDefined();
      expect(feature.key).toBe('payroll-reports');
      expect(feature.isHrm).toBe(true);
      expect(feature.category).toBe('Payroll');
      expect(feature.url).toBe('/payroll/payroll-reports');
      expect(feature.actions).toEqual(expect.arrayContaining(['view', 'export']));
    });

    it('declares expected Archetype C report config properties', () => {
      expect(PAYROLL_REPORTS_CONFIG.title).toBe('Payroll Reports');
      expect(PAYROLL_REPORTS_CONFIG.subName).toBe('Payroll Management');
      expect(PAYROLL_REPORTS_CONFIG.companyNameKey).toBe('name');
      expect(PAYROLL_REPORTS_CONFIG.apiBasePath).toBe('/api/service_payroll/payroll/reports');
      expect(PAYROLL_REPORTS_CONFIG.catalogueBlurb).toContain('Pick a report to set its filters');
    });
  });

  describe('Report API Client Contract', () => {
    it('targets the correct payroll report endpoints', () => {
      expect(REPORTS_BASE_PATH).toBe('/api/service_payroll/payroll/reports');
      expect(payrollReportApi.basePath).toBe('/api/service_payroll/payroll/reports');
      expect(payrollReportApi.baseUrl).toBeDefined();
    });

    it('exposes all required section-spec report engine methods', () => {
      expect(typeof payrollReportApi.getCatalogue).toBe('function');
      expect(typeof payrollReportApi.getFilterOptions).toBe('function');
      expect(typeof payrollReportApi.getCompanies).toBe('function');
      expect(typeof payrollReportApi.getPreview).toBe('function');
      expect(typeof payrollReportApi.downloadExcel).toBe('function');
      expect(typeof payrollReportApi.reportPdfPath).toBe('function');
      expect(payrollReportApi.reportPdfPath('payroll-summary')).toBe(
        '/api/service_payroll/payroll/reports/payroll-summary/pdf/'
      );
    });
  });

  describe('Page Component Contract', () => {
    it('exports a valid React component', () => {
      expect(typeof PayrollReportsPage).toBe('function');
    });
  });
});
