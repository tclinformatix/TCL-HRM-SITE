import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getFeature } from '@/config/featuresRegistry';
import { ATTENDANCE_REPORTS_CONFIG } from '../config/module.config';
import { attendanceReportApi, REPORTS_BASE_PATH } from '../utils/attendanceReportApi';
import AttendanceReportsPage from '../page.jsx';

describe('Attendance Reports Module Contracts (Archetype C: Report Hub)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('Module Configuration', () => {
    it('is registered in canonical featuresRegistry with HRM flag', () => {
      const feature = getFeature(ATTENDANCE_REPORTS_CONFIG.featureKey);
      expect(feature).toBeDefined();
      expect(feature.key).toBe('attendance-reports');
      expect(feature.isHrm).toBe(true);
      expect(feature.category).toBe('Attendance');
      expect(feature.url).toBe('/attendance/attendance-reports');
      expect(feature.actions).toEqual(expect.arrayContaining(['view', 'export']));
    });

    it('has expected Archetype C report config properties', () => {
      expect(ATTENDANCE_REPORTS_CONFIG.featureKey).toBe('attendance-reports');
      expect(ATTENDANCE_REPORTS_CONFIG.title).toBe('Attendance Reports');
      expect(ATTENDANCE_REPORTS_CONFIG.subName).toBe('Attendance');
      expect(ATTENDANCE_REPORTS_CONFIG.companyNameKey).toBe('name');
      expect(ATTENDANCE_REPORTS_CONFIG.apiBasePath).toBe('/api/attendance/reports');
      expect(ATTENDANCE_REPORTS_CONFIG.guideId).toBe('attendance-reports');
      expect(ATTENDANCE_REPORTS_CONFIG.catalogueBlurb).toContain(
        'Pick a report to set its filters'
      );
    });
  });

  describe('Report API Client Contract', () => {
    it('targets the correct service endpoints', () => {
      expect(REPORTS_BASE_PATH).toBe('/api/attendance/reports');
      expect(attendanceReportApi.basePath).toBe('/api/attendance/reports');
      expect(attendanceReportApi.baseUrl).toBeDefined();
    });

    it('exposes all required section-spec report engine methods', () => {
      expect(typeof attendanceReportApi.getCatalogue).toBe('function');
      expect(typeof attendanceReportApi.getFilterOptions).toBe('function');
      expect(typeof attendanceReportApi.getCompanies).toBe('function');
      expect(typeof attendanceReportApi.getPreview).toBe('function');
      expect(typeof attendanceReportApi.downloadExcel).toBe('function');
      expect(typeof attendanceReportApi.reportPdfPath).toBe('function');
      expect(attendanceReportApi.reportPdfPath('monthly-attendance')).toBe(
        '/api/attendance/reports/monthly-attendance/pdf/'
      );
    });
  });

  describe('Page Component Contract', () => {
    it('exports a valid React component', () => {
      expect(typeof AttendanceReportsPage).toBe('function');
    });
  });
});
