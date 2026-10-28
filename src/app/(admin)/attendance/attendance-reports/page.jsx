'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { ATTENDANCE_REPORTS_CONFIG } from './config/module.config';
import { attendanceReportApi } from './utils/attendanceReportApi';

/**
 * Attendance Reports Hub Container (Archetype C).
 *
 * Symmetrical section-spec report hub powered by ReportHubPage.
 */
export default function AttendanceReportsPage() {
  return (
    <ReportHubPage
      config={ATTENDANCE_REPORTS_CONFIG}
      reportApi={attendanceReportApi}
    />
  );
}
