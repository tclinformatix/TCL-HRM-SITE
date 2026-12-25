import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getFeature } from '@/config/featuresRegistry';
import { SALARY_ADVANCE_REPORTS_CONFIG } from '../config/module.config';
import { advanceReportApi, REPORTS_BASE_PATH } from '../utils/advanceReportApi';
import SalaryAdvanceReportsPage from '../page.jsx';

describe('Salary Advance Reports Module Contracts (Archetype C: Report Hub)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('Module Configuration', () => {
    it('is registered in canonical featuresRegistry with HRM flag', () => {
      const feature = getFeature(SALARY_ADVANCE_REPORTS_CONFIG.featureKey);
      expect(feature).toBeDefined();
      expect(feature.key).toBe('salary-advance-reports');
      expect(feature.isHrm).toBe(true);
      expect(feature.category).toBe('Salary Advance');
      expect(feature.url).toBe('/salary/salary-advance-reports');
      expect(feature.actions).toEqual(expect.arrayContaining(['view', 'export']));
    });

    it('has expected Archetype C report config properties', () => {
      expect(SALARY_ADVANCE_REPORTS_CONFIG.featureKey).toBe('salary-advance-reports');
      expect(SALARY_ADVANCE_REPORTS_CONFIG.title).toBe('Salary Advance Reports');
      expect(SALARY_ADVANCE_REPORTS_CONFIG.subName).toBe('Salary Advance');
      expect(SALARY_ADVANCE_REPORTS_CONFIG.companyNameKey).toBe('name');
      expect(SALARY_ADVANCE_REPORTS_CONFIG.apiBasePath).toBe(
        '/api/service_payroll/salary-advances/reports'
      );
      expect(SALARY_ADVANCE_REPORTS_CONFIG.catalogueBlurb).toContain(
        'Pick a report to set its filters'
      );
    });
  });

  describe('Report API Client Contract', () => {
    it('targets the correct service endpoints', () => {
      expect(REPORTS_BASE_PATH).toBe('/api/service_payroll/salary-advances/reports');
      expect(advanceReportApi.basePath).toBe(
        '/api/service_payroll/salary-advances/reports'
      );
      expect(advanceReportApi.baseUrl).toBeDefined();
    });

    it('exposes all required section-spec report engine methods', () => {
      expect(typeof advanceReportApi.getCatalogue).toBe('function');
      expect(typeof advanceReportApi.getFilterOptions).toBe('function');
      expect(typeof advanceReportApi.getCompanies).toBe('function');
      expect(typeof advanceReportApi.getPreview).toBe('function');
      expect(typeof advanceReportApi.downloadExcel).toBe('function');
      expect(typeof advanceReportApi.reportPdfPath).toBe('function');
      expect(advanceReportApi.reportPdfPath('advance-register')).toBe(
        '/api/service_payroll/salary-advances/reports/advance-register/pdf/'
      );
    });
  });

  describe('Page Component Contract', () => {
    it('exports a valid React component', () => {
      expect(typeof SalaryAdvanceReportsPage).toBe('function');
    });
  });
});
