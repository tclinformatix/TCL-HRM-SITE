'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { PAYROLL_REPORTS_CONFIG } from './config/module.config';
import { payrollReportApi } from './utils/payrollReportApi';

/**
 * Payroll Reports hub (Archetype C: Report Hub).
 */
export default function PayrollReportsPage() {
  return (
    <ReportHubPage
      config={PAYROLL_REPORTS_CONFIG}
      reportApi={payrollReportApi}
    />
  );
}
