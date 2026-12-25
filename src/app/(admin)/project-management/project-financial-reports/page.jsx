'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { PROJECT_FINANCIAL_REPORTS_CONFIG } from './config/module.config';
import { projectReportApi } from '../utils/projectReportApi';

/**
 * Project Financial Reports Hub Container (Archetype C — Financial Half).
 * Shares the backend catalogue with `/project-management/project-reports`;
 * `reportFilter` restricts this hub to financial statements (`Boolean(report.financial)`).
 */
export default function ProjectFinancialReportsPage() {
  return (
    <ReportHubPage config={PROJECT_FINANCIAL_REPORTS_CONFIG} reportApi={projectReportApi} />
  );
}
