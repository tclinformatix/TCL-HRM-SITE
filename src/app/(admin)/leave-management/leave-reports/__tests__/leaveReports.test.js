import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FEATURES_REGISTRY, getFeature } from '@/config/featuresRegistry';
import { LEAVE_REPORTS_CONFIG } from '../config/module.config';
import { leaveReportApi, REPORTS_BASE_PATH } from '../utils/leaveReportApi';
import LeaveReportsPage from '../page.jsx';

describe('Leave Reports Module Contracts (Archetype C: Report Hub)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('Module Configuration', () => {
    it('is registered in canonical featuresRegistry with HRM flag', () => {
      const feature = getFeature(LEAVE_REPORTS_CONFIG.featureKey);
      expect(feature).toBeDefined();
      expect(feature.key).toBe('leave-reports');
      expect(feature.isHrm).toBe(true);
      expect(feature.category).toBe('Leave Management');
      expect(feature.url).toBe('/leave-management/leave-reports');
      expect(feature.actions).toEqual(expect.arrayContaining(['view', 'export']));
    });

    it('has expected Archetype C report config properties', () => {
      expect(LEAVE_REPORTS_CONFIG.featureKey).toBe('leave-reports');
      expect(LEAVE_REPORTS_CONFIG.title).toBe('Leave Reports');
      expect(LEAVE_REPORTS_CONFIG.subName).toBe('Leave Management');
      expect(LEAVE_REPORTS_CONFIG.companyNameKey).toBe('name');
      expect(LEAVE_REPORTS_CONFIG.apiBasePath).toBe('/api/service_leave_management/reports');
      expect(LEAVE_REPORTS_CONFIG.guideId).toBe('leave-reports');
      expect(LEAVE_REPORTS_CONFIG.catalogueBlurb).toContain('Pick a report to set its filters');
    });
  });

  describe('Report API Client Contract', () => {
    it('targets the correct service endpoints', () => {
      expect(REPORTS_BASE_PATH).toBe('/api/service_leave_management/reports');
      expect(leaveReportApi.basePath).toBe('/api/service_leave_management/reports');
      expect(leaveReportApi.baseUrl).toBeDefined();
    });

    it('exposes all required section-spec report engine methods', () => {
      expect(typeof leaveReportApi.getCatalogue).toBe('function');
      expect(typeof leaveReportApi.getFilterOptions).toBe('function');
      expect(typeof leaveReportApi.getCompanies).toBe('function');
      expect(typeof leaveReportApi.getPreview).toBe('function');
      expect(typeof leaveReportApi.downloadExcel).toBe('function');
      expect(typeof leaveReportApi.reportPdfPath).toBe('function');
      expect(leaveReportApi.reportPdfPath('leave-register')).toBe(
        '/api/service_leave_management/reports/leave-register/pdf/'
      );
    });
  });

  describe('Page Component Contract', () => {
    it('exports a valid React component', () => {
      expect(typeof LeaveReportsPage).toBe('function');
    });
  });
});
