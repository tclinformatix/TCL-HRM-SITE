'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { SALARY_ADVANCE_REPORTS_CONFIG } from './config/module.config';
import { advanceReportApi } from './utils/advanceReportApi';

/**
 * Salary Advance Reports Hub Container (Archetype C).
 *
 * Symmetrical section-spec report hub powered by ReportHubPage.
 */
export default function SalaryAdvanceReportsPage() {
  return (
    <ReportHubPage
      config={SALARY_ADVANCE_REPORTS_CONFIG}
      reportApi={advanceReportApi}
    />
  );
}
