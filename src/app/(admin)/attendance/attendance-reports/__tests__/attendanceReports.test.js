import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getFeature } from '@/config/featuresRegistry';
import { isAllowedPath } from '@/app/api/pdf-preview/pdfPreviewUtils';
import { buildReportQuery } from '@/utils/reportApi';
import ReportCatalogue from '@/components/reports/ReportCatalogue';
import ReportPreview from '@/components/reports/ReportPreview';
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
      expect(ATTENDANCE_REPORTS_CONFIG.apiBasePath).toBe('/api/service_attendance/reports');
      expect(ATTENDANCE_REPORTS_CONFIG.guideId).toBe('attendance-reports');
      expect(ATTENDANCE_REPORTS_CONFIG.catalogueBlurb).toContain(
        'Pick a report to set its filters'
      );
    });
  });

  describe('Report API Client Contract', () => {
    it('targets the real HRM service_attendance endpoint and passes pdf-preview proxy allowlist', () => {
      expect(REPORTS_BASE_PATH).toBe('/api/service_attendance/reports');
      expect(attendanceReportApi.basePath).toBe('/api/service_attendance/reports');
      expect(attendanceReportApi.baseUrl).toBeDefined();

      const pdfPath = attendanceReportApi.reportPdfPath('monthly-attendance');
      expect(pdfPath).toBe('/api/service_attendance/reports/monthly-attendance/pdf/');
      expect(isAllowedPath(pdfPath)).toBe(true);
    });

    it('exposes all required section-spec report engine methods and builds clean queries', () => {
      expect(typeof attendanceReportApi.getCatalogue).toBe('function');
      expect(typeof attendanceReportApi.getFilterOptions).toBe('function');
      expect(typeof attendanceReportApi.getCompanies).toBe('function');
      expect(typeof attendanceReportApi.getPreview).toBe('function');
      expect(typeof attendanceReportApi.downloadExcel).toBe('function');
      expect(typeof attendanceReportApi.reportPdfPath).toBe('function');

      expect(
        buildReportQuery('4', { start_date: '2026-10-01', empty: '', skip: false, flag: true })
      ).toBe('company_id=4&start_date=2026-10-01&flag=true');
    });
  });

  describe('Shared Report Rendering (Dark Mode & Local Dates)', () => {
    it('renders ReportCatalogue and ReportPreview with theme-aware tokens and local dates', () => {
      const catHtml = renderToStaticMarkup(
        <ReportCatalogue
          groups={[
            {
              key: 'attendance',
              label: 'Attendance',
              icon: 'solar:calendar-broken',
              description: 'Attendance reports',
              reports: [{ slug: 'register', title: 'Attendance Register', description: 'Daily log' }],
            },
          ]}
          onSelect={() => {}}
        />
      );
      expect(catHtml).toContain('text-body');
      expect(catHtml).not.toContain('text-dark');
      expect(catHtml).not.toContain('bg-light');

      const previewHtml = renderToStaticMarkup(
        <ReportPreview
          preview={{
            file_name: 'attendance-register',
            sections: [
              { kind: 'info', header: 'Coverage', data: { period: 'Oct 2026' } },
              {
                kind: 'table',
                header: 'Register',
                columns: [{ key: 'date', label: 'Date', fmt: 'date' }],
                rows: [{ date: '2026-10-05' }],
              },
              { kind: 'note', header: 'Note', text: 'Working days exclude holidays.' },
            ],
          }}
        />
      );
      expect(previewHtml).toContain('05 Oct 2026');
      expect(previewHtml).toContain('text-body');
      expect(previewHtml).not.toContain('text-dark');
      expect(previewHtml).not.toContain('alert-light');
    });
  });

  describe('Page Component Contract', () => {
    it('exports a valid React component', () => {
      expect(typeof AttendanceReportsPage).toBe('function');
    });
  });
});
