import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getFeature } from '@/config/featuresRegistry';
import { LOAN_REPORTS_CONFIG } from '../config/module.config';
import { loanReportApi, REPORTS_BASE_PATH } from '../utils/loanReportApi';
import LoanReportsPage from '../page.jsx';

describe('Loan Reports Module Contracts (Archetype C: Report Hub)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('Module Configuration', () => {
    it('is registered in canonical featuresRegistry with HRM flag', () => {
      const feature = getFeature(LOAN_REPORTS_CONFIG.featureKey);
      expect(feature).toBeDefined();
      expect(feature.key).toBe('loan-reports');
      expect(feature.isHrm).toBe(true);
      expect(feature.category).toBe('Loan');
      expect(feature.url).toBe('/loan/loan-reports');
      expect(feature.actions).toEqual(expect.arrayContaining(['view', 'export']));
    });

    it('has expected Archetype C report config properties', () => {
      expect(LOAN_REPORTS_CONFIG.featureKey).toBe('loan-reports');
      expect(LOAN_REPORTS_CONFIG.title).toBe('Loan Reports');
      expect(LOAN_REPORTS_CONFIG.subName).toBe('Loan');
      expect(LOAN_REPORTS_CONFIG.companyNameKey).toBe('name');
      expect(LOAN_REPORTS_CONFIG.apiBasePath).toBe('/api/service_payroll/loan/reports');
      expect(LOAN_REPORTS_CONFIG.catalogueBlurb).toContain('scoped to the borrower');
    });
  });

  describe('Report API Client Contract', () => {
    it('targets the correct service endpoints', () => {
      expect(REPORTS_BASE_PATH).toBe('/api/service_payroll/loan/reports');
      expect(loanReportApi.basePath).toBe('/api/service_payroll/loan/reports');
      expect(loanReportApi.baseUrl).toBeDefined();
    });

    it('exposes all required section-spec report engine methods', () => {
      expect(typeof loanReportApi.getCatalogue).toBe('function');
      expect(typeof loanReportApi.getFilterOptions).toBe('function');
      expect(typeof loanReportApi.getCompanies).toBe('function');
      expect(typeof loanReportApi.getPreview).toBe('function');
      expect(typeof loanReportApi.downloadExcel).toBe('function');
      expect(typeof loanReportApi.reportPdfPath).toBe('function');
      expect(loanReportApi.reportPdfPath('disbursement-register')).toBe(
        '/api/service_payroll/loan/reports/disbursement-register/pdf/'
      );
    });
  });

  describe('Page Component Contract', () => {
    it('exports a valid React component', () => {
      expect(typeof LoanReportsPage).toBe('function');
    });
  });
});
