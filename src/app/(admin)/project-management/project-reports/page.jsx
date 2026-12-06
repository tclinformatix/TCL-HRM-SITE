'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { PROJECT_REPORTS_CONFIG } from './config/module.config';
import { projectReportApi } from '../utils/projectReportApi';

/**
 * Project Reports Hub Container (Archetype C — Operational Half).
 * Shares the backend catalogue with `/project-management/project-financial-reports`;
 * `reportFilter` restricts this hub to operational reports (`!report.financial`).
 */
export default function ProjectReportsPage() {
  return <ReportHubPage config={PROJECT_REPORTS_CONFIG} reportApi={projectReportApi} />;
}
