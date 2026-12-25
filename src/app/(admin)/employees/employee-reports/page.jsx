'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { EMPLOYEE_REPORTS_CONFIG } from './config/module.config';
import { employeeReportApi } from './utils/employeeReportApi';

/**
 * Employee Reports Hub Container (Archetype C).
 *
 * Symmetrical section-spec report hub powered by ReportHubPage.
 */
export default function EmployeeReportsPage() {
  return (
    <ReportHubPage
      config={EMPLOYEE_REPORTS_CONFIG}
      reportApi={employeeReportApi}
    />
  );
}
