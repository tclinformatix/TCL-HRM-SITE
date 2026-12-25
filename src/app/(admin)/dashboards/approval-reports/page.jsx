'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { APPROVAL_REPORTS_CONFIG } from './config/module.config';
import { approvalReportApi } from './utils/approvalReportApi';

/**
 * Approval Reports hub (Archetype C: Report Hub).
 *
 * The Approval Center panel answers "what is waiting on me". This answers the management
 * question beside it: who the organisation is waiting on.
 */
export default function ApprovalReportsPage() {
  return (
    <ReportHubPage
      config={APPROVAL_REPORTS_CONFIG}
      reportApi={approvalReportApi}
    />
  );
}
