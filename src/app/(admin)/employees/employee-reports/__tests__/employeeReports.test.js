import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getFeature } from '@/config/featuresRegistry';
import { isAllowedPath } from '@/app/api/pdf-preview/pdfPreviewUtils';
import { EMPLOYEE_REPORTS_CONFIG } from '../config/module.config';
import { employeeReportApi, REPORTS_BASE_PATH } from '../utils/employeeReportApi';
import EmployeeReportsPage from '../page.jsx';

describe('Employee Reports Module Contracts (Archetype C: Report Hub)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('Module Configuration', () => {
    it('is registered in canonical featuresRegistry with HRM flag', () => {
      const feature = getFeature(EMPLOYEE_REPORTS_CONFIG.featureKey);
      expect(feature).toBeDefined();
      expect(feature.key).toBe('employee-reports');
      expect(feature.isHrm).toBe(true);
      expect(feature.category).toBe('Employees');
      expect(feature.url).toBe('/employees/employee-reports');
      expect(feature.actions).toEqual(expect.arrayContaining(['view', 'export']));
    });

    it('has expected Archetype C report config properties', () => {
      expect(EMPLOYEE_REPORTS_CONFIG.featureKey).toBe('employee-reports');
      expect(EMPLOYEE_REPORTS_CONFIG.title).toBe('Employee Reports');
      expect(EMPLOYEE_REPORTS_CONFIG.subName).toBe('Employees');
      expect(EMPLOYEE_REPORTS_CONFIG.companyNameKey).toBe('name');
      expect(EMPLOYEE_REPORTS_CONFIG.apiBasePath).toBe('/api/employee/reports');
      expect(EMPLOYEE_REPORTS_CONFIG.guideId).toBe('employee-reports');
      expect(EMPLOYEE_REPORTS_CONFIG.catalogueBlurb).toContain(
        'Pick a report to set its filters'
      );
    });
  });

  describe('Report API Client Contract', () => {
    it('targets the real HRM employee endpoint and passes pdf-preview proxy allowlist', () => {
      expect(REPORTS_BASE_PATH).toBe('/api/employee/reports');
      expect(employeeReportApi.basePath).toBe('/api/employee/reports');
      expect(employeeReportApi.baseUrl).toBeDefined();

      const pdfPath = employeeReportApi.reportPdfPath('headcount-register');
      expect(pdfPath).toBe('/api/employee/reports/headcount-register/pdf/');
      expect(isAllowedPath(pdfPath)).toBe(true);
    });

    it('exposes all required section-spec report engine methods', () => {
      expect(typeof employeeReportApi.getCatalogue).toBe('function');
      expect(typeof employeeReportApi.getFilterOptions).toBe('function');
      expect(typeof employeeReportApi.getCompanies).toBe('function');
      expect(typeof employeeReportApi.getPreview).toBe('function');
      expect(typeof employeeReportApi.downloadExcel).toBe('function');
      expect(typeof employeeReportApi.reportPdfPath).toBe('function');
    });
  });

  describe('Page Component Contract', () => {
    it('exports a valid React component', () => {
      expect(typeof EmployeeReportsPage).toBe('function');
    });
  });
});
